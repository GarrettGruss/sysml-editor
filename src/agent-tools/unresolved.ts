import { splitQualified, type Element, type ModelIndex } from "../model/index.js";

export interface UnresolvedName {
  uri: string;
  /** 0-based. */
  line: number;
  column: number;
  name: string;
  message: string;
}

// A plain qualified name: identifiers or quoted names joined by `::`. Anything else (feature
// chains `a.b`, expressions, parameters) is not judged.
const SEG = String.raw`(?:[A-Za-z_][A-Za-z0-9_]*|'(?:[^'\\]|\\.)*')`;
const PLAIN = new RegExp(`^(?:\\$::)?${SEG}(?:::${SEG})*$`);

const isWord = (c: string | undefined) => c !== undefined && /[A-Za-z0-9_]/.test(c);

function lineCol(text: string, offset: number): { line: number; column: number } {
  let line = 0;
  let last = -1;
  for (let i = text.indexOf("\n"); i >= 0 && i < offset; i = text.indexOf("\n", i + 1)) {
    line++;
    last = i;
  }
  return { line, column: offset - last - 1 };
}

/** Offset of `name` as a whole token within [from, to), or -1. */
function findToken(text: string, name: string, from: number, to: number): number {
  for (let i = text.indexOf(name, from); i >= 0 && i + name.length <= to; i = text.indexOf(name, i + 1)) {
    if (!isWord(text[i - 1]) && text[i - 1] !== ":" && !isWord(text[i + name.length])) return i;
  }
  return -1;
}

/** Everything an element says it is a kind of. */
const supertypesOf = (e: Element): string[] => [...e.typeNames, ...e.specializes, ...e.subsets, ...e.redefines];

/**
 * True when `name` could be a member inherited by an enclosing element through typing or
 * specialization, which the resolver does not follow. Conservative: an enclosing supertype that
 * cannot itself be resolved (or is not a plain name) means "could be", so nothing is reported.
 */
function mayBeInherited(index: ModelIndex, name: string, el: Element, includeSelf = false): boolean {
  const first = splitQualified(name)[0]!;
  const seen = new Set<Element>();
  const declares = (t: Element): boolean => {
    if (seen.has(t)) return false;
    seen.add(t);
    if (t.members.some((m) => m.kind !== "import" && (m.name === first || m.shortName === first))) return true;
    return supers(t);
  };
  const supers = (e: Element): boolean => {
    for (const s of supertypesOf(e)) {
      if (!PLAIN.test(s)) return true;
      const targets = index.resolveAll(s, e.owner ?? e);
      if (targets.length === 0) return true;
      if (targets.some(declares)) return true;
    }
    return false;
  };
  for (let scope = includeSelf ? el : el.owner; scope; scope = scope.owner) if (supers(scope)) return true;
  return false;
}

/**
 * Names the resolver can judge: the type after `:` of a usage, `:>` targets of definitions, and
 * import targets. Not checked: feature chains, redefinition and subsetting on usages (they may
 * name inherited members, which the resolver does not follow), anything under `unknown` elements.
 * Documents whose text has syntax errors are skipped (their model is stale).
 */
export function findUnresolvedNames(index: ModelIndex, uri: string): UnresolvedName[] {
  const doc = index.getDocument(uri);
  if (!doc || doc.stale) return [];
  const out: UnresolvedName[] = [];

  const check = (el: Element, name: string, what: string, from: Element, start: number, end: number) => {
    if (!PLAIN.test(name)) return;
    if (index.resolve(name, from)) return;
    if (mayBeInherited(index, name, el)) return;
    let off = findToken(doc.text, name, start, end);
    if (off < 0) off = el.nameRange?.start.offset ?? el.range.start.offset;
    const p = lineCol(doc.text, off);
    out.push({ uri, ...p, name, message: `Unresolved ${what} '${name}': no element with that name is visible here` });
  };

  const walk = (el: Element) => {
    if (el.kind === "unknown") return;
    const start = el.nameRange?.end.offset ?? el.range.start.offset;
    const end = el.bodyRange?.start.offset ?? el.range.end.offset;
    const scope = el.owner ?? el;
    if (el.kind === "import" && el.importInfo) {
      check(el, el.importInfo.target, "import target", scope, el.range.start.offset, el.range.end.offset);
    } else if (el.kind !== "expose" && el.kind !== "alias") {
      if (el.isUsage) for (const t of el.typeNames) check(el, t, "type", scope, start, end);
      if (el.isDefinition) for (const s of el.specializes) check(el, s, "supertype", scope, start, end);
    }
    for (const m of el.members) walk(m);
  };
  for (const r of doc.model.roots) walk(r);
  for (const x of findUnresolvedInExpressions(index, doc.text, doc.model.roots)) {
    const p = lineCol(doc.text, x.offset);
    out.push({ uri, ...p, name: x.name, message: `Unresolved name '${x.name}' in expression: no element with that name is visible here` });
  }
  return out;
}

const EXPR_KEYWORDS = new Set([
  "true", "false", "null", "and", "or", "xor", "not", "if", "then", "else", "implies", "as", "istype", "hastype",
  "meta", "in", "all", "new", "it", "this", "self", "default", "bind", "do", "accept", "via", "to", "at", "after",
  "when", "send", "of", "from", "for", "while", "until", "loop", "return", "result", "dependency", "assign", "inout", "out",
]);
const TYPE_AFTER = new Set(["as", "istype", "hastype", "meta", "new", "@", "@@"]);

/** Replace comments and string literals by spaces (same length). */
function blank(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/\/\/[^\n]*/g, (m) => " ".repeat(m.length))
    .replace(/"(?:[^"\\]|\\.)*"/g, (m) => m.replace(/[^\n]/g, " "));
}

/** End of the expression starting at `from`: the first top-level char of `stops` or word in `stopWords`. */
function exprEnd(t: string, from: number, to: number, stops: string, stopWords: readonly string[]): number {
  let depth = 0;
  for (let i = from; i < to; i++) {
    const c = t[i]!;
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (depth <= 0 && stops.includes(c)) return i;
    else if (depth <= 0 && /[A-Za-z]/.test(c) && !isWord(t[i - 1])) {
      for (const w of stopWords) if (t.startsWith(w, i) && !isWord(t[i + w.length])) return i;
    }
  }
  return to;
}

interface NameHit {
  name: string;
  offset: number;
}

/** Head names (`a`, `a::b`, not `.x` chain members, calls, units or types) of an expression text slice. */
function expressionNames(t: string, from: number, to: number): NameHit[] {
  const out: NameHit[] = [];
  const re = new RegExp(`(\\$::)?(${SEG})(?:::${SEG})*|@@?|\\[|\\]|\\.|\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?`, "gy");
  let bracket = 0;
  let afterType = false;
  let afterDot = false;
  for (let i = from; i < to; ) {
    re.lastIndex = i;
    const m = re.exec(t);
    if (!m || m.index + m[0].length > to) {
      i++;
      continue;
    }
    const tok = m[0];
    i = m.index + tok.length;
    if (tok === "[") bracket++;
    else if (tok === "]") bracket = Math.max(0, bracket - 1);
    else if (tok === ".") afterDot = true;
    else if (tok === "@" || tok === "@@") afterType = true;
    else if (/^\d/.test(tok)) afterDot = false;
    else {
      const wasDot = afterDot;
      const wasType = afterType;
      afterDot = false;
      afterType = false;
      if (wasDot || wasType || bracket > 0 || tok.startsWith("$")) continue;
      if (TYPE_AFTER.has(tok)) {
        afterType = true;
        continue;
      }
      if (EXPR_KEYWORDS.has(tok)) continue;
      let j = i;
      while (j < to && /\s/.test(t[j]!)) j++;
      if (t[j] === "(" || t[j] === "{") continue; // invocation heads and lambda-like bodies are not judged
      out.push({ name: tok, offset: m.index });
    }
  }
  return out;
}

/** Unresolved head names in guards (`if g then`), value parts (`= e`) and constraint bodies. */
function findUnresolvedInExpressions(index: ModelIndex, rawText: string, roots: readonly Element[]): NameHit[] {
  const t = blank(rawText);
  const out: NameHit[] = [];
  const seen = new Set<number>();
  // Parameters and loop variables the model does not keep as elements (`for v in`, `accept c :`, `in ref a`).
  const local = new Set<string>();
  for (const m of t.matchAll(new RegExp(`\\b(?:(?:for|accept|ref|in|out|inout)\\s+)+(${SEG})`, "g"))) local.add(unquote(m[1]!));
  const judge = (el: Element, from: number, to: number) => {
    for (const h of expressionNames(t, from, to)) {
      if (seen.has(h.offset)) continue;
      seen.add(h.offset);
      const first = splitQualified(h.name)[0]!;
      // The resolver does not follow inherited or typed features, parameters or chains, so only a
      // head name that no element anywhere is called is judged.
      if (local.has(unquote(first)) || declaredNames(index).has(unquote(first))) continue;
      if (index.resolve(h.name, el)) continue;
      if (mayBeInherited(index, h.name, el, true)) continue;
      out.push(h);
    }
  };
  const walk = (el: Element) => {
    if (el.kind === "unknown") return;
    const hs = el.nameRange?.end.offset ?? el.range.start.offset;
    const he = el.bodyRange?.start.offset ?? el.range.end.offset;
    if (el.kind !== "import" && el.kind !== "expose" && el.kind !== "alias") {
      for (let i = hs; i < he; i++) {
        const c = t[i]!;
        if (c === "i" && t.startsWith("if", i) && !isWord(t[i - 1]) && !isWord(t[i + 2])) {
          const e = exprEnd(t, i + 2, he, ";{", ["then", "do"]);
          judge(el, i + 2, e);
          i = e;
        } else if (c === "=" && t[i + 1] !== "=" && !"=!<>".includes(t[i - 1] ?? "") ) {
          const e = exprEnd(t, i + 1, he, ";{", ["then"]);
          judge(el, i + 1, e);
          i = e;
        }
      }
      const bodyOnly = el.members.every((m) => m.kind === "doc" || m.kind === "comment");
      if (el.bodyRange && bodyOnly && /\b(constraint|require|assume)\b/.test(el.kind) && !el.isDefinition) {
        const b = t.slice(el.bodyRange.start.offset + 1, el.bodyRange.end.offset - 1);
        if (!/\b(doc|comment|in|out|inout|attribute|ref)\b/.test(b)) judge(el, el.bodyRange.start.offset + 1, el.bodyRange.end.offset - 1);
      }
    }
    for (const m of el.members) walk(m);
  };
  for (const r of roots) walk(r);
  return out;
}

const unquote = (n: string) => (n.startsWith("'") ? n.slice(1, -1).replace(/\\(.)/gs, "$1") : n);

const declaredCache = new WeakMap<ModelIndex, { revision: number; names: Set<string> }>();

/** Every name and short name declared in any indexed document (cached per index revision). */
function declaredNames(index: ModelIndex): Set<string> {
  const c = declaredCache.get(index);
  if (c && c.revision === index.revision) return c.names;
  const names = new Set<string>();
  const walk = (e: Element) => {
    if (e.name !== undefined) names.add(e.name);
    if (e.shortName !== undefined) names.add(e.shortName);
    for (const m of e.members) walk(m);
  };
  for (const u of index.uris()) for (const r of index.getDocument(u)?.model.roots ?? []) walk(r);
  declaredCache.set(index, { revision: index.revision, names });
  return names;
}
