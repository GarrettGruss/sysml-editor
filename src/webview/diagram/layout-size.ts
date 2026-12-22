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
 * After placement: the side of each line end, by where the partner lies. A partner that lies diagonally can be met on either of two
 * sides: the nearest first, each takes the one it faces most, until that side is full at its largest size (`content` and the cap);
 * the others take the second side, as the router spreads the lines of a hub.
 */
export function realSides(self: { x: number; y: number; w: number; h: number }, partners: readonly { x: number; y: number; w: number; h: number }[], content: { w: number; h: number } = self): EndSides {
  const s: EndSides = { l: 0, r: 0, t: 0, b: 0 };
  const full = Math.max(END_CAP * Math.max(content.w, content.h), self.w, self.h) / END_PITCH - 1;
  const at = partners.map((p) => ({ dx: p.x + p.w / 2 - self.x - self.w / 2, dy: p.y + p.h / 2 - self.y - self.h / 2 }));
  for (const p of at.sort((a, b) => Math.abs(a.dx) + Math.abs(a.dy) - Math.abs(b.dx) - Math.abs(b.dy))) {
    const h = p.dx >= 0 ? "r" : "l", v = p.dy >= 0 ? "b" : "t";
    const [first, second] = Math.abs(p.dx) * self.h >= Math.abs(p.dy) * self.w ? [h, v] as const : [v, h] as const;
    s[s[first] + 1 > full && s[second] < s[first] ? second : first]++;
  }
  return s;
}
