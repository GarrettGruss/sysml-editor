/**
 * Where two drawn lines cross (D147, D148). One detector serves the hops drawn in `svg.ts` and the crossing metrics the
 * lint reads, so the two always agree. No DOM and no `vscode`.
 */
import type { Box, Pt } from "./geometry.js";

/** Radius of a hop: a semicircle 6 px wide at zoom 1 (the world is scaled by the zoom, so it grows with it). */
export const HOP_RADIUS = 3;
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

/**
 * Every crossing between the routes of different lines. `order` lists the line ids in draw order (a later line is above an
 * earlier one); ids it omits follow in the map's order. The line above hops, so a tie in z-order goes to the later one.
 */
export function findCrossings(routes: ReadonlyMap<string, readonly Pt[]>, order: readonly string[] = []): Crossing[] {
  const ids = [...order.filter((id) => routes.has(id)), ...[...routes.keys()].filter((id) => !order.includes(id))];
  const out: Crossing[] = [];
  for (let a = 0; a < ids.length; a++) {
    const pa = routes.get(ids[a]!)!;
    for (let b = a + 1; b < ids.length; b++) {
      const pb = routes.get(ids[b]!)!;
      for (let i = 1; i < pa.length; i++) for (let j = 1; j < pb.length; j++) {
        const at = segmentCrossing(pa[i - 1]!, pa[i]!, pb[j - 1]!, pb[j]!);
        if (at) out.push({ under: ids[a]!, over: ids[b]!, at, underSeg: i - 1, overSeg: j - 1 });
      }
    }
  }
  return out;
}

/** Whether hops are drawn (the View menu's "Line hops", on by default). View state: it is never stored with the diagram or the model. */
let hopsOn = true;
export function setHopsEnabled(on: boolean): void { hopsOn = on; }
export function hopsEnabled(): boolean { return hopsOn; }

/** The crossings of drawn lines: a line merged onto another (the same points) is one line, not two. */
export function drawnCrossings(routes: ReadonlyMap<string, readonly Pt[]>, order: readonly string[] = []): Crossing[] {
  const seen = new Set<string>(), unique = new Map<string, readonly Pt[]>();
  for (const id of [...order.filter((i) => routes.has(i)), ...[...routes.keys()].filter((i) => !order.includes(i))]) {
    const pts = routes.get(id)!, key = pts.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ");
    if (seen.has(key)) continue;
    seen.add(key);
    unique.set(id, pts);
  }
  return findCrossings(unique, order);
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
