/**
 * Self-transitions (design D24): each one gets its own loop outside the node, on the right, left, bottom and top
 * border in turn; several loops on one side nest and grow outward. The labels of a side are wrapped and stacked
 * beyond its outermost loop, so no two labels overlap. No DOM: the same plan sizes the space the layout reserves.
 */
import { wrapText, type Box, type Measure, type Pt } from "./geometry.js";
import { LABEL_LINE } from "./labels.js";

/** Default label width; a label is wrapped to it. */
export const LABEL_WRAP_W = 200;
/** First loop's distance from the border, and the growth for each further loop on the same side. */
const LOOP_D0 = 24;
const LOOP_STEP = 14;
const LABEL_GAP = 6;
const STACK_GAP = 3;
/** The least height of a loop that stands beside others on its side. */
const MIN_LOOP = 16;

export interface SelfLoop {
  pts: Pt[];
  /** The label's box (when the edge has a label) and its wrapped lines. */
  label?: Box;
  lines: string[];
}

/** The space between a self loop and its node. It is not a place for the end of another line, nor for a line to run through (issue 1037). */
export function loopSpace(pts: readonly Pt[]): Box {
  const x = Math.min(...pts.map((p) => p.x)), y = Math.min(...pts.map((p) => p.y));
  return { x, y, w: Math.max(...pts.map((p) => p.x)) - x, h: Math.max(...pts.map((p) => p.y)) - y };
}

export interface LoopExtent { l: number; r: number; t: number; b: number }

/** The lines of an automatically placed label and the box size they need. */
export function labelSize(text: string, measure: Measure, wrapW = LABEL_WRAP_W): { lines: string[]; w: number; h: number } {
  const lines = wrapText(text, wrapW, measure, "small", true);
  return { lines, w: Math.ceil(Math.max(...lines.map((l) => measure(l, "small")))) + 4, h: Math.max(13, lines.length * LABEL_LINE + 1) };
}

type LoopSide = "R" | "L" | "B" | "T";
const ALL_SIDES: readonly LoopSide[] = ["R", "L", "B", "T"];

/** Top-to-bottom views keep the top and bottom borders free for the flow lines: their loops are on the sides only. */
export const loopSidesFor = (kind: string): readonly LoopSide[] => (kind === "actionFlow" || kind === "stateTransition" ? ["R", "L"] : ALL_SIDES);

/** The height of one loop among others on its side, with its label beside it. */
const slotOf = (texts: readonly ({ h: number } | undefined)[]): number => Math.max(MIN_LOOP, ...texts.map((s) => s?.h ?? 0)) + LABEL_GAP;
/** The free piece of a node's side above its first loop and below its last. */
const SIDE_END = 6;

/** The height a node needs for its loops to stand one above the other on each side, each with its label beside it (#1014); 0 when no side has more than one. */
export function loopHeight(labels: readonly (string | undefined)[], measure: Measure, sides: readonly LoopSide[] = ALL_SIDES): number {
  return Math.max(0, ...sides.map((side, k) => {
    const mine = labels.filter((_, i) => i % sides.length === k);
    if ((side !== "R" && side !== "L") || mine.length < 2 || !mine.some(Boolean)) return 0;
    return slotOf(mine.map((l) => (l ? labelSize(l, measure) : undefined))) * mine.length + 2 * SIDE_END;
  }));
}

/** Loops and labels for the self-transitions of one node, in order (`labels[i]` is the label of loop i, if any). */
export function planSelfLoops(box: Box, labels: readonly (string | undefined)[], measure: Measure, sides: readonly LoopSide[] = ALL_SIDES): SelfLoop[] {
  const out: SelfLoop[] = labels.map(() => ({ pts: [], lines: [] }));
  const bySide = new Map<LoopSide, number[]>();
  labels.forEach((_, i) => {
    const s = sides[i % sides.length]!;
    bySide.set(s, [...(bySide.get(s) ?? []), i]);
  });
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  for (const [side, ids] of bySide) {
    const n = ids.length;
    const horizontal = side === "R" || side === "L";
    const half = Math.max(3, (horizontal ? box.h : box.w) / 2 - SIDE_END);
    const dir = side === "R" || side === "B" ? 1 : -1;
    const edge = side === "R" ? box.x + box.w : side === "L" ? box.x : side === "B" ? box.y + box.h : box.y;
    // Side by side when each loop has room for its own label beside it: beyond nested loops, the label of the inner one is nearer to the outer (#1014).
    const texts = ids.map((id) => (labels[id] ? labelSize(labels[id]!, measure) : undefined)), slot = slotOf(texts);
    if (horizontal && n > 1 && texts.some(Boolean) && slot * n <= 2 * half) {
      ids.forEach((id, j) => {
        const y = cy - half + ((2 * j + 1) * half) / n, hs = half / n - LABEL_GAP / 2, x = edge + dir * LOOP_D0, s = texts[j];
        out[id] = { pts: [{ x: edge, y: y - hs }, { x, y: y - hs }, { x, y: y + hs }, { x: edge, y: y + hs }], lines: s?.lines ?? [], ...(s ? { label: { x: side === "R" ? x + LABEL_GAP : x - LABEL_GAP - s.w, y: y - s.h / 2, w: s.w, h: s.h } } : {}) };
      });
      continue;
    }
    const reach = (j: number) => LOOP_D0 + LOOP_STEP * j;
    ids.forEach((id, j) => {
      const hs = (half * (j + 1)) / n;
      const d = dir * reach(j);
      out[id]!.pts = horizontal
        ? [{ x: edge, y: cy - hs }, { x: edge + d, y: cy - hs }, { x: edge + d, y: cy + hs }, { x: edge, y: cy + hs }]
        : [{ x: cx - hs, y: edge }, { x: cx - hs, y: edge + d }, { x: cx + hs, y: edge + d }, { x: cx + hs, y: edge }];
    });
    // The labels of the side, stacked beyond the outermost loop (outermost loop first: its upper attachment is the highest).
    const sized = ids.map((id) => (labels[id] !== undefined && labels[id] !== "" ? labelSize(labels[id]!, measure) : undefined));
    const beyond = edge + dir * (reach(n - 1) + LABEL_GAP);
    const order = [...ids.keys()].reverse();
    const total = order.reduce((h, j) => h + (sized[j] ? sized[j]!.h + STACK_GAP : 0), 0) - STACK_GAP;
    let pos = horizontal ? cy - total / 2 : side === "B" ? beyond : beyond - total;
    for (const j of order) {
      const s = sized[j];
      if (!s) continue;
      const item = out[ids[j]!]!;
      item.lines = s.lines;
      if (horizontal) item.label = { x: side === "R" ? beyond : beyond - s.w, y: pos, w: s.w, h: s.h };
      else item.label = { x: cx - s.w / 2, y: pos, w: s.w, h: s.h };
      pos += s.h + STACK_GAP;
    }
  }
  return out;
}

/** How far the loops and labels of a node reach beyond its box on each side. */
export function loopExtent(w: number, h: number, labels: readonly (string | undefined)[], measure: Measure, sides: readonly LoopSide[] = ALL_SIDES): LoopExtent {
  const box = { x: 0, y: 0, w, h };
  const ext = { l: 0, r: 0, t: 0, b: 0 };
  const grow = (b: Box) => {
    ext.l = Math.max(ext.l, -b.x);
    ext.t = Math.max(ext.t, -b.y);
    ext.r = Math.max(ext.r, b.x + b.w - w);
    ext.b = Math.max(ext.b, b.y + b.h - h);
  };
  for (const lp of planSelfLoops(box, labels, measure, sides)) {
    for (const p of lp.pts) grow({ x: p.x, y: p.y, w: 0, h: 0 });
    if (lp.label) grow(lp.label);
  }
  return { l: Math.ceil(ext.l), r: Math.ceil(ext.r), t: Math.ceil(ext.t), b: Math.ceil(ext.b) };
}
