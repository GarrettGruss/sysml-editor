/**
 * The swimlane setting and what the tools say about lanes (add-action-swimlanes D223, D226, #791). No `vscode` import.
 *
 * Which lanes exist, their order and what is in them comes from `lane-plan.ts`, the plan the webview draws, so an answer lists the lanes as
 * they stand in the drawing. Here: how many performers a flow has, the default of `style.swimlanes`, and the lanes as listed in answers. The
 * Rust twin is `crates/sysml-core/src/tools/diagram_model.rs` (`plan_lanes`, `swimlanes_answer`); both are tested on the same models.
 *
 * `style.swimlanes` is `true` or `false` once it was decided, by the default of a new view or by a user or agent; no key means that nobody
 * decided: a file from before swimlanes, or a view that has no more than its root yet.
 */
import type { DiagramDocument } from "../shared/diagram-format.js";
import type { ModelReader } from "../shared/model/reader.js";
import { laneIdOf, laneItems, lanesSummary, noLanesReason, planLanes } from "./lane-plan.js";
import { resolveDiagram, type Resolution, type ResolveOptions } from "./resolve.js";
import { buildViewModel, type ViewModel } from "./view-model.js";

/** A new view gets lanes with 2 to 6 performers (TBR, D226). */
export const LANES_MIN = 2;
export const LANES_MAX = 6;

export interface LaneReport {
  /** The performer's id, or `root`. */
  performer: string;
  /** Node ids of the actions in the lane, in flow order. */
  actions: string[];
}

/** The lanes of a document with swimlanes on, and the lane of each node that stands in one. */
export function lanesOf(doc: DiagramDocument, res: Resolution, index: ModelReader): { lanes: LaneReport[]; laneOf: Map<string, string> } | undefined {
  if (doc.kind !== "actionFlow" || doc.style?.swimlanes !== true) return undefined;
  const vm = buildViewModel(doc, res, index), plan = planLanes(vm);
  return { lanes: lanesSummary(vm, plan)!, laneOf: plan ? laneIdOf(plan) : new Map() };
}

/** How many parts perform the actions that would stand in lanes. */
const performersIn = (vm: ViewModel): number => new Set((laneItems(vm)?.tops ?? vm.nodes).flatMap((n) => (n.performer ? [n.performer.id] : []))).size;

/**
 * The setting of a new Action Flow view (D226): on with 2 to 6 performers, off with one or more than 6. A view with fewer than two actions
 * or without a performer has nothing to decide on, so it has no key.
 */
export function withDefaultLanes(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): DiagramDocument {
  if (doc.kind !== "actionFlow") return doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, index, opts), index);
  const n = performersIn(vm);
  const { swimlanes: _, ...style } = doc.style ?? {};
  if (n > 0 && vm.nodes.filter((x) => x.shape === "action").length > 1) return { ...doc, style: { ...style, swimlanes: n >= LANES_MIN && n <= LANES_MAX } };
  if (doc.style?.swimlanes === undefined) return doc;
  const { style: _s, ...rest } = doc;
  return Object.keys(style).length ? { ...rest, style } : rest;
}

/**
 * A view that had no more than its root gets its first actions: it gets the default now (D226), in the same edit. Any other diagram keeps what
 * it has, so nobody finds lanes in a flow that had none, and a decision, on or off, stays.
 */
export function defaultLanesAfterAdd(before: DiagramDocument, after: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): DiagramDocument {
  if (after.kind !== "actionFlow" || after === before || before.style?.swimlanes !== undefined || before.nodes.length > 1) return after;
  return withDefaultLanes(after, index, opts);
}

/** The sentence for a flow with more performers than lanes are on for. */
export const manyPerformersNote = (performers: number): string =>
  `Swimlanes are off because the flow has ${performers} performers (more than ${LANES_MAX}, each lane adds its full width). Split the flow, or show part of it in a detail diagram (drill-down); turn lanes on anyway with sysml_diagram_view swimlanes: true.`;

/** What the answer of a tool that made or changed a view says about lanes; undefined for a view that is not an Action Flow view. */
export function swimlanesAnswer(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): { on: boolean; performers: number; note?: string; lanes?: LaneReport[] } | undefined {
  if (doc.kind !== "actionFlow") return undefined;
  const vm = buildViewModel(doc, resolveDiagram(doc, index, opts), index);
  const performers = performersIn(vm), lanes = lanesSummary(vm), note = noLanesReason(vm);
  if (lanes) return { on: true, performers, lanes, ...(note ? { note } : {}) };
  return { on: false, performers, ...(performers > LANES_MAX ? { note: manyPerformersNote(performers) } : {}) };
}
