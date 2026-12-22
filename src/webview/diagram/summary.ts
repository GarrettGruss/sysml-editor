/**
 * The name and the description of a drawn diagram (D202): the `<title>` and `<desc>` of an exported SVG and the name of a diagram in the
 * Markdown preview (its text summary is the outline, `src/diagram/outline.ts`). Built from the view model alone, with the names the diagram editor says for the same items (`spoken.ts`).
 * No DOM and no `vscode`.
 */
import { lastNames } from "../../shared/model/names.js";
import { nodeName } from "../../diagram/spoken.js";
import { laneNameOf } from "../../diagram/lane-plan.js";
import type { ViewModel } from "../../diagram/view-model.js";

/** How many names the description gives. */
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

/** The sentences for `<desc>`: the kind, the number of elements and lines, and the outermost elements by name (those in the frame of a diagram that is one box). */
export function diagramDescription(vm: ViewModel): string {
  const kind = kindWords(vm);
  const head = `${/^[aeiou]/.test(kind) ? "An" : "A"} ${kind} of ${lastNames(vm.root)} with ${elementCount(vm)} and ${lineCount(vm)}.`;
  // A diagram that is one box with everything in it is described by what the box holds.
  const ids = new Set(vm.nodes.map((n) => n.id)), inside = (id: string | undefined) => vm.nodes.filter((n) => {
    const owner = n.parent ?? n.attachedTo;
    return (owner !== undefined && owner !== n.id && ids.has(owner) ? owner : undefined) === id;
  });
  let nodes = inside(undefined);
  for (let next; nodes.length === 1 && (next = inside(nodes[0]!.id)).length;) nodes = next;
  const outer = nodes.map((n) => { const lane = laneNameOf(vm, n.id); return `${nodeName(n)}${lane ? ` in ${lane}` : ""}`; });
  const more = outer.length - NAMED;
  return outer.length ? `${head} It shows ${outer.slice(0, NAMED).join(", ")}${more > 0 ? ` and ${more} more` : ""}.` : head;
}
