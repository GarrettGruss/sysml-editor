/** Shape checks for the model intents that come from the webview (untrusted input). No `vscode`. */
import type { ModelIntent } from "./protocol.js";

const RELATE_KINDS: readonly string[] = ["specialization", "satisfy", "verify", "derivation", "allocate", "dependency", "connection", "interface", "binding", "subsetting", "flow", "succession", "transition", "include"];
const str = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Why a `connectNew`, `relate` or `reconnect` intent is malformed, or undefined. */
export function badConnectIntent(i: ModelIntent): string | undefined {
  if (i.kind === "connectNew") {
    if (!str(i.sourceId) || !str(i.paletteKind)) return "The request to add a node was malformed.";
    if (i.relation !== "succession" && i.relation !== "transition") return "The line kind must be a succession or a transition.";
    if (!num(i.x) || !num(i.y)) return "The position of the new node was malformed.";
    if (i.focus !== undefined && i.focus !== "node") return "The focus of the new node was malformed.";
  } else if (i.kind === "connectNewLifeline") {
    if (!str(i.sourceId)) return "The request to add a lifeline was malformed.";
    if (!num(i.x) || !num(i.y)) return "The position of the new lifeline was malformed.";
    if (i.after !== undefined && !(Number.isInteger(i.after) && i.after >= -1)) return "The message position was malformed.";
  } else if (i.kind === "relate") {
    if (!str(i.sourceId) || !str(i.targetId) || i.sourceId === i.targetId) return "Create Relationship needs two different selected elements.";
    if (i.relation !== undefined && !RELATE_KINDS.includes(i.relation)) return "The relationship kind is not known.";
  } else if (i.kind === "reconnect") {
    if (!str(i.id) || !str(i.nodeId)) return "The request to move a line end was malformed.";
    if (i.end !== "source" && i.end !== "target") return "The end to move must be the source or the target.";
  }
  return undefined;
}
