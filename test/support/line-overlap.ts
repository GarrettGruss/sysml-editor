/** Stretches of different lines that lie on the same track: for tests of the line router (issue 1016). No DOM, no `vscode`. */
export interface P { x: number; y: number }
export interface Overlap { a: string; b: string; /** Length of the common stretch. */ len: number; /** The track: the x of a vertical or the y of a horizontal stretch. */ at: number; horizontal: boolean }

/** Two stretches this near count as one track (px). */
export const SAME_TRACK = 1;
/** An overlap this long or shorter is a touch, not an overlap (px). */
export const TOUCH = 2;
/** Lines from or to one point may run together this far from it (px). */
export const SHARED_END = 24;

/** The pairs of lines that have stretches on one track, overlapping by more than `TOUCH` px; the longest common stretch of each pair. */
export function overlappingStretches(routes: ReadonlyMap<string, readonly P[]>, opts: { track?: number; touch?: number } = {}): Overlap[] {
  const track = opts.track ?? SAME_TRACK, touch = opts.touch ?? TOUCH;
  const ids = [...routes.keys()];
  const best = new Map<string, Overlap>();
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = routes.get(ids[i]!)!, b = routes.get(ids[j]!)!;
    for (let m = 1; m < a.length; m++) for (let n = 1; n < b.length; n++) {
      const p = a[m - 1]!, q = a[m]!, r = b[n - 1]!, t = b[n]!;
      const ha = Math.abs(p.y - q.y) < 0.01, hb = Math.abs(r.y - t.y) < 0.01;
      if (ha !== hb) continue;
      const [ax, bx] = ha ? [p.y, r.y] : [p.x, r.x];
      if (Math.abs(ax - bx) > track) continue;
      const [a0, a1, b0, b1] = ha ? [Math.min(p.x, q.x), Math.max(p.x, q.x), Math.min(r.x, t.x), Math.max(r.x, t.x)] : [Math.min(p.y, q.y), Math.max(p.y, q.y), Math.min(r.y, t.y), Math.max(r.y, t.y)];
      const len = Math.min(a1, b1) - Math.max(a0, b0);
      if (len <= touch) continue;
      // The common stretch begins at an end of both lines.
      const lo = Math.max(a0, b0), hi = Math.min(a1, b1), ends = (l: readonly P[]) => [l[0]!, l[l.length - 1]!].filter((e) => Math.abs((ha ? e.y : e.x) - ax) <= SAME_TRACK).map((e) => (ha ? e.x : e.y));
      if (len <= SHARED_END && [lo, hi].some((v) => [a, b].every((l) => ends(l).some((e) => Math.abs(e - v) <= SAME_TRACK)))) continue;
      const key = ids[i] + "\u0000" + ids[j], had = best.get(key);
      if (!had || len > had.len) best.set(key, { a: ids[i]!, b: ids[j]!, len: Math.round(len), at: ax, horizontal: ha });
    }
  }
  return [...best.values()];
}

/** The pairs of lines with parallel stretches less than `apart` px from each other over more than `length` px, not counting the first 24 px from an end they share: read as one line (issue 1016). */
export const nearStretches = (routes: ReadonlyMap<string, readonly P[]>, apart: number, length: number): Overlap[] => overlappingStretches(routes, { track: apart - 0.01, touch: length });
