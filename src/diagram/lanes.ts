/**
 * The swimlane setting and what the tools say about lanes (add-action-swimlanes D223, D226, #791). No `vscode` import.
 *
 * The drawn lanes are computed in the webview (`src/webview/diagram/swimlanes.ts`); this is the part the tools need without a view: which
 * performer each action has, how many performers a flow has, the default of `style.swimlanes` for a new view and the lanes as listed in
 * answers. The Rust twin is `crates/sysml-core/src/tools/diagram_model.rs` (`performer_of`, `lane_report`); both are tested on the same models.
 */
import type { DiagramDocument } from "../shared/diagram-format.js";
import type { ModelReader } from "../shared/model/reader.js";
import { resolveDiagram, type Resolution, type ResolveOptions } from "./resolve.js";
import { performerOf, shapeOf } from "./view-model.js";

/** A new view gets lanes with 2 to 6 performers (TBR, D226). */
export const LANES_MIN = 2;
export const LANES_MAX = 6;
/** The lane of actions that nobody performs: the view's root (D223.4). */
export const ROOT_LANE = "root";

export interface LaneReport {
  /** The performer's id, or `root`. */
  performer: string;
  /** Node ids of the actions in the lane. */
  actions: string[];
}

/** The lane of each action node: the performer's id, or `root`. Only on an Action Flow view. */
export function laneOfNodes(doc: Pick<DiagramDocument, "kind" | "nodes">, res: Resolution): Map<string, string> {
  const out = new Map<string, string>();
  if (doc.kind !== "actionFlow") return out;
  for (const n of doc.nodes) {
    const el = res.get(n.id);
    if (!el || shapeOf(el, "actionFlow") !== "action") continue;
    out.set(n.id, performerOf(el)?.id ?? ROOT_LANE);
  }
  return out;
}

/** The lanes in the order of the first action of each; the root's lane, when it has actions, first (D223.4). */
export function laneReport(doc: Pick<DiagramDocument, "kind" | "nodes">, res: Resolution): LaneReport[] {
  const by = new Map<string, string[]>();
  for (const [id, lane] of laneOfNodes(doc, res)) by.set(lane, [...(by.get(lane) ?? []), id]);
  // No part performs a drawn action: no lanes are drawn (D223).
  if (![...by.keys()].some((l) => l !== ROOT_LANE)) return [];
  const lanes = [...by].map(([performer, actions]) => ({ performer, actions }));
  return [...lanes.filter((l) => l.performer === ROOT_LANE), ...lanes.filter((l) => l.performer !== ROOT_LANE)];
}

/** How many parts perform the drawn actions. */
export function performerCount(doc: Pick<DiagramDocument, "kind" | "nodes">, res: Resolution): number {
  return new Set([...laneOfNodes(doc, res).values()].filter((l) => l !== ROOT_LANE)).size;
}

/** A new Action Flow view gets `style.swimlanes: true` with 2 to 6 performers, else none (D226). */
export function withDefaultLanes(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): DiagramDocument {
  if (doc.kind !== "actionFlow") return doc;
  const n = performerCount(doc, resolveDiagram(doc, index, opts));
  return n >= LANES_MIN && n <= LANES_MAX ? { ...doc, style: { ...doc.style, swimlanes: true } } : doc;
}

/** An add that gives a flow its first performers gives it the default too (D226); a diagram with the setting, or with performers, keeps it. */
export function defaultLanesAfterAdd(before: DiagramDocument, after: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): DiagramDocument {
  if (after.kind !== "actionFlow" || before.style?.swimlanes !== undefined || performerCount(before, resolveDiagram(before, index, opts)) > 0) return after;
  return withDefaultLanes(after, index, opts);
}

/** The sentence for a flow with more performers than lanes are on for. */
export const manyPerformersNote = (performers: number): string =>
  `Swimlanes are off because the flow has ${performers} performers (more than ${LANES_MAX}, each lane adds its full width). Split the flow, or show part of it in a detail diagram (drill-down); turn lanes on anyway with sysml_diagram_view swimlanes: true.`;

/** Why lanes that are on draw none (as `noLanesReason` in the webview). */
export const noLanesNote = (doc: Pick<DiagramDocument, "nodes">): string =>
  doc.nodes.some((n) => n.parent !== undefined) && doc.nodes.filter((n) => n.parent === undefined).length > 1 ? "No lanes are drawn: actions are nested in other actions on this diagram." : "No lanes are drawn: no part performs the actions on this diagram.";

/** What the answer of a tool that made or changed a view says about lanes; undefined for a view that is not an Action Flow view. */
export function swimlanesAnswer(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): { on: boolean; performers: number; note?: string; lanes?: LaneReport[] } | undefined {
  if (doc.kind !== "actionFlow") return undefined;
  const res = resolveDiagram(doc, index, opts);
  const performers = performerCount(doc, res);
  const on = doc.style?.swimlanes === true;
  if (on) {
    const lanes = laneReport(doc, res);
    return { on, performers, lanes, ...(lanes.length ? {} : { note: noLanesNote(doc) }) };
  }
  return { on, performers, ...(performers > LANES_MAX ? { note: manyPerformersNote(performers) } : {}) };
}
