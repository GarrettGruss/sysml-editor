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

const isTableOwner = (o: Element | undefined): boolean => !!o && o.kind === "package" && !!o.qualifiedName;

const shownCache = new WeakMap<ModelReader, { signature: string; byElement: Map<Element, ShownIn[]> }>();

/**
 * `shownIn` for the selection of a diagram, without the diagram `except` (the open one): the diagrams are resolved once per model
 * revision and diagram content, not once per selection.
 */
export function shownInOthers(index: ModelReader, element: Element, diagrams: Iterable<DiagramEntry>, except?: string): ShownIn[] {
  const entries = [...diagrams].filter((d) => d.key !== except).sort((a, b) => (a.key < b.key ? -1 : 1));
  const signature = `${index.revision}\n` + entries.map((d) => d.key + ":" + d.doc.nodes.map((n) => `${n.id}=${n.ref ?? JSON.stringify(n.locator)}`).join(",")).join("\n");
  let known = shownCache.get(index);
  if (known?.signature !== signature) {
    const byElement = new Map<Element, ShownIn[]>();
    for (const d of entries) {
      const res = resolveDiagram(d.doc, index, { sourceOf: d.sourceOf });
      const seen = new Set<Element>();
      for (const n of d.doc.nodes) {
        const e = res.get(n.id);
        if (!e || seen.has(e)) continue;
        seen.add(e);
        byElement.set(e, [...(byElement.get(e) ?? []), { kind: "diagram", key: d.key, itemId: n.id }]);
      }
    }
    known = { signature, byElement };
    shownCache.set(index, known);
  }
  const out = [...(known.byElement.get(element) ?? [])];
  if (isRequirement(element)) {
    let o = element.owner;
    while (o && !isTableOwner(o)) o = o.owner;
    if (o?.qualifiedName) out.push({ kind: "table", scope: o.qualifiedName });
  }
  return out;
}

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
