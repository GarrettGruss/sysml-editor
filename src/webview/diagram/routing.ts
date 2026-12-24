/** Orthogonal edge routes and label placement. No DOM, so it is unit tested. */
import type { Box, Pt } from "./geometry.js";
import { endOnSnap, fractions, middleSnap, putEnd } from "./snap.js";
import { ROUTE_INTENTS, SETBACK, failedIntents, intentCosts, type IntentContext, type IntentFailure } from "./routing-intents.js";
import { contains, onBorder, isOrthogonal, segmentThroughBox, routeThroughBox, routeFits } from "../../diagram/route-fit.js";

export { contains, onBorder, isOrthogonal, segmentThroughBox, routeThroughBox, routeFits };

export type Side = "L" | "R" | "U" | "D";

export const STUB = SETBACK;
/** Distance of a route's middle segment from a box it passes (the obstacles are already inflated by a margin). */
export const LANE = 4;
const horiz = (d: Side) => d === "L" || d === "R";
const eq = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** Drop repeated points and middle points of straight runs. */
export function clean(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (last && eq(last.x, p.x) && eq(last.y, p.y)) continue;
    out.push(p);
  }
  for (let i = out.length - 2; i > 0; i--) {
    const a = out[i - 1]!, b = out[i]!, c = out[i + 1]!;
    if ((eq(a.x, b.x) && eq(b.x, c.x)) || (eq(a.y, b.y) && eq(b.y, c.y))) out.splice(i, 1);
  }
  return out;
}

const step = (p: Pt, d: Side, n: number): Pt => ({ x: p.x + (d === "R" ? n : d === "L" ? -n : 0), y: p.y + (d === "D" ? n : d === "U" ? -n : 0) });

/** Path from `a` leaving in direction `da` to `b`, which is entered from the side its outward normal `db` faces. */
export function path(a: Pt, da: Side, b: Pt, db: Side, mid?: number): Pt[] {
  if (horiz(da) && horiz(db)) {
    const facing = da === "R" && db === "L" ? a.x <= b.x : da === "L" && db === "R" ? a.x >= b.x : false;
    if (facing) {
      if (eq(a.y, b.y)) return [a, b];
      // A lane on or past an end's side would run along that side (issue 299): the leg stays between the two.
      const mx = mid !== undefined && mid > Math.min(a.x, b.x) + 0.5 && mid < Math.max(a.x, b.x) - 0.5 ? mid : (a.x + b.x) / 2;
      return [a, { x: mx, y: a.y }, { x: mx, y: b.y }, b];
    }
    if (da === db) {
      const x = mid ?? (da === "R" ? Math.max(a.x, b.x) + STUB : Math.min(a.x, b.x) - STUB);
      return [a, { x, y: a.y }, { x, y: b.y }, b];
    }
    const sa = step(a, da, STUB), sb = step(b, db, STUB);
    const my = mid ?? (a.y + b.y) / 2 + (eq(a.y, b.y) ? STUB * 2 : 0);
    return [a, sa, { x: sa.x, y: my }, { x: sb.x, y: my }, sb, b];
  }
  if (!horiz(da) && !horiz(db)) {
    const facing = da === "D" && db === "U" ? a.y <= b.y : da === "U" && db === "D" ? a.y >= b.y : false;
    if (facing) {
      if (eq(a.x, b.x)) return [a, b];
      const my = mid !== undefined && mid > Math.min(a.y, b.y) + 0.5 && mid < Math.max(a.y, b.y) - 0.5 ? mid : (a.y + b.y) / 2;
      return [a, { x: a.x, y: my }, { x: b.x, y: my }, b];
    }
    if (da === db) {
      const y = mid ?? (da === "D" ? Math.max(a.y, b.y) + STUB : Math.min(a.y, b.y) - STUB);
      return [a, { x: a.x, y }, { x: b.x, y }, b];
    }
    const sa = step(a, da, STUB), sb = step(b, db, STUB);
    const mx = mid ?? (a.x + b.x) / 2 + (eq(a.x, b.x) ? STUB * 2 : 0);
    return [a, sa, { x: mx, y: sa.y }, { x: mx, y: sb.y }, sb, b];
  }
  // One horizontal, one vertical: a single bend when both directions agree with where the other end is.
  if (horiz(da)) {
    const ok = (da === "R" ? b.x > a.x : b.x < a.x) && (db === "U" ? a.y < b.y : a.y > b.y);
    if (ok && mid === undefined) return [a, { x: b.x, y: a.y }, b];
    const sa = step(a, da, STUB), sb = step(b, db, STUB);
    // A lane for the vertical leg: around a box in the way (#232).
    if (mid !== undefined) return [a, { x: mid, y: a.y }, { x: mid, y: sb.y }, sb, b];
    return [a, sa, { x: sa.x, y: sb.y }, sb, b];
  }
  const ok = (da === "D" ? b.y > a.y : b.y < a.y) && (db === "L" ? a.x < b.x : a.x > b.x);
  if (ok && mid === undefined) return [a, { x: a.x, y: b.y }, b];
  const sa = step(a, da, STUB), sb = step(b, db, STUB);
  // The last segment into b stays at least a stub long, so the arrowhead fits.
  if (mid !== undefined && Math.abs(b.x - mid) >= STUB && (db === "L" ? mid < b.x : mid > b.x)) return [a, sa, { x: mid, y: sa.y }, { x: mid, y: b.y }, b];
  return [a, sa, { x: sb.x, y: sa.y }, sb, b];
}

export const anchor = (b: Box, s: Side, along?: number): Pt =>
  s === "R" ? { x: b.x + b.w, y: along ?? b.y + b.h / 2 }
    : s === "L" ? { x: b.x, y: along ?? b.y + b.h / 2 }
      : s === "D" ? { x: along ?? b.x + b.w / 2, y: b.y + b.h }
        : { x: along ?? b.x + b.w / 2, y: b.y };

const opposite: Record<Side, Side> = { L: "R", R: "L", U: "D", D: "U" };

/** The side of `owner` a box (a port) sits on, as the direction pointing away from the owner. */
export function outwardSide(port: Box, owner: Box): Side {
  const cx = port.x + port.w / 2, cy = port.y + port.h / 2;
  const d: [Side, number][] = [["L", Math.abs(cx - owner.x)], ["R", Math.abs(cx - owner.x - owner.w)], ["U", Math.abs(cy - owner.y)], ["D", Math.abs(cy - owner.y - owner.h)]];
  return d.sort((p, q) => p[1] - q[1])[0]![0];
}

/** Collinear overlap of two axis-aligned segments, in px (0 when they are not on one line or only touch). */
export function collinearOverlap(p: Pt, q: Pt, r: Pt, t: Pt, tol = 1): number {
  if (Math.abs(p.y - q.y) < 0.01 && Math.abs(r.y - t.y) < 0.01 && Math.abs(p.y - r.y) < tol)
    return Math.max(0, Math.min(Math.max(p.x, q.x), Math.max(r.x, t.x)) - Math.max(Math.min(p.x, q.x), Math.min(r.x, t.x)));
  if (Math.abs(p.x - q.x) < 0.01 && Math.abs(r.x - t.x) < 0.01 && Math.abs(p.x - r.x) < tol)
    return Math.max(0, Math.min(Math.max(p.y, q.y), Math.max(r.y, t.y)) - Math.max(Math.min(p.y, q.y), Math.min(r.y, t.y)));
  return 0;
}

/** Overlaps beyond this many px count as running on top of another edge. */
export const OVERLAP_MIN = 4;
/** End points closer than this are "the same attachment point". */
const SHARED_POINT = 6;
/** Ends on one side of a node keep at least this far apart (room for an arrowhead or a diamond). */
export const MIN_END_GAP = 16;
/** The closest an end comes to a corner of its node's side while the side has room (issue 289). */
const CORNER_CLEAR = 16;
/** The closest an end moves to a corner of its node's side when the side is crowded. */
const CORNER_FLOOR = 2;
/** How far an end keeps from the corners of a side `len` long: CORNER_CLEAR, or CORNER_FLOOR on a side too short for it. */
export const cornerClear = (len: number): number => (len > 2 * CORNER_CLEAR ? CORNER_CLEAR : CORNER_FLOOR);

/** The bounding rectangle of a polyline grown by `m`, as [x0, y0, x1, y1]; a quick reject for pairwise segment tests. */
function ptsBounds(r: readonly Pt[], m: number): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of r) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  return [x0 - m, y0 - m, x1 + m, y1 + m];
}
/** Whether the polyline `o` has a point inside `b` or crosses it; false means no segment of `o` can come within the margin of the first route. */
function boundsMeet(b: readonly [number, number, number, number], o: readonly Pt[]): boolean {
  return boxesMeet(b, ptsBounds(o, 0));
}
const boxesMeet = (b: readonly [number, number, number, number], c: readonly [number, number, number, number]): boolean => c[0] <= b[2] && c[2] >= b[0] && c[1] <= b[3] && c[3] >= b[1];

/** How many segments of `r` run on top of a segment of another route, plus how many of its ends share a point with another route's end. */
export function overlapsWith(r: readonly Pt[], others: readonly (readonly Pt[])[], otherBounds?: readonly (readonly [number, number, number, number])[]): number {
  let n = 0;
  const rb = ptsBounds(r, SHARED_POINT);
  for (let k = 0; k < others.length; k++) {
    const o = others[k]!;
    if (otherBounds ? !boxesMeet(rb, otherBounds[k]!) : !boundsMeet(rb, o)) continue;
    for (let i = 1; i < r.length; i++) for (let j = 1; j < o.length; j++) if (collinearOverlap(r[i - 1]!, r[i]!, o[j - 1]!, o[j]!) > OVERLAP_MIN) n++;
    for (const e of [r[0]!, r[r.length - 1]!]) for (const f of [o[0]!, o[o.length - 1]!]) if (Math.abs(e.x - f.x) < SHARED_POINT && Math.abs(e.y - f.y) < SHARED_POINT) n++;
  }
  return n;
}

/**
 * Whether `r` runs on top of another route for more than a stub: a shared end point or a short common stretch at an end is left to
 * spreadEnds, so a route a user drew (from a handle, or bent) is not replaced by a fanned copy for touching the twin's end.
 */
export function runsOnTop(r: readonly Pt[], others: readonly (readonly Pt[])[], min = 2 * MIN_END_GAP): boolean {
  return others.some((o) => r.some((p, i) => i > 0 && o.some((q, j) => j > 0 && collinearOverlap(r[i - 1]!, p, o[j - 1]!, q) > min)));
}

/** Where along a side an end may attach: the middle first, then spread to the quarters. */
/** Where a free end may attach along a side: the snap points of a three-point side (snap.ts), the middle first. */
export const ALONG = ((m) => [m[1]!, m[0]!, m[2]!])(fractions(3));

/**
 * An orthogonal route with one or two bends (more only when a port faces away from its target):
 * it leaves each end on the side facing the other (or on the given side) and stays outside both boxes.
 * Preference: no collisions with nodes, no overlap with the `others` (routes already drawn) and no shared attachment
 * point, then the fewest bends, then the shortest.
 */
export function routeOrthogonal(a: Box, b: Box, aSide?: Side, bSide?: Side, obstacles: readonly Box[] = [], others: readonly (readonly Pt[])[] = [], frames: readonly Box[] = [], bound?: Box): Pt[] {
  const first = routeFacing(a, b, aSide, bSide);
  // A first route along the border of one of its own ends is searched again (issue 1085).
  if (!obstacles.length && !others.length && !frames.length && !(alongBorder(first, a, BORDER_CLEAR) || alongBorder(first, b, BORDER_CLEAR))) return first;
  const best = routeShapes(a, b, aSide, bSide, obstacles, others, frames, first);
  if (!bound) return best;
  // A hard limit (issue 292): a route that leaves `bound` (its end containers and a margin) or crosses a node is replaced
  // by the best route inside it, whatever its bends, whenever one exists.
  const inflated = obstacles.map((o) => ({ x: o.x - 8, y: o.y - 8, w: o.w + 16, h: o.h + 16 }));
  const nested = contains(a, b) || contains(b, a);
  const out = (r: Pt[]) => r.some((p) => p.x < bound.x - 0.5 || p.y < bound.y - 0.5 || p.x > bound.x + bound.w + 0.5 || p.y > bound.y + bound.h + 0.5);
  const crosses = (r: Pt[]) => inflated.some((o) => routeThroughBox(r, o)) || (!nested && (routeThroughBox(r, a) || routeThroughBox(r, b)));
  if (!out(best) && !crosses(best)) return best;
  const m = mazeRoute(a, b, aSide, bSide, inflated, bound, others, frames);
  return m && !crosses(m) ? m : best;
}

/** The measures the intents use for a line from `a` to `b` among `obstacles`, `frames` and the `others` already drawn. */
export function intentSetup(a: Box, b: Box, obstacles: readonly Box[], others: readonly (readonly Pt[])[], frames: readonly Box[]) {
  // The drawing's extent: a route out on the canvas margin, outside every node, is worse than one that stays among them (issue 289).
  const all = [a, b, ...obstacles, ...frames];
  const ext = { x0: Math.min(...all.map((o) => o.x)), y0: Math.min(...all.map((o) => o.y)), x1: Math.max(...all.map((o) => o.x + o.w)), y1: Math.max(...all.map((o) => o.y + o.h)) };
  const onMargin = (r: Pt[]) => Number(r.some((p) => p.x < ext.x0 || p.y < ext.y0 || p.x > ext.x1 || p.y > ext.y1));
  const plain = obstacles;
  // Keep clear of other nodes by a margin, so a route does not run along a border.
  obstacles = obstacles.map((o) => ({ x: o.x - 8, y: o.y - 8, w: o.w + 16, h: o.h + 16 }));
  const nested = contains(a, b) || contains(b, a);
  const collisions = (r: Pt[], cap = Infinity) => {
    const rb = ptsBounds(r, 0);
    let n = 0;
    for (const o of obstacles) if (rb[2] > o.x && rb[0] < o.x + o.w && rb[3] > o.y && rb[1] < o.y + o.h && routeThroughBox(r, o) && ++n > cap) return n;
    return n;
  };
  const collisionsAll = (r: Pt[], cap = Infinity) => collisions(r, cap) + (nested ? 0 : Number(routeThroughBox(r, a) || routeThroughBox(r, b)));
  // Along a frame's border, and along the border of a node, its own two ends included (issue 1085): a line on a border reads as part of the box.
  const hugs = (r: Pt[]) => {
    let n = frames.filter((f) => alongBorder(r, f)).length;
    const rb = ptsBounds(r, 0);
    const touches = (o: Box) => rb[2] >= o.x - BORDER_CLEAR && rb[0] <= o.x + o.w + BORDER_CLEAR && rb[3] >= o.y - BORDER_CLEAR && rb[1] <= o.y + o.h + BORDER_CLEAR;
    for (const o of nested ? plain : [a, b, ...plain]) if (touches(o) && alongBorder(r, o, BORDER_CLEAR)) n++;
    return n;
  };
  const length = (r: Pt[]) => r.reduce((n, p, i) => (i ? n + Math.abs(p.x - r[i - 1]!.x) + Math.abs(p.y - r[i - 1]!.y) : 0), 0);
  // An end away from the middle of its side only wins over a middle one when nothing else differs but the length.
  const offCentre = (p: Pt, box: Box) => Number(Math.abs(p.x - (box.x + box.w / 2)) > 1 && Math.abs(p.y - (box.y + box.h / 2)) > 1);
  // A frame the route may cross (a container of an end) is not an obstacle; running along its border is worse than
  // anything but crossing a node (#275).
  // Only boxes near the two ends matter, which keeps the search small in large diagrams.
  const area = { x: Math.min(a.x, b.x) - 40, y: Math.min(a.y, b.y) - 40, w: Math.max(a.x + a.w, b.x + b.w) - Math.min(a.x, b.x) + 80, h: Math.max(a.y + a.h, b.y + b.h) - Math.min(a.y, b.y) + 80 };
  // A route that loops out around the whole drawing is worse than one with a bend more that stays near its ends (issue 281).
  const strays = (r: Pt[]) => Number(r.some((p) => p.x < area.x || p.y < area.y || p.x > area.x + area.w || p.y > area.y + area.h));
  const othersB = others.map((o) => ptsBounds(o, 0));
  // The goals of the router, in priority order (routing-intents.ts); a route is better when its measures compare lower in that order.
  const ctx: IntentContext = { a, b, collisions: collisionsAll, hugs, overlap: (r) => overlapsWith(r, others, othersB), onMargin, strays, offCentre: (r) => offCentre(r[0]!, a) + offCentre(r[r.length - 1]!, b), length };
  return { ctx, obstacles, area, othersB, length };
}

/** The reportable intents a finished route fails (one entry each, with its shortfall); empty when the route meets them all. */
export function routeIntentFailures(pts: Pt[], a: Box, b: Box, obstacles: readonly Box[] = [], others: readonly (readonly Pt[])[] = [], frames: readonly Box[] = []): IntentFailure[] {
  return failedIntents(pts, intentSetup(a, b, obstacles, others, frames).ctx);
}

function routeShapes(a: Box, b: Box, aSide: Side | undefined, bSide: Side | undefined, obstacles: readonly Box[], others: readonly (readonly Pt[])[], frames: readonly Box[], first: Pt[]): Pt[] {
  const setup = intentSetup(a, b, obstacles, others, frames);
  const { ctx, area, length } = setup;
  obstacles = setup.obstacles;
  const active = ROUTE_INTENTS.map((i) => i.applies(ctx));
  const last = ROUTE_INTENTS.length - 1;
  const cost = (r: Pt[]): number[] => intentCosts(r, ctx);
  // The cost of `r` if it beats `than`, else undefined. Costs compare lexicographically, so the dear terms are skipped once a cheaper one has lost.
  const costIfBetter = (r: Pt[], than: number[]): number[] | undefined => {
    const c: number[] = [];
    let ahead = false;
    for (let i = 0; i < last; i++) {
      const v = active[i] ? ROUTE_INTENTS[i]!.measure(r, ctx, i === 0 ? than[0] : undefined) : 0;
      c.push(v);
      if (!ahead) { if (v > than[i]!) return undefined; if (v < than[i]!) ahead = true; }
    }
    c.push(length(r));
    return ahead || c[last]! < than[last]! - 0.01 ? c : undefined;
  };
  let bestCost = cost(first);
  const setbackAt = ROUTE_INTENTS.findIndex((i) => i.id === "end-setback");
  // A first route without a fault is still compared with routes of fewer bends (issue 1037): a straight line cannot be beaten; the search is then
  // the shapes without lanes, and a route that adds a crossing never wins.
  const faultless = bestCost[0] === 0 && bestCost[1] === 0 && bestCost[2] === 0 && bestCost[setbackAt] === 0;
  if (faultless && first.length <= 2) return first;
  const fewer = faultless ? first.length : Infinity;
  const crossed = faultless ? crossCount(first, others) : 0;
  // Candidate lanes for the middle segment: halfway, and just outside every box that could be in the way.
  const boxes = [a, b, ...obstacles.filter((o) => rectsOverlap(o, area))];
  const lanesX = new Set<number>(), lanesY = new Set<number>();
  for (const o of boxes) { lanesX.add(o.x - LANE); lanesX.add(o.x + o.w + LANE); lanesY.add(o.y - LANE); lanesY.add(o.y + o.h + LANE); }
  // Lanes a setback out of the two ends, offered only when the first route misses the setback, so a route between close nodes can still leave each straight for SETBACK px.
  if (bestCost[setbackAt]! > 0) for (const o of [a, b]) { lanesX.add(o.x - SETBACK); lanesX.add(o.x + o.w + SETBACK); lanesY.add(o.y - SETBACK); lanesY.add(o.y + o.h + SETBACK); }
  for (const f of frames) for (const d of [-FRAME_CLEAR - LANE, FRAME_CLEAR + LANE]) { lanesX.add(f.x + d); lanesX.add(f.x + f.w + d); lanesY.add(f.y + d); lanesY.add(f.y + f.h + d); }
  let best = first;
  const sides: Side[] = ["L", "R", "U", "D"];
  const along = (box: Box, s: Side, f: number) => (horiz(s) ? box.y + box.h * f : box.x + box.w * f);
  // A given side (a port) keeps its fixed anchor; a free side may attach at several places along it.
  const fracs = (given: Side | undefined) => (given ? [undefined] : ALONG);
  for (const sa of aSide ? [aSide] : sides) for (const sb of bSide ? [bSide] : sides) for (const fa of fracs(aSide)) for (const fb of fracs(bSide)) {
    const pa = anchor(a, sa, fa === undefined ? undefined : along(a, sa, fa)), pb = anchor(b, sb, fb === undefined ? undefined : along(b, sb, fb));
    // Only routes with both ends horizontal or both vertical have a middle segment to move onto a lane.
    // A route with one horizontal and one vertical end may move its free vertical leg onto a lane (#232).
    const mids: (number | undefined)[] = faultless ? [undefined] : horiz(sa) === horiz(sb) ? [undefined, ...lanesX, ...lanesY] : [undefined, ...lanesX];
    for (const m of mids) {
      const r = clean(path(pa, sa, pb, sb, m));
      if (r.length >= fewer || (faultless && crossCount(r, others) > crossed)) continue;
      const c = costIfBetter(r, bestCost);
      if (c) { best = r; bestCost = c; }
    }
    // Leaving vertically and entering from a side: the first leg may also stop at a lane, so the route crosses a narrow
    // band between two rows of boxes and runs down the gap between two columns (issue 281).
    if (!faultless && !horiz(sa) && horiz(sb)) for (const ly of lanesY) {
      if (sa === "D" ? ly < pa.y + STUB : ly > pa.y - STUB) continue;
      for (const mx of lanesX) {
        if (Math.abs(pb.x - mx) < STUB || (sb === "L" ? mx > pb.x : mx < pb.x)) continue;
        const r = clean([pa, { x: pa.x, y: ly }, { x: mx, y: ly }, { x: mx, y: pb.y }, pb]);
        const c = costIfBetter(r, bestCost);
        if (c) { best = r; bestCost = c; }
      }
    }
  }
  // Two boxes facing each other across a gap: straight lines at several places of their common range, so a second line
  // between them runs beside the first one instead of round a side (issue 292).
  if (!aSide && !bSide) {
    const xo = [Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)], yo = [Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h)];
    for (const f of [...ALONG, 0.625, 0.375, 0.875, 0.125]) {
      let r: Pt[] | undefined;
      if (xo[1]! - xo[0]! >= 4 && (b.y >= a.y + a.h || a.y >= b.y + b.h)) {
        const x = xo[0]! + (xo[1]! - xo[0]!) * f, down = b.y >= a.y + a.h;
        r = [{ x, y: down ? a.y + a.h : a.y }, { x, y: down ? b.y : b.y + b.h }];
      } else if (yo[1]! - yo[0]! >= 4 && (b.x >= a.x + a.w || a.x >= b.x + b.w)) {
        const y = yo[0]! + (yo[1]! - yo[0]!) * f, right = b.x >= a.x + a.w;
        r = [{ x: right ? a.x + a.w : a.x, y }, { x: right ? b.x : b.x + b.w, y }];
      }
      // Not across another line (the line round a side does not cross it either).
      if (!r || others.some((o) => o.some((q, i) => i > 0 && segmentsCross(r![0]!, r![1]!, o[i - 1]!, q)))) continue;
      if (r.length >= fewer) continue;
      const c = costIfBetter(r, bestCost);
      if (c) { best = r; bestCost = c; }
    }
  }
  return best;
}

/** Cost of a bend in mazeRoute, in px of length. */
const MAZE_BEND = 40;
/** Cost of an end off the middle of its side in mazeRoute. */
const MAZE_OFF_CENTRE = 20;

/**
 * The shortest orthogonal route, bends counted, from a side of `a` to a side of `b` on the grid of lanes between the
 * obstacles (already inflated), entirely inside `bound`, through no obstacle and neither end box (issue 292). Unlike the
 * fixed shapes of routeOrthogonal it takes as many bends as the way needs, so a route that exists among the boxes is
 * found and never loses to one around the whole drawing. Running along a frame's border or on top of another route
 * costs extra. Undefined when no route inside `bound` exists.
 */
export function mazeRoute(a: Box, b: Box, aSide: Side | undefined, bSide: Side | undefined, obstacles: readonly Box[], bound: Box, others: readonly (readonly Pt[])[] = [], frames: readonly Box[] = []): Pt[] | undefined {
  const sides: Side[] = ["L", "R", "U", "D"];
  const ends = (box: Box, given: Side | undefined) => (given ? [given] : sides).flatMap((s) => (given ? [undefined] : ALONG).map((f) => {
    const p = anchor(box, s, f === undefined ? undefined : horiz(s) ? box.y + box.h * f : box.x + box.w * f);
    return { p: { x: Math.round(p.x * 2) / 2, y: Math.round(p.y * 2) / 2 }, s, off: f !== undefined && f !== 0.5 ? MAZE_OFF_CENTRE : 0 };
  }));
  const starts = ends(a, aSide), goals = ends(b, bSide);
  const inB = (p: Pt) => p.x >= bound.x - 0.01 && p.x <= bound.x + bound.w + 0.01 && p.y >= bound.y - 0.01 && p.y <= bound.y + bound.h + 0.01;
  if (![...starts, ...goals].every((e) => inB(e.p))) return undefined;
  const xsSet = new Set<number>([bound.x, bound.x + bound.w]), ysSet = new Set<number>([bound.y, bound.y + bound.h]);
  for (const o of [...obstacles, a, b]) { xsSet.add(o.x - LANE); xsSet.add(o.x + o.w + LANE); ysSet.add(o.y - LANE); ysSet.add(o.y + o.h + LANE); }
  for (const f of frames) for (const d of [-FRAME_CLEAR - LANE, FRAME_CLEAR + LANE]) { xsSet.add(f.x + d); xsSet.add(f.x + f.w + d); ysSet.add(f.y + d); ysSet.add(f.y + f.h + d); }
  for (const e of [...starts, ...goals]) { xsSet.add(e.p.x); ysSet.add(e.p.y); }
  const axis = (set: Set<number>, lo: number, hi: number) => {
    const v = [...set].map((x) => Math.round(x * 2) / 2).filter((x) => x >= lo - 0.01 && x <= hi + 0.01).sort((p, q) => p - q);
    const out: number[] = [];
    // The middle of every gap too, so a route may run down the middle of a corridor.
    for (let i = 0; i < v.length; i++) { if (i && v[i]! - v[i - 1]! > 1) { const m = Math.round(v[i - 1]! + v[i]!) / 2; if (m - v[i - 1]! > 0.6) out.push(m); } if (!i || v[i]! - v[i - 1]! > 0.01) out.push(v[i]!); }
    return out;
  };
  const xs = axis(xsSet, bound.x, bound.x + bound.w), ys = axis(ysSet, bound.y, bound.y + bound.h);
  const W = xs.length, H = ys.length;
  if (W * H > 10000) return undefined;
  const idx = (i: number, j: number) => j * W + i;
  const nested = contains(a, b) || contains(b, a);
  const solid = nested ? obstacles : [...obstacles, a, b];
  const startAt = new Map<number, (typeof starts)[number]>(), goalAt = new Map<number, (typeof goals)[number]>();
  const find = (p: Pt) => idx(xs.findIndex((x) => Math.abs(x - p.x) < 0.01), ys.findIndex((y) => Math.abs(y - p.y) < 0.01));
  for (const e of starts) startAt.set(find(e.p), e);
  for (const e of goals) goalAt.set(find(e.p), e);
  // Every grid point and grid step is costed once, each box, frame and drawn segment visiting only the grid lines it
  // spans, so a search costs about the size of the grid (not grid times boxes).
  const after = (v: readonly number[], x: number) => { let lo = 0, hi = v.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v[m]! > x) hi = m; else lo = m + 1; } return lo; };
  /** Indices k with lo < v[k] < hi. */
  const within = (v: readonly number[], lo: number, hi: number): [number, number] => [after(v, lo), after(v, hi - 1e-9) - 1];
  const blocked = new Uint8Array(W * H);
  const hCost = new Float64Array(Math.max(0, W - 1) * H), vCost = new Float64Array(W * Math.max(0, H - 1));
  for (let j = 0; j < H; j++) for (let i = 0; i + 1 < W; i++) hCost[j * (W - 1) + i] = xs[i + 1]! - xs[i]!;
  for (let j = 0; j + 1 < H; j++) for (let i = 0; i < W; i++) vCost[j * W + i] = ys[j + 1]! - ys[j]!;
  for (const o of solid) {
    const [i0, i1] = within(xs, o.x + 0.01, o.x + o.w - 0.01), [j0, j1] = within(ys, o.y + 0.01, o.y + o.h - 0.01);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[idx(i, j)] = 1;
    // A step through the box (a 1 px rim does not count): its span overlaps the inner box on a line inside it.
    const [ri0, ri1] = within(ys, o.y + 1, o.y + o.h - 1), [ci0, ci1] = within(xs, o.x + 1, o.x + o.w - 1);
    const hs = Math.max(0, after(xs, o.x + 1) - 1), he = Math.min(W - 2, after(xs, o.x + o.w - 1 - 1e-9) - 1);
    for (let j = ri0; j <= ri1; j++) for (let i = hs; i <= he; i++) if (xs[i + 1]! > o.x + 1 && xs[i]! < o.x + o.w - 1) hCost[j * (W - 1) + i] = Infinity;
    const vs = Math.max(0, after(ys, o.y + 1) - 1), ve = Math.min(H - 2, after(ys, o.y + o.h - 1 - 1e-9) - 1);
    for (let i = ci0; i <= ci1; i++) for (let j = vs; j <= ve; j++) if (ys[j + 1]! > o.y + 1 && ys[j]! < o.y + o.h - 1) vCost[j * W + i] = Infinity;
  }
  if (!nested) for (const o of [a, b]) {
    const [i0, i1] = within(xs, o.x - 0.02, o.x + o.w + 0.02), [j0, j1] = within(ys, o.y - 0.02, o.y + o.h + 0.02);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[idx(i, j)] = 1;
    // Nor along an end's own border: the line would seem to enter the node on its side's edge (issue 299).
    for (const x of [o.x, o.x + o.w]) {
      const [c0, c1] = within(xs, x - 0.5, x + 0.5);
      for (let i = c0; i <= c1; i++) for (let j = 0; j + 1 < H; j++) if (Math.min(ys[j + 1]!, o.y + o.h) - Math.max(ys[j]!, o.y) > 0.5) vCost[j * W + i] = Infinity;
    }
    for (const y of [o.y, o.y + o.h]) {
      const [r0, r1] = within(ys, y - 0.5, y + 0.5);
      for (let j = r0; j <= r1; j++) for (let i = 0; i + 1 < W; i++) if (Math.min(xs[i + 1]!, o.x + o.w) - Math.max(xs[i]!, o.x) > 0.5) hCost[j * (W - 1) + i] = Infinity;
    }
  }
  for (const k of [...startAt.keys(), ...goalAt.keys()]) blocked[k] = 0;
  // Running along a frame's border, closer than FRAME_CLEAR.
  for (const f of frames) {
    for (const y of [f.y, f.y + f.h]) {
      const [j0, j1] = within(ys, y - FRAME_CLEAR, y + FRAME_CLEAR);
      for (let j = j0; j <= j1; j++) for (let i = 0; i + 1 < W; i++) if (xs[i + 1]! > f.x && xs[i]! < f.x + f.w) hCost[j * (W - 1) + i] = hCost[j * (W - 1) + i]! + 4 * (xs[i + 1]! - xs[i]!) + 50;
    }
    for (const x of [f.x, f.x + f.w]) {
      const [i0, i1] = within(xs, x - FRAME_CLEAR, x + FRAME_CLEAR);
      for (let i = i0; i <= i1; i++) for (let j = 0; j + 1 < H; j++) if (ys[j + 1]! > f.y && ys[j]! < f.y + f.h) vCost[j * W + i] = vCost[j * W + i]! + 4 * (ys[j + 1]! - ys[j]!) + 50;
    }
  }
  // On top of another route.
  for (const o of others) for (let m = 1; m < o.length; m++) {
    const p = o[m - 1]!, q = o[m]!;
    if (Math.abs(p.y - q.y) < 0.01) {
      const [j0, j1] = within(ys, p.y - 1, p.y + 1), lo = Math.min(p.x, q.x), hi = Math.max(p.x, q.x);
      for (let j = j0; j <= j1; j++) for (let i = Math.max(0, after(xs, lo) - 1); i + 1 < W && xs[i]! < hi; i++) if (Math.min(xs[i + 1]!, hi) - Math.max(xs[i]!, lo) > 0.5) hCost[j * (W - 1) + i] = hCost[j * (W - 1) + i]! + 200;
    } else if (Math.abs(p.x - q.x) < 0.01) {
      const [i0, i1] = within(xs, p.x - 1, p.x + 1), lo = Math.min(p.y, q.y), hi = Math.max(p.y, q.y);
      for (let i = i0; i <= i1; i++) for (let j = Math.max(0, after(ys, lo) - 1); j + 1 < H && ys[j]! < hi; j++) if (Math.min(ys[j + 1]!, hi) - Math.max(ys[j]!, lo) > 0.5) vCost[j * W + i] = vCost[j * W + i]! + 200;
    }
  }
  // Directions: 0 R, 1 L, 2 D, 3 U.
  const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  const SIDE_DIR: Record<Side, number> = { R: 0, L: 1, D: 2, U: 3 };
  const stepCost = (i: number, j: number, d: number): number =>
    d === 0 ? hCost[j * (W - 1) + i]! : d === 1 ? hCost[j * (W - 1) + i - 1]! : d === 2 ? vCost[j * W + i]! : vCost[(j - 1) * W + i]!;
  const N = W * H * 4;
  const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
  const heap: [number, number][] = [];
  const push = (c: number, s: number) => {
    heap.push([c, s]);
    for (let i = heap.length - 1; i > 0; ) { const p = (i - 1) >> 1; if (heap[p]![0] <= heap[i]![0]) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p; }
  };
  const pop = (): [number, number] => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l; if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m; }
    }
    return top;
  };
  for (const [k, e] of startAt) { const s = k * 4 + SIDE_DIR[e.s]; if (e.off < dist[s]!) { dist[s] = e.off; push(e.off, s); } }
  let end = -1, endCost = Infinity;
  while (heap.length) {
    const [c, s] = pop();
    if (c > dist[s]! || c >= endCost) continue;
    const k = s >> 2, d = s & 3, i = k % W, j = (k - i) / W;
    const g = goalAt.get(k);
    // A goal is reached moving into its box, against the side's outward direction.
    if (g && !startAt.has(k) && d === SIDE_DIR[opposite[g.s]]) { if (c + g.off < endCost) { endCost = c + g.off; end = s; } continue; }
    if (g) continue;
    // From a start only outward; elsewhere straight on or a quarter turn.
    const dirs = startAt.has(k) && prev[s] === -1 ? [d] : [0, 1, 2, 3].filter((nd) => nd !== (d ^ 1));
    for (const nd of dirs) {
      const ni = i + DX[nd]!, nj = j + DY[nd]!;
      if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
      const nk = idx(ni, nj);
      if (blocked[nk]) continue;
      const sc = stepCost(i, j, nd);
      if (sc === Infinity) continue;
      const ns = nk * 4 + nd, nc = c + sc + (nd !== d ? MAZE_BEND : 0);
      if (nc < dist[ns]!) { dist[ns] = nc; prev[ns] = s; push(nc, ns); }
    }
  }
  if (end < 0) return undefined;
  const pts: Pt[] = [];
  for (let s = end; s >= 0; s = prev[s]!) { const k = s >> 2, i = k % W; pts.push({ x: xs[i]!, y: ys[(k - i) / W]! }); }
  return clean(pts.reverse());
}

/** Whether a horizontal and a vertical segment cross at a point inside both. */
export function segmentsCross(p: Pt, q: Pt, r: Pt, t: Pt): boolean {
  const [h1, h2, v1, v2] = eq(p.y, q.y) && eq(r.x, t.x) ? [p, q, r, t] : eq(r.y, t.y) && eq(p.x, q.x) ? [r, t, p, q] : [];
  if (!h1 || !h2 || !v1 || !v2) return false;
  return v1.x > Math.min(h1.x, h2.x) + 0.5 && v1.x < Math.max(h1.x, h2.x) - 0.5 && h1.y > Math.min(v1.y, v2.y) + 0.5 && h1.y < Math.max(v1.y, v2.y) - 0.5;
}

/** How far a route keeps from the border of a frame it crosses. */
const FRAME_CLEAR = 8;
/** How near a segment parallel to the border of a node, over its length, counts as lying on it (issue 1085). */
const BORDER_CLEAR = 2;
/** Whether a segment of the route runs along a border of the frame closer than FRAME_CLEAR (parallel to it and overlapping it). */
export function alongBorder(r: readonly Pt[], f: Box, clear = FRAME_CLEAR): boolean {
  return r.some((q, i) => {
    if (i === 0) return false;
    const p = r[i - 1]!;
    if (eq(p.y, q.y)) return Math.max(p.x, q.x) > f.x && Math.min(p.x, q.x) < f.x + f.w && (Math.abs(p.y - f.y) < clear || Math.abs(p.y - f.y - f.h) < clear);
    return Math.max(p.y, q.y) > f.y && Math.min(p.y, q.y) < f.y + f.h && (Math.abs(p.x - f.x) < clear || Math.abs(p.x - f.x - f.w) < clear);
  });
}

/** How many of `boxes` have a segment of the route lying on a border of theirs (issue 1085). */
export function onBorders(r: readonly Pt[], boxes: readonly Box[]): number {
  return boxes.reduce((n, b) => n + Number(alongBorder(r, b, BORDER_CLEAR)), 0);
}

function routeFacing(a: Box, b: Box, aSide?: Side, bSide?: Side): Pt[] {
  const gapX = b.x - (a.x + a.w) > 0 ? b.x - (a.x + a.w) : a.x - (b.x + b.w) > 0 ? a.x - (b.x + b.w) : 0;
  const gapY = b.y - (a.y + a.h) > 0 ? b.y - (a.y + a.h) : a.y - (b.y + b.h) > 0 ? a.y - (b.y + b.h) : 0;
  const bRight = b.x > a.x + a.w - 0.01 && gapX > 0;
  const bBelow = b.y > a.y + a.h - 0.01 && gapY > 0;
  let sa = aSide, sb = bSide;
  if (!sa || !sb) {
    if (gapX > 0 && gapY > 0 && !aSide && !bSide) {
      sa = bRight ? "R" : "L";
      sb = bBelow ? "U" : "D";
    } else if (gapX > 0 && (gapY === 0 || gapX >= gapY || aSide || bSide)) {
      sa ??= bRight ? "R" : "L";
      sb ??= bRight ? "L" : "R";
    } else if (gapY > 0) {
      sa ??= bBelow ? "D" : "U";
      sb ??= bBelow ? "U" : "D";
    } else {
      // Touching or overlapping boxes: face each other along the longer distance between centres.
      const dx = b.x + b.w / 2 - (a.x + a.w / 2), dy = b.y + b.h / 2 - (a.y + a.h / 2);
      if (Math.abs(dx) >= Math.abs(dy)) { sa ??= dx >= 0 ? "R" : "L"; sb ??= dx >= 0 ? "L" : "R"; }
      else { sa ??= dy >= 0 ? "D" : "U"; sb ??= dy >= 0 ? "U" : "D"; }
    }
  }
  // Without a given side on both ends and a clear gap on an axis, align to the common range for a straight line.
  let ya: number | undefined, yb: number | undefined;
  if (!aSide && !bSide) {
    if (horiz(sa) && horiz(sb)) {
      const lo = Math.max(a.y, b.y), hi = Math.min(a.y + a.h, b.y + b.h);
      if (hi - lo >= 4) ya = yb = (lo + hi) / 2;
    } else if (!horiz(sa) && !horiz(sb)) {
      const lo = Math.max(a.x, b.x), hi = Math.min(a.x + a.w, b.x + b.w);
      if (hi - lo >= 4) ya = yb = (lo + hi) / 2;
    }
  }
  return clean(path(anchor(a, sa, ya), sa, anchor(b, sb, yb), sb));
}

export interface EdgeEnd { box: Box; /** For a port: its owner's box. */ owner?: Box; /** A node shape with a few fixed snap points (D145): the line ends on the middle snap point of `side`, and a kept route must already end on a snap point. */ snapShape?: string; side?: Side; /** The end's snap point is stored (a snapped rectangle end): it is not moved into the header. */ snapped?: boolean; /** Height of the node's header; a line that meets a side of a node with compartments is moved up to it. */ headerH?: number }

/** Move an end that meets the left or right side below the header (on a compartment row) up to the middle of the header, keeping the route orthogonal. */
export function attachToHeader(route: Pt[], end: EdgeEnd, atStart: boolean, shift = 0): Pt[] {
  const { box, headerH } = end;
  if (headerH === undefined || end.owner || end.side || end.snapped || headerH >= box.h - 2 || route.length < 2) return route;
  // Not nearer a corner than CORNER_CLEAR while the header leaves room below that (issue 289).
  const hy = Math.max(box.y + headerH / 2 + shift, Math.min(box.y + CORNER_CLEAR, box.y + headerH - 1));
  const r = route.map((p) => ({ x: p.x, y: p.y }));
  const i = atStart ? 0 : r.length - 1, j = atStart ? 1 : r.length - 2;
  const p = r[i]!, q = r[j]!;
  const onSide = Math.abs(p.x - box.x) < 1.5 || Math.abs(p.x - box.x - box.w) < 1.5;
  if (!onSide || Math.abs(q.y - p.y) > 0.5 || p.y <= box.y + headerH) return route;
  if (r.length === 2) {
    // A straight line to the other end: bend once, in the middle, so the other end keeps its place.
    const mx = (p.x + q.x) / 2;
    const bent = [{ x: p.x, y: hy }, { x: mx, y: hy }, { x: mx, y: q.y }, q];
    return atStart ? bent : bent.reverse();
  }
  p.y = hy;
  q.y = hy;
  return clean(r);
}

/** The route to draw: the stored (or ELK) one while it fits, otherwise a computed orthogonal one. */
export function edgeRoute(src: EdgeEnd, tgt: EdgeEnd, stored?: readonly Pt[], obstacles: readonly Box[] = [], others: readonly (readonly Pt[])[] = [], frames: readonly Box[] = [], bound?: Box): Pt[] {
  // The end that meets a side below the header moves up to it; where another line already ends, it takes a nearby height in the header instead.
  const header = (r: Pt[]) => {
    let best = attachToHeader(attachToHeader(r, src, true), tgt, false);
    if (!others.length || overlapsWith(best, others) === 0) return best;
    let cost = overlapsWith(best, others);
    for (const d of [8, -8, 14, -14].filter((x) => Math.abs(x) < Math.min(src.headerH ?? 99, tgt.headerH ?? 99) / 2 - 3)) {
      const c = attachToHeader(attachToHeader(r, src, true, d), tgt, false, d);
      const n = overlapsWith(c, others);
      if (n < cost) { best = c; cost = n; }
      if (cost === 0) break;
    }
    return best;
  };
  // After the header move the route must still keep off its own end boxes (a line across a node's header or description is wrong, #215).
  const nested = contains(src.box, tgt.box) || contains(tgt.box, src.box);
  const crossesEnds = (r: Pt[]) => !nested && !src.owner && !tgt.owner && (routeThroughBox(r, src.box) || routeThroughBox(r, tgt.box));
  // A stored or ELK route is kept only while it stays clear of other nodes (and so of their labels).
  // A stored route is never dropped for ending off a snap point (a hand route of an older file): its end at a diamond or ellipse moves onto the snap point and the last segment follows.
  const onSnapPoints = (r: Pt[] | undefined): Pt[] | undefined => {
    if (!r || r.length < 2) return r;
    let out = r;
    for (const [e, atStart] of [[src, true], [tgt, false]] as const) {
      if (e.snapShape && e.side && !endOnSnap(out, atStart, e.snapShape, e.box)) out = putEnd(out, atStart, middleSnap(e.snapShape, e.box, e.side).at, e.side);
    }
    return out;
  };
  const storedOnSnaps = onSnapPoints(stored as Pt[] | undefined);
  if (routeFits(storedOnSnaps, src.box, tgt.box) && !obstacles.some((o) => routeThroughBox(storedOnSnaps, o))) {
    const kept = header(clean(snapEnds(storedOnSnaps, src.box, tgt.box)));
    if (!crossesEnds(kept) && !obstacles.some((o) => routeThroughBox(kept, o))) return kept;
  }
  // A boundary port whose line goes to a part inside its owner (a delegation) leaves inward: leaving outward would run outside the frame (#772).
  const portSide = (e: EdgeEnd, other: EdgeEnd): Side | undefined => (e.owner ? (contains(e.owner, other.box) && other.owner !== e.owner ? opposite[outwardSide(e.box, e.owner)] : outwardSide(e.box, e.owner)) : e.side);
  const sa = portSide(src, tgt);
  const sb = portSide(tgt, src);
  const routed = routeOrthogonal(src.box, tgt.box, sa, sb, obstacles, others, frames, bound);
  const moved = header(routed);
  // The move into the header bends a straight line in the middle: not through a node that the straight line passes.
  const through = (r: Pt[]) => obstacles.some((o) => routeThroughBox(r, o));
  return moved !== routed && through(moved) && !through(routed) ? routed : moved;
}

/**
 * A kept route whose ends lie within the fit tolerance of their boxes, moved onto the borders: a route stored before an end
 * moved by a pixel would otherwise stop short of the node or run into it (issue 330). Each end moves along its own segment only,
 * so the route stays orthogonal.
 */
export function snapEnds(pts: readonly Pt[], src: Box, tgt: Box): Pt[] {
  const r = pts.map((p) => ({ x: p.x, y: p.y }));
  const snap = (i: number, j: number, b: Box) => {
    const p = r[i]!, q = r[j]!;
    // Only a small move: an end that lies on the other pair of sides stays where it is.
    const near = (v: number, a: number, c: number) => { const n = Math.abs(v - a) <= Math.abs(v - c) ? a : c; return Math.abs(n - v) <= 1.5 ? n : v; };
    if (Math.abs(p.y - q.y) < 0.01 && Math.abs(p.x - q.x) >= 0.01) p.x = near(p.x, b.x, b.x + b.w);
    else if (Math.abs(p.x - q.x) < 0.01 && Math.abs(p.y - q.y) >= 0.01) p.y = near(p.y, b.y, b.y + b.h);
  };
  if (r.length >= 2 && !contains(src, tgt) && !contains(tgt, src)) {
    snap(0, 1, src);
    snap(r.length - 1, r.length - 2, tgt);
  }
  return r;
}

export interface Rect extends Box {}
const hit = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const rectsOverlap = hit;

/** Whether a label box is crossed by any segment of the route (a 1 px rim does not count). */
export function labelOnRoute(label: Box, pts: readonly Pt[]): boolean {
  return pts.some((p, i) => i > 0 && segmentThroughBox(pts[i - 1]!, p, label));
}

export interface LabelContext {
  /** Every node box: a label keeps off all of them. */
  nodes?: readonly Box[];
  /** Boxes of containers (nodes with children): a label inside one is fine, it only keeps off the container's border. */
  containers?: readonly Box[];
  /** The routes of the other edges. */
  routes?: readonly (readonly Pt[])[];
  /** Labels already placed. */
  labels?: readonly Box[];
  /** The drawing's frame: a label stays inside it. */
  frame?: Box;
  /** Prefer spots near the route's last point (a role name at the part end, issue 238). */
  towardEnd?: boolean;
  /** Prefer spots near the route's first point (a guard beside the vertex of a decide node it leaves, issue 471). */
  towardStart?: boolean;
  /** The end containers of a line between nested nodes: a spot inside them first (issue 292). */
  within?: Box;
  /** Room on each side of the label for rounding and fallback fonts: it keeps off nodes but is not measured against lines. */
  pad?: number;
  /** How far from its line a label may sit (default LABEL_REACH). */
  reach?: number;
  /** The bounds of each of `routes`, when the caller has them: the same lines are asked for many labels. */
  bounds?: (r: readonly Pt[]) => Box;
}

/** Half-size of the zone around a route end that a label keeps off (the arrowhead). */
const ARROW = 12;
const grow = (b: Box, m: number): Box => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });

/**
 * A box of `w` x `h` beside the edge: every segment is tried (the longest first), at several places along it and on
 * both sides. The first spot that is off the edge's own line, at least 4 px from every node (a container that holds the
 * label only counts by its border), off other edges' lines and off other labels wins. When every spot touches something, the
 * least bad one: first without the other labels and edges, then with a 2 px node margin, then merely off the nodes.
 * `avoid` are boxes (the end nodes) always kept clear of, on top of `ctx.nodes`.
 */
export function placeLabel(pts: readonly Pt[], w: number, h: number, avoid: readonly Box[], ctx: LabelContext = {}): Rect {
  return placeLabelImpl(pts, w, h, avoid, ctx, false)!;
}

/** The gap a label's first-choice spot keeps from other labels (issue 281). */
const LABEL_SPACE = 12;
/** Closer than this, two labels of different lines read as one block (issue 302). */
export const LABEL_APART = 6;
/** Whether a label box comes within LABEL_APART of another label: stacked edge to edge with it (issue 302). */
export const crowdsLabels = (c: Box, labels: readonly Box[]): boolean => labels.some((l) => hit(c, grow(l, LABEL_APART)));
/** The gap between a label and the upright stretch of its own line it stands beside: a viewer font wider than the measure must not reach the line (issue 289). */
const SIDE_GAP = 8;

/** The least room left on each side of a label, where there is no room for `labelPad` (issue 305). */
export const LABEL_MIN_PAD = 4;
/** Room left on each side of a label (issue 305): the drawing's font is the measured Arial, so a few px cover rounding and fallback fonts. */
export const labelPad = (_w: number): number => LABEL_MIN_PAD;

/** The longest distance from a label to its own line (issue 248). */
export const LABEL_REACH = 24;

const ptBoxDist = (p: Pt, b: Box) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h));

/** Whether segment p-q meets the closed box (Liang-Barsky clip). */
function segMeetsBox(p: Pt, q: Pt, b: Box): boolean {
  let t0 = 0, t1 = 1;
  const dx = q.x - p.x, dy = q.y - p.y;
  for (const [pp, qq] of [[-dx, p.x - b.x], [dx, b.x + b.w - p.x], [-dy, p.y - b.y], [dy, b.y + b.h - p.y]] as const) {
    if (pp === 0) { if (qq < 0) return false; continue; }
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}

/** Distance from a box to a segment (0 when they touch). */
function boxSegDist(b: Box, p: Pt, q: Pt): number {
  // A level or upright segment is a box without width: no corner has to be tried.
  if (p.x === q.x || p.y === q.y) {
    const dx = Math.max(b.x - Math.max(p.x, q.x), 0, Math.min(p.x, q.x) - b.x - b.w), dy = Math.max(b.y - Math.max(p.y, q.y), 0, Math.min(p.y, q.y) - b.y - b.h);
    return dx === 0 ? dy : dy === 0 ? dx : Math.hypot(dx, dy);
  }
  if (segMeetsBox(p, q, b)) return 0;
  const corners = [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x, y: b.y + b.h }, { x: b.x + b.w, y: b.y + b.h }];
  return Math.min(ptBoxDist(p, b), ptBoxDist(q, b), ...corners.map((c) => ptSegDist(c, p, q)));
}
export function boxRouteDist(b: Box, pts: readonly Pt[]): number {
  let d = Infinity;
  for (let i = 1; i < pts.length && d > 0; i++) d = Math.min(d, boxSegDist(b, pts[i - 1]!, pts[i]!));
  return d;
}

/**
 * As `placeLabel`, but only a spot within LABEL_REACH of the line and nearer to it than to any other line (issue 248);
 * a container's border may then run under the label. Undefined when there is none.
 */
export function placeLabelNear(pts: readonly Pt[], w: number, h: number, avoid: readonly Box[], ctx: LabelContext = {}): Rect | undefined {
  return placeLabelImpl(pts, w, h, avoid, ctx, true);
}

function placeLabelImpl(pts: readonly Pt[], w: number, h: number, avoid: readonly Box[], ctx0: LabelContext, strict: boolean): Rect | undefined {
  const boundsAt = ctx0.bounds ?? boundsOfPts;
  let ctx = ctx0;
  if (strict) {
    // The label ends up within `reach` of its line, and what is further from it than the line is no matter: only what is near the line is looked at.
    const zone = grow(boundsOfPts(pts), 2 * (ctx0.reach ?? LABEL_REACH) + w + h + 20), inZone = (b: Box): boolean => b.x <= zone.x + zone.w && b.x + b.w >= zone.x && b.y <= zone.y + zone.h && b.y + b.h >= zone.y;
    ctx = { ...ctx0, nodes: ctx0.nodes?.filter(inZone), containers: ctx0.containers?.filter(inZone), labels: ctx0.labels?.filter(inZone), routes: ctx0.routes?.filter((r) => inZone(boundsAt(r))) } as LabelContext;
  }
  const segs = pts.slice(1).map((q, i) => ({ p: pts[i]!, q, len: Math.abs(q.x - pts[i]!.x) + Math.abs(q.y - pts[i]!.y) })).sort((s, t) => t.len - s.len);
  const cands: Rect[] = [];
  // The middle of the longest stretch of a segment between the borders of the boxes it crosses, as a fraction of the
  // segment: a line from a nested node into another container has its free stretch off the segment's middle (issue 244).
  const gapMid = (p: Pt, q: Pt): number => {
    const hz = eq(p.y, q.y), a = hz ? p.x : p.y, b = hz ? q.x : q.y, lo = Math.min(a, b), hi = Math.max(a, b);
    if (hi - lo < 1) return 0.5;
    const cuts = [lo, hi];
    for (const n of [...avoid, ...(ctx.nodes ?? []), ...(ctx.containers ?? [])]) {
      const across = hz ? p.y > n.y && p.y < n.y + n.h : p.x > n.x && p.x < n.x + n.w;
      if (!across) continue;
      for (const v of hz ? [n.x, n.x + n.w] : [n.y, n.y + n.h]) if (v > lo && v < hi) cuts.push(v);
    }
    cuts.sort((x, y) => x - y);
    let best = [lo, hi];
    for (let i = 1; i < cuts.length; i++) if (cuts[i]! - cuts[i - 1]! > best[1]! - best[0]! || best[0] === lo && best[1] === hi) best = [cuts[i - 1]!, cuts[i]!];
    return ((best[0]! + best[1]!) / 2 - a) / (b - a);
  };
  // The middles of the other stretches between box borders and other lines crossing the segment that the label fits in
  // along the segment (issue 305): a label between two containers, clear of a line running down the gap between them.
  const stretchMids = (p: Pt, q: Pt): number[] => {
    const hz = eq(p.y, q.y), a = hz ? p.x : p.y, b = hz ? q.x : q.y, lo = Math.min(a, b), hi = Math.max(a, b), need = hz ? w : h;
    // Only where containers make gaps: elsewhere the fixed spots along the segment do (and keep placement cheap).
    if (hi - lo < need || !ctx.containers?.length) return [];
    const cuts = [lo, hi];
    for (const n of [...avoid, ...(ctx.nodes ?? []), ...(ctx.containers ?? [])]) {
      const across = hz ? p.y > n.y - (h + 6) && p.y < n.y + n.h + h + 6 : p.x > n.x - (w + 10) && p.x < n.x + n.w + w + 10;
      if (!across) continue;
      for (const v of hz ? [n.x, n.x + n.w] : [n.y, n.y + n.h]) if (v > lo && v < hi) cuts.push(v);
    }
    for (const r of ctx.routes ?? []) for (let i = 1; i < r.length; i++) {
      const u = r[i - 1]!, v = r[i]!;
      if (hz && eq(u.x, v.x) && Math.abs(u.y + v.y - 2 * p.y) / 2 < Math.abs(u.y - v.y) / 2 + h + 6 && u.x > lo && u.x < hi) cuts.push(u.x);
      if (!hz && eq(u.y, v.y) && Math.abs(u.x + v.x - 2 * p.x) / 2 < Math.abs(u.x - v.x) / 2 + w + 10 && u.y > lo && u.y < hi) cuts.push(u.y);
    }
    cuts.sort((x, y) => x - y);
    const out: number[] = [];
    for (let i = 1; i < cuts.length; i++) if (cuts[i]! - cuts[i - 1]! >= need) out.push(((cuts[i - 1]! + cuts[i]!) / 2 - a) / (b - a));
    return out;
  };
  // The room on each side is no gap from the line beside the label: the text itself keeps SIDE_GAP from it.
  const padX = ctx.pad ?? 0;
  const text = (c: Rect): Rect => (padX ? { ...c, x: c.x + padX, w: c.w - 2 * padX } : c);
  const gapMemo = new Map<object, number>();
  const midsMemo = new Map<object, number[]>();
  const mids = (s: { p: Pt; q: Pt }) => { let m = midsMemo.get(s); if (!m) midsMemo.set(s, m = stretchMids(s.p, s.q)); return m; };
  // Closest to the line first; further rings (a row or two away, clearly still beside the edge) only when the near spots are taken.
  for (const ring of [0, 1, 2, 3, 4, 5]) {
    const extra = ring * (h + 2);
    const sideGap = ring > 2 ? 8 + (ring - 2) * (w / 2) : Math.min(extra, 8);
    const from = cands.length;
    for (const s of segs) {
      let gm = gapMemo.get(s); if (gm === undefined) gapMemo.set(s, gm = gapMid(s.p, s.q));
      for (const t of [0.5, gm, 0.3, 0.7, 0.15, 0.85, ...mids(s)]) {
        const mx = s.p.x + (s.q.x - s.p.x) * t, my = s.p.y + (s.q.y - s.p.y) * t;
        if (eq(s.p.y, s.q.y)) cands.push({ x: mx - w / 2, y: my - h - 3 - extra, w, h }, { x: mx - w / 2, y: my + 3 + extra, w, h });
        else cands.push({ x: mx + SIDE_GAP - padX + (ring ? sideGap : 0), y: my - h / 2 + (ring ? (ring % 2 ? extra : -extra) : 0), w, h }, { x: mx - w - SIDE_GAP + padX - (ring ? sideGap : 0), y: my - h / 2 + (ring ? (ring % 2 ? -extra : extra) : 0), w, h });
      }
    }
    if ((ctx.towardEnd || ctx.towardStart) && pts.length > 1) {
      // Spots right next to the end (clear of its arrowhead), on the last segment: a role label reads with its part (issue 244).
      const first = !ctx.towardEnd, end = first ? pts[0]! : pts[pts.length - 1]!, prev = first ? pts[1]! : pts[pts.length - 2]!, gap = 6 + extra;
      if (eq(prev.y, end.y) && Math.abs(end.x - prev.x) >= w + 2 * ARROW) {
        const x = end.x > prev.x ? end.x - ARROW - 2 - w : end.x + ARROW + 2;
        cands.push({ x, y: end.y - h - 3 - extra, w, h }, { x, y: end.y + 3 + extra, w, h });
      } else if (eq(prev.x, end.x) && Math.abs(end.y - prev.y) >= h + 2 * ARROW) {
        const y = end.y > prev.y ? end.y - ARROW - 2 - h : end.y + ARROW + 2;
        cands.push({ x: end.x + gap - 2, y, w, h }, { x: end.x - w - gap + 2, y, w, h });
      }
    }
    if (ctx.towardEnd || ctx.towardStart) {
      const end = ctx.towardEnd ? pts[pts.length - 1]! : pts[0]!, d = (c: Rect) => Math.hypot(c.x + c.w / 2 - end.x, c.y + c.h / 2 - end.y);
      cands.splice(from, cands.length - from, ...cands.slice(from).sort((a, b) => d(a) - d(b)));
    }
  }
  // Further out (a wider reach): each spot across a container's border is also tried moved just clear of that border (issue 305).
  if (ctx.reach !== undefined) {
    for (const c of cands.slice()) for (const n of ctx.containers ?? []) {
      if (!hit(c, n) || contains(n, c)) continue;
      cands.push({ ...c, x: n.x + n.w + 4 }, { ...c, x: n.x - c.w - 4 }, { ...c, y: n.y + n.h + 4 }, { ...c, y: n.y - c.h - 4 });
    }
  }
  // Keep clear of the arrowheads at both ends of the route.
  const tips = [0, pts.length - 1].map((i) => grow({ x: pts[i]!.x, y: pts[i]!.y, w: 0, h: 0 }, ARROW));
  const inFrame = (c: Rect) => !ctx.frame || (c.x >= ctx.frame.x && c.y >= ctx.frame.y && c.x + c.w <= ctx.frame.x + ctx.frame.w && c.y + c.h <= ctx.frame.y + ctx.frame.h);
  const off = cands.filter((c) => !labelOnRoute(text(c), pts) && !tips.some((t) => hit(text(c), t)) );
  const holds = new Set(ctx.containers ?? []);
  const hitM = (c: Box, n: Box, m: number): boolean => c.x < n.x + n.w + m && n.x - m < c.x + c.w && c.y < n.y + n.h + m && n.y - m < c.y + c.h;
  const nodeFreeMemo = new Map<number, Map<Rect, boolean>>();
  const nodeFree = (c: Rect, margin: number): boolean => {
    let memo = nodeFreeMemo.get(margin);
    if (!memo) nodeFreeMemo.set(margin, memo = new Map());
    let v = memo.get(c);
    if (v === undefined) {
      v = !avoid.some((n) => hitM(c, n, margin)) && !(ctx.nodes ?? []).some((n) => hitM(c, n, margin) && !(holds.has(n) && contains(n, c)));
      memo.set(c, v);
    }
    return v;
  };
  // The first choice also keeps a few px from other labels, so two labels of close lines do not nearly touch (issue 281).
  // A route whose bounds miss the grown spot cannot cross it.
  const routeBounds = (ctx.routes ?? []).map((r) => ({ r, b: boundsAt(r) }));
  const othersFreeMemo = new Map<Rect, boolean>();
  const othersFree = (c: Rect): boolean => {
    let v = othersFreeMemo.get(c);
    if (v === undefined) {
      const g = grow(c, 1);
      v = !routeBounds.some(({ r, b }) => b.x + b.w > g.x && b.x < g.x + g.w && b.y + b.h > g.y && b.y < g.y + g.h && labelOnRoute(g, r)) && !(ctx.labels ?? []).some((l) => hit(c, grow(l, LABEL_SPACE)));
      othersFreeMemo.set(c, v);
    }
    return v;
  };
  const labelsFree = (c: Rect) => !(ctx.labels ?? []).some((l) => hit(c, grow(l, 1)));
  const pick = (list: Rect[]): Rect | undefined =>
    list.find((c) => nodeFree(c, 4) && othersFree(c)) ??
    list.find((c) => nodeFree(c, 4) && labelsFree(c)) ??
    list.find((c) => nodeFree(c, 2) && labelsFree(c)) ??
    list.find((c) => nodeFree(c, 4)) ??
    list.find((c) => nodeFree(c, 2)) ??
    list.find((c) => nodeFree(c, 0)) ??
    list[0];
  // A spot near its own line first: within reach, and nearer to it than to any other line (issue 248).
  // Other routes by their bounds: one whose bounds are further than the label's own line cannot be nearer.
  const others = routeBounds;
  const nearMemo = new Map<Rect, boolean>();
  const near = (c: Rect): boolean => {
    let v = nearMemo.get(c);
    if (v === undefined) {
      const t = ctx.pad ? { ...c, x: c.x + ctx.pad, w: c.w - 2 * ctx.pad } : c, d = boxRouteDist(t, pts);
      v = d <= (ctx.reach ?? LABEL_REACH) && others.every((o) => rectDist(t, o.b) > d || boxRouteDist(t, o.r) > d);
      nearMemo.set(c, v);
    }
    return v;
  };
  const leafFree = (c: Rect) => !avoid.some((n) => hitM(c, n, 2)) && !(ctx.nodes ?? []).some((n) => !holds.has(n) && hitM(c, n, 2));
  // A container's border through the label reads as the label overlapping the container (issue 305): kept only as a last resort.
  const acrossBorder = (c: Rect) => (ctx.containers ?? []).some((n) => hit(c, n) && !contains(n, c));
  // The cheap checks first, nearness last and only for the spots that pass them.
  const pickNear = (list: Rect[]) =>
    list.find((c) => nodeFree(c, 4) && othersFree(c) && near(c)) ?? list.find((c) => nodeFree(c, 4) && labelsFree(c) && near(c)) ?? list.find((c) => nodeFree(c, 2) && labelsFree(c) && near(c)) ??
    (ctx.containers?.length ? list.find((c) => leafFree(c) && !acrossBorder(c) && othersFree(c) && near(c)) ?? list.find((c) => leafFree(c) && !acrossBorder(c) && labelsFree(c) && near(c)) : undefined) ??
    list.find((c) => leafFree(c) && othersFree(c) && near(c)) ?? list.find((c) => leafFree(c) && labelsFree(c) && near(c));
  const inWithin = (c: Rect) => !!ctx.within && contains(ctx.within, text(c), 0);
  const best = (ctx.within ? pickNear(off.filter((c) => inFrame(c) && inWithin(c))) : undefined) ?? pickNear(off.filter(inFrame)) ?? pickNear(off);
  if (best || strict) return best;
  // The frame is a preference: a spot inside it first, then any spot off the route.
  return pick(off.filter(inFrame)) ?? pick(off) ?? cands[0] ?? { x: 0, y: 0, w, h };
}

export interface TreeItem { pts: Pt[]; src: Box; ok?: (pts: Pt[]) => boolean }

/**
 * The UML generalization tree (issue 258): the specialisations into one parent share a trunk, one segment from a bus
 * to the middle of the parent's side facing the children, so a single hollow head is drawn there. Each line leaves
 * its child on the side facing the parent and joins the bus. The parent's bottom is used when every child is below it,
 * then its top, left or right side. Routes are changed in place, all or none; returns the shared end and the trunk's
 * join with the bus, or undefined when no side works. `keepOff` are
 * the y of the parent's compartment dividers: the trunk meets a left or right side away from them, in the middle of a band.
 */
export function generalizationTree(items: TreeItem[], parent: Box, keepOff: readonly number[] = [], minTrunk = 22, sideways = false): { end: Pt; join: Pt } | undefined {
  if (items.length < 2) return undefined;
  // Each side as an axis: `a` runs from the parent towards the children, `b` along the side.
  const vert = { a: (p: Pt) => p.y, b: (p: Pt) => p.x, pt: (a: number, b: number) => ({ x: b, y: a }), lo: (x: Box) => x.y, hi: (x: Box) => x.y + x.h, blo: (x: Box) => x.x, bhi: (x: Box) => x.x + x.w };
  const hor = { a: (p: Pt) => p.x, b: (p: Pt) => p.y, pt: (a: number, b: number) => ({ x: a, y: b }), lo: (x: Box) => x.x, hi: (x: Box) => x.x + x.w, blo: (x: Box) => x.y, bhi: (x: Box) => x.y + x.h };
  const sides = [
    { ...vert, dir: 1, edge: parent.y + parent.h },
    { ...vert, dir: -1, edge: parent.y },
    ...(sideways ? [{ ...hor, dir: 1, edge: parent.x + parent.w }] : []),
    ...(sideways ? [{ ...hor, dir: -1, edge: parent.x }] : []),
  ];
  for (const sd of sides) {
    // The near face of each child, measured from the parent's side outward.
    const gap = Math.min(...items.map((it) => (sd.dir > 0 ? sd.lo(it.src) - sd.edge : sd.edge - sd.hi(it.src))));
    if (gap < minTrunk + 12) continue;
    const busA = sd.edge + sd.dir * Math.max(minTrunk, Math.floor(gap / 2));
    let mid = (sd.blo(parent) + sd.bhi(parent)) / 2;
    if (sd.a === hor.a && keepOff.some((y) => Math.abs(y - mid) < 4)) {
      // The middle of the band (header or compartment) nearest to the side's middle.
      const cuts = [parent.y, ...keepOff, parent.y + parent.h].sort((u, v) => u - v);
      const bands = cuts.slice(1).map((c, i) => (c + cuts[i]!) / 2);
      mid = bands.reduce((m, c) => (Math.abs(c - mid) < Math.abs(m - mid) ? c : m), bands[0]!);
    }
    const end = sd.pt(sd.edge, mid), join = sd.pt(busA, mid);
    const out = items.map((it) => {
      const face = sd.dir > 0 ? sd.lo(it.src) : sd.hi(it.src);
      // Keep the child's own end when it is already on the face towards the parent (it was spread and kept off dividers).
      const p0 = it.pts[0]!;
      const onFace = Math.abs(sd.a(p0) - face) < 1.5 && sd.b(p0) > sd.blo(it.src) && sd.b(p0) < sd.bhi(it.src);
      // A child facing the trunk itself joins it straight, without a small jog.
      const facesTrunk = mid > sd.blo(it.src) + 8 && mid < sd.bhi(it.src) - 8;
      const b0 = facesTrunk ? mid : onFace ? sd.b(p0) : Math.round((sd.blo(it.src) + sd.bhi(it.src)) / 2);
      const start = sd.pt(face, b0);
      return Math.abs(b0 - mid) < 0.5 ? [start, end] : [start, sd.pt(busA, b0), join, end];
    });
    if (!items.every((it, i) => !it.ok || it.ok(out[i]!))) continue;
    items.forEach((it, i) => it.pts.splice(0, it.pts.length, ...out[i]!));
    return { end, join };
  }
  return undefined;
}

/** Whether any segment of one orthogonal route meets (crosses, touches or overlaps) a segment of the other. */
function routesTouch(a: Pt[], b: Pt[]): boolean {
  for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
    const p = a[i - 1]!, q = a[i]!, r = b[j - 1]!, t = b[j]!;
    if (Math.max(Math.min(p.x, q.x), Math.min(r.x, t.x)) <= Math.min(Math.max(p.x, q.x), Math.max(r.x, t.x)) &&
        Math.max(Math.min(p.y, q.y), Math.min(r.y, t.y)) <= Math.min(Math.max(p.y, q.y), Math.max(r.y, t.y))) return true;
  }
  return false;
}

/**
 * Specialisations into one parent whose children all lie to its left or right (a left-to-right layout) are not drawn as
 * a shared bus (issues 566, 586): each line gets its own head, evenly spread over the parent's side, and its own vertical
 * lane, so no two lines share a segment or cross. A line level with its head runs straight. Routes are changed in
 * place, all or none; returns whether it did.
 */
export function separateHeads(items: TreeItem[], parent: Box, keepOff: readonly number[] = []): boolean {
  const n = items.length;
  if (n < 2) return false;
  const right = items.every((it) => it.src.x >= parent.x + parent.w + 40), left = items.every((it) => it.src.x + it.src.w <= parent.x - 40);
  if (!right && !left) return false;
  const edge = right ? parent.x + parent.w : parent.x, s = right ? 1 : -1;
  const face = (it: TreeItem) => (right ? it.src.x : it.src.x + it.src.w);
  const near = right ? Math.min(...items.map(face)) : Math.max(...items.map(face));
  // Lanes are 8 px apart, the first one a head's length from the parent.
  const lane = (j: number) => edge + s * (24 + 8 * j);
  const mid = parent.y + parent.h / 2, gap = Math.max(MIN_END_GAP, Math.min(32, parent.h / (n + 1)));
  if ((n - 1) * gap > parent.h - 2 * CORNER_CLEAR) return false;
  // Each line starts on the face of its child that looks at the parent, clear of the corners.
  const anchor = (it: TreeItem): Pt => {
    const lo = it.src.y + CORNER_CLEAR, hi = it.src.y + it.src.h - CORNER_CLEAR;
    return { x: face(it), y: lo > hi ? it.src.y + it.src.h / 2 : Math.min(Math.max(it.pts[0]!.y, lo), hi) };
  };
  const order = items.map((it, i) => ({ it, i, y: anchor(it).y })).sort((a, b) => a.y - b.y);
  // The heads centre on the side; a divider in the way shifts the group a little, within the side's corner clearance.
  const span = ((n - 1) * gap) / 2;
  let heads: number[] | undefined;
  for (const off of [0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20]) {
    if (mid + off - span < parent.y + CORNER_CLEAR - 0.5 || mid + off + span > parent.y + parent.h - CORNER_CLEAR + 0.5) continue;
    const hs = order.map((_, k) => mid + off + (k - (n - 1) / 2) * gap);
    if (!hs.some((y) => keepOff.some((d) => Math.abs(d - y) < 3))) { heads = hs; break; }
  }
  if (!heads) return false;
  const out = new Array<Pt[]>(n);
  const above = order.filter((o, k) => o.y < heads[k]! - 0.5), below = order.filter((o, k) => o.y > heads[k]! + 0.5);
  for (let k = 0; k < n; k++) {
    const o = order[k]!, hy = heads[k]!, b = { x: edge, y: hy };
    let a = { x: face(o.it), y: o.y };
    // The head's height meets the child's face (clear of its corners): the line runs straight across.
    if (hy > o.it.src.y + CORNER_CLEAR && hy < o.it.src.y + o.it.src.h - CORNER_CLEAR) a = { x: a.x, y: hy };
    if (Math.abs(a.y - hy) < 0.5) { out[o.i] = [a, b]; continue; }
    // Children above their head: the topmost takes the nearest lane; below it, the bottom-most does.
    const j = a.y < hy ? above.indexOf(o) : below.length - 1 - below.indexOf(o);
    const lx = lane(j);
    if (s * (near - lx) < 6) return false;
    out[o.i] = [a, { x: lx, y: a.y }, { x: lx, y: hy }, b];
  }
  if (items.some((it, i) => it.ok && !it.ok(out[i]!))) return false;
  // A straight-across line moved to its head's height may meet another line's lane: no two routes may touch.
  for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) if (routesTouch(out[i]!, out[k]!)) return false;
  items.forEach((it, i) => it.pts.splice(0, it.pts.length, ...out[i]!));
  return true;
}

/** The side of `b` that the first segment from the end `p` to `next` runs along, instead of leaving it square; none for a proper end. */
function alongSide(p: Pt, next: Pt, b: Box): Side | undefined {
  if (!onBorder(p, b, 1.5)) return undefined;
  const near = (u: number, v: number) => Math.abs(u - v) < 1.5;
  if (eq(p.x, next.x)) {
    // A vertical leg from the top or bottom, away from the box, is square even at a corner.
    if ((near(p.y, b.y) && next.y < p.y) || (near(p.y, b.y + b.h) && next.y > p.y)) return undefined;
    return near(p.x, b.x) ? "L" : near(p.x, b.x + b.w) ? "R" : undefined;
  }
  if ((near(p.x, b.x) && next.x < p.x) || (near(p.x, b.x + b.w) && next.x > p.x)) return undefined;
  return near(p.y, b.y) ? "U" : near(p.y, b.y + b.h) ? "D" : undefined;
}

/** Whether an end of the route runs along the side of the box it ends on (issue 873). */
export const endsAlongSide = (pts: readonly Pt[], src: Box, tgt: Box): boolean =>
  pts.length >= 2 && (alongSide(pts[0]!, pts[1]!, src) !== undefined || alongSide(pts[pts.length - 1]!, pts[pts.length - 2]!, tgt) !== undefined);

/** A line whose last leg runs along the side of the box it ends on gets that leg moved off the side, and a stub that meets it square (issue 873). */
export function squareEnds(items: readonly { pts: Pt[]; src: Box; tgt: Box; ok: (pts: Pt[]) => boolean }[]): void {
  for (const it of items) for (const atStart of [true, false]) {
    const r = clean((atStart ? it.pts : [...it.pts].reverse()).map((p) => ({ ...p })));
    if (r.length < 3) continue;
    const side = alongSide(r[0]!, r[1]!, atStart ? it.src : it.tgt);
    if (!side) continue;
    // The leg keeps off the other lines where one of the distances allows it.
    const onOther = (pts: readonly Pt[]) => items.some((o) => o !== it && o.pts.some((q, j) => j > 0 && pts.some((p, i) => i > 0 && collinearOverlap(pts[i - 1]!, p, o.pts[j - 1]!, q) > OVERLAP_MIN)));
    const fits = [STUB, STUB + 10, STUB + 20, STUB - 6].map((off) => {
      const st = step(r[0]!, side, off), nb = horiz(side) ? { x: st.x, y: r[1]!.y } : { x: r[1]!.x, y: st.y };
      const next = clean([r[0]!, st, nb, ...r.slice(2)]);
      return atStart ? next : next.reverse();
    }).filter((next) => it.ok(next));
    const next = fits.find((n) => !onOther(n)) ?? fits[0];
    if (next) it.pts.splice(0, it.pts.length, ...next);
  }
}

/**
 * Two lines whose first or last legs run on top of each other, as when two rows that face each other start lines at the same height: the
 * bend of one moves back before the other's leg begins, where that adds no crossing (issue 873). Ends stay where they are.
 */
export function separateEndLegs(items: readonly { pts: Pt[]; /** Kept as it is; the others still keep off it. */ locked?: boolean; ok: (pts: Pt[]) => boolean }[], gap = 16): void {
  const shared = (pts: readonly Pt[], self: Pt[]): number => {
    let t = 0;
    for (const o of items) if (o.pts !== self) for (let i = 1; i < pts.length; i++) for (let j = 1; j < o.pts.length; j++) { const v = collinearOverlap(pts[i - 1]!, pts[i]!, o.pts[j - 1]!, o.pts[j]!); if (v > OVERLAP_MIN) t += v; }
    return t;
  };
  const crossed = (pts: Pt[], self: Pt[]): number => crossCount(pts, items.filter((o) => o.pts !== self).map((o) => o.pts));
  for (const it of items) for (const atStart of [true, false]) {
    if (it.locked || it.pts.length < 4) continue;
    const r = atStart ? it.pts : [...it.pts].reverse();
    const [a, b, c] = r as [Pt, Pt, Pt];
    const h = eq(a.y, b.y);
    if (h ? !eq(b.x, c.x) : !eq(b.y, c.y)) continue;
    const k = h ? "x" : "y", dir = Math.sign(b[k] - a[k]);
    const over = items.flatMap((o) => (o.pts === it.pts ? [] : o.pts.slice(1).flatMap((q, j) => (collinearOverlap(a, b, o.pts[j]!, q) > OVERLAP_MIN ? [Math.min(dir * o.pts[j]![k], dir * q[k])] : []))));
    if (!over.length) continue;
    const at = dir * (Math.min(...over) - gap);
    // Room for a diamond before the bend.
    if (dir * (at - a[k]) < 24) continue;
    const next = r.map((p, i) => (i === 1 || i === 2 ? { ...p, [k]: at } : { ...p }));
    const pts = clean(atStart ? next : next.reverse());
    if (!it.ok(pts) || shared(pts, it.pts) >= shared(it.pts, it.pts) || crossed(pts, it.pts) > crossed(it.pts, it.pts)) continue;
    it.pts.splice(0, it.pts.length, ...pts);
  }
}

export interface SpreadItem { pts: Pt[]; src: Box; tgt: Box; /** An end at a port keeps its place. */ locked?: boolean; /** The changed route must pass this check, else it is put back. */ ok?: (pts: Pt[]) => boolean; /** Whether a route pulled straight runs along no node on its way. */ clear?: (pts: Pt[]) => boolean }

/** Which side of `b` the point lies on, if any. */
function sideOf(p: Pt, b: Box, next?: Pt): Side | undefined {
  if (!onBorder(p, b, 1.5)) return undefined;
  // At a corner the side is the one the line meets: a vertical last segment ends on the top or bottom, a horizontal one on a left or right side (issue 873).
  if (next && Math.abs(p.x - next.x) < 0.01 && Math.abs(p.y - next.y) >= 0.01) {
    if (Math.abs(p.y - b.y) < 1.5) return "U";
    if (Math.abs(p.y - b.y - b.h) < 1.5) return "D";
  } else if (next && Math.abs(p.y - next.y) < 0.01 && Math.abs(p.x - next.x) >= 0.01) {
    if (Math.abs(p.x - b.x) < 1.5) return "L";
    if (Math.abs(p.x - b.x - b.w) < 1.5) return "R";
  }
  if (Math.abs(p.x - b.x) < 1.5) return "L";
  if (Math.abs(p.x - b.x - b.w) < 1.5) return "R";
  if (Math.abs(p.y - b.y) < 1.5) return "U";
  if (Math.abs(p.y - b.y - b.h) < 1.5) return "D";
  return undefined;
}

/**
 * Route ends that meet within a few px on the same side of a node are spread evenly along that side, ordered by where
 * their lines go, so that several lines leaving one node do not start at one point. Routes are changed in place and stay orthogonal.
 * `still`: lines that keep their route; an end near one of theirs moves away from it.
 */
export function spreadEnds(items: SpreadItem[], margin = CORNER_CLEAR, still: readonly SpreadItem[] = []): void {
  const all = [...items, ...still];
  // The ends of lines that stay as they are (drawn by hand, #1073): the others keep off them.
  const stillEnds = still.flatMap((it) => [true, false].flatMap((atStart) => { const box = atStart ? it.src : it.tgt, at = it.pts[atStart ? 0 : it.pts.length - 1]!, side = sideOf(at, box, it.pts[atStart ? 1 : it.pts.length - 2]); return side ? [{ box, side, along: horiz(side) ? at.y : at.x }] : []; }));
  type End = { it: SpreadItem; atStart: boolean; box: Box; side: Side; at: Pt };
  const ends: End[] = [];
  for (const it of items) {
    if (it.locked || it.pts.length < 2) continue;
    for (const atStart of [true, false]) {
      const box = atStart ? it.src : it.tgt, at = it.pts[atStart ? 0 : it.pts.length - 1]!;
      const side = sideOf(at, box, it.pts[atStart ? 1 : it.pts.length - 2]);
      if (side) ends.push({ it, atStart, box, side, at: { ...at } });
    }
  }
  const done = new Set<End>();
  for (const e of ends) {
    if (done.has(e)) continue;
    const alongKey = (x: End) => (horiz(x.side) ? x.at.y : x.at.x);
    // The ends on this side that chain together: each less than MIN_END_GAP from the next one.
    const onSide = ends.filter((x) => !done.has(x) && x.box === e.box && x.side === e.side).sort((p, q) => alongKey(p) - alongKey(q));
    // Ends packed at about the minimum gap chain together and are spread again with a gap that suits the side (issue 238).
    const chainGap = MIN_END_GAP + 2;
    let first = onSide.indexOf(e), last = first;
    while (first > 0 && alongKey(onSide[first]!) - alongKey(onSide[first - 1]!) < chainGap) first--;
    while (last < onSide.length - 1 && alongKey(onSide[last + 1]!) - alongKey(onSide[last]!) < chainGap) last++;
    const kept = stillEnds.filter((x) => x.box === e.box && x.side === e.side).map((x) => x.along);
    if (last === first && !kept.some((v) => Math.abs(v - alongKey(e)) < MIN_END_GAP)) continue;
    const b = e.box, h = horiz(e.side);
    // Where a line goes: its other end (the next bend may still sit at the packed end's height, issue 244).
    const far = (g: End) => { const q = g.it.pts[g.atStart ? g.it.pts.length - 1 : 0]!; return h ? q.y : q.x; };
    // Where the group's ends go: MIN_END_GAP apart around where they were when the side has room, else spread evenly over it.
    // The gap grows with the side up to 32 px, so a few ends use the side instead of packing at the minimum (issue 238).
    const gapFor = (n: number) => Math.max(MIN_END_GAP, Math.min(32, (h ? b.h : b.w) / (n + 1)));
    // Ends an earlier group already placed on this side bound the room: the plan keeps a gap from them.
    const placed = [...ends.filter((x) => done.has(x) && x.box === b && x.side === e.side).map((x) => alongKey(x)), ...kept];
    const room = (n: number, mean: number) => {
      const m = (n - 1) * MIN_END_GAP > (h ? b.h : b.w) - 2 * margin ? Math.min(margin, CORNER_FLOOR) : margin;
      const gap = gapFor(n);
      let lo = (h ? b.y : b.x) + m, hi = (h ? b.y + b.h : b.x + b.w) - m;
      const below = placed.filter((v) => v <= mean), above = placed.filter((v) => v > mean);
      const lo2 = below.length ? Math.max(lo, Math.max(...below) + gap) : lo, hi2 = above.length ? Math.min(hi, Math.min(...above) - gap) : hi;
      if (hi2 >= lo2) { lo = lo2; hi = hi2; }
      return { gap, lo, hi };
    };
    const plan = (n: number, mean: number): number[] => {
      const { gap, lo, hi } = room(n, mean);
      if ((n - 1) * gap <= hi - lo) {
        const f0 = Math.min(Math.max(mean - ((n - 1) * gap) / 2, lo), hi - (n - 1) * gap);
        return Array.from({ length: n }, (_, i) => f0 + i * gap);
      }
      return Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / Math.max(1, n - 1));
    };
    // A neighbour the plan would move an end closer to than it was (it was at least MIN_END_GAP away) joins the group.
    let from = first, to = last;
    let pos = plan(to - from + 1, onSide.slice(from, to + 1).reduce((t, g) => t + alongKey(g), 0) / (to - from + 1));
    for (let guard = 0; guard < onSide.length; guard++) {
      const lowN = onSide[from - 1], highN = onSide[to + 1];
      const g = gapFor(to - from + 1) - 0.5;
      if (lowN && pos[0]! - alongKey(lowN) < g) from--;
      else if (highN && alongKey(highN) - pos[pos.length - 1]! < g) to++;
      else break;
      pos = plan(to - from + 1, onSide.slice(from, to + 1).reduce((t, g) => t + alongKey(g), 0) / (to - from + 1));
    }
    // Ordered by where their lines go, so they do not cross.
    const group = onSide.slice(from, to + 1);
    group.forEach((g) => done.add(g));
    const sorted = [...group].sort((p, q) => far(p) - far(q));
    // Each end as near as the gaps allow to where its line goes, so a line across from its other end runs straight (issue 244).
    {
      const { gap, lo, hi } = room(group.length, group.reduce((t, g) => t + alongKey(g), 0) / group.length);
      if ((group.length - 1) * gap <= hi - lo) {
        const want = sorted.map((g) => Math.min(Math.max(far(g), lo), hi));
        for (let i = 0; i < want.length; i++) want[i] = Math.max(want[i]!, i ? want[i - 1]! + gap : lo);
        for (let i = want.length - 1; i >= 0; i--) want[i] = Math.min(want[i]!, i < want.length - 1 ? want[i + 1]! - gap : hi);
        pos = want;
      }
    }
    const items = new Set(group.map((g) => g.it));
    const saved = new Map([...items].map((it) => [it, it.pts.map((q) => ({ ...q }))] as const));
    sorted.forEach((g, i) => {
      const v = pos[i]!;
      const pts = g.it.pts, ei = g.atStart ? 0 : pts.length - 1, ni = g.atStart ? 1 : pts.length - 2;
      const end = pts[ei]!, nb = pts[ni]!;
      if (pts.length === 2 && Math.abs((h ? nb.y : nb.x) - v) < 0.5) { if (h) end.y = v; else end.x = v; return; }
      if (pts.length === 2) {
        // A straight line: jog once in the middle so the other end stays where it is.
        const bent: Pt[] = h
          ? [{ x: end.x, y: v }, { x: (end.x + nb.x) / 2, y: v }, { x: (end.x + nb.x) / 2, y: nb.y }, nb]
          : [{ x: v, y: end.y }, { x: v, y: (end.y + nb.y) / 2 }, { x: nb.x, y: (end.y + nb.y) / 2 }, nb];
        pts.splice(0, pts.length, ...(g.atStart ? bent : bent.reverse()));
        return;
      }
      if (h) { end.y = v; nb.y = v; } else { end.x = v; nb.x = v; }
    });
    for (const it of items) {
      it.pts.splice(0, it.pts.length, ...clean(it.pts));
      if (it.ok && !it.ok(it.pts)) it.pts.splice(0, it.pts.length, ...saved.get(it)!);
    }
    // An end that came to lie across from the other box gets a straight line: the other end moves to meet it (issue 244).
    for (const g of sorted) {
      const pts = g.it.pts;
      if (pts.length < 3) continue;
      const end = pts[g.atStart ? 0 : pts.length - 1]!, other = pts[g.atStart ? pts.length - 1 : 0]!, ob = g.atStart ? g.it.tgt : g.it.src;
      const os = sideOf(other, ob, pts[g.atStart ? pts.length - 2 : 1]);
      if (!os || horiz(os) !== h || (h ? (other.x - end.x) * (e.side === "R" ? 1 : -1) <= 0 : (other.y - end.y) * (e.side === "D" ? 1 : -1) <= 0)) continue;
      const v = h ? end.y : end.x;
      const cc = cornerClear(h ? ob.h : ob.w);
      if (h ? v < ob.y + cc || v > ob.y + ob.h - cc : v < ob.x + cc || v > ob.x + ob.w - cc) continue;
      const moved = h ? { x: other.x, y: v } : { x: v, y: other.y };
      // Not onto another line's end on that side of the other box.
      const crowded = all.some((o) => o !== g.it && [o.pts[0]!, o.pts[o.pts.length - 1]!].some((q, k) => (k ? o.tgt : o.src) === ob && sideOf(q, ob, o.pts[k ? o.pts.length - 2 : 1]) === os && Math.abs(h ? q.y - v : q.x - v) < MIN_END_GAP));
      const straight = g.atStart ? [{ ...end }, moved] : [moved, { ...end }];
      if (crowded || !g.it.ok || !g.it.ok(straight) || (g.it.clear && !g.it.clear(straight))) continue;
      pts.splice(0, pts.length, ...straight);
      // The moved end is settled: a later group on that side keeps clear of it instead of spreading it again.
      const farEnd = ends.find((x) => x.it === g.it && x.atStart !== g.atStart);
      if (farEnd) { farEnd.at = { ...moved }; farEnd.box = ob; farEnd.side = os; done.add(farEnd); }
      else { const add: End = { it: g.it, atStart: !g.atStart, box: ob, side: os, at: { ...moved } }; ends.push(add); done.add(add); }
    }
  }
  uncross(items);
}

/**
 * Two lines that leave one side of a node (at any distance) in the opposite order of where they go cross each other
 * right next to it: their ends swap places when both routes stay orthogonal and pass `ok` (issue 244).
 */
function uncross(items: SpreadItem[]): void {
  type End = { it: SpreadItem; atStart: boolean };
  const endOf = (x: End) => x.it.pts[x.atStart ? 0 : x.it.pts.length - 1]!;
  const farOf = (x: End) => x.it.pts[x.atStart ? x.it.pts.length - 1 : 0]!;
  const list: (End & { box: Box; side: Side })[] = [];
  for (const it of items) {
    if (it.locked || !it.ok || it.pts.length < 2) continue;
    for (const atStart of [true, false]) {
      const box = atStart ? it.src : it.tgt, side = sideOf(it.pts[atStart ? 0 : it.pts.length - 1]!, box, it.pts[atStart ? 1 : it.pts.length - 2]);
      if (side) list.push({ it, atStart, box, side });
    }
  }
  const moveEnd = (x: End, v: number, h: boolean): Pt[] => {
    const pts = x.it.pts.map((q) => ({ ...q })), ei = x.atStart ? 0 : pts.length - 1, ni = x.atStart ? 1 : pts.length - 2;
    if (h) { pts[ei]!.y = v; pts[ni]!.y = v; } else { pts[ei]!.x = v; pts[ni]!.x = v; }
    return clean(pts);
  };
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i]!, b = list[j]!;
    if (a.it === b.it || a.box !== b.box || a.side !== b.side) continue;
    const h = horiz(a.side), k = (p: Pt) => (h ? p.y : p.x);
    const pa = k(endOf(a)), pb = k(endOf(b)), fa = k(farOf(a)), fb = k(farOf(b));
    if (Math.abs(pa - pb) < 1 || Math.abs(fa - fb) < 1 || pa < pb === fa < fb) continue;
    const na = moveEnd(a, pb, h), nb = moveEnd(b, pa, h);
    if (!isOrthogonal(na) || !isOrthogonal(nb) || !a.it.ok!(na) || !b.it.ok!(nb)) continue;
    a.it.pts.splice(0, a.it.pts.length, ...na);
    b.it.pts.splice(0, b.it.pts.length, ...nb);
  }
}

/**
 * Routes of different pairs that run on one line (a shared channel) are pulled apart: the later route's interior
 * segment moves sideways by `step` where `ok` accepts the route and runs on no other route. Routes change in place.
 */
export function separateChannels(items: { pts: Pt[]; pair: string; ok: (pts: Pt[]) => boolean }[], step = 14): void {
  const overlapping = (pts: Pt[], other: Pt[]): boolean => {
    for (let i = 1; i < pts.length; i++) for (let j = 1; j < other.length; j++) if (collinearOverlap(pts[i - 1]!, pts[i]!, other[j - 1]!, other[j]!) > OVERLAP_MIN) return true;
    return false;
  };
  for (let b = 1; b < items.length; b++) {
    const it = items[b]!;
    for (let guard = 0; guard < 4; guard++) {
      const clash = items.slice(0, b).find((o) => o.pair !== it.pair && overlapping(it.pts, o.pts));
      if (!clash) break;
      let moved = false;
      // An interior segment (neither the first nor the last) that lies on the other route.
      for (let i = 2; i <= it.pts.length - 2 && !moved; i++) {
        const p = it.pts[i - 1]!, q = it.pts[i]!;
        if (collinearOverlap(p, q, ...segOf(clash.pts, p, q)) <= OVERLAP_MIN) continue;
        const vert = Math.abs(p.x - q.x) < 0.01;
        for (const d of [step, -step, 2 * step, -2 * step]) {
          const next = it.pts.map((x) => ({ ...x }));
          for (const k of [i - 1, i]) { if (vert) next[k]!.x += d; else next[k]!.y += d; }
          if (!it.ok(next) || items.some((o, oi) => oi !== b && o.pair !== it.pair && overlapping(next, o.pts))) continue;
          it.pts.splice(0, it.pts.length, ...next);
          moved = true;
          break;
        }
      }
      if (!moved) break;
    }
  }
}

/**
 * Two routes of three segments whose middle legs run side by side in one gap and cross each other: the middle legs trade
 * places when that leaves them apart and crosses no more other lines (issue 299: lines into the next column of a wrapped
 * chain). Routes change in place.
 */
export function uncrossLegs(items: { pts: Pt[]; ok: (pts: Pt[]) => boolean }[]): void {
  const crossing = (a: Pt[], b: Pt[]) => { let n = 0; for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) if (segmentsCross(a[i - 1]!, a[i]!, b[j - 1]!, b[j]!)) n++; return n; };
  const total = (k: number, pts: Pt[], skip: number) => items.reduce((t, o, oi) => (oi === k || oi === skip ? t : t + crossing(pts, o.pts)), 0);
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
    const A = items[a]!, B = items[b]!;
    if (A.pts.length !== 4 || B.pts.length !== 4 || !crossing(A.pts, B.pts)) continue;
    const vert = (r: Pt[]) => eq(r[1]!.x, r[2]!.x) && eq(r[0]!.y, r[1]!.y) && eq(r[2]!.y, r[3]!.y);
    const hor = (r: Pt[]) => eq(r[1]!.y, r[2]!.y) && eq(r[0]!.x, r[1]!.x) && eq(r[2]!.x, r[3]!.x);
    const both = vert(A.pts) && vert(B.pts) ? "x" : hor(A.pts) && hor(B.pts) ? "y" : undefined;
    if (!both) continue;
    const swap = (r: Pt[], v: number) => r.map((p, i) => (i === 1 || i === 2 ? { ...p, [both]: v } : { ...p }));
    const na = swap(A.pts, B.pts[1]![both]), nb = swap(B.pts, A.pts[1]![both]);
    if (crossing(na, nb) || !A.ok(na) || !B.ok(nb)) continue;
    if (total(a, na, b) + total(b, nb, a) > total(a, A.pts, b) + total(b, B.pts, a)) continue;
    A.pts.splice(0, 4, ...na);
    B.pts.splice(0, 4, ...nb);
  }
}

function segOf(route: Pt[], p: Pt, q: Pt): [Pt, Pt] {
  for (let j = 1; j < route.length; j++) if (collinearOverlap(p, q, route[j - 1]!, route[j]!) > 0) return [route[j - 1]!, route[j]!];
  return [p, p];
}

export interface StubItem { pts: Pt[]; src: Box; tgt: Box; /** The shortest first and last segments before a bend. */ minStart: number; minEnd: number; ok: (pts: Pt[]) => boolean }

/**
 * Moves the first (or last) bend of a route away from its end node when the segment before it is too short to show
 * the end's decoration or to read as leaving the node (issue 248). The lines leaving one side of a node move together,
 * so the channels they run in keep their order and spacing.
 */
export function lengthenStubs(items: StubItem[]): void {
  type Want = { it: StubItem; start: boolean; len: number; min: number };
  const groups = new Map<string, Want[]>();
  const boxKey = new Map<Box, number>();
  const keyOf = (b: Box) => { if (!boxKey.has(b)) boxKey.set(b, boxKey.size); return boxKey.get(b)!; };
  for (const it of items) {
    const n = it.pts.length;
    if (n < 4) continue;
    for (const start of [true, false]) {
      const [e, b, box, min] = start ? [it.pts[0]!, it.pts[1]!, it.src, it.minStart] : [it.pts[n - 1]!, it.pts[n - 2]!, it.tgt, it.minEnd];
      if (!eq(e.x, b.x) && !eq(e.y, b.y)) continue;
      const side = sideOf(e, box, b);
      if (!side) continue;
      const k = `${keyOf(box)}:${side}`;
      groups.set(k, [...(groups.get(k) ?? []), { it, start, len: Math.abs(e.x - b.x) + Math.abs(e.y - b.y), min }]);
    }
  }
  const seg = (ps: Pt[], a: number, b: number) => Math.abs(ps[a]!.x - ps[b]!.x) + Math.abs(ps[a]!.y - ps[b]!.y);
  for (const g of groups.values()) {
    if (g.every((w) => w.len >= w.min)) continue;
    // Each line moves only as far as it must: to its own minimum, and far enough to keep its gap to the line before it
    // (shortest stub first), so the channels keep their order and spacing.
    const sorted = [...g].sort((a, b) => a.len - b.len);
    const shifts = new Map<Want, number>();
    let prev: { len: number; to: number } | undefined;
    for (const w of sorted) {
      const to = Math.max(w.len, w.min, prev ? prev.to + (w.len - prev.len) : -Infinity);
      shifts.set(w, to - w.len);
      prev = { len: w.len, to };
    }
    const saved = g.map((w) => ({ it: w.it, pts: w.it.pts.map((p) => ({ ...p })) }));
    let failed = false;
    for (const w of g) {
      const shift = shifts.get(w)!, { it, start } = w;
      if (shift <= 0) continue;
      const n = it.pts.length, i = start ? 1 : n - 2, j = start ? 2 : n - 3, e = start ? it.pts[0]! : it.pts[n - 1]!;
      const before = it.pts.map((p) => ({ ...p }));
      const hz = eq(e.y, it.pts[i]!.y), dir = Math.sign(hz ? it.pts[i]!.x - e.x : it.pts[i]!.y - e.y);
      if (dir === 0) { failed = true; break; }
      for (const k of [i, j]) { const q = it.pts[k]!; it.pts[k] = hz ? { x: q.x + dir * shift, y: q.y } : { x: q.x, y: q.y + dir * shift }; }
      // The other end's segment may change too (a route of three segments): it must not get too short.
      const [o, p, min] = start ? [n - 1, n - 2, it.minEnd] : [0, 1, it.minStart];
      const worse = seg(it.pts, o, p) < min && seg(it.pts, o, p) < seg(before, o, p);
      if (!it.ok(it.pts) || worse) { failed = true; break; }
    }
    // One line that cannot move puts the whole side back, so the lines never cross or meet.
    if (failed) for (const s0 of saved) s0.it.pts.splice(0, s0.it.pts.length, ...s0.pts);
  }
}

/**
 * The line under `p` (within `reach`), nearest first. Lines drawn on one route (an item flow merged with its succession,
 * issue 248) are equally near: a press on the one already selected picks the next, so each can be selected.
 */
export function pickEdge(routes: ReadonlyMap<string, readonly Pt[]>, p: Pt, reach: number, selected?: string): string | undefined {
  const hits: { id: string; d: number }[] = [];
  for (const [id, pts] of routes) {
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) best = Math.min(best, ptSegDist(p, pts[i - 1]!, pts[i]!));
    if (best <= reach) hits.push({ id, d: best });
  }
  if (!hits.length) return undefined;
  const min = Math.min(...hits.map((h) => h.d));
  const tied = hits.filter((h) => h.d <= min + 0.5).map((h) => h.id);
  const at = selected === undefined ? -1 : tied.indexOf(selected);
  return tied[(at + 1) % tied.length];
}

function ptSegDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function boundsOfPts(pts: readonly Pt[]): Box {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
const rectDist = (a: Box, b: Box) => Math.hypot(Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w), Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h));

/** Total length that `r` runs within 6 px of, and along, the other routes. */
function nearOverlap(r: readonly Pt[], others: readonly (readonly Pt[])[]): number {
  let n = 0;
  const rb = ptsBounds(r, 6);
  for (const o of others) {
    if (!boundsMeet(rb, o)) continue;
    for (let i = 1; i < r.length; i++) for (let j = 1; j < o.length; j++) n += collinearOverlap(r[i - 1]!, r[i]!, o[j - 1]!, o[j]!, 6);
  }
  return n;
}

export interface DividerEnd { box: Box; /** y offsets of the compartment dividers drawn across the node. */ dividers: readonly number[]; headerH?: number }
export interface DividerItem { pts: Pt[]; src?: DividerEnd | undefined; tgt?: DividerEnd | undefined; ok: (pts: Pt[]) => boolean }

/**
 * Moves an end that meets a left or right side on (or within 4 px of) a compartment divider off it, preferably into
 * the header, so a line never seems to attach to a compartment instead of the box (issue 253). Ends already on that side
 * keep 16 px from the moved one.
 */
export function moveOffDividers(items: DividerItem[], clear = 4): void {
  const endsAt = (box: Box, x: number, skip: DividerItem) => items.flatMap((it) => it === skip ? [] : [it.src?.box === box ? it.pts[0] : undefined, it.tgt?.box === box ? it.pts[it.pts.length - 1] : undefined]).filter((p): p is Pt => !!p && Math.abs(p.x - x) < 1.5);
  for (const it of items) for (const start of [true, false]) {
    const end = start ? it.src : it.tgt, n = it.pts.length;
    if (!end || n < 2) continue;
    const p = start ? it.pts[0]! : it.pts[n - 1]!, q = start ? it.pts[1]! : it.pts[n - 2]!, { box } = end;
    const onSide = Math.abs(p.x - box.x) < 1.5 || Math.abs(p.x - box.x - box.w) < 1.5;
    const bad = (y: number) => end.dividers.some((d) => Math.abs(y - box.y - d) < clear);
    if (!onSide || !eq(p.y, q.y) || !bad(p.y)) continue;
    const others = endsAt(box, p.x, it);
    // The moved end keeps at least the gap it has now to the nearest end on that side (up to 32 px), and at least 16 px.
    const gap = Math.max(16, Math.min(32, ...others.map((o) => Math.abs(o.y - p.y))));
    const lines = items.filter((x) => x !== it).map((x) => x.pts);
    const before = nearOverlap(it.pts, lines);
    let moved = false;
    const top = Math.min(end.headerH ?? Infinity, ...end.dividers);
    // The middle of the header, but not nearer the corner than CORNER_CLEAR where the header leaves room (issue 289).
    const mid = Math.max(top / 2, Math.min(CORNER_CLEAR, top - clear));
    const head = top < box.h - 2 ? [0, -8, 8].map((k) => box.y + mid + k) : [];
    const near = end.dividers.flatMap((d) => [-8, 8, -12, 12].map((k) => box.y + d + k)).sort((a, b) => Math.abs(a - p.y) - Math.abs(b - p.y));
    const far = n === 2 ? (start ? it.tgt : it.src) : undefined;
    // A straight line may stay straight at this height: it keeps CORNER_CLEAR from the far box's corners too (issue 289).
    const straight = (y: number) => n === 2 && (!far || far.box.y + cornerClear(far.box.h) <= y && y <= far.box.y + far.box.h - cornerClear(far.box.h) && !far.dividers.some((d) => Math.abs(y - far.box.y - d) < clear));
    const ys = [...head, ...near];
    for (const y of [...ys.filter(straight), ...ys.filter((v) => !straight(v))]) {
      if (y <= box.y + 4 || y >= box.y + box.h - 4 || bad(y) || others.some((o) => Math.abs(o.y - y) < gap || (o.y - p.y) * (o.y - y) < 0)) continue;
      let c: Pt[];
      if (straight(y)) {
        // A straight line stays straight: both ends move.
        c = [{ x: it.pts[0]!.x, y }, { x: it.pts[1]!.x, y }];
      } else if (n === 2) {
        const mx = (p.x + q.x) / 2;
        c = [{ x: p.x, y }, { x: mx, y }, { x: mx, y: q.y }, { ...q }];
        if (!start) c = [{ ...q }, { x: mx, y: q.y }, { x: mx, y }, { x: p.x, y }];
      } else {
        c = it.pts.map((r) => ({ ...r }));
        const i = start ? 0 : n - 1, j = start ? 1 : n - 2;
        c[i]!.y = y; c[j]!.y = y;
      }
      if (!it.ok(c) || nearOverlap(c, lines) > before) continue;
      it.pts.splice(0, n, ...c);
      moved = true;
      break;
    }
    if (!moved) shiftSide(items, box, p.x, bad);
  }
}

/** Moves every end on one side of a box (with the segment it leaves on) by the same amount, so none is on a divider and their spacing stays. */
function shiftSide(items: DividerItem[], box: Box, x: number, bad: (y: number) => boolean): void {
  const ends: { it: DividerItem; start: boolean }[] = [];
  for (const it of items) for (const start of [true, false]) {
    const end = start ? it.src : it.tgt, n = it.pts.length, p = start ? it.pts[0]! : it.pts[n - 1]!, q = start ? it.pts[1]! : it.pts[n - 2]!;
    if (end?.box === box && Math.abs(p.x - x) < 1.5 && eq(p.y, q.y)) ends.push({ it, start });
  }
  const ys = ends.map(({ it, start }) => (start ? it.pts[0]! : it.pts[it.pts.length - 1]!).y);
  for (const k of [6, -6, 10, -10, 14, -14]) {
    if (ys.some((y) => bad(y + k) || y + k <= box.y + 4 || y + k >= box.y + box.h - 4)) continue;
    const next = ends.map(({ it, start }) => {
      const n = it.pts.length;
      if (n === 2) return undefined;
      const c = it.pts.map((r) => ({ ...r })), i = start ? 0 : n - 1, j = start ? 1 : n - 2;
      c[i]!.y += k; c[j]!.y += k;
      const lines = items.filter((x) => x !== it).map((x) => x.pts);
      return it.ok(c) && nearOverlap(c, lines) <= nearOverlap(it.pts, lines) ? c : undefined;
    });
    if (next.some((c) => !c)) continue;
    ends.forEach(({ it }, i) => it.pts.splice(0, it.pts.length, ...next[i]!));
    return;
  }
}


/** Lines leaving one node toward boxes on one side: the last bend of a line and the first of the next are this far apart at least. */
const FAN_LANE = 12;
const FAN_MIN_LANE = 3;
const FAN_STUB = SETBACK;

export interface FanItem { pts: Pt[]; src: Box; tgt: Box; locked?: boolean; ok: (pts: Pt[]) => boolean }

/** The number of crossings of `pts` with the routes of `others` (orthogonal routes). */
export function crossCount(pts: readonly Pt[], others: readonly (readonly Pt[])[]): number {
  let n = 0;
  for (const o of others) for (let i = 1; i < pts.length; i++) for (let j = 1; j < o.length; j++) if (segmentsCross(pts[i - 1]!, pts[i]!, o[j - 1]!, o[j]!)) n++;
  return n;
}

/**
 * Several lines that leave one side of a node toward nodes in a column (or arrive from one: a fan-in) are re-drawn
 * as a nested fan: their ends are ordered by where the lines go, and the lines going farthest turn nearest the node, so
 * the lines do not cross each other (issue 764). A group is changed only when that leaves fewer crossings and every new
 * route passes `ok`. Routes change in place.
 */
export function fanColumns(items: FanItem[]): void {
  type Group = { hub: Box; side: Side; list: { it: FanItem; atStart: boolean; other: Box }[] };
  const groups = new Map<string, Group>();
  const boxIds = new Map<Box, number>();
  const idOf = (b: Box) => { let k = boxIds.get(b); if (k === undefined) { k = boxIds.size; boxIds.set(b, k); } return k; };
  for (const it of items) {
    if (it.locked || it.pts.length < 2 || it.src === it.tgt) continue;
    for (const atStart of [true, false]) {
      const hub = atStart ? it.src : it.tgt, other = atStart ? it.tgt : it.src;
      // The left or right side when the other box is clear of the node there, else the side facing it.
      const room = (sd: Side) => (sd === "R" ? other.x - (hub.x + hub.w) : sd === "L" ? hub.x - (other.x + other.w) : sd === "D" ? other.y - (hub.y + hub.h) : hub.y - (other.y + other.h));
      const clear = (["R", "L", "D", "U"] as Side[]).filter((sd) => room(sd) >= 2 * FAN_STUB + 2 * FAN_MIN_LANE);
      if (!clear.length) continue;
      const side = clear.find((sd) => sd === "R" || sd === "L") ?? clear[0]!;
      const key = `${idOf(hub)}${side}`;
      const g = groups.get(key) ?? { hub, side, list: [] };
      g.list.push({ it, atStart, other });
      groups.set(key, g);
    }
  }
  const all = [...groups.values()];
  for (const g of all) {
    // An item that is in two groups (both of its ends are hubs) goes with the larger one; on a tie, with the group made first, so it is never re-routed by both.
    const list = g.list.filter((m) => { const rival = all.find((o) => o !== g && o.list.some((x) => x.it === m.it)); return !rival || rival.list.length < g.list.length || (rival.list.length === g.list.length && all.indexOf(g) < all.indexOf(rival)); });
    if (list.length < 2 || new Set(list.map((m) => m.other)).size !== list.length) continue;
    const { hub, side } = g, h = side === "R" || side === "L";
    // Local axes: u runs away from the node, v along its side.
    const toLocal = (p: Pt) => (side === "R" ? { u: p.x - hub.x - hub.w, v: p.y } : side === "L" ? { u: hub.x - p.x, v: p.y } : side === "D" ? { u: p.y - hub.y - hub.h, v: p.x } : { u: hub.y - p.y, v: p.x });
    const toWorld = (u: number, v: number): Pt => (side === "R" ? { x: hub.x + hub.w + u, y: v } : side === "L" ? { x: hub.x - u, y: v } : side === "D" ? { x: v, y: hub.y + hub.h + u } : { x: v, y: hub.y - u });
    const near = (o: Box) => toLocal(side === "R" ? { x: o.x, y: 0 } : side === "L" ? { x: o.x + o.w, y: 0 } : side === "D" ? { x: 0, y: o.y } : { x: 0, y: o.y + o.h }).u;
    const span = (o: Box): [number, number] => (h ? [o.y, o.y + o.h] : [o.x, o.x + o.w]);
    // Where each line meets the other box: where it did when that is on the facing side, else the middle.
    const rows = list.map((m) => {
      const [lo, hi] = span(m.other), cc = cornerClear(hi - lo);
      const end = m.it.pts[m.atStart ? m.it.pts.length - 1 : 0]!, v = toLocal(end).v;
      const e = sideOf(end, m.other) === (side === "R" ? "L" : side === "L" ? "R" : side === "D" ? "U" : "D") ? Math.min(Math.max(v, lo + cc), hi - cc) : (lo + hi) / 2;
      return { m, e, u: near(m.other) };
    }).sort((p, q) => p.e - q.e);
    if (rows.some((r, i) => i && r.e - rows[i - 1]!.e < 4)) continue;
    const [hlo, hhi] = span(hub), n = rows.length, mg = (n - 1) * MIN_END_GAP > hhi - hlo - 2 * cornerClear(hhi - hlo) ? CORNER_FLOOR : cornerClear(hhi - hlo), lo = hlo + mg, hi = hhi - mg;
    const gap = Math.min(MIN_END_GAP, n > 1 ? (hi - lo) / (n - 1) : MIN_END_GAP);
    if (hi - lo < 0 || gap < 0.25) continue;
    const want = rows.map((r) => Math.min(Math.max(r.e, lo), hi));
    for (let i = 0; i < n; i++) want[i] = Math.max(want[i]!, i ? want[i - 1]! + gap : lo);
    for (let i = n - 1; i >= 0; i--) want[i] = Math.min(want[i]!, i < n - 1 ? want[i + 1]! - gap : hi);
    // Lines that bend toward larger v and toward smaller v nest separately; the farther a line goes, the nearer the node it turns.
    const up = rows.map((r, i) => ({ r, s: want[i]! })).filter((x) => x.r.e < x.s - 0.5), down = rows.map((r, i) => ({ r, s: want[i]! })).filter((x) => x.r.e > x.s + 0.5);
    const uMax = Math.min(...rows.map((r) => r.u)) - FAN_STUB, uMin = FAN_STUB;
    const lanes = Math.max(up.length, down.length, 1);
    const sp = Math.min(FAN_LANE, lanes > 1 ? (uMax - uMin) / (lanes - 1) : FAN_LANE);
    if (uMax < uMin || sp < FAN_MIN_LANE) continue;
    const laneOf = new Map<unknown, number>();
    for (const grp of [up, down]) [...grp].sort((p, q) => Math.abs(q.r.e - q.s) - Math.abs(p.r.e - p.s)).forEach((x, k) => laneOf.set(x.r, uMin + k * sp));
    const fresh = new Map<FanItem, Pt[]>();
    let ok = true;
    rows.forEach((r, i) => {
      const s = want[i]!, e = r.e, l = laneOf.get(r);
      const local = l === undefined ? [{ u: 0, v: s }, { u: r.u, v: e }] : [{ u: 0, v: s }, { u: l, v: s }, { u: l, v: e }, { u: r.u, v: e }];
      let pts = clean(local.map((p) => toWorld(p.u, p.v)));
      if (!r.m.atStart) pts = pts.reverse();
      if (!isOrthogonal(pts) || !r.m.it.ok(pts)) ok = false;
      fresh.set(r.m.it, pts);
    });
    if (!ok) continue;
    const mine = new Set(fresh.keys());
    const rest = items.filter((i) => !mine.has(i)).map((i) => i.pts);
    let before = 0, after = 0;
    const olds = [...mine].map((i) => i.pts), news = [...fresh.values()];
    olds.forEach((p, i) => { before += crossCount(p, rest) + crossCount(p, olds.slice(i + 1)); });
    news.forEach((p, i) => { after += crossCount(p, rest) + crossCount(p, news.slice(i + 1)); });
    if (after >= before) continue;
    for (const [it, pts] of fresh) it.pts.splice(0, it.pts.length, ...pts);
  }
}
