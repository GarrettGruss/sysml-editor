/**
 * What the Properties panel says about the element of a node, or of the whole diagram (drill-down, D188): what is inside it, what it is
 * connected to and which flows it has. Nothing outside the diagram is drawn; it is only listed. No `vscode` import.
 */
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { ModelReader } from "../shared/model/reader.js";
import type { Element } from "../shared/model/types.js";
import type { Inside } from "./inside.js";
import type { RelationGroup, RelationRow } from "./protocol.js";
import { endElement, relationOf, type RelationEnd } from "./relations.js";

export type { RelationGroup, RelationRow };

/** A connection or flow of the model: the features each end names, `units.radio` as [units, radio]. */
interface Link { kind: "connection" | "flow"; relation: Element; ends: Element[][] }

const cache = new WeakMap<ModelReader, { revision: number; byElement: Map<Element, Link[]> }>();

/** Statements with ends that are no connection between parts. */
const NOT_CONNECTIONS = new Set(["dependency", "allocate", "allocation"]);

function chainOf(index: ModelReader, end: RelationEnd): Element[] {
  const chain: Element[] = [];
  endElement(index, end, (e) => { chain.push(e); return true; });
  const features = chain.filter((e) => e.isUsage); // without the packages of `Pkg::part`
  return features.length ? features : chain.slice(-1);
}

/** The connections and flows by the elements their ends name. The whole model is walked once per revision, not once per selection. */
function linksOf(index: ModelReader): Map<Element, Link[]> {
  const known = cache.get(index);
  if (known?.revision === index.revision) return known.byElement;
  const byElement = new Map<Element, Link[]>();
  const visit = (e: Element): void => {
    const rel = e.kind === "flow" || e.ends.length >= 2 ? relationOf(e, index) : undefined;
    const kind = rel?.kind === "flow" ? "flow" : rel?.kind === "other" && !NOT_CONNECTIONS.has(e.kind) ? "connection" : undefined;
    if (rel && kind) {
      const scope = e.owner ?? e;
      const written: RelationEnd[] = kind === "connection" ? e.ends.map((text) => ({ scope, text })) : [rel.source, rel.target];
      const link: Link = { kind, relation: e, ends: written.map((end) => chainOf(index, end)) };
      for (const x of new Set(link.ends.flat())) {
        const at = byElement.get(x);
        if (at) at.push(link);
        else byElement.set(x, [link]);
      }
    }
    for (const m of e.members) visit(m);
  };
  for (const uri of index.uris()) if (!isLibraryUri(uri)) for (const r of index.getDocument(uri)?.model.roots ?? []) visit(r);
  cache.set(index, { revision: index.revision, byElement });
  return byElement;
}

/** `el` and the features it redefines: it takes over their connections. */
function withRedefined(index: ModelReader, el: Element): Set<Element> {
  const all = new Set([el]);
  for (const e of all) for (const text of e.redefines) { const r = index.resolve(text, e); if (r) all.add(r); }
  return all;
}

/** The features that name the part at an end, without the port (or parameter) the line is attached to; a port of the frame stands for itself. */
function partsOf(chain: Element[]): Element[] {
  const port = chain.findIndex((e) => e.direction !== undefined || e.kind.split(" ").pop() === "port");
  return port > 0 ? chain.slice(0, port) : chain.slice(0, port === 0 ? 1 : undefined);
}

const TITLES = { connection: "Connected to", flow: "Flows" } as const;

/**
 * The connection and flow groups of `el`, a group without rows left out. `onDiagram` gives the id of the node that shows an element
 * (undefined: it is not on the diagram). With `outsideOnly` (nothing selected) only the rows whose other end is not on the diagram are
 * listed, under titles that say so.
 */
export function connectionsOf(index: ModelReader, el: Element, onDiagram: (e: Element) => string | undefined, outsideOnly = false): RelationGroup[] {
  const mine = withRedefined(index, el);
  const links = new Set([...mine].flatMap((e) => linksOf(index).get(e) ?? []));
  /** An end of an inherited connection, as the owner of `el` redefines it. */
  const here = (e: Element): Element => (mine.has(e) ? e : mine.size > 1 ? el.owner?.members.find((m) => m.redefines.length && withRedefined(index, m).has(e)) ?? e : e);
  const groups: RelationGroup[] = [];
  for (const kind of ["connection", "flow"] as const) {
    const rows = new Map<string, RelationRow>();
    for (const link of links) {
      if (link.kind !== kind) continue;
      const others = link.ends.filter((c) => !c.some((e) => mine.has(e)));
      const via = link.relation.name ?? link.relation.kind;
      for (const chain of others) {
        const parts = partsOf(chain).map(here);
        // The line is drawn to the deepest part that is on the diagram.
        const shown = [...parts].reverse().find((e) => onDiagram(e) !== undefined);
        const end = shown ?? parts[parts.length - 1];
        if (!end || end.qualifiedName === undefined || isLibraryUri(end.uri) || (outsideOnly && shown)) continue;
        const id = shown && onDiagram(shown);
        const within = parts[0]!.qualifiedName;
        const name = parts.map((e) => e.name ?? e.kind).join(".");
        rows.set(`${name}\n${end.qualifiedName}\n${via}`, { name, qualifiedName: end.qualifiedName, via, outside: id === undefined, ...(id !== undefined ? { id } : within !== undefined && within !== end.qualifiedName ? { within } : {}) });
      }
    }
    if (rows.size) groups.push({ kind, title: outsideOnly ? `${TITLES[kind]}, outside this diagram` : TITLES[kind], rows: [...rows.values()] });
  }
  return groups;
}

/** The "Inside" line of a selected node of the diagram `here`: the diagram Open Inside would open, a new unsaved one, or nothing (D183). `file` names a diagram. */
export function insideLine(inside: Inside, file: (uri: string) => string, here?: string): string {
  if (inside.nothing) return "Nothing is inside";
  const candidates = inside.candidates.filter((c) => c.uri !== here);
  if (inside.candidates.length && !candidates.length) return "This diagram shows the inside";
  const first = candidates[0];
  if (!first) return "Open Inside opens a new unsaved diagram";
  if (candidates.length > 1) return `Open Inside lets you choose one of ${candidates.length} diagrams`;
  return first.viaDefinition ? `${file(first.uri)}, the diagram of its definition` : file(first.uri);
}
