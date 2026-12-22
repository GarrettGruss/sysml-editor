/** Accessible names and announcements of the items of a diagram (D194, D195). Pure: no DOM, no `vscode`. */
import type { DiagramEdit } from "../../diagram/protocol.js";
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import { nodeName } from "./svg.js";

const shortName = (n: VmNode | undefined, fallback: string): string => n?.props?.name ?? n?.label ?? fallback;

/** "<kind> <label> from <source> to <target>": what a screen reader says for a line. */
export function edgeName(e: VmEdge, nodes: readonly VmNode[] | ReadonlyMap<string, VmNode>): string {
  const find = (id: string) => (nodes instanceof Map ? nodes.get(id) : (nodes as readonly VmNode[]).find((n) => n.id === id));
  const kind = e.style === "generic" ? e.elementKind ?? "relationship" : e.style;
  const from = shortName(find(e.source), e.source);
  const to = shortName(find(e.target), e.target);
  return `${kind}${e.label ? ` ${e.label}` : ""} from ${from} to ${to}`;
}

/** The lines that start or end at a node. */
export function lineCount(vm: ViewModel, id: string): number {
  return vm.edges.filter((e) => e.source === id || e.target === id).length;
}

const lines = (k: number): string => (k === 0 ? "no lines" : k === 1 ? "1 line" : `${k} lines`);

/** What is said when one item is reached or selected: its name, "n of total" in the Tab order and, for a node, its number of lines. */
export function itemAnnouncement(vm: ViewModel, order: readonly string[], id: string): string {
  const at = order.indexOf(id);
  const pos = at >= 0 ? `, ${at + 1} of ${order.length}` : "";
  const node = vm.nodes.find((n) => n.id === id);
  if (node) return `${nodeName(node)}${pos}, ${lines(lineCount(vm, id))}`;
  const edge = vm.edges.find((e) => e.id === id);
  return edge ? `${edgeName(edge, vm.nodes)}${pos}` : "";
}

/** The announcement for a whole selection: the item itself, or the count. */
export function selectionAnnouncement(vm: ViewModel, order: readonly string[], ids: readonly string[]): string {
  if (ids.length === 0) return "";
  if (ids.length === 1) return itemAnnouncement(vm, order, ids[0]!);
  return `${ids.length} selected`;
}

/** What a layout edit is called when it is announced: "Move done", "Move was not applied" (D195). */
export function editName(edit: DiagramEdit): string {
  switch (edit.kind) {
    case "layout": case "edgeLayout": return edit.label;
    case "remove": return "Remove from diagram";
    case "autoLayout": return "Layout";
    case "compartments": case "style": return "Style";
    case "frameText": return "Frame text";
  }
}
