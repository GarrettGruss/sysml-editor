/**
 * The change an open diagram takes from a planned update of its file (`sysml/tool` plans against the open content): the nodes
 * and lines the plan added (an element it placed) and the ones it dropped (a deleted element's). Layout and style of the
 * planned text are not taken. Free of `vscode`.
 */
import { perDiagramChange, type DiagramChange } from "../model-service/diagram-changes.js";

export { perDiagramChange };
import type { ElementReference } from "../shared/diagram-format.js";
import { parseDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { withGroupMembers } from "../shared/diagram-groups.js";
import { applyUpdates, removeItem, type ReferenceUpdate } from "./reconcile.js";

const refOf = (i: { ref?: string; locator?: unknown }): ElementReference => (i.ref !== undefined ? { ref: i.ref } : { locator: i.locator }) as ElementReference;
const refKey = (i: { ref?: string; locator?: unknown }): string => JSON.stringify(refOf(i));

/**
 * Undefined when the plan adds and drops nothing. `base` is the diagram the plan was computed from: what the open diagram holds
 * beyond it (nodes the user added and has not saved) is the user's and is never dropped, and what the user removed is not added again.
 */
export function structuralChange(cur: DiagramDocument, planned: DiagramDocument, uri: string, base: DiagramDocument = cur): DiagramChange | undefined {
  const baseRef = new Map([...base.nodes, ...base.edges].map((i) => [i.id, refKey(i)] as const));
  const have = new Set([...cur.nodes, ...cur.edges].map((i) => i.id));
  const had = new Set([...baseRef.keys(), ...have]);
  const has = new Set([...planned.nodes, ...planned.edges].map((i) => i.id));
  const addedNodes = planned.nodes.filter((n) => !had.has(n.id));
  const addedEdges = planned.edges.filter((e) => !had.has(e.id));
  // The same id can name another element in the open diagram: only the item the plan saw is dropped.
  const gone = [...cur.nodes, ...cur.edges].filter((i) => !has.has(i.id) && baseRef.get(i.id) === refKey(i)).map((i) => i.id);
  if (!addedNodes.length && !addedEdges.length && !gone.length) return undefined;
  // Dropping a node takes its children and lines with it; undo puts all of them back.
  const left = gone.reduce((d, id) => removeItem(d, id), cur);
  const kept = new Set([...left.nodes, ...left.edges].map((i) => i.id));
  const removedNodes = cur.nodes.filter((n) => !kept.has(n.id));
  const removedEdges = cur.edges.filter((e) => !kept.has(e.id));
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
      return nodes.length || edges.length ? withGroupMembers({ ...d, nodes: [...d.nodes, ...nodes], edges: [...d.edges, ...edges] }, cur.groups, new Set(nodes.map((n) => n.id))) : d;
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
 * `base` is the diagram the plan was computed from (the file, when the open diagram has unsaved changes the planner did not see).
 */
export function plannedFollow(cur: DiagramDocument, next: DiagramDocument, uri: string, base: DiagramDocument = cur): { updates: ReferenceUpdate[]; structure?: DiagramChange; change?: DiagramChange } {
  const baseRef = new Map([...base.nodes, ...base.edges].map((i) => [i.id, refKey(i)] as const));
  const updates: ReferenceUpdate[] = [];
  // References the open diagram already took by itself (its own rename follow runs when the index changes, possibly before the
  // plan arrives here): nothing to apply, but part of this edit, so its undo must put them back.
  const already: ReferenceUpdate[] = [];
  const planned = new Map([...next.nodes, ...next.edges].map((i) => [i.id, i] as const));
  for (const item of [...cur.nodes, ...cur.edges]) {
    const p = planned.get(item.id);
    if (!p) continue;
    const from = refOf(item), to = refOf(p);
    if (baseRef.get(item.id) === refKey(item)) {
      if (JSON.stringify(from) !== JSON.stringify(to)) updates.push({ itemId: item.id, from, to });
    } else if (baseRef.has(item.id) && refKey(item) === refKey(p)) {
      already.push({ itemId: item.id, from: JSON.parse(baseRef.get(item.id)!) as ElementReference, to });
    }
  }
  if (next.root !== cur.root && base.root === cur.root) updates.push({ itemId: "$root", from: cur.root, to: next.root });
  else if (next.root === cur.root && base.root !== cur.root) already.push({ itemId: "$root", from: base.root, to: cur.root });
  const structure = structuralChange(cur, next, uri, base);
  const change = perDiagramChange([...(updates.length || already.length ? [referenceChange([...updates, ...already], uri)] : []), ...(structure ? [structure] : [])], "Model edit");
  return { updates, ...(structure ? { structure } : {}), ...(change ? { change } : {}) };
}

/** The diagram a plan was computed from; the open one when its text is not known or not a diagram. */
export function baseOf(cur: DiagramDocument, baseText: string | undefined): DiagramDocument {
  const r = baseText === undefined ? undefined : parseDiagram(baseText.replace(/^\uFEFF/, ""));
  return r?.ok ? r.doc : cur;
}
