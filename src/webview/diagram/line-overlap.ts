/**
 * Lines that lie on top of each other (issue 1016). A reader cannot tell which of two lines that share a track goes where, so the drawing
 * has none: `overlapsOf` finds the stretches of different lines on one track (the readability bar names them, `line-overlap`), and
 * `separateOverlaps` moves a stretch of an automatic line onto a free track, the last step of the drawing of the routes. No DOM, no `vscode`.
 */
import type { Box, Pt } from "./geometry.js";
import { routesCross } from "./channel-router.js";

/** Stretches this near count as one track (px). */
export const SAME_TRACK = 1;
/** A common stretch this long or shorter is a touch, not an overlap (px). */
export const TOUCH = 2;
/** The least distance wanted between parallel lines that run side by side (px); a stretch is moved this far first. */
export const KEEP_APART = 8;
/** An end moved along its node's side keeps this far from the corners (px). */
const END_CORNER = 8;
/** A neighbouring stretch must keep at least this much of its length when a stretch is moved (px). */
const MIN_LEG = 6;

const flat = (p: Pt, q: Pt) => Math.abs(p.y - q.y) < 0.01;

/** The length by which stretches of `a` and `b` that are at most `track` px apart overlap, the longest such stretch; 0 for a touch. */
export function overlapBetween(a: readonly Pt[], b: readonly Pt[], track = SAME_TRACK): number {
  let best = 0;
  for (let m = 1; m < a.length; m++) for (let n = 1; n < b.length; n++) {
    const p = a[m - 1]!, q = a[m]!, r = b[n - 1]!, t = b[n]!, h = flat(p, q);
    if (h !== flat(r, t)) continue;
    const [u, v] = h ? [p.y, r.y] : [p.x, r.x];
    if (Math.abs(u - v) > track) continue;
    const len = h ? Math.min(Math.max(p.x, q.x), Math.max(r.x, t.x)) - Math.max(Math.min(p.x, q.x), Math.min(r.x, t.x)) : Math.min(Math.max(p.y, q.y), Math.max(r.y, t.y)) - Math.max(Math.min(p.y, q.y), Math.min(r.y, t.y));
    if (len > TOUCH && len > best) best = len;
  }
  return Math.round(best);
}

/** The pairs of routes (by index) that have a stretch on one track, with the length of the longest common stretch. */
export function overlapsOf(routes: readonly (readonly Pt[])[], pairs?: (i: number, j: number) => boolean): { a: number; b: number; len: number }[] {
  const out: { a: number; b: number; len: number }[] = [];
  const bounds = routes.map((r) => ({ x0: Math.min(...r.map((p) => p.x)), x1: Math.max(...r.map((p) => p.x)), y0: Math.min(...r.map((p) => p.y)), y1: Math.max(...r.map((p) => p.y)) }));
  for (let i = 0; i < routes.length; i++) for (let j = i + 1; j < routes.length; j++) {
    const p = bounds[i]!, q = bounds[j]!;
    if (p.x0 > q.x1 + SAME_TRACK || q.x0 > p.x1 + SAME_TRACK || p.y0 > q.y1 + SAME_TRACK || q.y0 > p.y1 + SAME_TRACK) continue;
    if (pairs && !pairs(i, j)) continue;
    const len = overlapBetween(routes[i]!, routes[j]!);
    if (len > 0) out.push({ a: i, b: j, len });
  }
  return out;
}

export interface OverlapItem {
  pts: Pt[];
  /** Ends of the line. */
  src: Box; tgt: Box;
  /** The route may be changed (an automatic line); else it only keeps others off. */
  movable: boolean;
  /** An end that stays where it is (a port, a snap point). */
  lockStart?: boolean; lockEnd?: boolean;
  /** Whether a changed route is still a good line (fits its ends, runs through no node). */
  ok: (pts: Pt[]) => boolean;
}

/** `r` with its stretch `i` (from point i-1 to i) moved `d` px across; undefined when a neighbour would vanish or turn back, or an end would leave its side. */
function shifted(it: OverlapItem, i: number, d: number): Pt[] | undefined {
  const r = it.pts, last = r.length - 1;
  if ((i === 1 && it.lockStart) || (i === last && it.lockEnd)) return undefined;
  const h = flat(r[i - 1]!, r[i]!);
  const out = r.map((p, k) => (k === i - 1 || k === i ? (h ? { x: p.x, y: p.y + d } : { x: p.x + d, y: p.y }) : { ...p }));
  // The stretches on either side keep their direction and some length.
  for (const [a, b, k] of [[i - 2, i - 1, i - 1], [i, i + 1, i]] as const) {
    if (a < 0 || b > last) continue;
    const was = h ? r[b]!.y - r[a]!.y : r[b]!.x - r[a]!.x, now = h ? out[b]!.y - out[a]!.y : out[b]!.x - out[a]!.x;
    void k;
    if (Math.sign(was) !== Math.sign(now) || Math.abs(now) < MIN_LEG) return undefined;
  }
  // An end that moved along its node's side stays off the corners.
  for (const [k, box] of [[0, it.src], [last, it.tgt]] as const) {
    if (k !== i - 1 && k !== i) continue;
    const p = out[k]!, vertical = Math.abs(p.x - box.x) < 1.5 || Math.abs(p.x - box.x - box.w) < 1.5;
    const [v, lo, hi] = vertical ? [p.y, box.y, box.y + box.h] : [p.x, box.x, box.x + box.w];
    const room = Math.min(END_CORNER, (hi - lo) / 4);
    if (v < lo + room || v > hi - room) return undefined;
  }
  return it.ok(out) ? out : undefined;
}

const lexLess = (a: readonly number[], b: readonly number[]): boolean => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! < b[i]!; return false; };
const crossings = (r: readonly Pt[], others: readonly (readonly Pt[])[]) => others.reduce((n, o) => n + Number(routesCross(r, o)), 0);

/**
 * Moves stretches of automatic lines off the tracks of other lines: each stretch that lies on another line's track goes to the nearest
 * track (KEEP_APART first, then farther) where it overlaps nothing and crosses nothing more than before. Whatever cannot move stays.
 * `fixed` are routes that only keep others off. The routes of `items` are changed in place.
 */
export function separateOverlaps(items: OverlapItem[], fixed: readonly (readonly Pt[])[] = [], skip?: (i: number, j: number) => boolean): void {
  for (let round = 0; round < 6; round++) {
    let moved = false;
    for (let a = 0; a < items.length; a++) {
      const it = items[a]!;
      if (!it.movable || it.pts.length < 2) continue;
      const others = [...items.filter((_, k) => k !== a && !(skip && skip(a, k))).map((x) => x.pts), ...fixed];
      const hits = (r: readonly Pt[], track: number) => others.reduce((n, o) => n + overlapBetween(r, o, track), 0);
      if (!hits(it.pts, SAME_TRACK)) continue;
      const base = crossings(it.pts, others);
      const now = hits(it.pts, SAME_TRACK), pairsNow = others.filter((o) => overlapBetween(it.pts, o) > 0).length;
      let best: { r: Pt[]; key: number[] } | undefined;
      for (let i = 1; i < it.pts.length; i++) {
        if (!others.some((o) => overlapBetween([it.pts[i - 1]!, it.pts[i]!], o) > 0)) continue;
        for (const d of [KEEP_APART, -KEEP_APART, 16, -16, 24, -24, 32, -32, 48, -48, 64, -64, 96, -96]) {
          const r = shifted(it, i, d);
          if (!r) continue;
          const over = hits(r, SAME_TRACK);
          if (over >= now) continue;
          // An overlap is worse than a crossing: a crossing more is accepted for each pair of lines that no longer overlap.
          const cross = crossings(r, others) - base;
          if (cross > pairsNow - others.filter((o) => overlapBetween(r, o) > 0).length) continue;
          const key = [over, cross, hits(r, KEEP_APART - 1), Math.abs(d)];
          if (!best || lexLess(key, best.key)) best = { r, key };
        }
      }
      if (best) { it.pts.splice(0, it.pts.length, ...best.r); moved = true; }
    }
    if (!moved) break;
  }
}
