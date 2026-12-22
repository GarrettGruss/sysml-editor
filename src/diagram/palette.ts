/** The palette of element kinds valid for each diagram kind. No `vscode` import, no DOM. */
import type { DiagramKind } from "../shared/diagram-format.js";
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

/** What a quick-connect handle needs to know about its source node: the shape and, for control nodes, the element kind (`decide`, `merge`, `fork`, `join`). */
export interface HandleSource { shape: string; variant?: string }
export type HandleSide = "R" | "L" | "U" | "D";

const entry = (kind: string, label: string): PaletteItem => ({ kind, label });
const PICK = { action: entry("action", "Action"), decide: entry("decide", "Decision"), merge: entry("merge", "Merge"), fork: entry("fork", "Fork"), join: entry("join", "Join"), final: entry("done", "Final"), state: entry("state", "State") };

/**
 * The node kinds the picker offers at the end of a line leaving `source` through a handle (D150), most likely first. Ordering follows what usually
 * comes next: an action goes to an action, a decision or a fork, or ends; a decision to guarded actions, a merge or an end; a fork to actions.
 * Empty when no node can follow (a final node, an unsupported diagram kind). The side does not change the order today.
 */
export function handlePickerItems(kind: DiagramKind, source: HandleSource, _side?: HandleSide): PaletteItem[] {
  if (kind === "stateTransition") return source.shape === "state" || source.shape === "start" ? [PICK.state] : [];
  if (kind !== "actionFlow") return [];
  switch (source.shape) {
    case "start":
    case "action": return [PICK.action, PICK.decide, PICK.fork, PICK.final];
    case "decision": return source.variant === "merge" ? [PICK.action, PICK.decide, PICK.final] : [PICK.action, PICK.merge, PICK.final];
    case "fork": return source.variant === "join" ? [PICK.action, PICK.decide, PICK.final] : [PICK.action, PICK.join];
    default: return [];
  }
}
