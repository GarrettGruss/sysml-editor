/** Where an element is shown (SR-REL-02): the diagrams and tables that show it. `vscode`-free. */
import type { Element } from "../shared/model/types.js";
import { elementFor, readerFor, type ModelReader } from "../shared/model/reader.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { resolveDiagram, type SourceMapper } from "./resolve.js";

export type ShownIn =
  | { kind: "diagram"; key: string; itemId: string }
  /** The requirements table (matrix) of the package that owns the requirement. */
  | { kind: "table"; scope: string };

export interface DiagramEntry {
  key: string;
  doc: DiagramDocument;
  sourceOf: SourceMapper;
}

const isRequirement = (e: Element) => e.kind === "requirement" || e.kind === "requirement def";

/** The requirements table that lists `element`: the one of the package it lies in. */
function tableOf(element: Element): ShownIn[] {
  if (!isRequirement(element)) return [];
  let o = element.owner;
  while (o && !(o.kind === "package" && o.qualifiedName)) o = o.owner;
  return o?.qualifiedName ? [{ kind: "table", scope: o.qualifiedName }] : [];
}

/** The first node of a diagram that shows each element. */
function itemsOf(d: DiagramEntry, index: ModelReader): Map<Element, string> {
  const res = resolveDiagram(d.doc, readerFor(index, d.key), { sourceOf: d.sourceOf });
  const items = new Map<Element, string>();
  for (const n of d.doc.nodes) {
    const e = res.get(n.id);
    if (e && !items.has(e)) items.set(e, n.id);
  }
  return items;
}

const shownCache = new WeakMap<ModelReader, { revision: number; byDiagram: Map<string, { signature: string; items: Map<Element, string> }> }>();

/**
 * `shownIn` for a selection, without the diagram `except` (the open one). Each diagram is resolved once per model revision and content,
 * not once per selection, and an edit of one diagram resolves only that one again. The panels of all open diagrams and the Properties
 * view share the result. With several projects `index` is the reader of all of them: each diagram is resolved in its own project.
 */
export function shownInOthers(index: ModelReader, element: Element, diagrams: Iterable<DiagramEntry>, except?: string): ShownIn[] {
  let known = shownCache.get(index);
  if (known?.revision !== index.revision) shownCache.set(index, (known = { revision: index.revision, byDiagram: new Map() }));
  const out: ShownIn[] = [];
  for (const d of [...diagrams].sort((a, b) => (a.key < b.key ? -1 : 1))) {
    if (d.key === except) continue;
    const signature = `${d.doc.sources?.join("|") ?? ""}\n${d.doc.nodes.map((n) => `${n.id}=${n.ref ?? JSON.stringify(n.locator)}`).join("\n")}`;
    let own = known.byDiagram.get(d.key);
    if (own?.signature !== signature) known.byDiagram.set(d.key, (own = { signature, items: itemsOf(d, index) }));
    const el = elementFor(index, d.key, element);
    const itemId = el && own.items.get(el);
    if (itemId !== undefined) out.push({ kind: "diagram", key: d.key, itemId });
  }
  return [...out, ...tableOf(element)];
}

/** The diagrams (in key order) with a node that shows `element`, then the requirements table that lists it. */
export function shownIn(index: ModelReader, element: Element, diagrams: Iterable<DiagramEntry>): ShownIn[] {
  return shownInOthers(index, element, diagrams);
}
