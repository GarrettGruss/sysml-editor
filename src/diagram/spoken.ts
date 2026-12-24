/**
 * What the diagram says to a screen reader about an item or a finished edit (D194, D195): short text for people, the kind and the name first,
 * never an id. The page uses it for its own layout edits, the host for the model edits it acknowledges. Pure: no DOM, no `vscode`.
 */
import type { DiagramEdit, PropertyChanges } from "./protocol.js";
import type { ViewModel, VmEdge, VmNode } from "./view-model.js";

/** Kinds that have no keyword on the drawing. */
const SHAPE_WORDS: Partial<Record<VmNode["shape"], string>> = { usecase: "use case", usage: "element", definition: "element", unresolved: "missing element", start: "start node", done: "done node", fork: "fork node", decision: "decision node" };
const VARIANT_WORDS: Record<string, string> = { fork: "fork node", join: "join node", decide: "decision node", merge: "merge node", start: "start node", done: "done node" };

/** Accessible name of a node: its kind and label. */
export function nodeName(n: VmNode): string {
  const kind = n.keyword ? n.keyword.replace(/[«»]/g, "") : (n.variant !== undefined ? VARIANT_WORDS[n.variant] : undefined) ?? SHAPE_WORDS[n.shape] ?? n.shape;
  return `${kind} ${n.label}`.trim();
}

/** The box around a Sequence View's lifelines, which is the element that owns them. */
export function contextName(c: NonNullable<ViewModel["context"]>): string {
  return `${c.keyword.replace(/[«»]/g, "")} ${c.label}`.trim();
}

/** The kind and the name alone, without the type and multiplicity that the drawing shows. */
export function shortNode(n: VmNode): string {
  return n.props?.name ? `${n.props.kind} ${n.props.name}` : nodeName(n);
}

/** "<kind> <label> from <source> to <target>": what a screen reader says for a line. */
export function edgeName(e: VmEdge, nodes: readonly VmNode[] | ReadonlyMap<string, VmNode>): string {
  const find = (id: string) => (nodes instanceof Map ? nodes.get(id) : (nodes as readonly VmNode[]).find((n) => n.id === id)) as VmNode | undefined;
  const end = (id: string) => { const n = find(id); return n ? n.props?.name || n.label || nodeName(n) : "an element that is not shown"; };
  const kind = e.style === "generic" ? e.elementKind ?? "relationship" : e.style === "succession-flow" ? "succession flow" : e.style;
  const label = e.label ?? e.name;
  return `${kind}${label ? ` ${label}` : ""} from ${end(e.source)} to ${end(e.target)}`;
}

const count = (n: number, one: string): string => `${n} ${one}${n === 1 ? "" : "s"}`;

/** "3 elements", "1 line", "2 elements and 1 line". */
export function countItems(vm: ViewModel, ids: readonly string[]): string {
  const edges = new Set(vm.edges.map((e) => e.id));
  const k = ids.filter((i) => edges.has(i)).length, n = ids.length - k;
  return [...(n ? [count(n, "element")] : []), ...(k ? [count(k, "line")] : [])].join(" and ");
}

/** The one item by kind and name, or how many there are. */
export function itemsName(vm: ViewModel | undefined, ids: readonly string[]): string {
  if (!vm) return count(ids.length, "element");
  if (ids.length !== 1) return countItems(vm, ids);
  const n = vm.nodes.find((x) => x.id === ids[0]), e = vm.edges.find((x) => x.id === ids[0]);
  return n ? shortNode(n) : e ? edgeName(e, vm.nodes) : "1 element";
}

/** An edit in words: "part centre" + "moved" gives "part centre moved" and "part centre was not moved". */
export interface EditWords { done: string; refused: string }

function words(who: string, past: string, plural = false): EditWords {
  return { done: `${who} ${past}`, refused: `${who} ${plural ? "were" : "was"} not ${past}` };
}

/** What a diagram edit is called when its result is said. `selected`: the ids the user sees selected (a move also carries the boxes inside). */
export function editWords(vm: ViewModel, edit: DiagramEdit, selected: readonly string[]): EditWords {
  switch (edit.kind) {
    case "layout": {
      const ids = selected.length ? selected : edit.boxes.map((b) => b.id);
      return words(itemsName(vm, ids), edit.label === "Resize" ? "resized" : edit.label === "Align" ? "arranged" : "moved", ids.length > 1);
    }
    case "edgeLayout": {
      const ids = edit.edges.map((e) => e.id), who = itemsName(vm, ids);
      return edit.label === "Label" ? words(`${who}, label`, "changed") : edit.label === "Reset" ? words(`${who}, position`, "reset") : words(`${who}, route`, "changed");
    }
    case "remove": return words(itemsName(vm, edit.ids), "removed from the diagram", edit.ids.length > 1);
    case "autoLayout": return edit.boxes.length >= vm.nodes.length ? words("diagram", "laid out") : words(itemsName(vm, edit.boxes.map((b) => b.id)), "laid out", edit.boxes.length > 1);
    case "compartments": return words(`${itemsName(vm, [edit.id])}, content`, "changed");
    case "groups": {
      const who = itemsName(vm, selected);
      const plural = selected.length > 1;
      switch (edit.label) {
        case "Group for Layout": return words(who, "grouped in a row", plural);
        case "Add to Group": return words(who, "added to the group", plural);
        case "Remove from Group": return words(who, "removed from the group", plural);
        case "Ungroup": return words("group", "dissolved");
        case "Rename Group": return words("group", "renamed");
        case "Set Group Layout": return words("group layout", "set");
        case "Set Layout Strategy": return words("layout strategy", "set");
      }
      return words("groups", "changed", true);
    }
    case "frameText": {
      const part = edit.part === "title" ? "frame title" : edit.part === "kind" ? "frame kind" : edit.part;
      return words(part, edit.text.trim() ? "changed" : "removed");
    }
    case "style": {
      if (edit.layoutDirection !== undefined) return words("layout direction", `set to ${edit.layoutDirection}`);
      if (edit.swimlanes !== undefined) return words("swimlanes", edit.swimlanes ? "shown" : "hidden", true);
      const [who, on, plural] = edit.descriptions !== undefined ? ["descriptions", edit.descriptions, true] as const : edit.legend !== undefined ? ["legend", edit.legend, false] as const
        : edit.containment !== undefined ? ["containment lines", edit.containment, true] as const : edit.quickHandles !== undefined ? ["quick handles", edit.quickHandles, true] as const : ["context", edit.sequenceContext === true, false] as const;
      return words(who, on ? "shown" : "hidden", plural);
    }
  }
}

/** A model element by kind and name, or by its kind alone when it has no name. */
export function elementName(e: { kind: string; name?: string | undefined }): string {
  return e.name ? `${e.kind} ${e.name}` : e.kind;
}

const FIELD_WORDS: Record<keyof PropertyChanges, string> = { name: "name", shortName: "short name", type: "type", multiplicity: "multiplicity", visibility: "visibility", documentation: "description" };

/** "part centre renamed to hub", "part centre, type and multiplicity changed". */
export function propertiesDone(who: string, changes: PropertyChanges): string {
  const keys = (Object.keys(changes) as (keyof PropertyChanges)[]).filter((k) => changes[k] !== undefined && FIELD_WORDS[k] !== undefined);
  if (keys.length === 1 && typeof changes.name === "string") return `${who} renamed to ${changes.name}`;
  const names = keys.map((k) => FIELD_WORDS[k]);
  return names.length ? `${who}, ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ` : ""}${names[names.length - 1]} changed` : `${who} changed`;
}

/** Past forms of the edits that act on the chosen elements, and of those that concern the whole diagram, by undo label. */
const ON_ITEMS: Record<string, string> = {
  Hide: "hidden", Fade: "faded", Unfade: "no longer faded", Pin: "pinned", Unpin: "unpinned", "Hide All Content": "content hidden", "Reset Content": "content reset",
  "Show Valued Content": "content without a value hidden", "Node Style": "style changed", "Re-link": "linked again",
  "Group for Layout": "grouped in a row", "Add to Group": "added to the group", "Remove from Group": "removed from the group",
  Show: "shown", Collapse: "collapsed", Expand: "expanded",
};
const ON_DIAGRAM: Record<string, string> = {
  Ungroup: "group dissolved", "Rename Group": "group renamed", "Set Group Layout": "group layout set", "Set Layout Strategy": "layout strategy set",
  Paste: "elements pasted", "Show Hidden Nodes": "hidden elements shown", "Show Icons": "icons shown", "Hide Icons": "icons hidden", "Show Inherited Members": "inherited members shown",
  "Hide Inherited Members": "inherited members hidden", "Display Paths": "paths shown", "Expose Package": "package exposed", "Expose Package (recursive)": "package exposed with nested packages",
  "Stop Exposing": "package no longer exposed", "Show/Hide Parts and Ports": "parts and ports changed", "Display Related Elements": "related elements shown",
  "Add to Diagram": "element added to the diagram", "Add elements to Diagram": "elements added to the diagram",
  "Set Banner": "banner changed", "Remove Banner": "banner removed", "Set Legend": "legend changed", "Remove Legend": "legend removed", "Set Frame": "frame changed", "Remove Frame": "frame removed",
};

/** What is said when a command of the host made the diagram edit `label` on `who`. */
export function commandDone(label: string, who: string): string {
  // The filter chooses the elements by kind or state, not by the selection.
  if (label.startsWith("Filter: ")) return commandDone(label.slice(8), "matching elements");
  const past = ON_ITEMS[label];
  if (past !== undefined) return `${who}${/^(content|style) /.test(past) ? "," : ""} ${past}`;
  return ON_DIAGRAM[label] ?? `${label} done`;
}

/** Keyboard modes in place of dragging (D194). Modes that start from a menu. `browse` (moving without selecting) starts with Shift+Space. */
export type ModeKind = "browse" | "reconnectSource" | "reconnectTarget" | "nestInto" | "resize" | "bend" | "moveLabel" | "resizeLabel";

export const MODE_NAMES: Record<ModeKind, string> = {
  browse: "Moving without selecting",
  reconnectSource: "Reconnect Source",
  reconnectTarget: "Reconnect Target",
  nestInto: "Nest Into",
  resize: "Resize",
  bend: "Bend",
  moveLabel: "Move Label",
  resizeLabel: "Resize Label",
};

const LEAVE = "Escape leaves without a change.";

/** What a mode says on the canvas and in the live region when it starts: its name, the keys that work and how to leave. */
export function modeHint(kind: ModeKind): string {
  const name = MODE_NAMES[kind];
  switch (kind) {
    case "browse": return `${name}. Tab, Shift+Tab, Home and End move. Shift+Space adds or removes the item. Shift+F10 opens its menu. Escape leaves and keeps the selection.`;
    case "reconnectSource": case "reconnectTarget": return `${name}. Tab and Shift+Tab choose the element. Enter applies. ${LEAVE}`;
    case "nestInto": return `${name}. Tab and Shift+Tab choose the container, or one level up to move it out. Enter applies. ${LEAVE}`;
    case "resize": return `${name}. Arrow keys move the right and bottom edges, Shift for 4 steps. Enter applies. ${LEAVE}`;
    case "bend": return `${name}. Tab and Shift+Tab choose a segment. Arrow keys move it across its direction, Shift for 4 steps. Enter applies. ${LEAVE}`;
    case "moveLabel": return `${name}. Arrow keys move the label, Shift for 4 steps. Enter applies. ${LEAVE}`;
    case "resizeLabel": return `${name}. Arrow keys change the width and height, Shift for 4 steps. Enter applies. ${LEAVE}`;
  }
}

/** "8 right, 16 down" for an offset, or "no change". */
export function describeOffset(dx: number, dy: number): string {
  const parts = [dx ? `${Math.abs(dx)} ${dx > 0 ? "right" : "left"}` : "", dy ? `${Math.abs(dy)} ${dy > 0 ? "down" : "up"}` : ""].filter(Boolean);
  return parts.length ? parts.join(", ") : "no change";
}

/** What Shift+Space says after it adds or removes an item. */
export function toggleAnnouncement(name: string, added: boolean, count: number): string {
  return `${added ? "Added" : "Removed"} ${name}, ${count} selected`;
}

/** The other texts the keyboard modes, Shift+Space and Enter with a tool say or show (D193, D194). */
export const keySays = {
  browseEnded: "Moving without selecting ended, selection kept",
  chooseAnother: "Choose another element with Tab, then press Enter.",
  chooseSource: "Choose the source with Tab, then press Enter. Escape cancels.",
  addTool: (tool: string): string => `${tool} tool. Tab chooses the element to put it in; with nothing selected it goes on the diagram. Enter places it. Escape cancels.`,
  connectTool: (tool: string): string => `${tool} tool. Tab and Shift+Tab choose the source. Enter starts the line. Escape cancels.`,
  toolOff: (tool: string): string => `${tool} tool cancelled`,
  lineOff: "The line is cancelled.",
  naming: (kind: string, owner?: string): string => `New ${kind} ${owner ? `in ${owner}` : "on the diagram"}. Type its name. Enter adds it. Escape cancels.`,
  notAdded: "Nothing was added",
  browseEnter: "Enter does nothing while moving without selecting. Press Escape first.",
  columnHeight: "The height follows the messages; only the width can change.",
  limit: (size: string): string => `${size}, it cannot go further`,
  portHolds: "A port cannot contain anything.",
  connectHint: "Connecting. Tab and Shift+Tab choose the target. Enter connects. Escape cancels.",
  connecting: (from: string): string => `Connecting from ${from}. Tab and Shift+Tab choose the target, Enter connects, Escape cancels.`,
  notAvailable: (mode: string): string => `${mode} is not available for this item.`,
  changed: "The diagram changed, so the mode ended without a change",
  left: (mode: string): string => `${mode} left without a change`,
  nothingToChoose: "There is nothing to choose.",
  outOf: (parent: string): string => `Out of ${parent}, one level up, Enter moves it out`,
  container: (name: string, problem?: string): string => `${name}${problem ? `: ${problem}` : ", Enter nests it here"}`,
  reconnectTo: (name: string, invalid?: string): string => `${name}${invalid ? `: ${invalid}` : ", Enter reconnects the line here"}`,
  cannotContain: (container: string, node: string): string => `${container} cannot contain ${node}`,
  segment: (i: number, n: number, horizontal: boolean, lead = ""): string => `${lead ? lead + " " : ""}Segment ${i + 1} of ${n}, ${horizontal ? "horizontal, moves up and down" : "vertical, moves left and right"}`,
  size: (w: number, h: number): string => `Width ${Math.round(w)}, height ${Math.round(h)}`,
  noChange: "No change",
  segmentAxis: (horizontal: boolean): string => (horizontal ? "This segment moves up and down." : "This segment moves left and right."),
  segmentHeld: "The end of the line holds this segment at its snap point. Tab chooses another segment; Add Bend in the menu makes one.",
  noBend: "There is no room for a bend on that line.",
  segmentStuck: "That segment cannot move there.",
  moved: (kind: "bend" | "moveLabel", offset: string): string => `${kind === "bend" ? "Segment" : "Label"} moved ${offset}`,
  chooseElement: "Choose an element with Tab first.",
  badEnd: "That element cannot be the end of the line.",
  chooseContainer: "Choose a container with Tab first.",
  segmentRefused: "That segment cannot move there; move it back or press Escape.",
  labelRefused: "The label cannot be there.",
};
