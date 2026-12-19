/** Where an element is shown (SR-REL-02): the diagrams and tables that show it. `vscode`-free. */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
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

/** The diagrams (in key order) with a node that shows `element`, then the requirements table that lists it. */
export function shownIn(index: ModelReader, element: Element, diagrams: Iterable<DiagramEntry>): ShownIn[] {
  const out: ShownIn[] = [];
  for (const d of [...diagrams].sort((a, b) => (a.key < b.key ? -1 : 1))) {
    const res = resolveDiagram(d.doc, index, { sourceOf: d.sourceOf });
    const hit = d.doc.nodes.find((n) => res.get(n.id) === element);
    if (hit) out.push({ kind: "diagram", key: d.key, itemId: hit.id });
  }
  if (isRequirement(element)) {
    let o = element.owner;
    while (o && !(o.kind === "package" && o.qualifiedName)) o = o.owner;
    if (o?.qualifiedName) out.push({ kind: "table", scope: o.qualifiedName });
  }
  return out;
}
