/** Announcements of the selection (D195). Pure: no DOM, no `vscode`. */
import { contextName, countItems, edgeName, nodeName } from "../../diagram/spoken.js";
import { groupSentence } from "../../diagram/groups.js";
import { laneNameOf } from "../../diagram/lane-plan.js";
import type { ViewModel } from "../../diagram/view-model.js";

/** The lines that start or end at a node. */
export function lineCount(vm: ViewModel, id: string): number {
  return vm.edges.filter((e) => e.source === id || e.target === id).length;
}

const lines = (k: number): string => (k === 0 ? "no lines" : k === 1 ? "1 line" : `${k} lines`);

/** What is said when one item is reached or selected: its name, for a node its lane, "n of total" in the Tab order and, for a node, its number of lines and its layout group. */
export function itemAnnouncement(vm: ViewModel, order: readonly string[], id: string): string {
  const at = order.indexOf(id);
  const pos = at >= 0 ? `, ${at + 1} of ${order.length}` : "";
  const node = vm.nodes.find((n) => n.id === id);
  const group = node && vm.groups?.length && !vm.swimlanes ? groupSentence(vm.groups, id) : undefined;
  const lane = node && laneNameOf(vm, id);
  if (node) return `${nodeName(node)}${lane ? ` in ${lane}` : ""}${node.inherited ? ", inherited" : ""}${pos}, ${lines(lineCount(vm, id))}${group ? `, ${group}` : ""}`;
  const edge = vm.edges.find((e) => e.id === id);
  if (edge) return `${edgeName(edge, vm.nodes)}${pos}`;
  return vm.context?.id === id ? `${contextName(vm.context)}, the owner of this sequence` : "";
}

/** The announcement for a whole selection: the item itself, or what is selected in numbers. */
export function selectionAnnouncement(vm: ViewModel, order: readonly string[], ids: readonly string[]): string {
  if (ids.length === 0) return "";
  if (ids.length === 1) return itemAnnouncement(vm, order, ids[0]!);
  return `${countItems(vm, ids)} selected`;
}

/** What to say when a redraw that the user did not cause changed what is selected: an item that went away, or the one item under a new name. */
export function selectionChange(before: ViewModel, now: ViewModel, selected: readonly string[]): string {
  const left = (id: string) => now.nodes.some((n) => n.id === id) || now.edges.some((e) => e.id === id) || now.context?.id === id;
  const gone = selected.filter((id) => !left(id));
  const name = (vm: ViewModel, id: string) => { const n = vm.nodes.find((x) => x.id === id), e = vm.edges.find((x) => x.id === id); return n ? nodeName(n) : e ? edgeName(e, vm.nodes) : vm.context?.id === id ? contextName(vm.context) : ""; };
  if (gone.length === 1) return `${name(before, gone[0]!)} is no longer on the diagram`;
  if (gone.length) return `${countItems(before, gone)} are no longer on the diagram`;
  if (selected.length !== 1) return "";
  const was = name(before, selected[0]!), is = name(now, selected[0]!);
  return was === is || !was ? "" : `${was} is now ${is}`;
}
