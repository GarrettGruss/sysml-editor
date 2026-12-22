import { normalizeEnd, endsKey } from "../shared/reference-key.js";
import { createHash } from "node:crypto";
/** Resolving diagram references to model elements and back (design D3). No `vscode` import. */
import { cachedSynthetic, syntheticMembers } from "../shared/model/behavior.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import type { DiagramDocument, ElementLocator, ElementReference } from "../shared/diagram-format.js";

/** Maps a model URI to the path stored in `sources`. May carry the URI of the diagram it serves (see `makeSourceMapper`). */
export type SourceMapper = ((uri: string) => string) & {
  diagramUri?: string;
  /** Whether a file belongs to another project than the diagram (a dependency); absent when the mapper knows no projects. */
  foreign?(uri: string): boolean;
};

/** A project (or a folder without a manifest) that files are named by: its root URI and its manifest name (else the folder name). */
export interface NamedRoot {
  uri: string;
  name: string;
}

/**
 * Maps document URIs to workspace-relative paths (when `rootUri` is given and contains the file). A file of another project than
 * that of `home` (the diagram) is named `<project>/<path in it>`, the same on every machine (#996): `projects` lists the known roots.
 */
export function makeSourceMapper(rootUri?: string, diagramUri?: string, projects: readonly NamedRoot[] = [], home = diagramUri): SourceMapper {
  const slash = (u: string) => u.replace(/\/+$/, "") + "/";
  const root = rootUri ? slash(rootUri) : undefined;
  const roots = projects.map((p) => ({ prefix: slash(p.uri), name: p.name })).sort((a, b) => b.prefix.length - a.prefix.length);
  const projectAt = (uri: string) => roots.find((p) => uri.startsWith(p.prefix));
  const mine = home !== undefined ? projectAt(home) : undefined;
  const map: SourceMapper = (uri) => {
    const other = projectAt(uri);
    const s = other && other !== mine ? `${other.name}/${uri.slice(other.prefix.length)}` : root && uri.startsWith(root) ? uri.slice(root.length) : uri.replace(/^file:\/\//, "");
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  if (diagramUri !== undefined) map.diagramUri = diagramUri;
  if (home !== undefined && roots.length) map.foreign = (uri) => { const p = projectAt(uri); return p !== undefined && p !== mine; };
  return map;
}

export interface ResolveOptions {
  /** Defaults to `makeSourceMapper()`. */
  sourceOf?: SourceMapper;
  /** URI of the `.sysmld` file being resolved; when several files declare the same qualified name, the copy nearest to it wins. */
  diagramUri?: string;
}

/** Item id (node or edge) to its element, or undefined when unresolved. */
export type Resolution = Map<string, Element | undefined>;

/** Statement kinds an agent may write by their keyword; the model calls an `allocate` statement `allocation`. */
const KIND_ALIASES: Readonly<Record<string, string>> = { allocate: "allocation" };
export const canonicalStatementKind = (kind: string): string => KIND_ALIASES[kind] ?? kind;

/** Allocation ends compare equal whether written `A::x` or `A.x`. */
function looseKey(ends: readonly string[]): string {
  return ends.map((e) => normalizeEnd(e).replace(/::/g, ".")).join("\u0000");
}

/** Number of leading directory segments a URI shares with the diagram's directory. */
function sharedDirs(uri: string, diagramUri: string): number {
  const a = uri.split("/").slice(0, -1), b = diagramUri.split("/").slice(0, -1);
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
}

/**
 * Candidates for a qualified name in precedence order (issue #349), because several files may declare the same
 * name (for example many models each with a root package `Model`):
 *   0. a file of the diagram's own project before one of a dependency, listed or not (#996): the server ranks them so too;
 *   1. a file listed in the diagram's `sources` (the diagram's own model files);
 *   2. the file in the diagram's own folder, else in the nearest ancestor folder (most shared directory segments);
 *   3. any other file, in declaration order.
 * Within a tier the nearer copy comes first; ties keep declaration order. Without `diagramUri` only tier 1 applies.
 */
export function preferSources(cands: readonly Element[], sources: readonly string[], sourceOf: SourceMapper, diagramUri?: string): Element[] {
  if (cands.length < 2) return [...cands];
  const rank = (e: Element): [number, number, number] => [
    sourceOf.foreign?.(e.uri) ? 1 : 0,
    sources.includes(sourceOf(e.uri)) ? 0 : 1,
    diagramUri !== undefined ? -sharedDirs(e.uri, diagramUri) : 0,
  ];
  return cands
    .map((e, i) => ({ e, i, r: rank(e) }))
    .sort((x, y) => x.r[0] - y.r[0] || x.r[1] - y.r[1] || x.r[2] - y.r[2] || x.i - y.i)
    .map((x) => x.e);
}

/**
 * Elements a locator can match under an owner: its members, looking through unnamed members
 * (which cannot be an owner in a locator, so their children count as owned by the nearest named one).
 */
export function ownedCandidates(owner: Element, index?: ModelReader): Element[] {
  // `start`, `done` and the successions implied by `then` are not in the parse tree (see model/behavior.ts).
  const out: Element[] = [...(index ? syntheticMembers(index, owner) : cachedSynthetic(owner))];
  const walk = (e: Element) => {
    for (const m of e.members) {
      out.push(m);
      if (m.qualifiedName === undefined) walk(m);
    }
  };
  walk(owner);
  return out;
}

/**
 * `ownedCandidates` with what a named objective of `owner` owns: the `verify` statements of a verification case are the case's,
 * whether its objective has a name or not. The twin of `owned_statements` in the Rust core.
 */
export function ownedStatements(owner: Element, index: ModelReader): Element[] {
  const named = owner.members.filter((m) => m.kind === "objective" && m.qualifiedName !== undefined);
  return [...ownedCandidates(owner, index), ...named.flatMap((m) => ownedCandidates(m, index))];
}

/** The nearest named ancestor, which is the locator owner. */
function namedOwner(e: Element): Element | undefined {
  for (let o = e.owner; o; o = o.owner) if (o.qualifiedName !== undefined) return o;
  return undefined;
}

/** An import statement's locator end: the target as written plus `::*` / `::**`. */
export function importEnd(e: Element): string | undefined {
  const i = e.importInfo;
  return i ? i.target + (i.wildcard ? (i.recursive ? "::*::**" : "::*") : i.recursive ? "::**" : "") : undefined;
}

export function resolveReference(
  ref: ElementReference,
  doc: Pick<DiagramDocument, "sources">,
  index: ModelReader,
  opts: ResolveOptions = {},
): Element | undefined {
  const sourceOf = opts.sourceOf ?? makeSourceMapper();
  if (ref.ref !== undefined) return preferSources(index.findByQualifiedName(ref.ref), doc.sources, sourceOf, opts.diagramUri ?? sourceOf.diagramUri)[0];
  const loc = ref.locator;
  if (!loc) return undefined;
  const key = endsKey(loc.ends);
  const kind = canonicalStatementKind(loc.kind);
  const loose = kind === "allocation" ? looseKey(loc.ends) : undefined;
  for (const owner of preferSources(index.findByQualifiedName(loc.owner), doc.sources, sourceOf, opts.diagramUri ?? sourceOf.diagramUri)) {
    const cands = ownedCandidates(owner, index).filter((c) => c.qualifiedName === undefined && c.kind === kind);
    // Exact ends first; the `::` / `.` loose form only when nothing matches exactly (referenceFor counts twins by exact ends).
    let matches = cands.filter((c) => endsKey(c.ends) === key || (c.kind === "import" && loc.ends.length === 1 && (importEnd(c) === loc.ends[0] || c.importInfo?.target === loc.ends[0])));
    if (!matches.length && loose !== undefined) matches = cands.filter((c) => looseKey(c.ends) === loose);
    if (matches.length) {
      if (loc.index === undefined) return matches.length === 1 ? matches[0] : undefined; // ambiguous without an index
      return matches[loc.index];
    }
  }
  return undefined;
}

/** Resolve every node and edge; unresolved items map to `undefined`. */
export function resolveDiagram(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): Resolution {
  const out: Resolution = new Map();
  for (const item of [...doc.nodes, ...doc.edges]) out.set(item.id, resolveReference(item, doc, index, opts));
  return out;
}

/** The reference for an element: `ref` when named, a locator otherwise (undefined if there is no named owner). */
export function referenceFor(element: Element, index?: ModelReader): ElementReference | undefined {
  if (element.qualifiedName !== undefined) return { ref: element.qualifiedName };
  const owner = namedOwner(element);
  if (!owner || owner.qualifiedName === undefined) return undefined;
  const key = endsKey(element.ends);
  const twins = ownedCandidates(owner, index).filter((c) => c.qualifiedName === undefined && c.kind === element.kind && endsKey(c.ends) === key);
  const locator: ElementLocator = { owner: owner.qualifiedName, kind: element.kind, ends: [...element.ends] };
  if (twins.length > 1) locator.index = twins.indexOf(element);
  return { locator };
}

/**
 * A short fingerprint of an unnamed statement: its source text and its ordinal among identical statements. A tool that is
 * given it together with a locator can tell that the locator now addresses a different statement than when it was read.
 */
export function statementFingerprint(index: ModelReader, element: Element, ordinal: number): string {
  const text = index.getDocument(element.uri)?.text.slice(element.range.start.offset, element.range.end.offset) ?? "";
  return createHash("sha1").update(`${text.replace(/\s+/g, " ").trim()}\u0000${ordinal}`).digest("hex").slice(0, 12);
}

/**
 * The refusal when a diagram would draw another element than the one chosen: a node holds only the qualified name, so a dependency
 * element whose name the diagram's own project declares too would show the project's own element. Undefined when nothing clashes.
 */
export function shadowedBy(doc: Pick<DiagramDocument, "sources">, index: ModelReader, elements: readonly Element[], opts: ResolveOptions = {}): string | undefined {
  const sourceOf = opts.sourceOf ?? makeSourceMapper();
  for (const e of elements) {
    if (e.qualifiedName === undefined || !e.uri) continue;
    const src = sourceOf(e.uri);
    const sources = doc.sources.includes(src) ? doc.sources : [...doc.sources, src];
    const first = preferSources(index.findByQualifiedName(e.qualifiedName), sources, sourceOf, opts.diagramUri ?? sourceOf.diagramUri)[0];
    if (first && first !== e && first.uri !== e.uri) {
      return `${e.qualifiedName} of ${src} was not added: this diagram's project declares ${e.qualifiedName} too (${sourceOf(first.uri)}), and a diagram finds an element by its name, so it would show that one. Rename one of the two first.`;
    }
  }
  return undefined;
}

/**
 * The names in a diagram that its own project and a file of another project listed in `sources` both declare: the diagram shows the
 * project's own element, which may not be the one that was added (diagrams made before such an add was refused, #996).
 */
export function shadowedNames(doc: DiagramDocument, index: ModelReader, sourceOf: SourceMapper): { name: string; shown: string; other: string }[] {
  if (!sourceOf.foreign) return [];
  const plain = makeSourceMapper();
  const out = new Map<string, { name: string; shown: string; other: string }>();
  for (const n of doc.nodes) {
    if (n.ref === undefined || out.has(n.ref)) continue;
    const all = index.findByQualifiedName(n.ref);
    const own = all.find((e) => !sourceOf.foreign!(e.uri));
    const other = all.find((e) => sourceOf.foreign!(e.uri) && (doc.sources.includes(sourceOf(e.uri)) || doc.sources.includes(plain(e.uri))));
    if (own && other) out.set(n.ref, { name: n.ref, shown: sourceOf(own.uri), other: sourceOf(other.uri) });
  }
  return [...out.values()];
}
