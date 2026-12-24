/**
 * Standard metadata and declared attribute values, read as text: `StatusInfo`, `Rationale`, `Issue`, any annotation with
 * values, and the artifacts that a `dependency` links to an element (D260, D267, D273). The core does not know the planning
 * library by name. Rust twin: `crates/sysml-core/src/tools/planning_values.rs`.
 *
 * An artifact is any element that has the attributes `path` and `role` (declared by its type, or given by the element itself),
 * so a project that names its own type for files is covered. No `vscode`, no DOM.
 */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { featureValueText } from "./matrix-attributes.js";

export interface Meta {
  name: string;
  /** Written `metadata X about Y` outside the element. */
  about: boolean;
  values: [string, string][];
}

export interface ArtifactInfo {
  qualifiedName: string;
  name: string;
  path: string;
  role: string;
  status?: string;
  /** The file that declares the artifact (its `path` starts at that file's folder). */
  uri: string;
}

export interface Planned {
  status?: string;
  rationale: string[];
  issue: string[];
}

const W = /[A-Za-z0-9_]/;

function qualified(s: string): { name: string; rest: string } | undefined {
  const m = /^\s*([A-Za-z_]\w*)/.exec(s);
  if (!m) return undefined;
  let name = m[1]!;
  let rest = s.slice(m[0].length);
  for (;;) {
    const q = /^\s*::\s*([A-Za-z_]\w*)/.exec(rest);
    if (!q) break;
    name = q[1]!;
    rest = rest.slice(q[0].length);
  }
  return { name, rest };
}

interface Head {
  name: string;
  about: string[];
  rest: string;
}

/** `@Name`, `metadata Name`, `metadata x : Name`, optionally `about A, B`; then the body. */
function head(src: string): Head | undefined {
  const t = src.trimStart();
  let body: string;
  if (t.startsWith("@")) body = t.slice(1);
  else if (t.startsWith("metadata") && !W.test(t[8] ?? " ")) body = t.slice(8);
  else return undefined;
  const q = qualified(body);
  if (!q) return undefined;
  let { name, rest } = q;
  const a = rest.trimStart();
  let typed: string | undefined;
  if (a.startsWith(":") && !a.startsWith("::") && !a.startsWith(":>")) typed = a.slice(1);
  else {
    const tb = /^typed\s+by(?=\s|$)/.exec(a);
    if (tb) typed = a.slice(tb[0].length);
  }
  if (typed !== undefined) {
    const q2 = qualified(typed);
    if (!q2) return undefined;
    name = q2.name;
    rest = q2.rest;
  }
  const about: string[] = [];
  let r = rest.trimStart();
  const ab = /^about(?=\s)/.exec(r);
  if (ab) {
    r = r.slice(ab[0].length);
    for (;;) {
      const t2 = r.trimStart();
      const m = /^[^,;{\s]+/.exec(t2);
      if (!m) break;
      about.push(m[0]);
      const after = t2.slice(m[0].length).trimStart();
      if (after.startsWith(",")) r = after.slice(1);
      else {
        r = after;
        break;
      }
    }
    r = r.trimStart();
  }
  return { name, about, rest: r };
}

/** A single string without quotes and escapes (done by `featureValueText`), an enumeration literal by its last name, else as written. */
function plain(v: string): string {
  const t = v.trim();
  const parts = t.split("::");
  if (parts.length > 1 && parts.every((p) => /^[A-Za-z_]\w*$/.test(p))) return parts[parts.length - 1]!;
  return t;
}

function skipQuoted(s: string, i: number): number {
  const q = s[i]!;
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === "\\") j++;
    else if (s[j] === q) return j;
  }
  return s.length;
}

function skipComment(s: string, i: number): number {
  if (s[i] !== "/") return -1;
  if (s[i + 1] === "/") {
    const n = s.indexOf("\n", i);
    return n < 0 ? s.length : n;
  }
  if (s[i + 1] === "*") {
    const n = s.indexOf("*/", i + 2);
    return n < 0 ? s.length : n + 1;
  }
  return -1;
}

/** `name = value;` statements of a body `{ ... }` (also `attribute :>> name = value;`). */
function bodyValues(rest: string): [string, string][] {
  if (!rest.startsWith("{")) return [];
  const s = rest.slice(1);
  const stmts: string[] = [];
  let cur = "";
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    const cm = skipComment(s, i);
    if (cm >= 0) {
      i = cm;
      cur += " ";
    } else if (c === '"' || c === "'") {
      const e = Math.min(skipQuoted(s, i), s.length - 1);
      if (depth === 0) cur += s.slice(i, e + 1);
      i = e;
    } else if (c === "{") depth++;
    else if (c === "}") {
      if (depth === 0) break;
      depth--;
    } else if (c === ";" && depth === 0) {
      stmts.push(cur);
      cur = "";
    } else if (depth === 0) cur += c;
  }
  const out: [string, string][] = [];
  for (const st of stmts) {
    let eq = -1;
    for (let j = 0; j < st.length; j++) {
      const c = st[j]!;
      if (c === '"' || c === "'") j = skipQuoted(st, j);
      else if (c === "=" && st[j + 1] !== "=" && st[j + 1] !== ">" && !"=!<>".includes(st[j - 1] ?? " ")) {
        eq = j;
        break;
      }
    }
    if (eq < 0) continue;
    const words = st.slice(0, eq).split(/[^A-Za-z0-9_]/).filter((w) => w !== "");
    const name = words[words.length - 1];
    const v = featureValueText(`${st};`);
    if (name === undefined || v === undefined) continue;
    out.push([name, plain(v)]);
  }
  return out;
}

const textOf = (index: ModelReader, e: Element): string => index.getDocument(e.uri)?.text.slice(e.range.start.offset, e.range.end.offset) ?? "";

function metaOf(index: ModelReader, m: Element): Meta | undefined {
  const h = head(textOf(index, m));
  return h ? { name: h.name, about: h.about.length > 0, values: bodyValues(h.rest) } : undefined;
}

/** The `about` annotations and the `dependency` statements of the whole model, found once for a revision of the model. */
export class PlanIndex {
  readonly about = new Map<Element, Element[]>();
  readonly deps = new Map<Element, Element[]>();
  constructor(readonly index: ModelReader) {
    const walk = (e: Element) => {
      const from = e.owner ?? e;
      if (e.kind === "metadata") {
        const h = head(textOf(index, e));
        for (const a of h?.about ?? []) {
          const t = index.resolve(a, from);
          if (t) (this.about.get(t) ?? this.about.set(t, []).get(t)!).push(e);
        }
      } else if (e.kind === "dependency" && e.ends.length >= 2) {
        const c = index.resolve(e.ends[0]!, from);
        if (c) {
          for (const n of e.ends.slice(1)) {
            const t = index.resolve(n, from);
            if (t) (this.deps.get(c) ?? this.deps.set(c, []).get(c)!).push(t);
          }
        }
      }
      e.members.forEach(walk);
    };
    for (const uri of index.uris()) {
      if (index.isReadOnly(uri)) continue;
      index.getDocument(uri)?.model.roots.forEach(walk);
    }
  }
}

const cache = new WeakMap<ModelReader, { revision: number; plan: PlanIndex }>();
export function planIndex(index: ModelReader): PlanIndex {
  const c = cache.get(index);
  if (c && c.revision === index.revision) return c.plan;
  const plan = new PlanIndex(index);
  cache.set(index, { revision: index.revision, plan });
  return plan;
}

/** The annotations of `e` written inside it, then those that name it with `about`. */
export function annotations(index: ModelReader, e: Element, plan = planIndex(index)): Meta[] {
  const out: Meta[] = [];
  for (const m of e.members) {
    if (m.kind !== "metadata") continue;
    const x = metaOf(index, m);
    if (x && !x.about) out.push(x);
  }
  for (const m of plan.about.get(e) ?? []) {
    const x = metaOf(index, m);
    if (x) out.push(x);
  }
  return out;
}

export function planned(index: ModelReader, e: Element, plan = planIndex(index)): Planned {
  const p: Planned = { rationale: [], issue: [] };
  for (const a of annotations(index, e, plan)) {
    const get = (k: string) => a.values.find(([n]) => n === k)?.[1];
    if (a.name === "StatusInfo") {
      if (p.status === undefined) {
        const s = get("status");
        if (s !== undefined) p.status = s;
      }
    } else if (a.name === "Rationale") {
      const t = get("text");
      if (t !== undefined) p.rationale.push(t);
    } else if (a.name === "Issue") {
      const t = get("text");
      if (t !== undefined) p.issue.push(t);
    }
  }
  return p;
}

/** The status of `e` itself, else that of the nearest owner that has one. */
export function effectiveStatus(index: ModelReader, e: Element, plan = planIndex(index)): string | undefined {
  let cur: Element | undefined = e;
  for (let n = 0; cur && n < 64; n++, cur = cur.owner) {
    const s = planned(index, cur, plan).status;
    if (s !== undefined) return s;
  }
  return undefined;
}

function typeChain(index: ModelReader, e: Element): Element[] {
  const out: Element[] = [];
  const seen = new Set<Element>([e]);
  let level = [e];
  for (let depth = 0; level.length && depth < 20; depth++) {
    const next: Element[] = [];
    for (const x of level) {
      for (const n of [...x.typeNames, ...x.specializes]) {
        const def = index.resolve(n, x.owner ?? x);
        if (!def || seen.has(def)) continue;
        seen.add(def);
        out.push(def);
        next.push(def);
      }
    }
    level = next;
  }
  return out;
}

const isAttribute = (m: Element) => m.kind === "attribute" && m.name !== undefined;
const isValueFeature = (m: Element) => isAttribute(m) || (m.kind === "ref" && m.name !== undefined && m.redefines.length > 0);

function valueOf(index: ModelReader, e: Element, chain: readonly Element[], name: string): string | undefined {
  for (const d of [e, ...chain]) {
    for (const m of d.members) {
      if (!isValueFeature(m) || m.name !== name) continue;
      const v = featureValueText(textOf(index, m));
      if (v !== undefined && v !== "") return plain(v);
    }
  }
  return undefined;
}

const declares = (e: Element, chain: readonly Element[], name: string) => [e, ...chain].some((d) => d.members.some((m) => isAttribute(m) && m.name === name));

/** The attributes that `e` itself gives a value (`attribute :>> path = "x";`), in order. */
export function ownAttributeValues(index: ModelReader, e: Element): [string, string][] {
  const out: [string, string][] = [];
  for (const m of e.members) {
    if (!isValueFeature(m)) continue;
    const v = featureValueText(textOf(index, m));
    if (v !== undefined && v !== "") out.push([m.name!, plain(v)]);
  }
  return out;
}

/** The artifacts that a `dependency` from `e` names, in the order written. */
export function artifactsOf(index: ModelReader, e: Element, plan = planIndex(index)): ArtifactInfo[] {
  const out: ArtifactInfo[] = [];
  for (const t of plan.deps.get(e) ?? []) {
    const chain = typeChain(index, t);
    if (!(declares(t, chain, "path") && declares(t, chain, "role"))) continue;
    const path = valueOf(index, t, chain, "path");
    const role = valueOf(index, t, chain, "role");
    if (path === undefined || role === undefined) continue;
    const qn = t.qualifiedName ?? "";
    if (out.some((a) => a.qualifiedName === qn)) continue;
    const status = planned(index, t, plan).status;
    out.push({ qualifiedName: qn, name: t.name ?? qn, path, role, ...(status !== undefined ? { status } : {}), uri: t.uri });
  }
  return out;
}
