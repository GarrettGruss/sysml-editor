/**
 * The change an open diagram takes from a planned update of its file (`sysml/tool` plans against the open content): the nodes
 * and lines the plan added (an element it placed) and the ones it dropped (a deleted element's). Layout and style of the
 * planned text are not taken. Free of `vscode`.
 */
import type { DiagramChange } from "../model-service/diagram-changes.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { removeItem } from "./reconcile.js";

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
