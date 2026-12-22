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
/** Two lines that start or end at one point (a vertex of a decision, a port) may run together this far from it (px): it may have more lines than places for them. */
export const SHARED_END = 24;
/** Stretches less than this far apart (px) over more than `NEAR_LENGTH` px look like one line. */
export const NEAR = 4;
export const NEAR_LENGTH = 24;
/** Stretches nearer than `KEEP_APART` over this length or less are left as they are (px). */
export const SHORT = 12;
/** The least distance wanted between parallel lines that run side by side (px); a stretch is moved this far first. */
export const KEEP_APART = 8;
/** The farthest a stretch is moved (px). */
const FARTHEST = 96;
/** An end moved along its node's side keeps this far from the corners (px). */
const END_CORNER = 8;
/** A neighbouring stretch must keep at least this much of its length when a stretch is moved (px). */
const MIN_LEG = 6;

const flat = (p: Pt, q: Pt) => Math.abs(p.y - q.y) < 0.01;

/** Whether stretch `m` of `a` and stretch `n` of `b` (from point m-1 to m) both begin at one common end of the two lines. */
function fromSharedEnd(a: readonly Pt[], m: number, b: readonly Pt[], n: number): boolean {
  const ends = (r: readonly Pt[], i: number) => [...(i === 1 ? [r[0]!] : []), ...(i === r.length - 1 ? [r[i]!] : [])];
  return ends(a, m).some((p) => ends(b, n).some((q) => Math.abs(p.x - q.x) <= SAME_TRACK && Math.abs(p.y - q.y) <= SAME_TRACK));
}

/** The length by which stretches of `a` and `b` that are at most `track` px apart overlap, the longest such stretch; 0 for `touch` px or less, or for `SHARED_END` px from an end they share. `only`: just that stretch of `a`. */
export function overlapBetween(a: readonly Pt[], b: readonly Pt[], track = SAME_TRACK, only?: number, touch = TOUCH): number {
  let best = 0;
  for (let m = only ?? 1; m < (only === undefined ? a.length : only + 1); m++) for (let n = 1; n < b.length; n++) {
    const p = a[m - 1]!, q = a[m]!, r = b[n - 1]!, t = b[n]!, h = flat(p, q);
    if (h !== flat(r, t)) continue;
    const [u, v] = h ? [p.y, r.y] : [p.x, r.x];
    if (Math.abs(u - v) > track) continue;
    const len = h ? Math.min(Math.max(p.x, q.x), Math.max(r.x, t.x)) - Math.max(Math.min(p.x, q.x), Math.min(r.x, t.x)) : Math.min(Math.max(p.y, q.y), Math.max(r.y, t.y)) - Math.max(Math.min(p.y, q.y), Math.min(r.y, t.y));
    if (len > touch && len > best && !(len <= SHARED_END && fromSharedEnd(a, m, b, n))) best = len;
  }
  return Math.round(best);
}

/** The length over which `a` and `b` are read as one line: on one track, or less than `NEAR` px apart over more than `NEAR_LENGTH` px; 0 when they are told apart. */
export const readAsOne = (a: readonly Pt[], b: readonly Pt[], only?: number): number => overlapBetween(a, b, SAME_TRACK, only) || overlapBetween(a, b, NEAR - 0.01, only, NEAR_LENGTH);
/** The length over which `a` and `b` run side by side nearer than `KEEP_APART`. */
const crowded = (a: readonly Pt[], b: readonly Pt[], only?: number): number => overlapBetween(a, b, KEEP_APART - 0.01, only, SHORT);

interface Bounds { x0: number; x1: number; y0: number; y1: number }
const boundsOf = (r: readonly Pt[]): Bounds => ({ x0: Math.min(...r.map((p) => p.x)), x1: Math.max(...r.map((p) => p.x)), y0: Math.min(...r.map((p) => p.y)), y1: Math.max(...r.map((p) => p.y)) });
/** Whether two bounds are more than `by` px from each other. */
const apart = (p: Bounds, q: Bounds, by: number): boolean => p.x0 > q.x1 + by || q.x0 > p.x1 + by || p.y0 > q.y1 + by || q.y0 > p.y1 + by;

/** The pairs of routes (by index) that are read as one line over some length (`readAsOne`), with that length. */
export function overlapsOf(routes: readonly (readonly Pt[])[], pairs?: (i: number, j: number) => boolean): { a: number; b: number; len: number }[] {
  const out: { a: number; b: number; len: number }[] = [];
  const bounds = routes.map(boundsOf);
  for (let i = 0; i < routes.length; i++) for (let j = i + 1; j < routes.length; j++) {
    if (apart(bounds[i]!, bounds[j]!, NEAR)) continue;
    if (pairs && !pairs(i, j)) continue;
    const len = readAsOne(routes[i]!, routes[j]!);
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
  /** The route in the file, when a pass of the drawing changed it: the first place to go back to. */
  stored?: readonly Pt[] | undefined;
  /** The other nodes: a changed route does not run along their borders more than before. */
  borders?: readonly Box[];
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
  for (const [a, b] of [[i - 2, i - 1], [i, i + 1]] as const) {
    if (a < 0 || b > last) continue;
    const was = h ? r[b]!.y - r[a]!.y : r[b]!.x - r[a]!.x, now = h ? out[b]!.y - out[a]!.y : out[b]!.x - out[a]!.x;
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

/** `r` with its first (or last) stretch moved `d` px across from `SHARED_END` px off the end on, which itself stays; undefined for a straight line or a short stretch. */
function jogged(it: OverlapItem, d: number, start: boolean): Pt[] | undefined {
  const r = start ? it.pts : [...it.pts].reverse();
  if (r.length < 3) return undefined;
  const [p, q, n] = r as [Pt, Pt, Pt], h = flat(p, q), along = h ? q.x - p.x : q.y - p.y, across = h ? n.y - q.y : n.x - q.x;
  if (Math.abs(along) < SHARED_END + MIN_LEG || Math.sign(across - d) !== Math.sign(across) || Math.abs(across - d) < MIN_LEG) return undefined;
  const at = Math.sign(along) * SHARED_END, a = h ? { x: p.x + at, y: p.y } : { x: p.x, y: p.y + at };
  const out = [{ ...p }, a, h ? { x: a.x, y: a.y + d } : { x: a.x + d, y: a.y }, h ? { x: q.x, y: q.y + d } : { x: q.x + d, y: q.y }, ...r.slice(2).map((x) => ({ ...x }))];
  if (!start) out.reverse();
  return it.ok(out) ? out : undefined;
}

/** The length over which `r` runs along a border of `boxes`, nearer than KEEP_APART. */
function hugging(r: readonly Pt[], boxes: readonly Box[]): number {
  let n = 0;
  for (let i = 1; i < r.length; i++) {
    const p = r[i - 1]!, q = r[i]!, h = flat(p, q), v = h ? p.y : p.x, lo = h ? Math.min(p.x, q.x) : Math.min(p.y, q.y), hi = h ? Math.max(p.x, q.x) : Math.max(p.y, q.y);
    for (const b of boxes) {
      const [a0, a1, s0, s1] = h ? [b.y, b.y + b.h, b.x, b.x + b.w] : [b.x, b.x + b.w, b.y, b.y + b.h];
      if (Math.abs(v - a0) < KEEP_APART || Math.abs(v - a1) < KEEP_APART) n += Math.max(0, Math.min(hi, s1) - Math.max(lo, s0));
    }
  }
  return n;
}

const lexLess = (a: readonly number[], b: readonly number[]): boolean => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! < b[i]!; return false; };
const crossings = (r: readonly Pt[], others: readonly (readonly Pt[])[]) => others.reduce((n, o) => n + Number(routesCross(r, o)), 0);

/**
 * Moves stretches of automatic lines away from other lines: each stretch on another line's track, or nearer than KEEP_APART beside it, goes
 * to the nearest place where it is told apart. A crossing more is taken only for a pair that is no longer on one track. Whatever cannot move stays.
 * The routes of `items` are changed in place.
 */
export function separateOverlaps(items: OverlapItem[], skip?: (i: number, j: number) => boolean): void {
  const bounds = items.map((x) => boundsOf(x.pts));
  // Small moves first: of two lines the one that has room on its own side moves, and only then one passes over the other.
  for (const most of [KEEP_APART - 0.01, FARTHEST]) for (let round = 0; round < 6; round++) {
    let moved = false;
    for (let a = 0; a < items.length; a++) {
      const it = items[a]!;
      if (!it.movable || it.pts.length < 2) continue;
      const reach = boundsOf(it.stored ? [...it.pts, ...it.stored] : it.pts);
      // Only lines a changed route can come near to: a stretch moves at most FARTHEST px.
      const others = items.filter((x, k) => k !== a && !apart(reach, bounds[k]!, FARTHEST + KEEP_APART) && !(skip && skip(a, k))).map((x) => x.pts);
      if (!others.some((o) => overlapBetween(it.pts, o) > 0 || crowded(it.pts, o) > 0)) continue;
      const sum = (f: (o: readonly Pt[]) => number) => others.reduce((n, o) => n + f(o), 0);
      // How bad a route is, worst first: on another line's track, read as one with it, nearer than wanted.
      const levelOf = (r: readonly Pt[]) => [sum((o) => overlapBetween(r, o)), sum((o) => readAsOne(r, o)), sum((o) => crowded(r, o))];
      const on = (r: readonly Pt[]) => others.filter((o) => overlapBetween(r, o) > 0).length;
      const now = levelOf(it.pts);
      const base = crossings(it.pts, others);
      const along = hugging(it.pts, it.borders ?? []);
      // Two lines that end at different points of a side do not get one point.
      const meets = (r: readonly Pt[]) => [r[0]!, r[r.length - 1]!].reduce((n, p) => n + others.filter((o) => [o[0]!, o[o.length - 1]!].some((q) => Math.abs(p.x - q.x) <= SAME_TRACK && Math.abs(p.y - q.y) <= SAME_TRACK)).length, 0);
      const shared = meets(it.pts);
      let best = undefined as { r: Pt[]; key: number[] } | undefined;
      const consider = (r: Pt[] | undefined, far: number) => {
        if (!r || far > most) return;
        const level = levelOf(r);
        if (!lexLess(level, now) || meets(r) > shared || hugging(r, it.borders ?? []) > along) return;
        // An overlap is worse than a crossing: a crossing more is accepted for each pair of lines no longer on one track, not for a distance.
        const cross = crossings(r, others) - base;
        if (cross > on(it.pts) - on(r)) return;
        const key = [...level.slice(0, 2), cross, Math.max(0, r.length - it.pts.length), level[2]!, far];
        if (!best || lexLess(key, best.key)) best = { r, key };
      };
      if (it.stored) consider(it.stored.map((p) => ({ x: p.x, y: p.y })), 0);
      const last = it.pts.length - 1;
      const onTrack = (i: number) => i >= 1 && i <= last && others.some((o) => overlapBetween(it.pts, o, SAME_TRACK, i) > 0 || crowded(it.pts, o, i) > 0);
      for (let i = 1; i <= last; i++) {
        const steps = onTrack(i) ? [KEEP_APART, -KEEP_APART, 16, -16, 24, -24, 32, -32, 48, -48, 64, -64, FARTHEST, -FARTHEST] : [];
        // Exactly as far as wanted from each line it runs too near to.
        if (steps.length) {
          const p = it.pts[i - 1]!, q = it.pts[i]!, level = flat(p, q), at = level ? p.y : p.x;
          for (const o of others) for (let n = 1; n < o.length; n++) if (flat(o[n - 1]!, o[n]!) === level) {
            const v = level ? o[n]!.y : o[n]!.x;
            if (Math.abs(v - at) < 2 * KEEP_APART) for (const d of [v - KEEP_APART - at, v + KEEP_APART - at]) if (d !== 0 && !steps.includes(d)) steps.push(d);
          }
        }
        // The first stretch lies on that of another line from the same end: the line turns off nearer to the end.
        const h = flat(it.pts[i - 1]!, it.pts[i]!), at = (p: Pt) => (h ? p.y : p.x);
        for (const [end, leg] of [[0, 1], [last, last]] as const) if (i === (end ? last - 1 : 2) && i !== leg && onTrack(leg)) {
          const from = at(it.pts[end]!), now = at(it.pts[i]!), dir = Math.sign(now - from);
          for (const n of [SHARED_END, 16]) if (Math.abs(now - from) > n) steps.push(from + dir * n - now);
        }
        for (const d of steps) {
          consider(shifted(it, i, d), Math.abs(d));
          if (i === 1) consider(jogged(it, d, true), Math.abs(d));
          if (i === last) consider(jogged(it, d, false), Math.abs(d));
        }
      }
      if (best) { it.pts.splice(0, it.pts.length, ...best.r); bounds[a] = boundsOf(it.pts); moved = true; }
    }
    if (!moved) break;
  }
}
