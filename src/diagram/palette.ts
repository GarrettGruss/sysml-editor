/** The palette of element kinds valid for each diagram kind. No `vscode` import, no DOM. */
import type { DiagramKind } from "./format.js";
import { ALL_KINDS, USAGE_KINDS } from "../model-service/kinds.js";

export interface PaletteItem {
  /** A declaration kind (`part`, `part def`, ...) or `connection`. */
  kind: string;
  label: string;
}

const item = (kind: string, label?: string): PaletteItem => ({ kind, label: label ?? kind.charAt(0).toUpperCase() + kind.slice(1) });

// Every palette kind comes from the one list of kinds the model service accepts (`ALL_KINDS`).
// Ports can be given a direction when they are created (D113): the palette kinds `in port`, `out port` and `inout port` create a `port` with that direction.
const DIRECTED_PORTS: PaletteItem[] = [item("in port", "In Port"), item("out port", "Out Port"), item("inout port", "Inout Port")];
const GENERAL: PaletteItem[] = ALL_KINDS.filter((k) => k !== "package" && !k.startsWith("requirement") && !k.startsWith("verification") && !k.startsWith("state")).flatMap((k) => (k === "port" ? [item(k), ...DIRECTED_PORTS] : [item(k)])).concat([item("actor", "Actor"), item("include", "Include"), item("timeslice", "Timeslice"), item("snapshot", "Snapshot"), item("specialization", "Specialization"), item("dependency", "Dependency")]);
const INTERCONNECTION: PaletteItem[] = [...USAGE_KINDS.filter((k) => k === "part" || k === "port" || k === "attribute").flatMap((k) => (k === "port" ? [item(k), ...DIRECTED_PORTS] : [item(k)])), item("connection", "Connection")];
// The relationship tools go through the same model operations as the requirements editor (click the source, then the target).
const REQUIREMENTS: PaletteItem[] = [
  ...ALL_KINDS.filter((k) => k.startsWith("requirement")).map((k) => item(k)),
  item("require constraint", "Require constraint"),
  item("assume constraint", "Assume constraint"),
  item("frame concern", "Frame concern"),
  item("satisfy", "Satisfy"),
  item("verify", "Verify"),
  item("derivation", "Derivation"),
];

// Behaviour views (design D20): the nodes of the view and the tool that draws its edge. The edge tools are click-source-then-target tools.
const ACTION_FLOW: PaletteItem[] = [item("action", "Action"), item("start", "Start"), item("done", "Done"), item("fork", "Fork"), item("join", "Join"), item("decide", "Decide"), item("merge", "Merge"), item("succession", "Succession"), item("flow", "Flow")];
const STATE_TRANSITION: PaletteItem[] = [item("state", "State"), item("start", "Start"), item("done", "Done"), item("transition", "Transition")];
const SEQUENCE: PaletteItem[] = [item("message", "Message")];

/** Palette kinds that are relationship tools (click the source, then the target) rather than elements to create. */
export const CONNECT_TOOLS: ReadonlySet<string> = new Set(["connection", "specialization", "dependency", "satisfy", "verify", "derivation", "succession", "transition", "message", "flow", "include"]);

export function paletteFor(kind: DiagramKind): PaletteItem[] {
  switch (kind) {
    case "general": return GENERAL;
    case "interconnection": return INTERCONNECTION;
    case "actionFlow": return ACTION_FLOW;
    case "stateTransition": return STATE_TRANSITION;
    case "sequence": return SEQUENCE;
    default: return REQUIREMENTS;
  }
}

/** The node kinds the quick bar offers at the end of a line released over empty canvas, for the diagram kind and the line drawn; none when no node can end that line. */
export function quickBarItems(kind: DiagramKind, relation: string | undefined): PaletteItem[] {
  if (kind === "actionFlow" && relation === "succession") return ACTION_FLOW.filter((i) => !CONNECT_TOOLS.has(i.kind) && i.kind !== "start" && i.kind !== "done");
  if (kind === "stateTransition" && relation === "transition") return STATE_TRANSITION.filter((i) => !CONNECT_TOOLS.has(i.kind) && i.kind !== "start" && i.kind !== "done");
  return [];
}
