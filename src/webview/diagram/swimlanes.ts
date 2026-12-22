/**
 * Swimlanes of an Action Flow view (add-action-swimlanes D222 to D224, #791). No DOM, no ELK.
 *
 * With `vm.swimlanes` on, each part that performs a drawn action has a lane, headed `«performer»` and its path and type; lanes stand
 * side by side, touch, and share their top and bottom. Which lane a node is in comes from the model each time (`VmNode.performer`);
 * nothing about a lane is stored. The lane is a layout group made on the fly (`add-layout-groups`): its frame is a dashed border
 * that lines may cross but not follow (`hullBoxes` in `layout-lines.ts` includes `laneFrames`), and lines across lanes are routed
 * and counted with the lines of any diagram with groups.
 *
 * `planLanes(vm)` decides lanes, their order and their rows' order; `layoutLanes(vm, measure)` places the nodes; `laneFrames(vm, abs,
 * measure)` gives each lane's frame from the nodes' boxes alone, so a saved diagram draws the same lanes as the layout made.
 */
import type { VmNode, ViewModel } from "../../diagram/view-model.js";
import { PORT_SIZE, describeBox, type Box, type Measure } from "./geometry.js";
import type { LayoutResult } from "./layout.js";
import { labelSize } from "./loops.js";
import { FLOW_STYLES, flowOrder, laneIdOf, laneItems, planLanes, type Lane, type LanePlan } from "../../diagram/lane-plan.js";

export { flowOrder, lanesSummary, noLanesReason, planLanes, type Lane, type LanePlan } from "../../diagram/lane-plan.js";

/** Space between two rows, and between the lane header or edge and the first or last row (TBR). */
const GAP = 40;
const EDGE_GAP = 24;
/** A lane is this much wider than its widest node or its header (30 px each side). */
const LANE_PAD = 60;
/** Room beside a decision for a guard, next to the text (TBR). */
const GUARD_PAD = 24;
/** The header of a lane stands above its nodes (direction down): keyword row and name row. */
const HEAD_H = 44;
/** Room left of the lanes for start and done, and the margin of the canvas. */
const PSEUDO_GAP = 30;
const MARGIN = 20;

const hasPos = (n: VmNode): boolean => n.geometry?.x !== undefined || n.geometry?.y !== undefined;

/** A node placed by hand keeps this far inside its lane. */
const LANE_INSET = 10;
const near = (a: Box, b: Box): boolean => a.x < b.x + b.w + 8 && b.x < a.x + a.w + 8 && a.y < b.y + b.h + 8 && b.y < a.y + a.h + 8;

interface Dim { w: number; h: number }

/** The size a node is drawn at (its content, what is stored, and the room its pins' labels need), like the layout of any diagram. */
function sizeOf(n: VmNode, pins: readonly VmNode[], measure: Measure): Dim {
  const c = describeBox(n, measure);
  const lw = Math.max(0, ...pins.map((p) => measure(p.label, "small") + PORT_SIZE / 2 + 8));
  const w = Math.max(c.w, pins.length ? 2 * lw + 8 : 0, n.geometry?.w ?? 0);
  const h = Math.max(c.h, pins.length ? c.headerH + pins.length * 22 + 8 : 0, n.geometry?.h ?? 0);
  return { w: Math.ceil(w), h: Math.ceil(h) };
}

/** The rows of D224: the row and the lane of every placed node. */
export function rowsOf(plan: LanePlan, preds: ReadonlyMap<string, readonly string[]>): Map<string, number> {
  const laneIdx = new Map(plan.lanes.flatMap((l, i) => l.nodes.map((n) => [n, i] as const)));
  const row = new Map<string, number>();
  const cell = new Set<string>();
  const key = (r: number, l: number) => `${r}:${l}`;
  for (const id of plan.order) {
    const l = laneIdx.get(id);
    if (l === undefined) continue;
    const ps = (preds.get(id) ?? []).filter((p) => row.has(p));
    let r = 0;
    if (ps.length) {
      // The latest predecessor; the last of them in flow order when several stand in one row.
      const last = ps.reduce((a, b) => (row.get(b)! >= row.get(a)! ? b : a));
      const pr = row.get(last)!, pl = laneIdx.get(last)!;
      const lo = Math.min(l, pl), hi = Math.max(l, pl);
      let free = l !== pl && !cell.has(key(pr, l));
      for (let x = lo + 1; free && x < hi; x++) if (cell.has(key(pr, x))) free = false;
      r = free ? pr : pr + 1;
    }
    while (cell.has(key(r, l))) r++;
    row.set(id, r);
    cell.add(key(r, l));
  }
  return row;
}

/** The headers' width along the flow when lanes are rows (direction right): the widest header, so all lanes line up. */
const headThickness = (plan: LanePlan, measure: Measure): number => (plan.down ? HEAD_H : Math.ceil(Math.max(0, ...plan.lanes.map((l) => headTextW(l, measure)))) + 24);
const headTextW = (l: Lane, measure: Measure): number => Math.max(l.keyword ? measure(l.keyword, "small") : 0, measure(l.title, "bold"));

/** The lanes' frames from the boxes of their nodes (D224.4): touching, one cross size per lane, one top and bottom for all. */
export interface LaneFrame { lane: Lane; box: Box; /** The band that holds the header. */ head: Box }

export function laneFrames(vm: ViewModel, abs: ReadonlyMap<string, Box>, measure: Measure, plan = planLanes(vm)): LaneFrame[] {
  if (!plan) return [];
  const down = plan.down;
  const [M, C, MS, CS] = down ? (["y", "x", "h", "w"] as const) : (["x", "y", "w", "h"] as const);
  const lanes = plan.lanes.map((l) => ({ lane: l, boxes: l.nodes.flatMap((n) => (abs.has(n) ? [abs.get(n)!] : [])) })).filter((l) => l.boxes.length);
  if (!lanes.length) return [];
  const all = lanes.flatMap((l) => l.boxes);
  const head = headThickness(plan, measure);
  const start = Math.min(...all.map((b) => b[M])) - EDGE_GAP - head, end = Math.max(...all.map((b) => b[M] + b[MS])) + EDGE_GAP;
  // The lanes stand where the layout puts them, whatever node is moved: a drag never moves a border.
  const cross = laneCross(vm, plan, measure);
  const sizes = plan.lanes.flatMap((l, i) => (lanes.some((x) => x.lane === l) ? [Math.max(cross.sizes[i]!, ...l.nodes.map((n) => Math.ceil(abs.get(n)?.[CS] ?? 0) + LANE_PAD))] : []));
  const origin = plan.frame !== undefined ? (abs.get(plan.frame)?.[C] ?? 0) : 0;
  let at = origin + cross.start;
  return lanes.map((l, i) => {
    const c0 = at;
    at += sizes[i]!;
    const mk = (m0: number, ml: number): Box => (down ? { x: c0, y: m0, w: sizes[i]!, h: ml } : { x: m0, y: c0, w: ml, h: sizes[i]! });
    return { lane: l.lane, box: mk(start, end - start), head: mk(start, head) };
  });
}

/** What no label may touch: the headers and the borders of the lanes. */
export const laneBorders = (frames: readonly LaneFrame[]): Box[] => frames.flatMap(({ box: b, head }) => [head, { ...b, w: 0 }, { ...b, x: b.x + b.w, w: 0 }, { ...b, h: 0 }, { ...b, y: b.y + b.h, h: 0 }]);

const pinsByOwner = (vm: ViewModel): Map<string, VmNode[]> => {
  const out = new Map<string, VmNode[]>(), ids = new Set(vm.nodes.map((n) => n.id));
  for (const n of vm.nodes) if (n.attachedTo !== undefined && ids.has(n.attachedTo)) out.set(n.attachedTo, [...(out.get(n.attachedTo) ?? []), n]);
  return out;
};

/** Room beside a label between two boxes: the room on each side of it (4 px), 4 px off each box, and the half of a pin that stands out. */
const LABEL_ROOM = 30;

/**
 * What the gap between lane `b` and lane `b + 1` must be, at least, to hold the labels of the lines between them (#1011): the width of
 * the narrowest wrapping of each label (a long label breaks after the colon of `name : Type`) and the room beside it. Zero where no
 * labelled line joins the two lanes; only for lanes side by side, where the lines run across the gap.
 */
function gapNeeds(vm: ViewModel, plan: LanePlan, measure: Measure): number[] {
  const needs = plan.lanes.map(() => 0);
  if (!plan.down) return needs;
  const laneOf = new Map(plan.lanes.flatMap((l, i) => l.nodes.map((n) => [n, i] as const)));
  const owner = new Map(vm.nodes.flatMap((n) => (n.attachedTo !== undefined ? [[n.id, n.attachedTo] as const] : [])));
  for (const e of vm.edges) {
    if (!e.label || !FLOW_STYLES.has(e.style)) continue;
    const a = laneOf.get(owner.get(e.source) ?? e.source), b = laneOf.get(owner.get(e.target) ?? e.target);
    if (a === undefined || b === undefined || Math.abs(a - b) !== 1) continue;
    const at = Math.min(a, b);
    needs[at] = Math.max(needs[at]!, labelSize(e.label, measure, 1).w + LABEL_ROOM);
  }
  return needs;
}

/** Where the first lane begins across the flow (after start and done), and the size of each lane (D224.4). Relative to the root's frame, if any. */
function laneCross(vm: ViewModel, plan: LanePlan, measure: Measure): { start: number; sizes: number[] } {
  const CS = plan.down ? "w" : "h", byId = new Map(vm.nodes.map((n) => [n.id, n] as const)), pins = pinsByOwner(vm);
  // The guards of a decision stand beside it, on either side, inside its lane.
  const guard = new Map<string, number>();
  if (plan.down) for (const e of vm.edges) if (e.label && byId.get(e.source)?.shape === "decision") guard.set(e.source, Math.max(guard.get(e.source) ?? 0, labelSize(e.label, measure).w + GUARD_PAD));
  const size = (id: string) => sizeOf(byId.get(id)!, pins.get(id) ?? [], measure)[CS] + Math.max(0, 2 * (guard.get(id) ?? 0) - LANE_PAD);
  // Lanes that are rows begin below the header of the root's frame; those side by side have it above their own headers.
  const root = plan.frame !== undefined && !plan.down ? describeBox(byId.get(plan.frame)!, measure).bodyTop : 0;
  const needs = gapNeeds(vm, plan, measure), extra = (b: number): number => Math.max(0, (needs[b] ?? 0) - LANE_PAD);
  return {
    start: MARGIN + root + (plan.outside.length ? Math.max(...plan.outside.map(size)) + PSEUDO_GAP : 0),
    // The two lanes either side of a boundary share what its labels need beyond the gap that the padding leaves (LANE_PAD).
    sizes: plan.lanes.map((l, i) => Math.ceil(Math.max(...l.nodes.map(size), plan.down ? headTextW(l, measure) + 24 : 36)) + LANE_PAD + Math.ceil(extra(i - 1) + extra(i))),
  };
}

/**
 * The layout of a diagram with swimlanes (D224). Undefined when there are no lanes. Nodes that have a stored position keep their place
 * along the flow, and across it inside their lane as far as that goes; when every node has one the layout changes nothing.
 */
export function layoutLanes(vm: ViewModel, measure: Measure): LayoutResult | undefined {
  const plan = planLanes(vm);
  if (!plan) return undefined;
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const pins = pinsByOwner(vm);
  const { tops } = laneItems(vm)!;
  const frame = plan.frame !== undefined ? byId.get(plan.frame) : undefined;
  const size = new Map(tops.map((n) => [n.id, sizeOf(n, pins.get(n.id) ?? [], measure)] as const));
  const mins = new Map<string, Dim>(size);
  const loose = (n: VmNode) => !hasPos(n);
  const res: LayoutResult = { boxes: new Map(), placed: new Set(), mins, routes: new Map() };
  const all = new Map<string, Box>();

  const pinOwner = new Map(vm.nodes.flatMap((n) => (n.attachedTo !== undefined ? [[n.id, n.attachedTo] as const] : [])));
  const lines = vm.edges.filter((e) => FLOW_STYLES.has(e.style)).map((e) => [pinOwner.get(e.source) ?? e.source, pinOwner.get(e.target) ?? e.target] as const).filter(([a, b]) => size.has(a) && size.has(b));
  const { preds } = flowOrder(tops.map((n) => n.id), lines, new Set(tops.filter((n) => n.shape === "start").map((n) => n.id)));
  const row = rowsOf(plan, preds);

  const down = plan.down;
  const [M, C, MS, CS] = down ? (["y", "x", "h", "w"] as const) : (["x", "y", "w", "h"] as const);
  const laneNodes = plan.lanes.map((l) => l.nodes.filter((n) => row.has(n)));
  const nRows = Math.max(0, ...[...row.values()]) + 1;
  // A row is as high as its highest node (D224.4).
  const rowSize = Array.from({ length: nRows }, () => 0);
  for (const [id, r] of row) rowSize[r] = Math.max(rowSize[r]!, size.get(id)![MS]);
  const rowAt: number[] = [];
  const head = headThickness(plan, measure);
  // A root drawn as a frame holds the lanes below its own header; positions are then relative to it.
  // Start and done stand left of the lanes (above them when lanes are rows); the lanes begin after them.
  const { start: first, sizes: laneSize } = laneCross(vm, plan, measure);
  // The frame's description is as wide as the frame, which is as wide as its lanes (or as wide as it was stored).
  const frameW = frame ? Math.ceil(Math.max(first + laneSize.reduce((a, b) => a + b, 0) + MARGIN, frame.geometry?.w ?? 0)) : 0;
  let m = MARGIN + EDGE_GAP + head + (frame && down ? describeBox(frame, measure, frameW).bodyTop : 0);
  const pseudoSize = Math.max(0, ...plan.outside.map((id) => size.get(id)![CS]));
  rowSize.forEach((s, r) => { rowAt[r] = m; m += s + GAP; });
  let at = first;
  const laneStart = laneSize.map((s) => { const a = at; at += s; return a; });
  const place = (id: string, r: number, lane: number) => {
    const s = size.get(id)!;
    const c = laneStart[lane]! + laneSize[lane]! / 2 - s[CS] / 2;
    const p = rowAt[r]! + (rowSize[r]! - s[MS]) / 2;
    all.set(id, down ? { x: Math.round(c), y: Math.round(p), w: s.w, h: s.h } : { x: Math.round(p), y: Math.round(c), w: s.w, h: s.h });
  };
  plan.lanes.forEach((l, i) => { for (const id of laneNodes[i]!) place(id, row.get(id)!, i); });
  // Start at the row of its first successor, done at the row of its last predecessor (D224.5); they stand outside, centred in that gap.
  const succs = new Map<string, string[]>(), predOf = new Map<string, string[]>();
  for (const [a, b] of lines) { succs.set(a, [...(succs.get(a) ?? []), b]); predOf.set(b, [...(predOf.get(b) ?? []), a]); }
  for (const id of plan.outside) {
    const n = byId.get(id)!, s = size.get(id)!;
    const near = (n.shape === "start" ? succs.get(id)?.filter((x) => row.has(x)).map((x) => row.get(x)!).slice(0, 1) : predOf.get(id)?.filter((x) => row.has(x)).map((x) => row.get(x)!).slice(-1)) ?? [];
    const r = near[0] ?? (n.shape === "start" ? 0 : nRows - 1);
    const c = first - PSEUDO_GAP - pseudoSize / 2 - s[CS] / 2;
    // A flow of one row has start and done at the same row: the second stands past the first.
    let p = rowAt[r]! + (rowSize[r]! - s[MS]) / 2;
    for (const o of plan.outside) { const b = o !== id ? all.get(o) : undefined; if (b && p < b[M] + b[MS] + EDGE_GAP && b[M] < p + s[MS] + EDGE_GAP) p = b[M] + b[MS] + EDGE_GAP; }
    all.set(id, down ? { x: Math.round(c), y: Math.round(p), w: s.w, h: s.h } : { x: Math.round(p), y: Math.round(c), w: s.w, h: s.h });
  }
  // A stored position stays where it is in its own lane. A node dropped, or left by a change of the model, over a border goes back into
  // its lane (D225), start and done go back out; those and the nodes without a position then keep off the ones that stay.
  const laneIdx = new Map(plan.lanes.flatMap((l, i) => l.nodes.map((n) => [n, i] as const)));
  const stay: Box[] = [], move: { n: VmNode; b: Box }[] = [];
  for (const id of plan.order) {
    const n = byId.get(id)!, b = all.get(id);
    if (!b) continue;
    if (loose(n)) { move.push({ n, b }); continue; }
    const g = n.geometry!, own = { x: g.x ?? b.x, y: g.y ?? b.y, w: g.w ?? b.w, h: g.h ?? b.h };
    const li = laneIdx.get(id), was = own[C];
    const lo = li !== undefined ? laneStart[li]! + LANE_INSET : -Infinity, hi = li !== undefined ? laneStart[li]! + laneSize[li]! - LANE_INSET - own[CS] : first - LANE_INSET - own[CS];
    own[C] = Math.min(Math.max(own[C], lo), Math.max(lo, hi));
    if (frame) own[M] = Math.max(own[M], rowAt[0]!);
    if (own[C] !== was) move.push({ n, b: own });
    else { res.boxes.set(id, own); stay.push(own); }
  }
  const keepsOff = stay.length > 0 || move.some(({ n }) => !loose(n));
  for (const { n, b } of move) {
    // Down the lane to the first free place.
    for (let hit = keepsOff ? stay.find((o) => near(o, b)) : undefined; hit; hit = stay.find((o) => near(o, b))) b[M] = hit[M] + hit[MS] + GAP;
    res.boxes.set(n.id, b);
    if (loose(n)) res.placed.add(n.id);
    stay.push(b);
  }
  if (frame) {
    const g = frame.geometry ?? {};
    // The frame holds the lanes whole: from its header to the lanes' bottom edge and their right edge, and start and done at the left.
    const end = Math.max(m - GAP, ...stay.map((b) => b[M] + b[MS])) + EDGE_GAP, [right, bottom] = down ? [at, end] : [end, at];
    const c = describeBox(frame, measure);
    const fb = { x: g.x ?? MARGIN, y: g.y ?? MARGIN, w: Math.ceil(Math.max(right + MARGIN, c.w, g.w ?? 0)), h: Math.ceil(Math.max(bottom + MARGIN, c.h, g.h ?? 0)) };
    mins.set(frame.id, { w: right + MARGIN, h: bottom + MARGIN });
    res.boxes.set(frame.id, fb);
    if (loose(frame)) res.placed.add(frame.id);
  }
  // Pins on the owner's border: inputs left, outputs right, evenly spaced below the header (D36).
  for (const [owner, ps] of pins) {
    const ob = res.boxes.get(owner);
    if (!ob) continue;
    const top = describeBox(byId.get(owner)!, measure, ob.w).headerH;
    const sides: VmNode[][] = [[], []];
    for (const p of ps) sides[p.pin?.direction === "in" ? 0 : p.pin?.direction === "out" ? 1 : sides[0]!.length <= sides[1]!.length ? 0 : 1]!.push(p);
    sides.forEach((list, side) => list.forEach((p, k) => {
      const w = p.geometry?.w ?? PORT_SIZE, h = p.geometry?.h ?? PORT_SIZE;
      if (hasPos(p)) { res.boxes.set(p.id, { x: Math.round(side === 0 ? -w / 2 : ob.w - w / 2), y: Math.round(Math.min(Math.max(p.geometry?.y ?? 0, top), Math.max(top, ob.h - h))), w, h }); return; }
      const cy = top + ((k + 1) * Math.max(ob.h - top, 1)) / (list.length + 1);
      res.boxes.set(p.id, { x: Math.round(side === 0 ? -w / 2 : ob.w - w / 2), y: Math.round(cy - h / 2), w, h });
      res.placed.add(p.id);
    }));
  }
  // Every node had a place: the lanes follow them, and nothing is laid out.
  if (!tops.some(loose) && !(frame && loose(frame))) res.placed.clear();
  return res;
}
