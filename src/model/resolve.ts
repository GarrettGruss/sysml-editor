import { isLibraryUri } from "../shared/model/library-uri.js";
import { splitQualified } from "../shared/model/names.js";
import type { DocumentModel, Element } from "../shared/model/types.js";

/** What the resolver needs from the index. */
export interface ResolveContext {
  /** The model of the document an element belongs to. */
  modelOf(uri: string): DocumentModel | undefined;
  /** Root elements, across all documents, with this name or short name. */
  rootsNamed(name: string): readonly Element[];
  /** Elements with this qualified name across all documents (merged declarations of a package). */
  withQualifiedName(qn: string): readonly Element[];
}

/**
 * SysML name lookup for typing and navigation.
 *
 * Covered: lexical scopes outward from the element (its own members, then each owner), then the
 * document's top level, then root packages of all documents; in each namespace, direct members
 * by name or short name, aliases, and imports (`import A::B;`, `import A::*;`, `import A::**;`,
 * `::*::**`); qualified names (`A::B::c`, also `.` chains) resolved segment by segment; a
 * namespace declared in several documents is merged; `public import` re-exports are followed
 * transitively (cycles are cut). Only `public` imports are visible from outside a namespace
 * (an import without a visibility keyword is private by default); private members are not
 * visible through imports or qualified access.
 *
 * Members inherited through typing, specialization and subsetting are found when a namespace's own
 * members and imports yield nothing: `Pkg::a::x` and `x` inside `a` resolve to `x` declared in the
 * type of `a` (nearest supertype level wins; library supertypes are not walked, as in `inheritedMembers`).
 *
 * Not covered (out of scope for now): redefinition-based scoping, import filters, and `$::` beyond
 * "start from the roots".
 */
interface Deps {
  uris: Set<string>;
  roots: Set<string>;
}
interface Memo {
  result: Element[];
  deps: Deps;
}

function mergeDeps(into: Deps, from: Deps): void {
  for (const x of from.uris) into.uris.add(x);
  for (const x of from.roots) into.roots.add(x);
}

export class Resolver {
  /** Resolved import targets; must be cleared whenever the index changes. */
  private readonly targetMemo = new Map<Element, Memo>();
  /** Memoized `exported` results per namespace group, segment and mode; same invalidation as `targetMemo`. */
  private readonly exportedMemo = new Map<Element, Map<string, Memo>>();
  /** Memoized `viaImport` results per import and segment. */
  private readonly viaMemo = new Map<Element, Map<string, Memo>>();
  /** Memoized supertypes (typing, specialization, subsetting) per element; same invalidation as `targetMemo`. */
  private readonly superMemo = new Map<Element, Memo>();
  /** Elements whose supertypes are being resolved now (cycle guard). */
  private readonly superBusy = new Set<Element>();
  /** Dependencies recorded for the memoized computation currently running. */
  private frame: Deps | undefined;
  /** Bumped whenever a cycle guard cuts a path; results computed across a cut are not memoized. */
  private cuts = 0;

  private readonly ctx: ResolveContext;

  constructor(ctx: ResolveContext) {
    // Every context lookup is recorded as a dependency of the memo entry being computed.
    this.ctx = {
      modelOf: (uri) => (this.touch(uri), ctx.modelOf(uri)),
      rootsNamed: (name) => (this.frame?.roots.add(name), ctx.rootsNamed(name)),
      withQualifiedName: (qn) => (this.frame?.roots.add(qn.split("::")[0]!), ctx.withQualifiedName(qn)),
    };
  }

  private touch(uri: string): void {
    this.frame?.uris.add(uri);
  }

  /** Runs `f` recording what it depends on; the dependencies also count for the enclosing computation. */
  private track<T>(f: () => T): { result: T; deps: Deps } {
    const parent = this.frame;
    const deps: Deps = { uris: new Set(), roots: new Set() };
    this.frame = deps;
    try {
      return { result: f(), deps };
    } finally {
      this.frame = parent;
      if (parent) mergeDeps(parent, deps);
    }
  }

  private hit(m: Memo): Element[] {
    if (this.frame) mergeDeps(this.frame, m.deps);
    return m.result;
  }

  /**
   * Drop only the memo entries an edit can affect: those that read one of the changed documents,
   * or looked up a root name that one of them declared before or declares now (a name lookup
   * across documents can gain or lose candidates without touching the other document).
   */
  invalidate(uris: Iterable<string>, rootNames: Iterable<string>): void {
    const u = new Set(uris);
    const r = new Set(rootNames);
    const stale = (d: Deps) => {
      for (const x of d.uris) if (u.has(x)) return true;
      for (const x of d.roots) if (r.has(x)) return true;
      return false;
    };
    for (const [k, m] of this.targetMemo) if (stale(m.deps)) this.targetMemo.delete(k);
    for (const [k, m] of this.superMemo) if (stale(m.deps)) this.superMemo.delete(k);
    for (const map of [this.exportedMemo, this.viaMemo]) {
      for (const [k, inner] of map) {
        for (const [k2, m] of inner) if (stale(m.deps)) inner.delete(k2);
        if (inner.size === 0) map.delete(k);
      }
    }
  }

  /** Drop memoized import targets (call when documents change). */
  clear(): void {
    this.targetMemo.clear();
    this.superMemo.clear();
    this.exportedMemo.clear();
    this.viaMemo.clear();
  }

  /** The first candidate of `resolveAll`. */
  resolve(nameText: string, from: Element): Element | undefined {
    return this.resolveAll(nameText, from)[0];
  }

  /**
   * All candidates for a name, in priority order: the innermost lexical scope that yields any
   * match wins (own members, then aliases, in source order; then the matches of each import of
   * that scope in source order; then enclosing scopes, the document top level, and finally root
   * packages of all documents). More than one result means the name is ambiguous.
   */
  resolveAll(nameText: string, from: Element): Element[] {
    const segs = splitQualified(nameText);
    if (segs.length === 0) return [];
    let cands: Element[];
    if (segs[0] === "$") {
      segs.shift();
      if (segs.length === 0) return [];
      cands = [...this.ctx.rootsNamed(segs[0]!)];
    } else {
      cands = this.lexical(segs[0]!, from, new Set());
    }
    for (let i = 1; i < segs.length && cands.length > 0; i++) {
      const seg = segs[i]!;
      const next: Element[] = [];
      for (const c of cands) for (const m of this.exported(c, seg, new Set())) pushUnique(next, m);
      cands = next;
    }
    return cands;
  }

  // ---- lookups

  /** `noImportsAt`: a scope whose own imports must not be consulted (used to resolve its imports' targets). */
  private lexical(seg: string, from: Element, guard: Set<Element>, noImportsAt?: Element): Element[] {
    for (let scope: Element | undefined = from; scope; scope = scope.owner) {
      const eqs = this.equivalents(scope);
      for (const s of eqs) this.touch(s.uri);
      // An implicitly named redefinition (`part :>> engine;`) is found by the name it redefines, but not by its own redefines clause.
      const r = this.inScope(eqs.flatMap((s) => s.members), seg, guard, scope === noImportsAt).filter((e) => e !== from || !from.nameImplicit);
      if (r.length) return r;
      if (scope !== noImportsAt && !this.superBusy.has(scope)) {
        const inh = this.inheritedLookup(scope, seg, false, from);
        if (inh.length) return inh;
      }
    }
    const doc = this.ctx.modelOf(from.uri);
    if (doc) {
      const r = this.inScope(doc.roots, seg, guard, from === noImportsAt);
      if (r.length) return r;
    }
    return [...this.ctx.rootsNamed(seg)];
  }

  /** Members visible by simple name inside a namespace: own members, aliases, then all imports. */
  private inScope(members: readonly Element[], seg: string, guard: Set<Element>, skipImports = false): Element[] {
    const out: Element[] = [];
    for (const m of members) {
      if (m.kind === "import" || m.kind === "expose") continue;
      if (!matches(m, seg)) continue;
      if (m.kind === "alias") {
        const t = this.aliasTarget(m, guard);
        if (t) pushUnique(out, t);
      } else pushUnique(out, m);
    }
    if (out.length || skipImports) return out;
    for (const imp of members) {
      if (imp.kind !== "import" || !imp.importInfo) continue;
      for (const r of this.viaImport(imp, seg, guard)) pushUnique(out, r);
    }
    return out;
  }

  /** What `seg` means inside `ns` when reached from outside: public members, aliases, public imports. */
  private exported(ns: Element, seg: string, guard: Set<Element>, all = false): Element[] {
    const out: Element[] = [];
    const key = ns;
    if (guard.has(key)) {
      this.cuts++;
      return out;
    }
    const eq = this.equivalents(ns);
    // All same-named declarations of a namespace are merged, so they share one memo entry.
    const memoKey = `${seg}\0${all ? 1 : 0}`;
    const memo = this.exportedMemo.get(eq[0]!)?.get(memoKey);
    if (memo) return this.hit(memo);
    const before = this.cuts;
    const { result, deps } = this.track(() => {
      for (const s of eq) this.touch(s.uri);
      // The set of merged declarations is part of what this entry depends on.
      if (ns.qualifiedName !== undefined) this.frame!.roots.add(ns.qualifiedName.split("::")[0]!);
      return this.exportedUncached(ns, eq, seg, guard, all);
    });
    if (this.cuts === before) {
      let m = this.exportedMemo.get(eq[0]!);
      if (!m) this.exportedMemo.set(eq[0]!, (m = new Map()));
      m.set(memoKey, { result, deps });
    }
    return result;
  }

  private exportedUncached(ns: Element, eq: readonly Element[], seg: string, guard: Set<Element>, all: boolean): Element[] {
    const out: Element[] = [];
    const g2 = new Set(guard).add(ns);
    const members = eq.flatMap((s) => s.members);
    for (const m of members) {
      if (m.kind === "import" || m.kind === "expose" || (!all && m.visibility === "private")) continue;
      if (!matches(m, seg)) continue;
      if (m.kind === "alias") {
        const t = this.aliasTarget(m, guard);
        if (t) pushUnique(out, t);
      } else pushUnique(out, m);
    }
    if (out.length) return out;
    for (const imp of members) {
      if (imp.kind !== "import" || !imp.importInfo || (!all && imp.visibility !== "public")) continue;
      for (const r of this.viaImport(imp, seg, g2)) pushUnique(out, r);
    }
    if (out.length) return out;
    return this.inheritedLookup(ns, seg, all);
  }

  /** What `el` is typed by or specializes, resolved from `el`; memoized, empty while `el` is being resolved. */
  private supertypes(el: Element): readonly Element[] {
    if (el.typeNames.length + el.specializes.length + el.subsets.length + el.redefines.length === 0) return [];
    const memo = this.superMemo.get(el);
    if (memo) return this.hit(memo);
    if (this.superBusy.has(el)) {
      this.cuts++;
      return [];
    }
    const before = this.cuts;
    this.superBusy.add(el);
    try {
      const { result, deps } = this.track(() => {
        this.touch(el.uri);
        const out: Element[] = [];
        const ownerScope = el.owner ?? el;
        // From the owner: the element's own scope (and what it inherits) is not where its type names are written. A redefinition
        // inherits from what it redefines; an implicitly named one is found by that very name in its owner, so it resolves it from itself (which skips itself).
        const named: [string, Element][] = [...el.typeNames, ...el.specializes, ...el.subsets].map((t) => [t, ownerScope]);
        for (const t of el.redefines) named.push([t, el.nameImplicit ? el : ownerScope]);
        for (const [text, scope] of named) {
          const t = this.resolveAll(text, scope)[0];
          if (t && t !== el) pushUnique(out, t);
        }
        return out;
      });
      if (this.cuts === before) this.superMemo.set(el, { result, deps });
      return result;
    } finally {
      this.superBusy.delete(el);
    }
  }

  /** Named members `ns` inherits through its supertypes; the nearest level with a match wins. */
  private inheritedLookup(ns: Element, seg: string, all: boolean, from?: Element): Element[] {
    let level = this.supertypes(ns);
    if (level.length === 0) return [];
    // A feature `ns` redefines is replaced by the redefinition, not inherited; so is one a nearer supertype redefines.
    if (this.equivalents(ns).some((s) => s.members.some((m) => m !== from && redefinesName(m, seg)))) return [];
    const seen = new Set<Element>([ns]);
    for (let depth = 0; level.length && depth < 32; depth++) {
      const out: Element[] = [];
      const next: Element[] = [];
      let hidden = false;
      for (const t of level) {
        if (seen.has(t)) continue;
        seen.add(t);
        if (isLibraryUri(t.uri)) continue;
        for (const s of this.equivalents(t)) {
          this.touch(s.uri);
          for (const m of s.members) {
            if (m.kind === "import" || m.kind === "expose" || m.kind === "alias" || (!all && m.visibility === "private")) continue;
            if (matches(m, seg)) pushUnique(out, m);
            else if (redefinesName(m, seg)) hidden = true;
          }
        }
        for (const u of this.supertypes(t)) next.push(u);
      }
      if (out.length) return out;
      if (hidden) return [];
      level = next;
    }
    return [];
  }

  private viaImport(imp: Element, seg: string, guard: Set<Element>): Element[] {
    if (guard.has(imp)) {
      this.cuts++;
      return [];
    }
    const memo = this.viaMemo.get(imp)?.get(seg);
    if (memo) return this.hit(memo);
    const before = this.cuts;
    const { result, deps } = this.track(() => (this.touch(imp.uri), this.viaImportUncached(imp, seg, guard)));
    if (this.cuts === before) {
      let m = this.viaMemo.get(imp);
      if (!m) this.viaMemo.set(imp, (m = new Map()));
      m.set(seg, { result, deps });
    }
    return result;
  }

  private viaImportUncached(imp: Element, seg: string, guard: Set<Element>): Element[] {
    const g2 = new Set(guard).add(imp);
    const info = imp.importInfo!;
    const targets = this.importTarget(imp, g2);
    const out: Element[] = [];
    for (const t of targets) {
      if (!info.wildcard) {
        // An imported alias is named by the import (the target resolves through the alias).
        if (t.name === seg || t.shortName === seg || splitQualified(info.target).at(-1) === seg) pushUnique(out, t);
        if (info.recursive) for (const d of this.descendants(t, seg)) pushUnique(out, d);
      } else {
        for (const m of this.exported(t, seg, g2, info.all)) pushUnique(out, m);
        if (info.recursive) for (const d of this.descendants(t, seg)) pushUnique(out, d);
      }
    }
    return out;
  }

  /**
   * The namespaces an import names. The first segment is looked up among the importing
   * namespace's own members (imports at that level are not consulted), then in enclosing
   * scopes, then root packages. Memoized unless a cycle cut influenced the result.
   */
  private importTarget(imp: Element, guard: Set<Element>): Element[] {
    const hit = this.targetMemo.get(imp);
    if (hit) return this.hit(hit);
    const before = this.cuts;
    const { result: r, deps } = this.track(() => (this.touch(imp.uri), this.qualified(imp.importInfo!.target, (first) => this.lexicalNoOwnImports(first, imp, guard), guard)));
    if (this.cuts === before) this.targetMemo.set(imp, { result: r, deps });
    return r;
  }

  private lexicalNoOwnImports(first: string, imp: Element, guard: Set<Element>): Element[] {
    const scope = imp.owner;
    if (scope) return this.lexical(first, scope, guard, scope);
    const doc = this.ctx.modelOf(imp.uri);
    const r = doc ? this.inScope(doc.roots, first, guard, true) : [];
    return r.length ? r : [...this.ctx.rootsNamed(first)];
  }

  private lexicalRootOf(first: string, el: Element, guard: Set<Element>): Element[] {
    const doc = this.ctx.modelOf(el.uri);
    const r = doc ? this.inScope(doc.roots, first, guard) : [];
    return r.length ? r : [...this.ctx.rootsNamed(first)];
  }

  private aliasTarget(alias: Element, guard: Set<Element>): Element | undefined {
    if (!alias.aliasFor) return undefined;
    if (guard.has(alias)) {
      this.cuts++;
      return undefined;
    }
    this.touch(alias.uri);
    const g2 = new Set(guard).add(alias);
    const scope = alias.owner;
    const r = scope
      ? this.qualified(alias.aliasFor, (first) => this.lexical(first, scope, g2), g2)
      : this.qualified(alias.aliasFor, (first) => this.lexicalRootOf(first, alias, g2), g2);
    return r[0];
  }

  private qualified(text: string, first: (seg: string) => Element[], guard: Set<Element>): Element[] {
    const segs = splitQualified(text);
    if (segs.length === 0) return [];
    let cands: Element[];
    if (segs[0] === "$") {
      segs.shift();
      if (segs.length === 0) return [];
      cands = [...this.ctx.rootsNamed(segs[0]!)];
    } else cands = first(segs[0]!);
    for (let i = 1; i < segs.length && cands.length; i++) {
      const next: Element[] = [];
      for (const c of cands) for (const m of this.exported(c, segs[i]!, guard)) pushUnique(next, m);
      cands = next;
    }
    return cands;
  }

  private descendants(ns: Element, seg: string): Element[] {
    const out: Element[] = [];
    const seen = new Set<Element>();
    const walk = (e: Element) => {
      for (const s of this.equivalents(e)) {
        if (seen.has(s)) continue;
        seen.add(s);
        this.touch(s.uri);
        for (const m of s.members) {
          if (m.kind === "import" || m.visibility === "private") continue;
          if (!m.nameImplicit && (m.name === seg || m.shortName === seg) && m.kind !== "alias") pushUnique(out, m);
          walk(m);
        }
      }
    };
    walk(ns);
    return out;
  }

  private equivalents(e: Element): readonly Element[] {
    if (e.qualifiedName === undefined || e.owner === undefined && e.kind !== "package" && e.kind !== "library package")
      return [e];
    const all = this.ctx.withQualifiedName(e.qualifiedName); // records the root name as a dependency
    return all.length > 1 && all.includes(e) ? all : [e];
  }
}

/** Whether `m` is found by `seg`: by its name or short name; an implicitly named redefinition (`part :>> engine;`) by the name it redefines. */
function matches(m: Element, seg: string): boolean {
  if (!m.nameImplicit) return m.name === seg || m.shortName === seg;
  return m.redefines.some((r) => splitQualified(r).at(-1) === seg);
}

/** Whether `m` redefines a feature called `seg` (an inherited feature of that name is hidden by it). */
function redefinesName(m: Element, seg: string): boolean {
  return m.redefines.some((r) => splitQualified(r).at(-1) === seg);
}

function pushUnique(arr: Element[], e: Element): void {
  if (!arr.includes(e)) arr.push(e);
}
