/**
 * What the Properties panel says about the element of a node, or of the whole diagram (drill-down, D188): what is inside it, what it is
 * connected to and which flows it has, taken from `relatedElements`. Nothing outside the diagram is drawn; it is only listed.
 * No `vscode` import.
 */
import type { ModelReader } from "../shared/model/reader.js";
import type { Element } from "../shared/model/types.js";
import type { Inside } from "./inside.js";
import { relatedElements, type RelatedItem } from "./related.js";
import type { RelationGroup, RelationRow } from "./protocol.js";

export type { RelationGroup, RelationRow };

const cache = new WeakMap<ModelReader, { revision: number; byElement: Map<Element, RelatedItem[]> }>();

/** `relatedElements` walks the whole model: once per element and model revision. */
function related(index: ModelReader, el: Element): RelatedItem[] {
  let c = cache.get(index);
  if (!c || c.revision !== index.revision) cache.set(index, (c = { revision: index.revision, byElement: new Map() }));
  let items = c.byElement.get(el);
  if (!items) c.byElement.set(el, (items = relatedElements(index, el)));
  return items;
}

const TITLES = { connection: "Connected to", flow: "Flows" } as const;

/**
 * The connection and flow groups of `el`, a group without rows left out. `onDiagram` gives the id of the node that shows an element
 * (undefined: it is not on the diagram). With `outsideOnly` (nothing selected) only the rows whose other end is not on the diagram are
 * listed, under titles that say so.
 */
export function connectionsOf(index: ModelReader, el: Element, onDiagram: (e: Element) => string | undefined, outsideOnly = false): RelationGroup[] {
  const groups: RelationGroup[] = [];
  for (const kind of ["connection", "flow"] as const) {
    const rows: RelationRow[] = [];
    for (const it of related(index, el)) {
      if (it.kind !== kind || it.element.qualifiedName === undefined) continue;
      const id = onDiagram(it.element);
      if (outsideOnly && id !== undefined) continue;
      const via = it.relation?.name ?? it.relation?.kind;
      rows.push({ name: it.element.name ?? it.element.qualifiedName, qualifiedName: it.element.qualifiedName, ...(via ? { via } : {}), outside: id === undefined, ...(id !== undefined ? { id } : {}) });
    }
    if (rows.length) groups.push({ kind, title: outsideOnly ? `${TITLES[kind]}, outside this diagram` : TITLES[kind], rows });
  }
  return groups;
}

/** The "Inside" line of a selected node: the diagram Open Inside would open, a new unsaved one, or nothing (D183). `file` names a diagram. */
export function insideLine(inside: Inside, file: (uri: string) => string): string {
  if (inside.nothing) return "Nothing is inside";
  const first = inside.candidates[0];
  if (!first) return "Open Inside opens a new unsaved diagram";
  if (inside.candidates.length > 1) return `Open Inside lets you choose one of ${inside.candidates.length} diagrams`;
  return first.viaDefinition ? `${file(first.uri)}, the diagram of its definition` : file(first.uri);
}
