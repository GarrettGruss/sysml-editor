/** Node size from the number of lines that end on it (D220, #898). */

/** Least distance between two line ends on one side, plus the margin at both ends of the side (TBR). */
export const END_PITCH = 16;
/** A side is never made longer than this many times the larger content side (TBR); above it the ends are closer. */
export const END_CAP = 2.5;

/**
 * The length a side needs for `ends` line ends: `ends * 16 + 16`, but only when the content side cannot hold them at that pitch already ((ends - 1) * 16 > side),
 * so a node with few lines keeps its size. Capped at 2.5 times the larger content side.
 */
export function edgeNeed(ends: number, content: { w: number; h: number }, contentSide: number): number {
  if ((ends - 1) * END_PITCH <= contentSide) return 0;
  return Math.min(ends * END_PITCH + END_PITCH, Math.ceil(END_CAP * Math.max(content.w, content.h)));
}

export type EndSides = { l: number; r: number; t: number; b: number };

/** The size a node needs: width from the top and bottom sides, height from the left and right sides. */
export function sizeNeed(s: EndSides, content: { w: number; h: number }): { w: number; h: number } {
  return {
    w: Math.max(edgeNeed(s.t, content, content.w), edgeNeed(s.b, content, content.w)),
    h: Math.max(edgeNeed(s.l, content, content.h), edgeNeed(s.r, content, content.h)),
  };
}

/** Before placement: half the lines (rounded up) on each of the two sides facing the flow. */
export function estimateSides(ends: number, down: boolean): EndSides {
  const half = Math.ceil(ends / 2);
  return down ? { l: 0, r: 0, t: half, b: half } : { l: half, r: half, t: 0, b: 0 };
}

/**
 * After placement: the side of each line end, by where the partner lies. A partner level with the node, or right above or below it,
 * is met on the side facing it. One that lies diagonally can be met on either of two sides: the nearest first, each takes the side
 * with the fewest ends so far, as the router spreads the lines of a hub over its sides.
 */
export function realSides(self: { x: number; y: number; w: number; h: number }, partners: readonly { x: number; y: number; w: number; h: number }[]): EndSides {
  const s: EndSides = { l: 0, r: 0, t: 0, b: 0 };
  const cx = self.x + self.w / 2, cy = self.y + self.h / 2;
  const at = partners.map((p) => ({ dx: p.x + p.w / 2 - cx, dy: p.y + p.h / 2 - cy }));
  const level = (p: { dy: number }) => Math.abs(p.dy) <= self.h / 2, inLine = (p: { dx: number }) => Math.abs(p.dx) <= self.w / 2;
  for (const p of at) if (level(p)) s[p.dx >= 0 ? "r" : "l"]++; else if (inLine(p)) s[p.dy >= 0 ? "b" : "t"]++;
  const far = (p: { dx: number; dy: number }) => Math.abs(p.dx) + Math.abs(p.dy);
  for (const p of at.filter((p) => !level(p) && !inLine(p)).sort((a, b) => far(a) - far(b))) {
    const h = p.dx >= 0 ? "r" : "l", v = p.dy >= 0 ? "b" : "t";
    s[s[h] < s[v] ? h : v]++;
  }
  return s;
}
