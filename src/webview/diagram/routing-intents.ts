/**
 * The auto router's goals as an ordered, named list (issue 682). Each intent has an id, a priority (1 is the most important),
 * a measure (0 when met; for graded goals the shortfall, in px for the end setback) and an applicability test. The router
 * compares routes by the measures in priority order, and the final route reports the intents it fails. No DOM, no `vscode`.
 */
import type { Box, Pt } from "./geometry.js";

/** The least a line runs straight out of a node before it bends: it clears an arrowhead and a composition diamond (maintainer, issue 682). */
export const SETBACK = 16;
/** Nodes nearer than this (the gap between their boxes) are too close to ask for the setback at both ends: 2 x SETBACK (TBR). */
export const CLOSE_GAP = 2 * SETBACK;

export type IntentId = "no-collision" | "no-frame-hugging" | "no-overlap" | "few-crossings" | "stay-on-canvas" | "no-straying" | "end-setback" | "few-bends" | "centred-ends" | "short";

/** What an intent measures a route against; the router builds it once per line. */
export interface IntentContext {
  a: Box;
  b: Box;
  collisions(r: Pt[], cap?: number): number;
  hugs(r: Pt[]): number;
  overlap(r: Pt[]): number;
  /** Crossings with the other lines; only given for lines the router is asked to keep from crossing (lines across layout groups, D214). */
  crossings?(r: Pt[]): number;
  onMargin(r: Pt[]): number;
  strays(r: Pt[]): number;
  offCentre(r: Pt[]): number;
  length(r: Pt[]): number;
}

export interface RouteIntent {
  id: IntentId;
  /** 1 is the most important; routes are compared in this order. */
  priority: number;
  description: string;
  /** Not met is reported as a warning (the last three are preferences between routes that all meet the others). */
  reportable: boolean;
  /** An intent that does not apply to this pair of boxes measures 0. */
  applies(ctx: IntentContext): boolean;
  /** 0 when met; else the shortfall (px for the setback, a count for the others). `cap` lets a counting measure stop early. */
  measure(r: Pt[], ctx: IntentContext, cap?: number): number;
}

/** The gap between two boxes (0 when they touch or overlap). */
export function boxGap(a: Box, b: Box): number {
  return Math.hypot(Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w), Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h));
}

/** Px by which the first and last runs of the route fall short of the setback, summed. A route with no bend is one run: it must clear the setback once at each end only when long enough to. */
export function setbackShortfall(r: readonly Pt[]): number {
  if (r.length < 2) return 0;
  const run = (p: Pt, q: Pt) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
  const first = run(r[0]!, r[1]!), last = run(r[r.length - 2]!, r[r.length - 1]!);
  if (r.length === 2) return Math.max(0, SETBACK - first);
  return Math.round(Math.max(0, SETBACK - first) + Math.max(0, SETBACK - last));
}

const always = () => true;

/** The intents in priority order. */
export const ROUTE_INTENTS: readonly RouteIntent[] = [
  { id: "no-collision", priority: 1, description: "The line does not run through a node it does not end at.", reportable: true, applies: always, measure: (r, c, cap) => c.collisions(r, cap) },
  { id: "no-frame-hugging", priority: 2, description: "The line does not run along the border of a frame it crosses.", reportable: true, applies: always, measure: (r, c) => c.hugs(r) },
  { id: "no-overlap", priority: 3, description: "The line does not run on top of another line.", reportable: true, applies: always, measure: (r, c) => c.overlap(r) },
  { id: "few-crossings", priority: 4, description: "The line crosses as few other lines as it can (asked for lines between layout groups).", reportable: false, applies: (c) => c.crossings !== undefined, measure: (r, c) => c.crossings!(r) },
  { id: "stay-on-canvas", priority: 5, description: "The line stays among the nodes, not out on the margin of the drawing.", reportable: false, applies: always, measure: (r, c) => c.onMargin(r) },
  { id: "no-straying", priority: 6, description: "The line does not loop far away from its two ends.", reportable: false, applies: always, measure: (r, c) => c.strays(r) },
  // Not for nodes nearer than CLOSE_GAP: a short gap cannot hold a setback at both ends.
  { id: "end-setback", priority: 7, description: `The line runs at least ${SETBACK} px straight out of each node before it bends.`, reportable: true, applies: (c) => boxGap(c.a, c.b) >= CLOSE_GAP, measure: (r) => setbackShortfall(r) },
  { id: "few-bends", priority: 8, description: "The line has as few bends as it can.", reportable: false, applies: always, measure: (r) => r.length },
  { id: "centred-ends", priority: 9, description: "The ends are in the middle of their sides when nothing else differs.", reportable: false, applies: always, measure: (r, c) => c.offCentre(r) },
  { id: "short", priority: 10, description: "The line is as short as it can be.", reportable: false, applies: always, measure: (r, c) => c.length(r) },
];

/** The measures of a route in priority order (0 for an intent that does not apply). */
export function intentCosts(r: Pt[], ctx: IntentContext): number[] {
  return ROUTE_INTENTS.map((i) => (i.applies(ctx) ? i.measure(r, ctx) : 0));
}

export interface IntentFailure { intent: IntentId; /** px for the end setback, else a count. */ shortfall: number }

/** The reportable intents that the route fails (an intent that does not apply never fails). */
export function failedIntents(r: Pt[], ctx: IntentContext): IntentFailure[] {
  const out: IntentFailure[] = [];
  for (const i of ROUTE_INTENTS) {
    if (!i.reportable || !i.applies(ctx)) continue;
    const m = i.measure(r, ctx);
    if (m > 0) out.push({ intent: i.id, shortfall: m });
  }
  return out;
}
