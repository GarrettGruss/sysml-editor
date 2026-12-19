/**
 * Layout of a Sequence View (design D17): lifelines are columns whose order and widths are the stored
 * node `x` and `w`; the vertical position of every message is computed here from its time order
 * and is never stored. No DOM: text measuring is injected. A dedicated function rather than the layered
 * graph layout, because a sequence diagram has no graph structure to lay out: only an order of columns
 * and an order of rows (see design.md, "Sequence layout: decision").
 */
import type { ViewModel } from "../../diagram/view-model.js";
import { describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import type { LayoutResult } from "./layout.js";

export const SEQ_GAP = 70;
export const SEQ_MIN_GAP = 24;
/** Space between the lifeline heads and the first message, and between messages. */
export const SEQ_FIRST = 38;
export const SEQ_ROW = 50;
export const SEQ_TAIL = 28;
export const SEQ_SELF_W = 38;
export const SEQ_SELF_H = 20;
/** The header row of the context box (the owner of the lifelines, issue 788) and the space it leaves round them. */
export const SEQ_CTX_HEAD = 30;
export const SEQ_CTX_PAD = 10;
/** Extra height of the guard row a branch of an `alt` frame starts with. */
export const SEQ_GUARD = 22;

/** The messages of the view in time order. Edges without an order (not messages) are not routed. */
export function messageRows(vm: ViewModel): ViewModel["edges"] {
  return vm.edges.filter((e) => e.order !== undefined).sort((a, b) => a.order! - b.order! || (a.id < b.id ? -1 : 1));
}

/**
 * The order of the unplaced lifelines in which the messages pass over the fewest other lifelines (issue 286); among equal
 * orders the one closest to the model order of the lifelines, then `order` (first appearance in the messages). Up to 7 lifelines are tried.
 */
function leastCrossing(order: ViewModel["nodes"], vm: ViewModel): ViewModel["nodes"] {
  if (order.length < 3 || order.length > 7) return order;
  const ids = new Set(order.map((n) => n.id));
  const msgs = messageRows(vm).filter((e) => e.source !== e.target && ids.has(e.source) && ids.has(e.target));
  const model = new Map(vm.nodes.map((n, i) => [n.id, i] as const));
  const cost = (p: ViewModel["nodes"]) => {
    const at = new Map(p.map((n, i) => [n.id, i] as const));
    return msgs.reduce((t, e) => t + Math.abs(at.get(e.source)! - at.get(e.target)!) - 1, 0);
  };
  // How far an order is from the model order: the pairs of lifelines it puts the other way round.
  const rank = (p: ViewModel["nodes"]) => p.reduce((t, a, i) => t + p.slice(i + 1).filter((b) => model.get(b.id)! < model.get(a.id)!).length, 0);
  let best = order, bestCost = cost(order), bestRank = rank(order);
  const perm = (rest: ViewModel["nodes"], acc: ViewModel["nodes"]) => {
    if (!rest.length) {
      const c = cost(acc), r = rank(acc);
      if (c < bestCost || (c === bestCost && r < bestRank)) { best = [...acc]; bestCost = c; bestRank = r; }
      return;
    }
    rest.forEach((n, i) => perm([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, n]));
  };
  perm(order, []);
  return best;
}

/** Vertical offset added to each message row by the guard rows of the frames above it (D75). */
function rowOffsets(vm: ViewModel, rows: ViewModel["edges"]): number[] {
  const starts = new Set<string>();
  for (const f of vm.fragments ?? []) for (const b of f.branches) {
    const first = rows.find((r) => b.edges.includes(r.id));
    if (first) starts.add(first.id);
  }
  let extra = 0;
  return rows.map((r) => (starts.has(r.id) ? (extra += SEQ_GUARD) : extra));
}

export interface SeqFrame {
  kind: "alt";
  x: number; y: number; w: number; h: number;
  /** Each branch: its guard and the y of its guard row (the first branch's is just under the `alt` tab). */
  branches: { guard: string; y: number }[];
}

/** The frames of the view's alternatives, placed around the routes of their messages (no DOM). */
export function sequenceFrames(vm: ViewModel, routes: ReadonlyMap<string, readonly Pt[]>): SeqFrame[] {
  const out: SeqFrame[] = [];
  for (const f of vm.fragments ?? []) {
    const branches: SeqFrame["branches"] = [];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const b of f.branches) {
      const pts = b.edges.flatMap((id) => routes.get(id) ?? []);
      if (!pts.length) continue;
      const top = Math.min(...pts.map((p) => p.y));
      branches.push({ guard: b.guard, y: top - SEQ_GUARD });
      for (const p of pts) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      y0 = Math.min(y0, top - SEQ_GUARD);
    }
    if (!branches.length) continue;
    branches.sort((a, b) => a.y - b.y);
    const pad = 18;
    out.push({ kind: "alt", x: x0 - pad, y: y0 - 4, w: x1 - x0 + 2 * pad + SEQ_SELF_W, h: y1 - y0 + 4 + SEQ_SELF_H, branches });
  }
  return out;
}

export function layoutSequence(vm: ViewModel, measure: Measure): LayoutResult {
  const boxes = new Map<string, Box>();
  const placed = new Set<string>();
  const mins = new Map<string, { w: number; h: number }>();
  const routes = new Map<string, Pt[]>();
  const natural = new Map(vm.nodes.map((n) => [n.id, describeBox(n, measure)] as const));
  const stored = vm.nodes.filter((n) => n.geometry?.x !== undefined).sort((a, b) => a.geometry!.x! - b.geometry!.x! || (a.id < b.id ? -1 : 1));
  // Unplaced lifelines are ordered by their first appearance in the messages, so the first message does not cross them all (issue 253).
  const first = new Map<string, number>();
  messageRows(vm).forEach((e) => { for (const id of [e.source, e.target]) if (!first.has(id)) first.set(id, first.size); });
  const loose = leastCrossing(vm.nodes.map((n, i) => ({ n, i })).filter(({ n }) => n.geometry?.x === undefined)
    .sort((a, b) => (first.get(a.n.id) ?? Infinity) - (first.get(b.n.id) ?? Infinity) || a.i - b.i).map(({ n }) => n), vm);
  const looseW = Math.ceil(Math.max(0, ...loose.map((n) => natural.get(n.id)!.w)));
  const headH = Math.max(40, ...vm.nodes.map((n) => natural.get(n.id)!.headerH));
  const rows = messageRows(vm);
  const offsets = rowOffsets(vm, rows);
  const lastRowY = headH + SEQ_FIRST + Math.max(0, rows.length - 1) * SEQ_ROW + (offsets[rows.length - 1] ?? 0);
  const top = vm.context ? SEQ_CTX_HEAD + SEQ_CTX_PAD / 2 : 0;
  const height = rows.length ? lastRowY + SEQ_SELF_H + SEQ_TAIL : headH + 80;

  let right = -Infinity;
  const put = (id: string, x: number, w: number) => {
    boxes.set(id, { x, y: top, w, h: height });
    right = x + w;
  };
  for (const n of stored) {
    const w = Math.ceil(Math.max(n.geometry?.w ?? 0, natural.get(n.id)!.w));
    // Columns never overlap, whatever was stored: a stored position that would overlap moves right.
    put(n.id, Math.round(Math.max(n.geometry!.x!, right === -Infinity ? -Infinity : right + SEQ_MIN_GAP)), w);
  }
  // Unplaced lifelines follow in that order, evenly spaced by one common width.
  const sameW = looseW || 120;
  // The gap between columns is only as wide as the longest message label needs, so a row of wide lifelines does not
  // make a far wider than tall image (issue 270); never wider than SEQ_GAP. The label, centred on its line, keeps clear of
  // the arrowhead at the line's end (issue 298).
  const labelW = Math.max(0, ...rows.filter((e) => e.label && e.source !== e.target).map((e) => measure((e.unordered ? "\u2248 " : "") + e.label!, "small") + 36));
  const gap = Math.min(SEQ_GAP, Math.max(SEQ_MIN_GAP, Math.ceil(labelW - sameW)));
  loose.forEach((n) => {
    const w = Math.max(sameW, Math.ceil(natural.get(n.id)!.w));
    placed.add(n.id);
    put(n.id, right === -Infinity ? 20 : right + gap, w);
  });
  for (const n of vm.nodes) mins.set(n.id, { w: Math.ceil(natural.get(n.id)!.w), h: height });

  rows.forEach((e, i) => {
    const s = boxes.get(e.source), t = boxes.get(e.target);
    if (!s || !t) return;
    const y = Math.round(top + headH + SEQ_FIRST + i * SEQ_ROW + offsets[i]!);
    const sx = Math.round(s.x + s.w / 2), tx = Math.round(t.x + t.w / 2);
    routes.set(e.id, e.source === e.target
      ? [{ x: sx, y }, { x: sx + SEQ_SELF_W, y }, { x: sx + SEQ_SELF_W, y: y + SEQ_SELF_H }, { x: sx, y: y + SEQ_SELF_H }]
      : [{ x: sx, y }, { x: tx, y }]);
  });
  return { boxes, placed, mins, routes };
}

export interface SeqContext { x: number; y: number; w: number; h: number; keyword: string; label: string; id: string }

/**
 * The box of the context a Sequence View draws round its lifelines (issue 788): the owner's keyword and name in a header, the lifelines and
 * messages in its sequence compartment. Undefined when the diagram has no context (no root node, or the style turns it off). No DOM.
 */
export function sequenceContext(vm: ViewModel, boxes: ReadonlyMap<string, Box>, measure: Measure): SeqContext | undefined {
  const ctx = vm.context;
  const lifelines = vm.nodes.map((n) => boxes.get(n.id)).filter((b): b is Box => b !== undefined);
  if (!ctx || !lifelines.length) return undefined;
  const hasSelf = vm.edges.some((e) => e.order !== undefined && e.source === e.target);
  let x0 = Math.min(...lifelines.map((b) => b.x)) - SEQ_CTX_PAD;
  let x1 = Math.max(...lifelines.map((b) => b.x + b.w)) + SEQ_CTX_PAD + (hasSelf ? SEQ_SELF_W : 0);
  const head = Math.max(measure(ctx.keyword, "small"), measure(ctx.label, "bold")) + 24;
  if (x1 - x0 < head) { const grow = head - (x1 - x0); x0 -= grow / 2; x1 += grow / 2; }
  const y1 = Math.max(...lifelines.map((b) => b.y + b.h)) + SEQ_CTX_PAD;
  return { id: ctx.id, keyword: ctx.keyword, label: ctx.label, x: x0, y: 0, w: x1 - x0, h: y1 };
}
