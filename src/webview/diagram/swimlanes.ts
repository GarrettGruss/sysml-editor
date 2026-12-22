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

export interface Lane {
  /** The performer's id, or `root` for the lane of actions nobody performs. */
  id: string;
  /** `«performer»`; absent for the lane of the view's root. */
  keyword?: string;
  /** The performer's path and type (`part0.part1 : Type`), or the root's name. */
  title: string;
  /** Top-level node ids in the lane, in flow order. */
  nodes: string[];
}

export interface LanePlan {
  lanes: Lane[];
  /** Start and done nodes: outside the lanes (D223). */
  outside: string[];
  /** Every placed node in flow order (D224.1). */
  order: string[];
  /** The root action drawn as a frame round the whole flow: the lanes stand inside it (its node id). */
  frame?: string;
  /** Whether the flow runs down (lanes side by side); else right (lanes one above the other). */
  down: boolean;
}

const isPseudo = (n: VmNode): boolean => n.shape === "start" || n.shape === "done";
const isControl = (n: VmNode): boolean => n.shape === "fork" || n.shape === "decision";
const FLOW_STYLES = new Set(["succession", "flow", "transition"]);
const hasPos = (n: VmNode): boolean => n.geometry?.x !== undefined || n.geometry?.y !== undefined;
export const ROOT_LANE = "root";

/** The direction lanes run in: right for `right` and `left`, else down. */
const flowsDownOf = (vm: ViewModel): boolean => vm.layoutDirection !== "right" && vm.layoutDirection !== "left";

/** The title of a performer's lane. */
const titleOf = (p: NonNullable<VmNode["performer"]>): string => (p.type ? `${p.path} : ${p.type}` : p.path);

/**
 * Nodes in succession order (D224.1): depth first from the start nodes, then from the nodes without a predecessor, ignoring lines
 * that go back to a node already on the way; a node comes after all its other predecessors. Returns the order and the forward lines.
 */
export function flowOrder(ids: readonly string[], lines: readonly (readonly [string, string])[], starts: ReadonlySet<string>): { order: string[]; preds: Map<string, string[]> } {
  const succ = new Map<string, string[]>(), pred = new Map<string, string[]>();
  for (const id of ids) { succ.set(id, []); pred.set(id, []); }
  const seen = new Set<string>();
  for (const [a, b] of lines) {
    const k = `${a}\u0000${b}`;
    if (a === b || !succ.has(a) || !succ.has(b) || seen.has(k)) continue;
    seen.add(k);
    succ.get(a)!.push(b);
    pred.get(b)!.push(a);
  }
  const state = new Map<string, 1 | 2>(), disc: string[] = [], back = new Set<string>();
  const visit = (root: string) => {
    const stack: { id: string; i: number }[] = [{ id: root, i: 0 }];
    state.set(root, 1);
    disc.push(root);
    while (stack.length) {
      const top = stack[stack.length - 1]!;
      const next = succ.get(top.id)![top.i++];
      if (next === undefined) { state.set(top.id, 2); stack.pop(); continue; }
      if (state.get(next) === 1) { back.add(`${top.id}\u0000${next}`); continue; }
      if (state.has(next)) continue;
      state.set(next, 1);
      disc.push(next);
      stack.push({ id: next, i: 0 });
    }
  };
  for (const id of ids) if (starts.has(id) && !state.has(id)) visit(id);
  for (const id of ids) if (!state.has(id) && !pred.get(id)!.length) visit(id);
  for (const id of ids) if (!state.has(id)) visit(id);
  const rank = new Map(disc.map((id, i) => [id, i] as const));
  const fwd = new Map<string, string[]>();
  const left = new Map<string, number>();
  for (const id of ids) {
    const ps = pred.get(id)!.filter((p) => !back.has(`${p}\u0000${id}`));
    fwd.set(id, ps);
    left.set(id, ps.length);
  }
  const ready = ids.filter((id) => left.get(id) === 0).sort((a, b) => rank.get(a)! - rank.get(b)!);
  const order: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    order.push(id);
    for (const s of succ.get(id)!) {
      if (back.has(`${id}\u0000${s}`)) continue;
      left.set(s, left.get(s)! - 1);
      if (left.get(s) === 0) { ready.push(s); ready.sort((a, b) => rank.get(a)! - rank.get(b)!); }
    }
  }
  return { order, preds: fwd };
}

/**
 * The nodes that stand in lanes: the top-level nodes, or, when the root action is drawn as a frame that holds all other nodes, the nodes in it.
 * Undefined for any other nesting.
 */
export function laneItems(vm: ViewModel): { tops: VmNode[]; frame?: string } | undefined {
  const plain = vm.nodes.filter((n) => n.attachedTo === undefined);
  const top = plain.filter((n) => n.parent === undefined);
  if (!plain.length) return undefined;
  if (top.length === plain.length) return { tops: top };
  const f = top.length === 1 ? top[0]! : undefined;
  if (!f || !plain.every((n) => n === f || n.parent === f.id) || plain.length < 2) return undefined;
  return { tops: plain.filter((n) => n !== f), frame: f.id };
}

/** The lanes of a diagram, or undefined when it has none: swimlanes off, not an Action Flow view, nothing to put in lanes, or nodes nested in nodes. */
export function planLanes(vm: ViewModel): LanePlan | undefined {
  if (!vm.swimlanes || vm.kind !== "actionFlow") return undefined;
  const items = laneItems(vm);
  if (!items) return undefined;
  const tops = items.tops;
  const byId = new Map(tops.map((n) => [n.id, n] as const));
  const pinOwner = new Map(vm.nodes.flatMap((n) => (n.attachedTo !== undefined ? [[n.id, n.attachedTo] as const] : [])));
  const top = (id: string): string => pinOwner.get(id) ?? id;
  const lines = vm.edges.filter((e) => FLOW_STYLES.has(e.style) && byId.has(top(e.source)) && byId.has(top(e.target))).map((e) => [top(e.source), top(e.target)] as const);
  const ids = tops.map((n) => n.id);
  const { order, preds } = flowOrder(ids, lines, new Set(tops.filter((n) => n.shape === "start").map((n) => n.id)));
  const succs = new Map<string, string[]>();
  for (const [id, ps] of preds) for (const p of ps) succs.set(p, [...(succs.get(p) ?? []), id]);

  const laneOf = new Map<string, string>();
  const performerOf = new Map<string, NonNullable<VmNode["performer"]>>();
  for (const n of tops) {
    if (isPseudo(n) || isControl(n)) continue;
    laneOf.set(n.id, n.performer?.id ?? ROOT_LANE);
    if (n.performer) performerOf.set(n.performer.id, n.performer);
  }
  // Fork, join, decide and merge: the lane of the action before them, else of the action after them (D223.5).
  const settle = (id: string, next: (x: string) => string[], seen = new Set<string>()): string | undefined => {
    if (seen.has(id)) return undefined;
    seen.add(id);
    for (const x of next(id)) {
      const n = byId.get(x)!;
      const l = isPseudo(n) ? undefined : isControl(n) ? settle(x, next, seen) : laneOf.get(x);
      if (l !== undefined) return l;
    }
    return undefined;
  };
  for (const n of tops) if (isControl(n)) laneOf.set(n.id, settle(n.id, (x) => preds.get(x) ?? []) ?? settle(n.id, (x) => succs.get(x) ?? []) ?? ROOT_LANE);

  const placed = order.filter((id) => laneOf.has(id));
  const rootName = vm.root.split("::").pop() ?? vm.root;
  const lanes: Lane[] = [];
  const laneById = new Map<string, Lane>();
  const get = (id: string): Lane => {
    let l = laneById.get(id);
    if (!l) {
      const p = performerOf.get(id);
      l = id === ROOT_LANE ? { id, title: rootName, nodes: [] } : { id, keyword: "\u00abperformer\u00bb", title: p ? titleOf(p) : id, nodes: [] };
      laneById.set(id, l);
      lanes.push(l);
    }
    return l;
  };
  // The lane for actions nobody performs comes first; the others in the order of their first action (D223.4, D223.6).
  if (placed.some((id) => laneOf.get(id) === ROOT_LANE)) get(ROOT_LANE);
  for (const id of placed) get(laneOf.get(id)!).nodes.push(id);
  // A lane for the root alone says nothing about who does what.
  if (!performerOf.size) return undefined;
  return { lanes, outside: tops.filter(isPseudo).map((n) => n.id), order, down: flowsDownOf(vm), ...(items.frame ? { frame: items.frame } : {}) };
}

/** Where the lane of each node is, by node id. */
export const laneIdOf = (plan: LanePlan): Map<string, string> => new Map(plan.lanes.flatMap((l) => l.nodes.map((n) => [n, l.id] as const)));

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

/** Where the first lane begins across the flow (after start and done), and the size of each lane (D224.4). Relative to the root's frame, if any. */
function laneCross(vm: ViewModel, plan: LanePlan, measure: Measure): { start: number; sizes: number[] } {
  const CS = plan.down ? "w" : "h", byId = new Map(vm.nodes.map((n) => [n.id, n] as const)), pins = pinsByOwner(vm);
  // The guards of a decision stand beside it, on either side, inside its lane.
  const guard = new Map<string, number>();
  if (plan.down) for (const e of vm.edges) if (e.label && byId.get(e.source)?.shape === "decision") guard.set(e.source, Math.max(guard.get(e.source) ?? 0, labelSize(e.label, measure).w + GUARD_PAD));
  const size = (id: string) => sizeOf(byId.get(id)!, pins.get(id) ?? [], measure)[CS] + Math.max(0, 2 * (guard.get(id) ?? 0) - LANE_PAD);
  // Lanes that are rows begin below the header of the root's frame; those side by side have it above their own headers.
  const root = plan.frame !== undefined && !plan.down ? describeBox(byId.get(plan.frame)!, measure).bodyTop : 0;
  return {
    start: MARGIN + root + (plan.outside.length ? Math.max(...plan.outside.map(size)) + PSEUDO_GAP : 0),
    sizes: plan.lanes.map((l) => Math.ceil(Math.max(...l.nodes.map(size), plan.down ? headTextW(l, measure) + 24 : 36)) + LANE_PAD),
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
  let m = MARGIN + EDGE_GAP + head + (frame && down ? describeBox(frame, measure).bodyTop : 0);
  // Start and done stand left of the lanes (above them when lanes are rows); the lanes begin after them.
  const { start: first, sizes: laneSize } = laneCross(vm, plan, measure);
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
    const top = describeBox(byId.get(owner)!, measure).headerH;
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

/**
 * The nodes of each lane for the answer of a tool: the performer (`root` for the lane of the view's root) and its actions. Empty when
 * swimlanes are on but none is drawn (`noLanesReason` says why); undefined when they are off.
 */
export function lanesSummary(vm: ViewModel): { performer: string; actions: string[] }[] | undefined {
  if (!vm.swimlanes) return undefined;
  return (planLanes(vm)?.lanes ?? []).map((l) => ({ performer: l.id, actions: l.nodes.filter((n) => vm.nodes.find((x) => x.id === n)?.shape === "action") }));
}

/** Why a view with swimlanes on draws none; undefined when it draws them or they are off. */
export function noLanesReason(vm: ViewModel): string | undefined {
  if (!vm.swimlanes || planLanes(vm)) return undefined;
  return vm.nodes.length && !laneItems(vm) ? "No lanes are drawn: actions are nested in other actions on this diagram." : "No lanes are drawn: no part performs the actions on this diagram.";
}
