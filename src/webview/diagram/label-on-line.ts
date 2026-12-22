/**
 * The last way out of a line's label (#1014): on its own line, whose drawing its ground interrupts. A label that finds no clear place
 * beside its line stands here, never further away. No DOM, no `vscode`.
 */
import type { Box, Pt } from "./geometry.js";
import { boxRouteDist, rectsOverlap } from "./routing.js";

export interface LabelSize { w: number; h: number; lines: string[] }

/** What a label on its line keeps off. */
export interface OnLineRoom {
  /** Whether a box is a place for a label at all: off every node, and inside the drawing. */
  ok: (b: Box) => boolean;
  /** The bounds of each of `others`, when the caller has them. */
  bounds?: (r: readonly Pt[]) => Box;
  /** The other lines, the labels already placed and the arrow heads and diamonds of every line. */
  others: readonly (readonly Pt[])[]; labels: readonly Box[]; heads: readonly Box[];
}

/** How bad a label's place is: 0 it names its line and covers nothing; else the more, the worse. */
export interface LabelPlace { box: Box; lines: string[]; cost: number }

/** What a label may cover when there is no better place: another line, a line's end symbol, a line that runs nearer to its middle than its own (it then reads as that line's name), another label. */
export const COVER = { line: 1, head: 5, misread: 100, label: 1000 } as const;
/** A label on its line keeps this far from other lines, or it covers them. */
const CLEAR = 1.5;
/** The line keeps this far inside the label at its left and right. */
const INSIDE = 8;
/** The free piece of the line at each end of a label on it, where the stretch has room for it. */
const FREE_END = 12;

const near = (a: Box, b: Box, m: number): boolean => a.x < b.x + b.w + m && b.x - m < a.x + a.w && a.y < b.y + b.h + m && b.y - m < a.y + a.h;
const boundsOfLine = (r: readonly Pt[]): Box => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of r) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };

/**
 * The best place of a label on its own line `pts`: the first of `sizes` (as it is, then wrapped) that covers nothing, on the longest
 * stretch, from its middle outwards, centred on the line or, on an upright stretch, moved sideways off the lines beside it. When every
 * place covers something, the one that covers least. Undefined when every place is on a node or outside the drawing.
 */
export function labelOnOwnLine(pts: readonly Pt[], sizes: readonly LabelSize[], room: OnLineRoom): LabelPlace | undefined {
  const segs = pts.slice(1).map((q, i) => ({ p: pts[i]!, q, len: Math.hypot(q.x - pts[i]!.x, q.y - pts[i]!.y) })).filter((s) => s.len > 1).sort((a, b) => b.len - a.len);
  // Only what comes near the line can be covered by a label on it.
  const reach = Math.max(0, ...sizes.map((z) => Math.max(z.w, z.h))) + CLEAR, own = boundsOfLine(pts);
  const others = room.others.map((r) => ({ r, b: (room.bounds ?? boundsOfLine)(r) })).filter((o) => near(o.b, own, reach));
  const labels = room.labels.filter((l) => near(l, own, reach)), heads = room.heads.filter((h) => near(h, own, reach));
  let best: LabelPlace | undefined;
  for (const z of sizes) for (const s of segs) {
    const flat = Math.abs(s.p.y - s.q.y) < 0.5, upright = Math.abs(s.p.x - s.q.x) < 0.5, along = flat ? z.w : z.h;
    // Nearer to an end than FREE_END only when there is no other place; a stretch too short for the label still holds it at its middle.
    const half = Math.max(0, (s.len - along) / 2), step = Math.max(3, half / 12), side = upright ? Math.max(0, z.w / 2 - INSIDE) : 0;
    for (const off of side ? [0, 1, -1, 2, -2, 3, -3, 4, -4].map((n) => (n * side) / 4) : [0]) for (let k = 0; k <= half; k += step) for (const sign of k ? [1, -1] : [1]) {
      const t = 0.5 + (sign * k) / s.len, box = { x: s.p.x + (s.q.x - s.p.x) * t + off - z.w / 2, y: s.p.y + (s.q.y - s.p.y) * t - z.h / 2, w: z.w, h: z.h };
      let cost = k > half - FREE_END ? 0.5 : 0;
      for (const l of labels) if (near(box, l, 2)) cost += COVER.label;
      for (const h of heads) if (rectsOverlap(box, h)) cost += COVER.head;
      if ((best && cost >= best.cost) || !room.ok(box)) continue;
      for (const o of others) if (near(box, o.b, CLEAR) && boxRouteDist(box, o.r) < CLEAR) cost += COVER.line + (off && boxRouteDist({ x: box.x + z.w / 2, y: box.y + z.h / 2, w: 0, h: 0 }, o.r) <= Math.abs(off) ? COVER.misread : 0);
      if (best && cost >= best.cost) continue;
      best = { box, lines: z.lines, cost };
      if (cost === 0) return best;
    }
  }
  return best;
}
