import { createHash } from "node:crypto";
/** Resolving diagram references to model elements and back (design D3). No `vscode` import. */
import { cachedSynthetic, syntheticMembers, type Element, type ModelReader } from "../model/index.js";
import type { DiagramDocument, ElementLocator, ElementReference } from "./format.js";

/** Maps a model URI to the path stored in `sources`. May carry the URI of the diagram it serves (see `makeSourceMapper`). */
export type SourceMapper = ((uri: string) => string) & { diagramUri?: string };

/** Maps document URIs to workspace-relative paths (when `rootUri` is given and contains the file). */
export function makeSourceMapper(rootUri?: string, diagramUri?: string): SourceMapper {
  const root = rootUri ? rootUri.replace(/\/+$/, "") + "/" : undefined;
  const map: SourceMapper = (uri) => {
    const s = root && uri.startsWith(root) ? uri.slice(root.length) : uri.replace(/^file:\/\//, "");
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };
  if (diagramUri !== undefined) map.diagramUri = diagramUri;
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

export function normalizeEnd(s: string): string {
  return s.replace(/\s+/g, "");
}

function endsKey(ends: readonly string[]): string {
  return ends.map(normalizeEnd).join("\u0000");
}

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
 *   1. a file listed in the diagram's `sources` (the diagram's own model files);
 *   2. the file in the diagram's own folder, else in the nearest ancestor folder (most shared directory segments);
 *   3. any other file, in declaration order.
 * Within a tier the nearer copy comes first; ties keep declaration order. Without `diagramUri` only tier 1 applies.
 */
export function preferSources(cands: readonly Element[], sources: readonly string[], sourceOf: SourceMapper, diagramUri?: string): Element[] {
  if (cands.length < 2) return [...cands];
  const rank = (e: Element): [number, number] => [
    sources.includes(sourceOf(e.uri)) ? 0 : 1,
    diagramUri !== undefined ? -sharedDirs(e.uri, diagramUri) : 0,
  ];
  return cands
    .map((e, i) => ({ e, i, r: rank(e) }))
    .sort((x, y) => x.r[0] - y.r[0] || x.r[1] - y.r[1] || x.i - y.i)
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

/** Stable text key for a reference, for equality checks. */
export function referenceKey(r: ElementReference): string {
  if (r.ref !== undefined) return "ref:" + r.ref;
  const l = r.locator!;
  return `loc:${l.owner}\u0000${l.kind}\u0000${endsKey(l.ends)}\u0000${l.index ?? 0}`;
}

/**
 * A short fingerprint of an unnamed statement: its source text and its ordinal among identical statements. A tool that is
 * given it together with a locator can tell that the locator now addresses a different statement than when it was read.
 */
export function statementFingerprint(index: ModelReader, element: Element, ordinal: number): string {
  const text = index.getDocument(element.uri)?.text.slice(element.range.start.offset, element.range.end.offset) ?? "";
  return createHash("sha1").update(`${text.replace(/\s+/g, " ").trim()}\u0000${ordinal}`).digest("hex").slice(0, 12);
}
