/**
 * The name and the text summary of a drawn diagram (D202): the `<title>` and `<desc>` of an exported SVG and the summary under a diagram
 * in the Markdown preview. Built from the view model alone, with the names the diagram editor says for the same items (`spoken.ts`).
 * No DOM and no `vscode`.
 */
import { lastNames } from "../../shared/model/names.js";
import { edgeName, nodeName } from "../../diagram/spoken.js";
import { laneNameOf } from "../../diagram/lane-plan.js";
import type { ViewModel } from "../../diagram/view-model.js";

/** How many elements and lines the summary lists, and how many names the one-sentence description gives. */
const LISTED = 60;
const NAMED = 10;

/** "interconnection view", "action flow view". */
const kindWords = (vm: ViewModel): string => `${vm.kind.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`)} view`;
const titleOf = (vm: ViewModel): string => vm.frame?.title || lastNames(vm.root);

/** "DispatchSystem (interconnection view)": the frame's title and kind when the diagram has them, else the root's name and the kind of diagram. */
export function diagramName(vm: ViewModel): string {
  return `${titleOf(vm)} (${vm.frame?.kind || kindWords(vm)})`;
}

const count = (n: number, one: string): string => `${n} ${one}${n === 1 ? "" : "s"}`;
export const elementCount = (vm: ViewModel): string => count(vm.nodes.length, "element");
export const lineCount = (vm: ViewModel): string => count(vm.edges.length, "line");

/** An element with the elements drawn in it (its ports included). */
export interface SummaryNode { text: string; children: SummaryNode[] }

/** The elements, nested as drawn, and the lines with their kind and ends: at most `LISTED` of each. */
export function diagramSummary(vm: ViewModel): { nodes: SummaryNode[]; lines: string[]; moreNodes: number; moreLines: number } {
  const ids = new Set(vm.nodes.map((n) => n.id));
  const inside = new Map<string | undefined, ViewModel["nodes"]>();
  for (const n of vm.nodes) {
    const owner = n.parent ?? n.attachedTo;
    const key = owner !== undefined && owner !== n.id && ids.has(owner) ? owner : undefined;
    const list = inside.get(key);
    if (list) list.push(n);
    else inside.set(key, [n]);
  }
  let left = LISTED;
  const walk = (key: string | undefined): SummaryNode[] => {
    const out: SummaryNode[] = [];
    for (const n of inside.get(key) ?? []) {
      if (left <= 0) break;
      left--;
      const lane = laneNameOf(vm, n.id);
      out.push({ text: `${nodeName(n)}${lane ? ` in ${lane}` : ""}`, children: walk(n.id) });
    }
    return out;
  };
  const nodes = walk(undefined);
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  return { nodes, lines: vm.edges.slice(0, LISTED).map((e) => edgeName(e, byId)), moreNodes: vm.nodes.length - (LISTED - left), moreLines: Math.max(0, vm.edges.length - LISTED) };
}

/** The sentences for `<desc>`: the kind, the number of elements and lines, and the outermost elements by name (those in the frame of a diagram that is one box). */
export function diagramDescription(vm: ViewModel): string {
  const kind = kindWords(vm);
  const head = `${/^[aeiou]/.test(kind) ? "An" : "A"} ${kind} of ${lastNames(vm.root)} with ${elementCount(vm)} and ${lineCount(vm)}.`;
  // A diagram that is one box with everything in it is described by what the box holds.
  let nodes = diagramSummary(vm).nodes;
  while (nodes.length === 1 && nodes[0]!.children.length) nodes = nodes[0]!.children;
  const outer = nodes.map((n) => n.text);
  const more = outer.length - NAMED;
  return outer.length ? `${head} It shows ${outer.slice(0, NAMED).join(", ")}${more > 0 ? ` and ${more} more` : ""}.` : head;
}
