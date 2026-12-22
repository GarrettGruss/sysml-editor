/**
 * Connection snap points (D145, issue 471): each node shape defines the places a line may end on, as in Cameo. No DOM, so it is unit tested.
 * A decide or merge diamond has its four vertices, an ellipse or circle its four quadrant points, a rectangle the middle of each
 * side and evenly spaced points along longer sides, a fork or join bar evenly spaced points along its long sides.
 */
import type { Box, Pt } from "./geometry.js";

export type SnapSide = "L" | "R" | "U" | "D";
export type SnapShape = "rect" | "diamond" | "ellipse" | "bar";
/** A snap point: the side of the box it is on, its index along that side (in reading order) and where it is. */
export interface SnapPoint { side: SnapSide; index: number; at: Pt }
/** The snap point a line end is stored on (diagram layout). */
export interface SnapRef { side: SnapSide; index: number }

const SIDES: SnapSide[] = ["U", "R", "D", "L"];
const horiz = (s: SnapSide) => s === "L" || s === "R";
export const opposite: Record<SnapSide, SnapSide> = { L: "R", R: "L", U: "D", D: "U" };

/** The snap geometry of a node shape (the view model's `shape`). */
export function snapShapeOf(shape: string): SnapShape {
  if (shape === "decision") return "diamond";
  if (shape === "usecase" || shape === "start" || shape === "done") return "ellipse";
  if (shape === "fork") return "bar";
  return "rect";
}

/** Whether lines end only on a few fixed points of the shape (so an end is never anywhere else on the outline). */
export const hasFixedSnaps = (shape: string): boolean => { const s = snapShapeOf(shape); return s === "diamond" || s === "ellipse"; };

/** How many snap points a side of `len` px has: 1 up to 60 px, 3 up to 140 px, then 5. */
const countFor = (len: number): number => (len <= 60 ? 1 : len <= 140 ? 3 : 5);
/** Points per px of side for a bar: one every 30 px. */
const barCount = (len: number): number => Math.max(1, Math.floor(len / 30));

/** The fractions along a side of an `n`-point side: evenly spaced, the middle for one point. */
export const fractions = (n: number): number[] => Array.from({ length: n }, (_, i) => (i + 1) / (n + 1));

function pointOn(b: Box, side: SnapSide, f: number): Pt {
  return side === "L" ? { x: b.x, y: b.y + b.h * f } : side === "R" ? { x: b.x + b.w, y: b.y + b.h * f } : side === "U" ? { x: b.x + b.w * f, y: b.y } : { x: b.x + b.w * f, y: b.y + b.h };
}

/** Every snap point of a shape in `box`. */
export function snapPointsOf(shape: string, box: Box): SnapPoint[] {
  const kind = snapShapeOf(shape);
  const out: SnapPoint[] = [];
  for (const side of SIDES) {
    const len = horiz(side) ? box.h : box.w;
    const n = kind === "rect" ? countFor(len) : kind === "bar" ? (len === Math.max(box.w, box.h) ? barCount(len) : 1) : 1;
    fractions(n).forEach((f, index) => out.push({ side, index, at: pointOn(box, side, f) }));
  }
  return out;
}

/** The snap point `ref` of a shape, if the shape has one there. */
export function snapPointAt(shape: string, box: Box, ref: SnapRef): SnapPoint | undefined {
  return snapPointsOf(shape, box).find((p) => p.side === ref.side && p.index === ref.index);
}

/** The middle snap point of a side (the vertex of a diamond, the quadrant point of an ellipse). */
export function middleSnap(shape: string, box: Box, side: SnapSide): SnapPoint {
  const on = snapPointsOf(shape, box).filter((p) => p.side === side);
  return on[(on.length - 1) >> 1]!;
}

/** The snap point nearest to `p`, within `reach` when given, from the points on `sides` when given. */
export function nearestSnap(shape: string, box: Box, p: Pt, reach = Infinity, sides?: readonly SnapSide[]): SnapPoint | undefined {
  let best: SnapPoint | undefined, bd = Infinity;
  for (const s of snapPointsOf(shape, box)) {
    if (sides && !sides.includes(s.side)) continue;
    const d = Math.hypot(s.at.x - p.x, s.at.y - p.y);
    if (d < bd) { bd = d; best = s; }
  }
  return best && bd <= reach ? best : undefined;
}

/** Whether `p` lies on a snap point of the shape. */
export const onSnap = (shape: string, box: Box, p: Pt, tol = 1.5): boolean => nearestSnap(shape, box, p, tol) !== undefined;

/** The point of the shape's outline on the line from its centre towards `to`, when the outline is not the box (a diamond, an ellipse). */
export function outlinePoint(shape: string, box: Box, to: Pt): Pt {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2, dx = to.x - cx, dy = to.y - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const kind = snapShapeOf(shape);
  const hw = box.w / 2, hh = box.h / 2;
  const t = kind === "diamond" ? 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh) : kind === "ellipse" ? 1 / Math.hypot(dx / hw, dy / hh) : Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
  return { x: cx + dx * t, y: cy + dy * t };
}

/** Whether `p` is on the outline of the shape within `tol` (diamond edges, the ellipse curve, the box border). */
export function onOutline(shape: string, box: Box, p: Pt, tol = 1.5): boolean {
  const kind = snapShapeOf(shape);
  const hw = box.w / 2, hh = box.h / 2, dx = p.x - (box.x + hw), dy = p.y - (box.y + hh);
  if (kind === "diamond") return Math.abs(Math.abs(dx) / hw + Math.abs(dy) / hh - 1) * Math.min(hw, hh) <= tol;
  if (kind === "ellipse") return Math.abs(Math.hypot(dx / hw, dy / hh) - 1) * Math.min(hw, hh) <= tol;
  const inside = Math.abs(dx) <= hw + tol && Math.abs(dy) <= hh + tol;
  return inside && (Math.abs(Math.abs(dx) - hw) <= tol || Math.abs(Math.abs(dy) - hh) <= tol);
}

/** One end of a line at a node with a few fixed snap points. */
export interface SnapEnd {
  /** Key of the end (the caller's). */
  id: string;
  /** Leaves the node (a decide's branch) rather than enters it. */
  outgoing: boolean;
  /** The centre of the node at the other end of the line. */
  toward: Pt;
  /** A stored snap side: kept. */
  fixed?: SnapSide;
}

const NORMAL: Record<SnapSide, Pt> = { U: { x: 0, y: -1 }, D: { x: 0, y: 1 }, L: { x: -1, y: 0 }, R: { x: 1, y: 0 } };
/** Cost of two ends on one point: above the cost of leaving the facing side altogether, so distinct points come first. */
const SHARE = 3;
/** Cost of two branches of a diamond not on opposite vertices. */
const NOT_OPPOSITE = 2.5;

/**
 * The snap side of each end at a node (D145, D146): the one facing the other end, with distinct sides before any is shared. A
 * diamond with exactly two branches (a decide's outgoing, a merge's incoming) puts them on opposite vertices, the pair that
 * faces their targets best, and the remaining line on a free vertex.
 */
export function pickSides(shape: string, box: Box, ends: readonly SnapEnd[]): Map<string, SnapSide> {
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const score = (e: SnapEnd, s: SnapSide): number => {
    const dx = e.toward.x - cx, dy = e.toward.y - cy, len = Math.hypot(dx, dy) || 1;
    return (dx * NORMAL[s].x + dy * NORMAL[s].y) / len;
  };
  const out = new Map<string, SnapSide>();
  const free = ends.filter((e) => e.fixed === undefined);
  for (const e of ends) if (e.fixed !== undefined) out.set(e.id, e.fixed);
  const outs = ends.filter((e) => e.outgoing), ins = ends.filter((e) => !e.outgoing);
  const pair = snapShapeOf(shape) === "diamond" ? (outs.length === 2 ? outs : ins.length === 2 && outs.length < 2 ? ins : undefined) : undefined;
  const pairIds = pair ? new Set(pair.map((e) => e.id)) : undefined;
  const taken = new Map<SnapSide, number>();
  for (const s of out.values()) taken.set(s, (taken.get(s) ?? 0) + 1);
  const cost = (assign: SnapSide[]): number => {
    let c = 0;
    const used = new Map(taken);
    assign.forEach((s, i) => { c += 1 - score(free[i]!, s); used.set(s, (used.get(s) ?? 0) + 1); });
    for (const k of used.values()) c += SHARE * (k - 1);
    if (pairIds) {
      const sides = free.map((e, i) => (pairIds.has(e.id) ? assign[i]! : undefined)).filter((s): s is SnapSide => s !== undefined);
      const fixedPair = pair!.filter((e) => e.fixed !== undefined).map((e) => e.fixed!);
      const both = [...sides, ...fixedPair];
      if (both.length === 2 && opposite[both[0]!] !== both[1]) c += NOT_OPPOSITE;
    }
    return c;
  };
  if (free.length <= 6) {
    let best: SnapSide[] = [], bc = Infinity;
    const cur: SnapSide[] = [];
    const go = (i: number): void => {
      if (i === free.length) { const c = cost(cur); if (c < bc - 1e-9) { bc = c; best = [...cur]; } return; }
      for (const s of SIDES) { cur[i] = s; go(i + 1); }
    };
    go(0);
    free.forEach((e, i) => out.set(e.id, best[i]!));
  } else {
    // Many ends: each takes the best side, the less used first.
    for (const e of free) {
      const s = [...SIDES].sort((p, q) => (1 - score(e, p) + SHARE * (taken.get(p) ?? 0)) - (1 - score(e, q) + SHARE * (taken.get(q) ?? 0)))[0]!;
      taken.set(s, (taken.get(s) ?? 0) + 1);
      out.set(e.id, s);
    }
  }
  return out;
}

const eq = (a: number, b: number) => Math.abs(a - b) < 0.01;
const STUB = 16;

/**
 * The route with its end (the first point, or the last with `atStart` false) put on `to`, the neighbouring point moved with it so
 * the route stays orthogonal. A line that cannot meet `side` on its present direction gets a stub out of the side first.
 */
export function putEnd(pts: readonly Pt[], atStart: boolean, to: Pt, side: SnapSide): Pt[] {
  const r = (atStart ? pts : [...pts].reverse()).map((p) => ({ x: p.x, y: p.y }));
  if (r.length < 2) return atStart ? r : r.reverse();
  const p = r[0]!, q = r[1]!;
  if (eq(p.x, to.x) && eq(p.y, to.y)) return atStart ? r : r.reverse();
  const along = horiz(side);
  const n = NORMAL[side];
  const segHoriz = eq(p.y, q.y);
  // The first segment already leaves along the side's normal: slide it onto the snap point's line.
  const outward = along ? (q.x - to.x) * n.x > 0.5 : (q.y - to.y) * n.y > 0.5;
  let out: Pt[];
  if (segHoriz === along && outward) {
    if (r.length === 2) {
      const mid = along ? (to.x + q.x) / 2 : (to.y + q.y) / 2;
      out = along ? [to, { x: mid, y: to.y }, { x: mid, y: q.y }, q] : [to, { x: to.x, y: mid }, { x: q.x, y: mid }, q];
    } else {
      out = along ? [to, { x: q.x, y: to.y }, ...r.slice(2)] : [to, { x: to.x, y: q.y }, ...r.slice(2)];
    }
  } else {
    // A stub out of the side, then an L to the old neighbour.
    const st = { x: to.x + n.x * STUB, y: to.y + n.y * STUB };
    // A straight line has no bend to turn at: it turns half way across the gap, so it still meets the other node square to its side (issue 873).
    if (r.length === 2 && segHoriz !== along) {
      const m = along ? (p.y + q.y) / 2 : (p.x + q.x) / 2;
      out = along ? [to, st, { x: st.x, y: m }, { x: q.x, y: m }, q] : [to, st, { x: m, y: st.y }, { x: m, y: q.y }, q];
    } else out = [to, st, along ? { x: st.x, y: q.y } : { x: q.x, y: st.y }, ...r.slice(1)];
  }
  const cleaned = out.filter((pt, i) => i === 0 || !(eq(pt.x, out[i - 1]!.x) && eq(pt.y, out[i - 1]!.y)));
  for (let i = cleaned.length - 2; i > 0; i--) {
    const a = cleaned[i - 1]!, b = cleaned[i]!, c = cleaned[i + 1]!;
    if ((eq(a.x, b.x) && eq(b.x, c.x)) || (eq(a.y, b.y) && eq(b.y, c.y))) cleaned.splice(i, 1);
  }
  return atStart ? cleaned : cleaned.reverse();
}

/** Whether the end of the route, a point on a snap point of the shape, is on one of them. */
export const endOnSnap = (pts: readonly Pt[], atStart: boolean, shape: string, box: Box): boolean => {
  const p = atStart ? pts[0] : pts[pts.length - 1];
  return !!p && onSnap(shape, box, p);
};

/** The stored snap points of a line's two ends (diagram layout). */
export interface EdgeSnap { src?: SnapRef; tgt?: SnapRef }

interface PlanEdge { id: string; source: string; target: string; fixed?: boolean; snap?: EdgeSnap }
interface PlanNode { id: string; shape: string }

/**
 * The snap side of every line end at a node with fixed snap points (D145, D146), keyed `<edge id>:s` (source end) or `:t`. An end whose
 * route is kept (`stored` has the points of a route that already ends on a snap point) or whose snap point is stored keeps its side.
 */
export function planSnapSides(nodes: readonly PlanNode[], edges: readonly PlanEdge[], abs: ReadonlyMap<string, Box>, stored: (id: string) => readonly Pt[] | undefined): Map<string, SnapSide> {
  const out = new Map<string, SnapSide>();
  for (const n of nodes) {
    const box = abs.get(n.id);
    if (!box || !hasFixedSnaps(n.shape)) continue;
    const ends: SnapEnd[] = [];
    for (const e of edges) {
      if (e.fixed || e.source === e.target || (e.source !== n.id && e.target !== n.id)) continue;
      const isSrc = e.source === n.id, other = abs.get(isSrc ? e.target : e.source);
      if (!other) continue;
      const pts = stored(e.id);
      const at = pts && pts.length >= 2 ? pts[isSrc ? 0 : pts.length - 1]! : undefined;
      const onPoint = at ? nearestSnap(n.shape, box, at, 1.5) : undefined;
      const ref = isSrc ? e.snap?.src : e.snap?.tgt;
      const fixed = onPoint?.side ?? (at === undefined && ref ? snapPointAt(n.shape, box, ref)?.side : undefined);
      ends.push({ id: `${e.id}:${isSrc ? "s" : "t"}`, outgoing: isSrc, toward: { x: other.x + other.w / 2, y: other.y + other.h / 2 }, ...(fixed ? { fixed } : {}) });
    }
    for (const [k, v] of pickSides(n.shape, box, ends)) out.set(k, v);
  }
  return out;
}
