/**
 * The change an open diagram takes from a planned update of its file (`sysml/tool` plans against the open content): the nodes
 * and lines the plan added (an element it placed) and the ones it dropped (a deleted element's). Layout and style of the
 * planned text are not taken. Free of `vscode`.
 */
import { perDiagramChange, type DiagramChange } from "../model-service/diagram-changes.js";

export { perDiagramChange };
import type { ElementReference } from "../shared/diagram-format.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { applyUpdates, removeItem, type ReferenceUpdate } from "./reconcile.js";

/** Undefined when the plan adds and drops nothing. */
export function structuralChange(cur: DiagramDocument, planned: DiagramDocument, uri: string): DiagramChange | undefined {
  const had = new Set([...cur.nodes, ...cur.edges].map((i) => i.id));
  const has = new Set([...planned.nodes, ...planned.edges].map((i) => i.id));
  const addedNodes = planned.nodes.filter((n) => !had.has(n.id));
  const addedEdges = planned.edges.filter((e) => !had.has(e.id));
  const gone = [...cur.nodes, ...cur.edges].map((i) => i.id).filter((id) => !has.has(id));
  if (!addedNodes.length && !addedEdges.length && !gone.length) return undefined;
  const removedNodes = cur.nodes.filter((n) => !has.has(n.id));
  const removedEdges = cur.edges.filter((e) => !has.has(e.id));
  return {
    target: { uri },
    label: "Model edit",
    apply(doc) {
      let d = doc;
      for (const id of gone) d = removeItem(d, id);
      const ids = new Set([...d.nodes, ...d.edges].map((i) => i.id));
      const nodes = addedNodes.filter((n) => !ids.has(n.id));
      const edges = addedEdges.filter((e) => !ids.has(e.id));
      return nodes.length || edges.length ? { ...d, nodes: [...d.nodes, ...nodes], edges: [...d.edges, ...edges] } : d;
    },
    revert(doc) {
      let d = doc;
      for (const n of addedNodes) d = removeItem(d, n.id);
      for (const e of addedEdges) d = removeItem(d, e.id);
      const ids = new Set([...d.nodes, ...d.edges].map((i) => i.id));
      const nodes = removedNodes.filter((n) => !ids.has(n.id));
      const edges = removedEdges.filter((e) => !ids.has(e.id));
      return nodes.length || edges.length ? { ...d, nodes: [...d.nodes, ...nodes], edges: [...d.edges, ...edges] } : d;
    },
  };
}

/** The reference changes a planned update made on an open diagram, as a change whose revert puts the old references back (undo). */
export function referenceChange(updates: readonly ReferenceUpdate[], uri: string): DiagramChange {
  const back = updates.map((u) => ({ itemId: u.itemId, from: u.to, to: u.from }));
  return { target: { uri }, label: "Model edit", apply: (doc) => applyUpdates(doc, updates), revert: (doc) => applyUpdates(doc, back) };
}


/**
 * What an open diagram takes from a planned update of its file: the reference changes (by item id, `$root` for the root), the
 * nodes and lines added or dropped, and both as one change for the edit's undo. Layout and style of the planned text are not taken.
 */
export function plannedFollow(cur: DiagramDocument, next: DiagramDocument, uri: string): { updates: ReferenceUpdate[]; structure?: DiagramChange; change?: DiagramChange } {
  const refOf = (i: { ref?: string; locator?: unknown }): ElementReference => (i.ref !== undefined ? { ref: i.ref } : { locator: i.locator }) as ElementReference;
  const updates: ReferenceUpdate[] = [];
  const planned = new Map([...next.nodes, ...next.edges].map((i) => [i.id, i] as const));
  for (const item of [...cur.nodes, ...cur.edges]) {
    const p = planned.get(item.id);
    if (!p) continue;
    const from = refOf(item), to = refOf(p);
    if (JSON.stringify(from) !== JSON.stringify(to)) updates.push({ itemId: item.id, from, to });
  }
  if (next.root !== cur.root) updates.push({ itemId: "$root", from: cur.root, to: next.root });
  const structure = structuralChange(cur, next, uri);
  const change = perDiagramChange([...(updates.length ? [referenceChange(updates, uri)] : []), ...(structure ? [structure] : [])], "Model edit");
  return { updates, ...(structure ? { structure } : {}), ...(change ? { change } : {}) };
}
