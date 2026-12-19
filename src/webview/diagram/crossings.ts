/**
 * Where two drawn lines cross (D147, D148). One detector serves the hops drawn in `svg.ts` and the crossing metrics the
 * lint reads, so the two always agree. No DOM and no `vscode`.
 */
import type { Box, Pt } from "./geometry.js";

/** Radius of a hop: a semicircle 12 px wide at zoom 1 (the world is scaled by the zoom, so it grows with it). */
export const HOP_RADIUS = 6;
/** A crossing nearer than this to the end of a segment is a junction or a corner, not a crossing. */
const END_EPS = 0.5;
/** A hop keeps this far from the ends of the line it jumps on. */
const END_CLEAR = HOP_RADIUS + 2;

export interface Crossing {
  /** The line drawn earlier (below) and the one drawn later (above); the later one hops. */
  under: string;
  over: string;
  at: Pt;
  /** Index of the segment of `over` and of `under` that the crossing lies on. */
  overSeg: number;
  underSeg: number;
}

/** The point where segments p1-p2 and p3-p4 cross at an angle, away from both of their ends; none when parallel, overlapping or touching. */
export function segmentCrossing(p1: Pt, p2: Pt, p3: Pt, p4: Pt): Pt | undefined {
  const d1x = p2.x - p1.x, d1y = p2.y - p1.y, d2x = p4.x - p3.x, d2y = p4.y - p3.y;
  const den = d1x * d2y - d1y * d2x;
  const l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y);
  if (l1 === 0 || l2 === 0 || Math.abs(den) < 1e-9 * l1 * l2) return undefined;
  const t = ((p3.x - p1.x) * d2y - (p3.y - p1.y) * d2x) / den;
  const u = ((p3.x - p1.x) * d1y - (p3.y - p1.y) * d1x) / den;
  if (t * l1 <= END_EPS || (1 - t) * l1 <= END_EPS || u * l2 <= END_EPS || (1 - u) * l2 <= END_EPS) return undefined;
  return { x: p1.x + t * d1x, y: p1.y + t * d1y };
}

const bbox = (pts: readonly Pt[]) => ({ x0: Math.min(...pts.map((p) => p.x)), x1: Math.max(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), y1: Math.max(...pts.map((p) => p.y)) });

/** Where an interior bend of `a` lies on the inside of a segment of `b` and `a` passes through to the other side: a crossing the segment test (which skips segment ends) misses. */
function bendCrossing(a: readonly Pt[], b: readonly Pt[]): { at: Pt; aSeg: number; bSeg: number } | undefined {
  for (let i = 1; i < a.length - 1; i++) {
    const v = a[i]!;
    for (let j = 1; j < b.length; j++) {
      const p = b[j - 1]!, q = b[j]!, dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy);
      if (len === 0) continue;
      const t = ((v.x - p.x) * dx + (v.y - p.y) * dy) / len;
      if (t <= END_EPS || t >= len - END_EPS || Math.abs((v.x - p.x) * dy - (v.y - p.y) * dx) / len > 0.5) continue;
      // A neighbour on the line itself (a shared trunk) is neither side: the line touches there, it does not pass through.
      const side = (r: Pt) => { const d = (dx * (r.y - p.y) - dy * (r.x - p.x)) / len; return Math.abs(d) < 0.5 ? 0 : d; };
      if (side(a[i - 1]!) * side(a[i + 1]!) < 0) return { at: { x: v.x, y: v.y }, aSeg: i - 1, bSeg: j - 1 };
    }
  }
  return undefined;
}

/** Lines that start or end at one point (within this) leave or meet there: that is a junction, not a crossing (issue 765). */
const SHARED_END = 3;
/** Crossings this close to a shared end are the lines parting from it. */
const SHARED_CLEAR = 12;

/** The end points that two routes share. */
function sharedEnds(a: readonly Pt[], b: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of [a[0]!, a[a.length - 1]!]) for (const q of [b[0]!, b[b.length - 1]!]) if (Math.hypot(p.x - q.x, p.y - q.y) <= SHARED_END) out.push(p);
  return out;
}

/**
 * Every crossing between the routes of different lines. `order` lists the line ids in draw order (a later line is above an
 * earlier one); ids it omits follow in the map's order. The line above hops, so a tie in z-order goes to the later one.
 * A crossing exactly at a bend of one line counts once; one at a line's end point or a shared bend does not.
 */
export function findCrossings(routes: ReadonlyMap<string, readonly Pt[]>, order: readonly string[] = []): Crossing[] {
  const ids = [...order.filter((id) => routes.has(id)), ...[...routes.keys()].filter((id) => !order.includes(id))];
  const boxes = ids.map((id) => bbox(routes.get(id)!));
  const out: Crossing[] = [];
  for (let a = 0; a < ids.length; a++) {
    const pa = routes.get(ids[a]!)!, ba = boxes[a]!;
    if (pa.length < 2) continue;
    for (let b = a + 1; b < ids.length; b++) {
      const bb = boxes[b]!;
      if (bb.x0 > ba.x1 + 1 || bb.x1 < ba.x0 - 1 || bb.y0 > ba.y1 + 1 || bb.y1 < ba.y0 - 1) continue;
      const pb = routes.get(ids[b]!)!;
      if (pb.length < 2) continue;
      const before = out.length;
      const shared = sharedEnds(pa, pb);
      const apart = (at: Pt) => shared.every((p) => Math.hypot(at.x - p.x, at.y - p.y) > SHARED_CLEAR);
      for (let i = 1; i < pa.length; i++) {
        const a0 = pa[i - 1]!, a1 = pa[i]!;
        const ax0 = Math.min(a0.x, a1.x) - 1, ax1 = Math.max(a0.x, a1.x) + 1, ay0 = Math.min(a0.y, a1.y) - 1, ay1 = Math.max(a0.y, a1.y) + 1;
        for (let j = 1; j < pb.length; j++) {
          const b0 = pb[j - 1]!, b1 = pb[j]!;
          if (Math.max(b0.x, b1.x) < ax0 || Math.min(b0.x, b1.x) > ax1 || Math.max(b0.y, b1.y) < ay0 || Math.min(b0.y, b1.y) > ay1) continue;
          const at = segmentCrossing(a0, a1, b0, b1);
          if (at && apart(at)) out.push({ under: ids[a]!, over: ids[b]!, at, underSeg: i - 1, overSeg: j - 1 });
        }
      }
      if (out.length === before) {
        const u = bendCrossing(pa, pb);
        if (u && apart(u.at)) out.push({ under: ids[a]!, over: ids[b]!, at: u.at, underSeg: u.aSeg, overSeg: u.bSeg });
        else if (!u) { const w = bendCrossing(pb, pa); if (w && apart(w.at)) out.push({ under: ids[a]!, over: ids[b]!, at: w.at, underSeg: w.bSeg, overSeg: w.aSeg }); }
      }
    }
  }
  return out;
}

/** Whether hops are drawn (the View menu's "Line hops", on by default). View state: it is never stored with the diagram or the model. */
let hopsOn = true;
export function setHopsEnabled(on: boolean): void { hopsOn = on; }
export function hopsEnabled(): boolean { return hopsOn; }

const cache = new WeakMap<object, { key: string; list: Crossing[] }>();

/** The crossings of drawn lines: a line merged onto another (the same points) is one line, not two. Computed once per routes map and order, so the hops, the metrics and the lint share one scan. */
export function drawnCrossings(routes: ReadonlyMap<string, readonly Pt[]>, order: readonly string[] = []): Crossing[] {
  const key = order.join("\u0000");
  const hit = cache.get(routes);
  if (hit && hit.key === key) return hit.list;
  const seen = new Set<string>(), unique = new Map<string, readonly Pt[]>();
  for (const id of [...order.filter((i) => routes.has(i)), ...[...routes.keys()].filter((i) => !order.includes(i))]) {
    const pts = routes.get(id)!, k = pts.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ");
    if (seen.has(k)) continue;
    seen.add(k);
    unique.set(id, pts);
  }
  const list = findCrossings(unique, order);
  cache.set(routes, { key, list });
  return list;
}

/** The crossings of `list` that a hop can be drawn at: clear of the line's ends, of labels and of each other. */
export function hopsOf(list: readonly Crossing[], routes: ReadonlyMap<string, readonly Pt[]>, labels: readonly Box[] = []): Map<string, Crossing[]> {
  const out = new Map<string, Crossing[]>();
  for (const c of list) {
    const pts = routes.get(c.over)!;
    const a = pts[c.overSeg]!, b = pts[c.overSeg + 1]!;
    // Hops are drawn on upright or level stretches only: an oblique line crosses without one.
    if (a.x !== b.x && a.y !== b.y) continue;
    if (Math.hypot(c.at.x - a.x, c.at.y - a.y) < END_CLEAR || Math.hypot(c.at.x - b.x, c.at.y - b.y) < END_CLEAR) continue;
    const pad = HOP_RADIUS + 1;
    if (labels.some((l) => c.at.x > l.x - pad && c.at.x < l.x + l.w + pad && c.at.y > l.y - pad && c.at.y < l.y + l.h + pad)) continue;
    const mine = out.get(c.over) ?? [];
    if (mine.some((h) => h.overSeg === c.overSeg && Math.hypot(h.at.x - c.at.x, h.at.y - c.at.y) < 2 * HOP_RADIUS + 2)) continue;
    mine.push(c);
    out.set(c.over, mine);
  }
  return out;
}

const f = (n: number): string => String(Math.round(n * 100) / 100);

/** The SVG path of a polyline with a semicircular hop at each of `hops` (crossings on this line's segments). */
export function hoppedPath(pts: readonly Pt[], hops: readonly Crossing[]): string {
  let d = `M${f(pts[0]!.x)},${f(pts[0]!.y)}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    const here = hops.filter((h) => h.overSeg === i - 1).sort((p, q) => Math.hypot(p.at.x - a.x, p.at.y - a.y) - Math.hypot(q.at.x - a.x, q.at.y - a.y));
    for (const h of here) {
      // The jump bulges to the left of a level line (up) and of an upright one, so it is the same way for every line.
      const sweep = ux !== 0 ? (ux > 0 ? 1 : 0) : (uy > 0 ? 0 : 1);
      d += ` L${f(h.at.x - ux * HOP_RADIUS)},${f(h.at.y - uy * HOP_RADIUS)} A${HOP_RADIUS},${HOP_RADIUS} 0 0 ${sweep} ${f(h.at.x + ux * HOP_RADIUS)},${f(h.at.y + uy * HOP_RADIUS)}`;
    }
    d += ` L${f(b.x)},${f(b.y)}`;
  }
  return d;
}
