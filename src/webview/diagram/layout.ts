/**
 * Layout (design D7): bottom-up, one level at a time. Nodes with stored positions stay put; the
 * others at that level are laid out by ELK and placed beside the stored ones. Containers size to
 * fit their children; ports are put on the owner's border. No DOM: ELK and text measuring are injected.
 */
import type { VmNode, ViewModel } from "../../diagram/view-model.js";
import { layoutSequence } from "./sequence-layout.js";
import { routedCrossings } from "./layout-score.js";
import { labelSize, loopExtent, loopHeight, loopSidesFor, type LoopExtent } from "./loops.js";
import { PAD, PORT_SIZE, absoluteBoxes, describeBox, type Box, type BoxContent, type Measure, type Pt } from "./geometry.js";
import { estimateSides, realSides, sizeNeed } from "./layout-size.js";
import { routeTogether, unclearLabel } from "./layout-lines.js";
import { layoutLanes } from "./swimlanes.js";
import { drawnCrossings } from "./crossings.js";
import { buildSvg, mergeCandidates } from "./svg.js";
import { asColumns, columns, isGroupNode, keepsDirection, layoutByAlgorithm, line, mirrorOf, orderedByNear, outsideOf, specDown, specOf, unwrapGroups, withGroups, type GroupReport, type LevelInput, type WrappedGroups } from "./layout-groups.js";

/** The part of ELK's API used here (the `elkjs` default export satisfies it). */
export interface ElkLike {
  layout(graph: ElkGraph): Promise<ElkGraph>;
}
export interface ElkGraph {
  id: string;
  layoutOptions?: Record<string, string>;
  children?: { id: string; width: number; height: number; x?: number; y?: number }[];
  edges?: {
    id: string;
    sources: string[];
    targets: string[];
    /** Edge labels, given only so that the layered layout leaves room for them. */
    labels?: { id: string; text?: string; width: number; height: number }[];
    sections?: { startPoint: { x: number; y: number }; endPoint: { x: number; y: number }; bendPoints?: { x: number; y: number }[] }[];
  }[];
}

export interface LayoutResult {
  /** Boxes relative to the parent node (ports: to the owner), for every node. */
  boxes: Map<string, Box>;
  /** Nodes whose position was computed now (they had none stored). */
  placed: Set<string>;
  /** The smallest size each node may be given: its content, its nested nodes and its ports (stored sizes do not count). */
  mins: Map<string, { w: number; h: number }>;
  /** Routes ELK computed for edges, in absolute canvas coordinates (only for nodes placed in this run). */
  routes: Map<string, Pt[]>;
  /** Only for a diagram with layout groups (D212): the members lifted, the groups not used, and the levels that fell back to `layered`. */
  groups?: GroupReport;
}

/** A group draws no header or border: nothing of its own to hold. */
const GROUP_CONTENT: BoxContent = { w: 0, h: 0, headerH: 0, bodyTop: 0, rows: [], dividers: [] };

const GAP = 40;
/** Horizontal padding inside a container; wide enough that its own border ports clear nested ones. */
const INNER = 30;
const SIDE_LABEL_MARGIN = 8;
/**
 * The least gap between the layers of a level turned to run down whose lines carry labels: a label beside a line keeps
 * clear of the arrowhead zones at both its ends (12 px each) and of both boxes; a 20 px gap put it on a box's border (issue 317).
 */
const TURNED_LABEL_GAP = 48;
/** The free piece of a line at each end of the labels that stand on parallel lines, and the room between two of them (#1014). */
const LABEL_END = 12, LABEL_ROW = 5;

const rank = (n: VmNode): number => (n.variant === "start" ? 0 : n.variant === "done" ? 2 : 1);
const hasPos = (n: VmNode) => n.geometry?.x !== undefined || n.geometry?.y !== undefined;

/** Action Flow and State Transition views flow from top to bottom (design D17); the others from left to right. */
/** Lines that run from a part to its owner (a variant, a time slice or snapshot): laid out like a composition, the owner first. */
const OWNER_LAST: ReadonlySet<string> = new Set(["variant", "portion"]);
const flowsDown = (vm: ViewModel): boolean => { const d = vm.layoutDirection ?? (vm.kind === "actionFlow" || vm.kind === "stateTransition" ? "down" : "right"); return d === "down" || d === "up"; };

/** Whether the directed edges (between ids) contain a cycle. */
function hasCycle(ids: Iterable<string>, edges: { sources: string[]; targets: string[] }[]): boolean {
  const out = new Map<string, string[]>();
  for (const e of edges) out.set(e.sources[0]!, [...(out.get(e.sources[0]!) ?? []), e.targets[0]!]);
  const state = new Map<string, 1 | 2>();
  const visit = (n: string): boolean => {
    if (state.get(n) === 2) return false;
    if (state.get(n) === 1) return true;
    state.set(n, 1);
    for (const m of out.get(n) ?? []) if (visit(m)) return true;
    state.set(n, 2);
    return false;
  };
  for (const i of ids) if (visit(i)) return true;
  return false;
}

/** Loose nodes in model order with start first and done last; a decision node follows its incoming source (D70). */
function orderLoose(loose: VmNode[], edges: { sources: string[]; targets: string[] }[]): VmNode[] {
  const sorted = [...loose].sort((a, b) => rank(a) - rank(b));
  for (const d of loose.filter((n) => n.variant === "decide")) {
    const into = edges.find((e) => e.targets[0] === d.id);
    if (!into || !sorted.some((n) => n.id === into.sources[0])) continue;
    sorted.splice(sorted.findIndex((n) => n.id === d.id), 1);
    sorted.splice(sorted.findIndex((n) => n.id === into.sources[0]) + 1, 0, d);
  }
  return sorted;
}

/** Move an end of an orthogonal route from the border of the padded box onto the node's own border; undefined when it cannot stay orthogonal. */
function clipEnd(pts: Pt[], atStart: boolean, padded: Box, real: Box): Pt[] | undefined {
  const i = atStart ? 0 : pts.length - 1;
  const j = atStart ? 1 : pts.length - 2;
  const p = pts[i]!, q = pts[j]!;
  const out = pts.map((x) => ({ ...x }));
  const near = (a: number, b: number) => Math.abs(a - b) < 1;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo + 4), Math.max(lo + 4, hi - 4));
  if (near(p.x, padded.x) || near(p.x, padded.x + padded.w)) {
    const y = clamp(p.y, real.y, real.y + real.h);
    if (!near(y, p.y) && !near(q.y, p.y)) return undefined;
    if (!near(y, p.y) && pts.length === 2) return undefined;
    out[i] = { x: near(p.x, padded.x) ? real.x : real.x + real.w, y };
    if (!near(y, p.y)) out[j] = { x: q.x, y };
  } else if (near(p.y, padded.y) || near(p.y, padded.y + padded.h)) {
    const x = clamp(p.x, real.x, real.x + real.w);
    if (!near(x, p.x) && !near(q.x, p.x)) return undefined;
    if (!near(x, p.x) && pts.length === 2) return undefined;
    out[i] = { x, y: near(p.y, padded.y) ? real.y : real.y + real.h };
    if (!near(x, p.x)) out[j] = { x, y: q.y };
  } else return undefined;
  return out;
}

/** The widest allowed ratio between the long and the short side of a laid-out level. */
export const MAX_ASPECT = 3;

/** Long side over short side of the extent of ELK's placed children. */
export function aspectOf(res: ElkGraph, sizes: ReadonlyMap<string, { w: number; h: number }>): number {
  let w = 0, h = 0;
  for (const c of res.children ?? []) { w = Math.max(w, (c.x ?? 0) + (sizes.get(c.id)?.w ?? c.width)); h = Math.max(h, (c.y ?? 0) + (sizes.get(c.id)?.h ?? c.height)); }
  return w > 0 && h > 0 ? Math.max(w / h, h / w) : 1;
}

/** The tallest a flow running down may be against its width before it is wrapped into columns (issue 253). */
const MAX_DOWN_ASPECT = 2.5;

/** The widest ratio a laid-out diagram of containers should have before its nested levels are stacked (issue 244). */
const MAX_CONTAINER_ASPECT = 2;

/** A level of at most this many nodes plus lines tries every candidate layout; up to SEARCH_MAX it tries SEARCH_FEW; above, none. */
const SEARCH_FULL = 45, SEARCH_MAX = 90, SEARCH_FEW = 3;

/**
 * Which candidate layout a run makes (issues 760, 773). `pick` -1 is the default layout; 0 and up take that candidate at every
 * dense level (a level with fewer candidates keeps ELK's first layout) and put a one-column package into columns.
 * `tries` reports the most candidates any level has.
 */
interface Pick { pick: number; tries: number }

/** The level (container id, undefined for the top) each route of a layout result was laid out at. */
const routeLevels = new WeakMap<LayoutResult, Map<string, string | undefined>>();

/**
 * Left and up are the right and down layouts mirrored along the flow axis. Each level is mirrored within the extent of its
 * own nodes, so nested nodes stay below their container's header and compartments; a level with a stored position is left
 * as it is (only auto layout mirrors). Ports flip to the other side (left) or are mirrored within their span (up); routes are
 * mirrored with the level they were laid out at.
 */
export async function layoutDiagram(vm: ViewModel, elk0: ElkLike, measure: Measure): Promise<LayoutResult> {
  // An Action Flow view with swimlanes is laid out by rows and lanes (add-action-swimlanes D224); its lines are routed together like those across groups.
  const lanes = layoutLanes(vm, measure);
  if (lanes) return withLines(vm, lanes, measure, () => true);
  // A diagram with layout groups is laid out with each group as one more level (D213); one without is laid out as it always was.
  if (!withGroups(vm)) {
    const res = await layoutDiagramFlat(vm, elk0, measure);
    // The lines of a node that grew with their number are routed together, in the order of the nodes they go to (D220), when that is better.
    const grown = grownNodes.get(res);
    if (!grown?.size) return res;
    const lines = withLines(vm, res, measure, (e) => grown.has(e.source) || grown.has(e.target));
    return lines !== res && lineProblems(vm, lines, measure) < lineProblems(vm, res, measure) ? lines : res;
  }
  // The level of a group cannot see the lines that cross its border, so it leaves them no room. When lines still cross, or a label
  // finds no clear place, the diagram is also laid out with more space round every node, and the best is kept (D214).
  let best: LayoutResult | undefined, bestN = Infinity;
  // The groups of an automatic strategy (D216) are only tried with and without extra room: the strategy is one of up to four candidates.
  const tries = tooLargeToRoute(vm) ? TRIES.slice(0, 1) : vm.autoGroups ? [TRIES[0]!, TRIES[2]!] : TRIES;
  for (const { room, columned } of tries) {
    const w = withGroups(vm)!;
    if (columned && !asColumns(w)) continue;
    roomOf.set(w.vm.nodes, room);
    const res = withLines(vm, unwrapGroups(await layoutGroups(w, elk0, measure), w, vm), measure, () => true);
    if (tries.length === 1) return res;
    const n = lineProblems(vm, res, measure);
    if (n < bestN) { best = res; bestN = n; }
    if (n === 0 || res.placed.size === 0) break;
  }
  return best!;
}

/** What a diagram with groups is tried with, in this order: extra space round every node (TBR), and groups without lines inside as columns. */
const TRIES = [{ room: 0, columned: false }, { room: 0, columned: true }, { room: 24, columned: false }, { room: 24, columned: true }, { room: 48, columned: false }];
/** The extra space of the run in progress, by the node list of the diagram it runs on. */
const roomOf = new WeakMap<ViewModel["nodes"], number>();
/** The nodes that a layout made larger because of the number of their lines (D220). */
const grownNodes = new WeakMap<LayoutResult, ReadonlySet<string>>();

/** The result with the lines that `wanted` names routed together. */
function withLines(vm: ViewModel, res: LayoutResult, measure: Measure, wanted: (e: ViewModel["edges"][number]) => boolean): LayoutResult {
  const lines = routeTogether(vm, absoluteBoxes(vm, res.boxes), measure, res.routes, mergeCandidates(vm), wanted);
  return lines.size ? { ...res, routes: new Map([...res.routes, ...lines]) } : res;
}

/** What a reader would trip over in the lines as drawn: crossings, labels that could belong to another line, and lines outside the drawing. */
function lineProblems(vm: ViewModel, res: LayoutResult, measure: Measure): number {
  const svg = buildSvg(vm, res.boxes, measure, {}, { routes: res.routes });
  const unclear = [...svg.labels].filter(([id, l]) => svg.routes.has(id) && unclearLabel(l, svg.routes.get(id)!, [...svg.routes].flatMap(([k, r]) => (k === id ? [] : [r])))).length;
  const all = [...absoluteBoxes(vm, res.boxes).values()];
  const x0 = Math.min(...all.map((b) => b.x)), y0 = Math.min(...all.map((b) => b.y)), x1 = Math.max(...all.map((b) => b.x + b.w)), y1 = Math.max(...all.map((b) => b.y + b.h));
  const outside = [...svg.routes.values()].filter((r) => r.some((p) => p.x < x0 || p.y < y0 || p.x > x1 || p.y > y1)).length;
  return drawnCrossings(svg.routes, vm.edges.map((e) => e.id)).length + unclear + outside;
}

/** At most this many runs of the layout look for a better order inside the groups (TBR). */
const ORDER_RUNS = 8;
/** A diagram with groups and more nodes plus lines than this is not routed to compare layouts: with 180 nodes that took most of the time (TBR). */
const ROUTE_MAX = 150;
const tooLargeToRoute = (vm: ViewModel): boolean => vm.nodes.length + vm.edges.length > ROUTE_MAX;

/**
 * A group is laid out before the groups round it, so its members cannot see where their partners outside stand. Once everything has a
 * place, each group with the order `auto` in turn is ordered by those partners and the diagram is laid out again; the run with the
 * fewest crossings is kept (between the nodes' centres and, unless the diagram is large, as routed; then the shortest lines). The first run is one of them, so the
 * order never costs crossings. Deterministic: it depends on the diagram only.
 */
async function layoutGroups(w: WrappedGroups, elk0: ElkLike, measure: Measure): Promise<LayoutResult> {
  const { vm } = w;
  const memo = new Map<string, Promise<ElkGraph>>();
  const elk = memoized(elk0, memo);
  const levels = [...w.specs].flatMap(([pid, s]) => (pid !== undefined && s.order === "auto" ? [{ pid, spec: s }] : []));
  let best = await layoutDiagramFlat(vm, elk, measure);
  const cost = (r: LayoutResult): [number, number] => {
    const abs = withoutGroups(vm, absoluteBoxes(vm, r.boxes));
    const straight = vm.edges.flatMap((e) => { const a = abs.get(e.source), b = abs.get(e.target); return a && b && e.source !== e.target ? [[mid(a), mid(b)] as const] : []; });
    let n = 0;
    for (let i = 0; i < straight.length; i++) for (let j = i + 1; j < straight.length; j++) if (cross(straight[i]!, straight[j]!)) n++;
    return [n + (tooLargeToRoute(vm) ? 0 : routedCrossings(abs, vm.edges, r.routes)), straight.reduce((t, [p, q]) => t + Math.abs(p.x - q.x) + Math.abs(p.y - q.y), 0)];
  };
  if (!levels.length || !levels.some((l) => outsideOf(vm, l.pid, absoluteBoxes(vm, best.boxes)))) return best;
  let bestCost = cost(best), now = best;
  // Each try changes one group; when all of them in a row change nothing, the order has settled.
  for (let run = 0, i = 0, still = 0; run < ORDER_RUNS && still < levels.length && bestCost[0] > 0; i++) {
    const { pid, spec } = levels[i % levels.length]!;
    const was = spec.near;
    const near = outsideOf(vm, pid, absoluteBoxes(vm, now.boxes));
    const units = vm.nodes.filter((n) => n.parent === pid && n.attachedTo === undefined).map((n) => n.id);
    const same = (axis: "x" | "y") => orderedByNear(units, near, axis).join("\n") === orderedByNear(units, was, axis).join("\n");
    if (!near || (same("x") && same("y"))) { still++; continue; }
    spec.near = near;
    now = await layoutDiagramFlat(vm, elk, measure);
    run++;
    still = 0;
    const c = cost(now);
    if (c[0] < bestCost[0] || (c[0] === bestCost[0] && c[1] < bestCost[1] - 1)) { best = now; bestCost = c; }
  }
  return best;
}
const mid = (b: Box): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
/** Whether two straight lines properly cross (sharing an end is not a crossing). */
function cross([a, b]: readonly [Pt, Pt], [c, d]: readonly [Pt, Pt]): boolean {
  const side = (p: Pt, q: Pt, r: Pt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}
/** The boxes without those of layout groups: a group is no obstacle to a line (D214). The same map when there is none. */
function withoutGroups(vm: ViewModel, abs: Map<string, Box>): Map<string, Box> {
  const g = vm.nodes.filter(isGroupNode);
  if (!g.length) return abs;
  const out = new Map(abs);
  for (const n of g) out.delete(n.id);
  return out;
}

/** ELK that lays each distinct graph out once. */
function memoized(elk0: ElkLike, memo: Map<string, Promise<ElkGraph>>): ElkLike {
  return {
    layout: (g) => {
      const key = JSON.stringify(g);
      let p = memo.get(key);
      if (!p) { p = elk0.layout(JSON.parse(key) as ElkGraph); memo.set(key, p); }
      return p.then((r) => JSON.parse(JSON.stringify(r)) as ElkGraph);
    },
  };
}

async function layoutDiagramFlat(vm: ViewModel, elk0: ElkLike, measure: Measure): Promise<LayoutResult> {
  const dir = vm.layoutDirection;
  if ((dir !== "left" && dir !== "up") || vm.kind === "sequence") return layoutForward(vm, elk0, measure);
  const horizontal = dir === "left";
  const P = horizontal ? "x" : "y", S = horizontal ? "w" : "h";
  const res = await layoutForward({ ...vm, layoutDirection: horizontal ? "right" : "down" }, elk0, measure);
  const levels = routeLevels.get(res) ?? new Map<string, string | undefined>();
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const kids = new Map<string | undefined, string[]>(), ports = new Map<string, string[]>();
  for (const id of res.boxes.keys()) {
    const n = byId.get(id);
    if (!n) continue;
    if (n.attachedTo !== undefined) ports.set(n.attachedTo, [...(ports.get(n.attachedTo) ?? []), id]);
    else kids.set(n.parent, [...(kids.get(n.parent) ?? []), id]);
  }
  const span = (ids: string[]): [number, number] | undefined => {
    if (!ids.length || !ids.every((id) => res.placed.has(id))) return undefined;
    const bs = ids.map((id) => res.boxes.get(id)!);
    return [Math.min(...bs.map((b) => b[P])), Math.max(...bs.map((b) => b[P] + b[S]))];
  };
  const range = new Map<string | undefined, [number, number]>();
  for (const [pid, ids] of kids) { const r = keepsDirection(vm, pid) ? undefined : span(ids); if (r) range.set(pid, r); }
  const portRange = new Map<string, [number, number]>();
  for (const [owner, ids] of ports) {
    const ob = res.boxes.get(owner);
    const r = horizontal ? (ob && ids.every((id) => res.placed.has(id)) ? ([0, ob.w] as [number, number]) : undefined) : span(ids);
    if (r) portRange.set(owner, r);
  }
  const boxes = new Map(res.boxes);
  for (const [id, b] of res.boxes) {
    const n = byId.get(id);
    if (!n) continue;
    const r = n.attachedTo !== undefined ? portRange.get(n.attachedTo) : range.get(n.parent);
    if (r) boxes.set(id, { ...b, [P]: r[0] + r[1] - b[P] - b[S] });
  }
  const oldAbs = absoluteBoxes(vm, res.boxes), newAbs = absoluteBoxes(vm, boxes);
  const routes = new Map<string, Pt[]>();
  for (const [id, pts] of res.routes) {
    const lvl = levels.get(id), r = range.get(lvl);
    const o0 = lvl === undefined ? 0 : oldAbs.get(lvl)?.[P], o1 = lvl === undefined ? 0 : newAbs.get(lvl)?.[P];
    // A group that says which way it runs is not mirrored, but it moves with the level it stands in.
    if (!r && o0 !== undefined && o1 !== undefined && keepsDirection(vm, lvl)) { routes.set(id, pts.map((p) => ({ ...p, [P]: p[P] + o1 - o0 }))); continue; }
    if (!r || o0 === undefined || o1 === undefined) { routes.set(id, pts); continue; }
    const out = pts.map((p) => ({ ...p, [P]: o1 + r[0] + r[1] - (p[P] - o0) }));
    // A port mirrored within its own span (up) moved by other than the level: the line's end follows it.
    const e = vm.edges.find((x) => x.id === id);
    if (!horizontal && e && out.length >= 2) {
      for (const [end, next] of [[0, 1], [out.length - 1, out.length - 2]] as const) {
        const nid = end === 0 ? e.source : e.target;
        if (byId.get(nid)?.attachedTo === undefined) continue;
        const pb = newAbs.get(nid);
        if (!pb) continue;
        const c = pb.y + pb.h / 2;
        if (out[next]!.y === out[end]!.y) out[next] = { ...out[next]!, y: c };
        out[end] = { ...out[end]!, y: c };
      }
    }
    routes.set(id, out);
  }
  const out = { ...res, boxes, routes };
  grownNodes.set(out, grownNodes.get(res) ?? new Set());
  return out;
}

async function layoutForward(vm: ViewModel, elk0: ElkLike, measure: Measure): Promise<LayoutResult> {
  if (vm.kind === "sequence") return layoutSequence(vm, measure);
  // The candidates share most levels: ELK lays each distinct graph out once.
  const elk = memoized(elk0, new Map());
  // The default layout and each candidate are laid out in full and their drawn crossings counted; a candidate is kept only
  // with fewer crossings than the default, so no diagram gets more than the default layout gives. The candidates depend
  // only on the diagram (never on time), so the same diagram always gets the same layout.
  const ctx: Pick = { pick: -1, tries: 0 };
  const score = (r: LayoutResult): number => routedCrossings(withoutGroups(vm, absoluteBoxes(vm, r.boxes)), vm.edges, r.routes);
  // A candidate whose page is further from the page's shape than the default's (and beyond MAX_ASPECT) is not taken.
  const aspect = (r: LayoutResult): number => {
    const bs = vm.nodes.filter((k) => k.parent === undefined && r.boxes.has(k.id)).map((k) => r.boxes.get(k.id)!);
    if (!bs.length) return 1;
    const w = Math.max(...bs.map((b) => b.x + b.w)) - Math.min(...bs.map((b) => b.x)), h = Math.max(...bs.map((b) => b.y + b.h)) - Math.min(...bs.map((b) => b.y));
    return w > 0 && h > 0 ? w / h : 1;
  };
  let best = await layoutFull(vm, elk, measure, ctx);
  if (tooLargeToRoute(vm) && vm.nodes.some(isGroupNode)) return best;
  let bestN = score(best);
  const wide = Math.max(aspect(best), MAX_ASPECT);
  const n = ctx.tries;
  for (let i = 0; i <= n && bestN > 0; i++) {
    const alt = await layoutFull(vm, elk, measure, { pick: i, tries: 0 });
    const altN = score(alt);
    if (altN < bestN && aspect(alt) <= wide) { best = alt; bestN = altN; }
  }
  return best;
}

async function layoutFull(vm: ViewModel, elk: ElkLike, measure: Measure, ctx: Pick): Promise<LayoutResult> {
  const first = await layoutOnce(vm, elk, measure, false, ctx);
  // A chain of three containers that would stack in a column is laid out beside each other, contents running down (issue 263).
  if (first.wantZig) {
    const zig = await layoutOnce(vm, elk, measure, true, ctx);
    if (zig.zigged) return zig.result;
  }
  // Containers wrapped into a grid that is still wide: their nested levels run top to bottom, which narrows them (issue 244).
  if (!first.gridded) return first.result;
  const extent = (r: LayoutResult) => {
    const tops = vm.nodes.filter((n) => n.parent === undefined && n.attachedTo === undefined && r.boxes.has(n.id)).map((n) => r.boxes.get(n.id)!);
    const w = Math.max(...tops.map((b) => b.x + b.w)) - Math.min(...tops.map((b) => b.x)), h = Math.max(...tops.map((b) => b.y + b.h)) - Math.min(...tops.map((b) => b.y));
    return w > 0 && h > 0 ? Math.max(w / h, h / w) : 1;
  };
  if (extent(first.result) <= MAX_CONTAINER_ASPECT) return first.result;
  const second = await layoutOnce(vm, elk, measure, true, ctx);
  return extent(second.result) < extent(first.result) ? second.result : first.result;
}

async function layoutOnce(vm: ViewModel, elk: ElkLike, measure: Measure, innerDown: boolean, ctx: Pick = { pick: -1, tries: 0 }): Promise<{ result: LayoutResult; gridded: boolean; wantZig: boolean; zigged: boolean }> {
  let gridded = false, wantZig = false, zigged = false;
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const children = new Map<string | undefined, VmNode[]>();
  const ports = new Map<string, VmNode[]>();
  for (const n of vm.nodes) {
    if (n.attachedTo !== undefined && byId.has(n.attachedTo)) ports.set(n.attachedTo, [...(ports.get(n.attachedTo) ?? []), n]);
    else {
      const p = n.parent !== undefined && byId.has(n.parent) ? n.parent : undefined;
      children.set(p, [...(children.get(p) ?? []), n]);
    }
  }
  // Self-transitions: the space their loops and labels need around a node (design D24).
  const selfLabels = new Map<string, (string | undefined)[]>();
  for (const e of vm.edges) if (e.source === e.target && !e.fixed) selfLabels.set(e.source, [...(selfLabels.get(e.source) ?? []), e.label]);
  const NO_EXTENT: LoopExtent = { l: 0, r: 0, t: 0, b: 0 };
  const extentOf = (id: string, s: { w: number; h: number }): LoopExtent => {
    const labels = selfLabels.get(id), room = isGroupNode(byId.get(id)) ? 0 : (roomOf.get(vm.nodes) ?? 0) / 2;
    const x = labels ? loopExtent(s.w, s.h, labels, measure, loopSidesFor(vm.kind)) : NO_EXTENT;
    return room ? { l: x.l + room, r: x.r + room, t: x.t + room, b: x.b + room } : x;
  };
  /** The other end of every line that ends on a node itself (not on a port of it or on a node inside it). */
  const linesAt = new Map<string, string[]>();
  for (const e of vm.edges) if (e.source !== e.target && !e.fixed) for (const [at, other] of [[e.source, e.target], [e.target, e.source]] as const) linesAt.set(at, [...(linesAt.get(at) ?? []), other]);
  const grown = new Set<string>();
  const boxes = new Map<string, Box>();
  const placed = new Set<string>();
  /** Levels turned into a column or wrapped into columns: their lines run down with the labels beside them (issue 275). */
  const columned = new Set<string | undefined>();
  const mins = new Map<string, { w: number; h: number }>();
  const pending: { pid: string | undefined; id: string; pts: Pt[] }[] = [];
  const content = new Map<string, ReturnType<typeof describeBox>>();
  const contentOf = (n: VmNode) => {
    let c = content.get(n.id);
    if (!c) content.set(n.id, (c = isGroupNode(n) ? GROUP_CONTENT : describeBox(n, measure)));
    return c;
  };

  /** Port labels decide the minimum size of the owner; sides are not known yet, so assume the worst case. */
  const portNeeds = (owner: VmNode) => {
    const ps = ports.get(owner.id) ?? [];
    const lw = Math.max(0, ...ps.map((p) => measure(p.label, "small") + PORT_SIZE / 2 + SIDE_LABEL_MARGIN));
    return { w: 2 * lw + SIDE_LABEL_MARGIN, rows: ps.length };
  };

  /** Lift an item to the ancestor (or itself) whose container is `pid`. */
  const liftTo = (id: string, pid: string | undefined): string | undefined => {
    for (let cur: string | undefined = id, i = 0; cur !== undefined && i < 100; i++) {
      const n = byId.get(cur);
      if (!n) return undefined;
      const up = n.attachedTo ?? n.parent;
      if (up === pid) return cur;
      cur = up;
    }
    return undefined;
  };

  const sizeOf = (n: VmNode, needW: number, needH: number, stored = true): { w: number; h: number } => {
    const c = contentOf(n);
    const pn = portNeeds(n);
    const w = Math.max(c.w, needW, pn.w, stored ? (n.geometry?.w ?? 0) : 0);
    // A size that is stored is kept, also when the node's loops have no room to stand one above the other (#1014).
    const loops = selfLabels.has(n.id) && stored && n.geometry?.h === undefined ? loopHeight(selfLabels.get(n.id)!, measure, loopSidesFor(vm.kind)) : 0;
    const h = Math.max(c.h, needH, loops, pn.rows > 0 ? c.headerH + pn.rows * 22 + 8 : 0, stored ? (n.geometry?.h ?? 0) : 0);
    return { w: Math.ceil(w), h: Math.ceil(h) };
  };

  /**
   * The flow rank of every node that lines join, over the whole diagram: the longest chain of lines leading to it, a line
   * back to a node already on the way (a cycle) not counted. Nodes inside one container are put in this order, so a line
   * that comes back from another container still meets a node later in the flow (issue 298).
   */
  const flowRank = new Map<string, number>();
  {
    const out = new Map<string, string[]>(), indeg = new Map<string, number>();
    for (const e of vm.edges) {
      if (e.source === e.target || !byId.has(e.source) || !byId.has(e.target) || e.style === "specialization" || e.style === "composition" || OWNER_LAST.has(e.style)) continue;
      out.set(e.source, [...(out.get(e.source) ?? []), e.target]);
      indeg.set(e.target, (indeg.get(e.target) ?? 0) + 1);
      if (!indeg.has(e.source)) indeg.set(e.source, 0);
    }
    const state = new Map<string, 1 | 2>(), order: string[] = [], back = new Set<string>();
    const visit = (n: string) => {
      state.set(n, 1);
      for (const m of out.get(n) ?? []) {
        if (state.get(m) === 1) back.add(`${n}\u0000${m}`);
        else if (!state.has(m)) visit(m);
      }
      state.set(n, 2);
      order.push(n);
    };
    const starts = [...indeg.keys()].sort((a, b) => indeg.get(a)! - indeg.get(b)!);
    for (const n of starts) if (!state.has(n)) visit(n);
    for (const n of order.reverse()) {
      const r = flowRank.get(n) ?? 0;
      flowRank.set(n, r);
      for (const m of out.get(n) ?? []) if (!back.has(`${n}\u0000${m}`)) flowRank.set(m, Math.max(flowRank.get(m) ?? 0, r + 1));
    }
  }

  /** Whether a level runs top to bottom: the view's direction, or a nested level of a gridded diagram (issue 244). */
  const downAt = (pid: string | undefined) => specDown(specOf(vm, pid)) ?? (flowsDown(vm) || (innerDown && pid !== undefined));
  /** Lay out the children of `pid`; returns the extent (relative to the container) the children need. */
  const level = async (pid: string | undefined): Promise<{ w: number; h: number }> => {
    const kids = children.get(pid) ?? [];
    // A group has no header and no border: its members start at its corner (inside its padding).
    const groupPad = pid !== undefined && isGroupNode(byId.get(pid)) ? (specOf(vm, pid)?.pad ?? 0) : undefined;
    // A drawn hull keeps a line free for its title; one round everything in a container needs its padding there as well.
    const hull = specOf(vm, pid), hullTop = (hull?.title ?? 0) + (groupPad === undefined ? (hull?.pad ?? 0) : 0), hullEnd = groupPad === undefined ? (hull?.pad ?? 0) : 0;
    // A container that holds groups leaves room for the lines that go round them.
    const lanes = pid !== undefined && kids.some(isGroupNode) ? (roomOf.get(vm.nodes) ?? 0) : 0;
    const side = pid === undefined ? 0 : groupPad ?? INNER + lanes + Math.max(0, ...(ports.get(pid) ?? []).map((p) => measure(p.label, "small") + PORT_SIZE));
    const originX = side;
    // Nested nodes go BELOW the header and every compartment of their container (a General View definition lists features there).
    const originY = pid === undefined ? 0 : (groupPad ?? contentOf(byId.get(pid)!).bodyTop + PAD + lanes) + hullTop;
    const sizes = new Map<string, { w: number; h: number }>();
    for (const k of kids) {
      const inner = children.has(k.id) ? await level(k.id) : { w: 0, h: 0 };
      sizes.set(k.id, sizeOf(k, inner.w, inner.h));
      mins.set(k.id, sizeOf(k, inner.w, inner.h, false));
    }
    // A node grows so that the line ends on one side keep their distance (D220, #898). Only a node the layout places: one that has a
    // place keeps its size.
    const partnersOf = new Map<string, (string | undefined)[]>();
    for (const k of kids) if (!hasPos(k)) partnersOf.set(k.id, (linesAt.get(k.id) ?? []).map((other) => liftTo(other, pid)).filter((p) => p !== k.id));
    const growTo = (k: VmNode, need: { w: number; h: number }) => {
      const cur = sizes.get(k.id)!, next = { w: Math.max(cur.w, need.w), h: Math.max(cur.h, need.h) };
      if (next.w === cur.w && next.h === cur.h) return false;
      sizes.set(k.id, next);
      grown.add(k.id);
      return true;
    };
    const downHere = downAt(pid);
    for (const k of kids) {
      const n = partnersOf.get(k.id)?.length ?? 0;
      if (n) growTo(k, sizeNeed(estimateSides(n, downHere), mins.get(k.id)!));
    }
    const fixed = kids.filter(hasPos);
    const loose = kids.filter((k) => !hasPos(k));
    for (const k of fixed) {
      const s = sizes.get(k.id)!;
      // A stored position left of or above the container's content area is drawn at its edge: a child never leaves its parent.
      const x = k.geometry?.x ?? 0;
      const y = k.geometry?.y ?? 0;
      boxes.set(k.id, { x: pid === undefined || groupPad !== undefined ? x : Math.max(x, PAD), y: pid === undefined || groupPad !== undefined ? y : Math.max(y, originY - hullTop), ...s });
    }
    clearLoose(fixed);
    if (loose.length) {
      let placement = await place(pid, loose, sizes);
      // After placement the real sides are known: when one is too short, the level is laid out once more. A partner outside this
      // level has no place yet: half of those lines are counted on each side facing the flow.
      let grew = false;
      for (const k of loose) {
        const ps = partnersOf.get(k.id)!, self = placement.pos.get(k.id);
        if (!ps.length || !self) continue;
        const others = ps.flatMap((id) => { const p = id !== undefined ? placement.pos.get(id) : undefined; return p ? [{ ...p, ...sizes.get(id!)! }] : []; });
        const real = realSides({ ...self, ...sizes.get(k.id)! }, others, mins.get(k.id)!), away = estimateSides(ps.length - others.length, downHere);
        if (growTo(k, sizeNeed({ l: real.l + away.l, r: real.r + away.r, t: real.t + away.t, b: real.b + away.b }, mins.get(k.id)!))) grew = true;
      }
      if (grew) placement = await place(pid, loose, sizes);
      const { pos, routes } = placement;
      let x0 = originX, y0 = originY;
      if (fixed.length) {
        x0 = Math.max(...fixed.map((k) => boxes.get(k.id)!.x + boxes.get(k.id)!.w)) + GAP;
        y0 = Math.min(...fixed.map((k) => boxes.get(k.id)!.y));
      }
      for (const r of routes) pending.push({ pid, id: r.id, pts: r.pts.map((q) => ({ x: Math.round(x0 + q.x), y: Math.round(y0 + q.y) })) });
      for (const k of loose) {
        const p = pos.get(k.id)!;
        boxes.set(k.id, { x: Math.round(x0 + p.x), y: Math.round(y0 + p.y), ...sizes.get(k.id)! });
        placed.add(k.id);
      }
    }
    let w = 0, h = 0;
    for (const k of kids) {
      const b = boxes.get(k.id)!;
      const ext = extentOf(k.id, b);
      w = Math.max(w, b.x + b.w + ext.r);
      h = Math.max(h, b.y + b.h + ext.b);
    }
    // Edge labels of a top-to-bottom view sit beside the edges: the container is wide enough that they stay inside it.
    if (downAt(pid) && pid !== undefined) {
      const labelW = Math.max(0, ...vm.edges.filter((e) => e.label !== undefined && e.source !== e.target && liftTo(e.source, pid) !== undefined && liftTo(e.target, pid) !== undefined).map((e) => labelSize(e.label!, measure).w + 8));
      if (labelW > 0) w = Math.max(w, ...kids.map((k) => boxes.get(k.id)!.x + boxes.get(k.id)!.w / 2 + labelW + 8));
    } else if (columned.has(pid) && pid !== undefined) {
      // So do the labels of the lines running down a column of a turned or wrapped level (issue 275).
      for (const e of vm.edges) {
        const s = liftTo(e.source, pid), t = liftTo(e.target, pid);
        if (!e.label || s === undefined || t === undefined || s === t) continue;
        const a = boxes.get(s), b = boxes.get(t);
        if (!a || !b || a.x >= b.x + b.w || b.x >= a.x + a.w) continue;
        w = Math.max(w, Math.max(a.x + a.w / 2, b.x + b.w / 2) + labelSize(e.label, measure).w + 16);
      }
    }
    // The extent is measured from the container's top-left; the caller adds the right and bottom padding.
    return kids.length ? { w: w + side, h: h + (groupPad ?? PAD + lanes) + hullEnd } : { w: 0, h: 0 };
  };

  /**
   * A group stands where its fixed members do and puts the others beside them, without seeing what else is fixed at its level. When
   * one of those others would cover a fixed node, or a member of a group before it, they all move to the right of everything fixed
   * there, where new nodes of a diagram without groups go.
   */
  const clearLoose = (fixed: VmNode[]) => {
    const groups = fixed.filter(isGroupNode);
    if (!groups.length) return;
    const own = new Map<string, { id: string; loose: boolean; b: Box }[]>();
    const walk = (id: string, x: number, y: number, out: { id: string; loose: boolean; b: Box }[]) => {
      for (const k of children.get(id) ?? []) {
        const b = boxes.get(k.id)!, at = { ...b, x: b.x + x, y: b.y + y };
        // A nested group with fixed members is looked into; one without moves as a whole.
        if (isGroupNode(k) && !placed.has(k.id)) walk(k.id, at.x, at.y, out);
        else out.push({ id: k.id, loose: placed.has(k.id), b: at });
      }
      return out;
    };
    for (const g of groups) { const b = boxes.get(g.id)!; own.set(g.id, walk(g.id, b.x, b.y, [])); }
    const taken: Box[] = [...fixed.filter((k) => !isGroupNode(k)).map((k) => boxes.get(k.id)!), ...[...own.values()].flat().filter((u) => !u.loose).map((u) => u.b)];
    for (const g of groups) {
      const mine = own.get(g.id)!.filter((u) => u.loose);
      const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      if (mine.some((u) => taken.some((t) => hit(u.b, t)))) {
        const dx = Math.max(...taken.map((t) => t.x + t.w)) + GAP - Math.min(...mine.map((u) => u.b.x));
        const moved = new Set(mine.map((u) => u.id));
        for (const u of mine) { u.b = { ...u.b, x: u.b.x + dx }; const b = boxes.get(u.id)!; boxes.set(u.id, { ...b, x: b.x + dx }); }
        // Lines between the moved members move with them (their routes are relative to the group they stand in).
        for (const p of pending) { const e = vm.edges.find((x) => x.id === p.id); if (e && p.pid !== undefined && moved.has(liftTo(e.source, p.pid) ?? "") && moved.has(liftTo(e.target, p.pid) ?? "")) p.pts = p.pts.map((q) => ({ ...q, x: q.x + dx })); }
        // The group and the nested groups with moved members hold them again.
        const grow = (id: string): void => {
          const kids = children.get(id) ?? [];
          for (const k of kids) if (isGroupNode(k) && !placed.has(k.id)) grow(k.id);
          const b = boxes.get(id)!, pad = specOf(vm, id)?.pad ?? 0;
          boxes.set(id, { ...b, w: Math.max(b.w, ...kids.map((k) => { const c = boxes.get(k.id)!; return c.x + c.w + pad; })) });
        };
        grow(g.id);
      }
      taken.push(...mine.map((u) => u.b));
    }
  };

  /**
   * For a top level of exactly three containers chained A to B to C, where only nested nodes are joined: A and C in a
   * column left of B, each beside the node of B its lines meet, so every such line crosses the gap between its two
   * containers (issue 263). Positions are relative to the level; undefined when the level is not such a chain.
   */
  const zigzag = (pid: string | undefined, loose: VmNode[], edges: NonNullable<ElkGraph["edges"]>, sizes: Map<string, { w: number; h: number }>, between: string): Map<string, { x: number; y: number }> | undefined => {

    if (pid !== undefined || loose.length !== 3 || edges.length !== 2 || !loose.every((k) => children.has(k.id))) return undefined;
    const deg = new Map<string, number>();
    for (const e of edges) for (const id of [e.sources[0]!, e.targets[0]!]) deg.set(id, (deg.get(id) ?? 0) + 1);
    const mid = loose.find((k) => deg.get(k.id) === 2)?.id;
    if (!mid) return undefined;
    const outer = edges.map((e) => (e.sources[0] === mid ? e.targets[0]! : e.sources[0]!));
    // The y (in B) of the middle of the nested node of B that the lines from each outer container meet, and the same in that container.
    const relY = (id: string, top: string): number => { let y = 0; for (let cur: string | undefined = id; cur !== undefined && cur !== top; cur = byId.get(cur)?.parent) { const b = boxes.get(cur); if (!b) return NaN; y += b.y; } return y; };
    const meet = (o: string): { inMid: number; inOuter: number } | undefined => {
      const es = vm.edges.filter((e) => { const s = liftTo(e.source, undefined), t = liftTo(e.target, undefined); return (s === o && t === mid) || (s === mid && t === o); });
      if (!es.length) return undefined;
      const e = es[0]!, a = liftTo(e.source, undefined) === mid ? e.source : e.target, b = a === e.source ? e.target : e.source;
      if (a === mid || b === o) return undefined;
      return { inMid: relY(a, mid) + boxes.get(a)!.h / 2, inOuter: relY(b, o) + boxes.get(b)!.h / 2 };
    };
    const m = outer.map(meet);
    if (m.some((x) => !x || !Number.isFinite(x.inMid + x.inOuter))) return undefined;
    const order = [0, 1].sort((i, j) => m[i]!.inMid - m[j]!.inMid);
    const [i0, i1] = order as [number, number];
    const top = outer[i0]!, bottom = outer[i1]!;
    const colW = Math.max(sizes.get(top)!.w, sizes.get(bottom)!.w);
    const out = new Map<string, { x: number; y: number }>();
    out.set(mid, { x: colW + Number(between), y: 0 });
    const yTop = m[i0]!.inMid - m[i0]!.inOuter;
    out.set(top, { x: colW - sizes.get(top)!.w, y: yTop });
    out.set(bottom, { x: colW - sizes.get(bottom)!.w, y: Math.max(m[i1]!.inMid - m[i1]!.inOuter, yTop + sizes.get(top)!.h + GAP) });
    const dy = Math.min(...[...out.values()].map((p) => p.y));
    for (const p of out.values()) p.y -= dy;
    return out;
  };

  /**
   * Top-level containers joined only through their nested nodes, put on the grid (order and number of columns) that
   * keeps every pair of joined nested nodes nearest each other, with no other container across the way between them
   * and the drawing not far wider than tall (issue 292). Undefined when ELK's own placement is about as good.
   */
  /**
   * Room a column gap of the container grid keeps on top of its widest label (issue 310): the label's padding and a line
   * running down the gap beside it, so a line across the gap is labelled in the gap, not across a container's border.
   */
  const LANE_ROOM = 32;
  const arrange = (loose: VmNode[], res: ElkGraph, sizes: Map<string, { w: number; h: number }>, gap: number): ElkGraph | undefined => {
    const ids = new Set(loose.map((k) => k.id));
    const kids = res.children ?? [];
    if (kids.length !== loose.length) return undefined;
    const dims = new Map(kids.map((c) => [c.id, { w: c.width, h: c.height }] as const));
    // The centre of a node relative to its top-level container.
    const centre = (id: string): { top: string; x: number; y: number } | undefined => {
      const own = ids.has(id) ? sizes.get(id) : boxes.get(id);
      if (!own) return undefined;
      let x = own.w / 2, y = own.h / 2, cur: string | undefined = id;
      while (cur !== undefined && !ids.has(cur)) { const b = boxes.get(cur); if (!b) return undefined; x += b.x; y += b.y; cur = byId.get(cur)?.parent; }
      return cur === undefined ? undefined : { top: cur, x, y };
    };
    const links = vm.edges.flatMap((e) => { const s = centre(e.source), t = centre(e.target); return s && t && s.top !== t.top ? [{ s, t }] : []; });
    if (!links.length) return undefined;
    const score = (pos: Map<string, { x: number; y: number }>): number => {
      const rect = (id: string) => ({ ...pos.get(id)!, ...dims.get(id)! });
      let cost = 0;
      for (const l of links) {
        const a = pos.get(l.s.top)!, b = pos.get(l.t.top)!;
        const p = { x: a.x + l.s.x, y: a.y + l.s.y }, q = { x: b.x + l.t.x, y: b.y + l.t.y };
        cost += Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
        // Containers one above the other: the line cannot come in across a header, so it goes round a side.
        const ra = rect(l.s.top), rb = rect(l.t.top);
        if (ra.x < rb.x + rb.w && rb.x < ra.x + ra.w) cost += 300;
        // Against the reading order (issue 244): the target in an earlier row, or left of its source in the same row.
        if (rb.y < ra.y - 1 || (Math.abs(rb.y - ra.y) < 1 && rb.x < ra.x)) cost += 600;
        // A container across the way between the two is a detour around it.
        const lo = { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y) }, hi = { x: Math.max(p.x, q.x), y: Math.max(p.y, q.y) };
        for (const id of ids) {
          if (id === l.s.top || id === l.t.top) continue;
          const r = rect(id);
          if (r.x <= hi.x && lo.x <= r.x + r.w && r.y <= hi.y && lo.y <= r.y + r.h) cost += 300;
        }
      }
      let w = 0, h = 0, x0 = Infinity, y0 = Infinity;
      for (const id of ids) { const r = rect(id); w = Math.max(w, r.x + r.w); h = Math.max(h, r.y + r.h); x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); }
      const asp = Math.max((w - x0) / (h - y0), (h - y0) / (w - x0));
      return cost + (asp > MAX_CONTAINER_ASPECT ? 2000 * (asp - MAX_CONTAINER_ASPECT) : 0);
    };
    const order = kids.map((c) => c.id);
    const perms: string[][] = [];
    const permute = (rest: string[], acc: string[]) => { if (!rest.length) perms.push(acc); else rest.forEach((id, i) => permute([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, id])); };
    permute(order, []);
    let best: { pos: Map<string, { x: number; y: number }>; cost: number } | undefined;
    for (let cols = 2; cols < order.length; cols++) for (const p of perms) {
      const rows = Math.ceil(p.length / cols);
      if (rows * cols - p.length >= cols) continue;
      const colW = Array<number>(cols).fill(0), rowH = Array<number>(rows).fill(0);
      p.forEach((id, i) => { colW[i % cols] = Math.max(colW[i % cols]!, dims.get(id)!.w); rowH[Math.floor(i / cols)] = Math.max(rowH[Math.floor(i / cols)]!, dims.get(id)!.h); });
      const pos = new Map<string, { x: number; y: number }>();
      p.forEach((id, i) => pos.set(id, { x: colW.slice(0, i % cols).reduce((t, w) => t + w + gap + LANE_ROOM, 0), y: rowH.slice(0, Math.floor(i / cols)).reduce((t, h) => t + h + GAP + 20, 0) }));
      const cost = score(pos);
      if (!best || cost < best.cost - 0.01) best = { pos, cost };
    }
    const now = score(new Map(kids.map((c) => [c.id, { x: c.x ?? 0, y: c.y ?? 0 }] as const)));
    if (!best || best.cost >= now * 0.85) return undefined;
    return { ...res, children: kids.map((c) => ({ ...c, ...best!.pos.get(c.id)! })), edges: (res.edges ?? []).map((e) => ({ ...e, sections: [] })) };
  };

  /** The most lines any one node has (self-loops not counted: they are not ELK edges). */
  const hubDegree = (edges: NonNullable<ElkGraph["edges"]>): number => {
    const d = new Map<string, number>();
    for (const e of edges) for (const id of [e.sources[0]!, e.targets[0]!]) d.set(id, (d.get(id) ?? 0) + 1);
    return Math.max(0, ...d.values());
  };
  /** The candidate `ctx.pick` of a dense level (ELK's first layout when it has fewer); with pick -1 it counts the candidates. */
  const candidate = async (first: ElkGraph, graph: ElkGraph, edges: NonNullable<ElkGraph["edges"]>, loose: VmNode[], states: boolean): Promise<ElkGraph> => {
    // The hub: the node with the most lines, if it has at least 6; it goes in the middle of the order with its neighbours either side.
    const degree = new Map<string, number>();
    for (const e of edges) for (const id of [e.sources[0]!, e.targets[0]!]) degree.set(id, (degree.get(id) ?? 0) + 1);
    const hub = [...degree].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    const size = loose.length + edges.length;
    const variants: Record<string, string>[] = [
      { "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP" },
      { "elk.layered.cycleBreaking.strategy": "DEPTH_FIRST" },
      { "elk.layered.cycleBreaking.strategy": "GREEDY", "elk.layered.considerModelOrder.strategy": "NONE" },
      { "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX" },
    ];
    if (states) variants.push({ "elk.layered.feedbackEdges": "true", "elk.layered.cycleBreaking.strategy": "DEPTH_FIRST" }, { "elk.layered.layering.strategy": "LONGEST_PATH", "elk.layered.cycleBreaking.strategy": "DEPTH_FIRST" });
    if (loose.length >= 7 && !states) variants.push({ "elk.layered.wrapping.strategy": "MULTI_EDGE", "elk.aspectRatio": "1.6" });
    const orders: (string[] | undefined)[] = [undefined];
    if (hub && hub[1] >= 6) {
      const near = [...new Set(edges.flatMap((e) => (e.sources[0] === hub[0] ? [e.targets[0]!] : e.targets[0] === hub[0] ? [e.sources[0]!] : [])))];
      const others = loose.map((k) => k.id).filter((id) => id !== hub[0] && !near.includes(id));
      const ring = [...near, ...others];
      const half = Math.ceil(ring.length / 2);
      orders.push([...ring.slice(0, half), hub[0], ...ring.slice(half)]);
    }
    // The hub order with the first setting first, then the other settings, then the rest. How many depends only on the size
    // of the level; a large level has none, so that Auto Layout stays interactive.
    const tries = [...orders].reverse().flatMap((order) => variants.map((v) => ({ order, v })));
    tries.sort((p, q) => (p.order && p.v === variants[0] ? -1 : 0) - (q.order && q.v === variants[0] ? -1 : 0) || (p.order ? 1 : 0) - (q.order ? 1 : 0));
    const limit = size <= SEARCH_FULL ? tries.length : size <= SEARCH_MAX ? SEARCH_FEW : 0;
    ctx.tries = Math.max(ctx.tries, limit);
    const t = ctx.pick >= 0 && ctx.pick < limit ? tries[ctx.pick]! : undefined;
    if (!t) return first;
    const g = JSON.parse(JSON.stringify(graph)) as ElkGraph;
    g.layoutOptions = { ...g.layoutOptions, ...t.v, ...(t.order ? { "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES", "elk.layered.crossingMinimization.forceNodeModelOrder": "true" } : {}) };
    if (t.order) g.children = t.order.map((id) => g.children!.find((c) => c.id === id)!);
    try {
      return await elk.layout(g);
    } catch {
      return first; // an option this ELK does not take
    }
  };

  type Placement = { pos: Map<string, { x: number; y: number }>; routes: { id: string; pts: Pt[] }[] };
  /** Lay out one level: by its group's algorithm when it has one (D215), else as ever; a group that runs left or up is mirrored. */
  const place = async (pid: string | undefined, loose: VmNode[], sizes: Map<string, { w: number; h: number }>): Promise<Placement> => {
    const spec = specOf(vm, pid);
    let out: Placement | undefined;
    if (spec?.algorithm !== undefined && spec.algorithm !== "layered" && loose.length) {
      const inp = levelInput(pid, loose, sizes);
      const r = spec.algorithm === "row" || spec.algorithm === "column" ? { at: line(inp, spec.algorithm === "row") } : spec.algorithm === "columns" ? { at: columns(inp) } : await layoutByAlgorithm(spec.algorithm, inp, elk);
      if ("at" in r) out = { pos: new Map(loose.map((k) => { const p = r.at.get(k.id)!, x = extentOf(k.id, sizes.get(k.id)!); return [k.id, { x: p.x + x.l, y: p.y + x.t }] as const; })), routes: [] };
      else spec.fallback = r.reason;
    }
    out ??= await placeLevel(pid, loose, sizes);
    const mirror = mirrorOf(spec);
    if (mirror && out.pos.size) {
      const horizontal = mirror === "left";
      const end = Math.max(...[...out.pos].map(([id, p]) => (horizontal ? p.x + sizes.get(id)!.w : p.y + sizes.get(id)!.h)));
      out = { pos: new Map([...out.pos].map(([id, p]) => [id, horizontal ? { x: end - p.x - sizes.get(id)!.w, y: p.y } : { x: p.x, y: end - p.y - sizes.get(id)!.h }] as const)), routes: [] };
    }
    return out;
  };
  /** The units of a level and the lines between them, lifted onto them: what the algorithms of a group get (D215). */
  const levelInput = (pid: string | undefined, loose: VmNode[], sizes: Map<string, { w: number; h: number }>): LevelInput => {
    const ids = new Set(loose.map((k) => k.id));
    const pairs = new Map<string, { id: string; source: string; target: string; label?: number; net: number }>();
    for (const e of vm.edges) {
      // From the general to the special and from the owner to its part, as in the layered layout: a tree has its root on top.
      const back = e.style === "specialization" || OWNER_LAST.has(e.style);
      const s = liftTo(back ? e.target : e.source, pid), t = liftTo(back ? e.source : e.target, pid);
      if (s === undefined || t === undefined || s === t || !ids.has(s) || !ids.has(t)) continue;
      const had = pairs.get(`${s}\u0000${t}`) ?? pairs.get(`${t}\u0000${s}`);
      const label = e.label ? labelSize(e.label, measure).w + 8 : undefined;
      if (had) { had.net += had.source === s ? 1 : -1; if (label !== undefined) had.label = Math.max(had.label ?? 0, label); continue; }
      pairs.set(`${s}\u0000${t}`, { id: e.id, source: s, target: t, ...(label !== undefined ? { label } : {}), net: 1 });
    }
    const edges = [...pairs.values()].map(({ net, ...e }) => (net < 0 ? { ...e, source: e.target, target: e.source } : e));
    return {
      ids: loose.map((k) => k.id),
      sizes: new Map(loose.map((k) => { const s = sizes.get(k.id)!, x = extentOf(k.id, s); return [k.id, { w: s.w + x.l + x.r, h: s.h + x.t + x.b }] as const; })),
      edges,
      down: specDown(specOf(vm, pid)) ?? flowsDown(vm),
      given: specOf(vm, pid)?.order === "given",
      ...(specOf(vm, pid)?.near ? { near: specOf(vm, pid)!.near! } : {}),
    };
  };

  const placeLevel = async (pid: string | undefined, loose0: VmNode[], sizes: Map<string, { w: number; h: number }>): Promise<Placement> => {
    const spec = specOf(vm, pid);
    // In the order the partners outside the group ask for; a group that asks for the given order gets it.
    const byLoose0 = new Map(loose0.map((k) => [k.id, k] as const));
    const loose = spec?.near && spec.order === "auto" ? orderedByNear(loose0.map((k) => k.id), spec.near, downAt(pid) ? "x" : "y").map((id) => byLoose0.get(id)!) : loose0;
    const given = spec?.order === "given", kept = given || spec?.near !== undefined;
    /** The group says which way it runs: the level is not turned or wrapped into a grid. */
    const directed = spec?.direction !== undefined;
    const ids = new Set(loose.map((k) => k.id));
    const seen = new Map<string, NonNullable<ElkGraph["edges"]>[number]>();
    const edges: NonNullable<ElkGraph["edges"]> = [];
    const net = new Map<NonNullable<ElkGraph["edges"]>[number], number>();
    // ELK edges that stand for a line between nested nodes, lifted onto their containers: ELK's route joins the containers,
    // not the line's own ends, so the renderer routes such a line itself (issue 286).
    const liftedIds = new Set<string>();
    const flipped = new Set<string>();
    for (const e of vm.edges) {
      const ownerLast = OWNER_LAST.has(e.style), from = ownerLast ? e.target : e.source, to = ownerLast ? e.source : e.target;
      const s = liftTo(from, pid);
      const t = liftTo(to, pid);
      if (s === undefined || t === undefined || s === t || !ids.has(s) || !ids.has(t)) continue;
      const key = `${s}\u0000${t}`;
      // Every label of the lines between the two (either direction) is given to ELK on the one edge it lays out, so the
      // layers leave room for them and the renderer can put each next to its own line (#232).
      // A line between nested nodes is lifted onto their containers; its label goes with the renderer's own route, not
      // into ELK's gap between the containers, which would leave an empty band (#238).
      // An item flow of a top-to-bottom view is labelled beside its line, which the container is made wide enough for: given
      // to ELK, its label would open a band between the layers as tall as the label is wide (issue 270).
      const label = !(flowsDown(vm) && (e.style === "flow" || e.style === "succession-flow")) && e.label && s === from && t === to ? { id: `${e.id}:label`, text: e.label, width: labelSize(e.label, measure).w + 8, height: labelSize(e.label, measure).h + 4 } : undefined;
      const had = seen.get(key) ?? seen.get(`${t}\u0000${s}`);
      if (had) {
        if (label) had.labels = [...(had.labels ?? []), label];
        // One ELK edge per pair, in the direction most of its lines take (the first line breaks a tie): lines both ways
        // would form a cycle that ELK may break against the main flow and put the target left of its source (#238).
        net.set(had, net.get(had)! + (had.sources[0] === s ? 1 : -1));
        continue;
      }
      const edge = { id: e.id, sources: [s], targets: [t], ...(label ? { labels: [label] } : {}) };
      if (s !== from || t !== to) liftedIds.add(e.id);
      if (ownerLast) flipped.add(e.id);
      seen.set(key, edge);
      net.set(edge, 1);
      edges.push(edge);
    }
    const flip = (edge: NonNullable<ElkGraph["edges"]>[number]) => { [edge.sources, edge.targets] = [edge.targets, edge.sources]; if (flipped.has(edge.id)) flipped.delete(edge.id); else flipped.add(edge.id); };
    for (const [edge, n] of net) if (n < 0) flip(edge);
    // A level of nothing but specialisations is a generalization tree: it runs down with each parent above its children (issue 258).
    const tree = !flowsDown(vm) && edges.length > 0 && edges.every((ed) => vm.edges.find((v) => v.id === ed.id)?.style === "specialization");
    if (tree) for (const edge of edges) flip(edge);
    // The nodes of a container that lines join to other containers keep the diagram's flow order (issue 298): ELK sees only
    // the lines inside the container, so a node reached from outside stood first. Unseen edges between nodes of successive
    // flow ranks hold the order; they are not drawn.
    const hidden: NonNullable<ElkGraph["edges"]> = [];
    if (pid !== undefined && !flowsDown(vm) && !tree && !loose.some((k) => children.has(k.id)) && loose.some((k) => vm.edges.some((e) => (e.source === k.id && !ids.has(e.target)) || (e.target === k.id && !ids.has(e.source))))) {
      // A line inside the container back against the flow (a return) is laid out the other way round, like a cycle's back edge.
      for (const ed of edges) {
        const rs = flowRank.get(ed.sources[0]!), rt = flowRank.get(ed.targets[0]!);
        if (rs === undefined || rt === undefined || rs <= rt) continue;
        flip(ed);
      }
      const ranks = [...new Set(loose.flatMap((k) => (flowRank.has(k.id) ? [flowRank.get(k.id)!] : [])))].sort((a, b) => a - b);
      const at = (r: number) => loose.filter((k) => flowRank.get(k.id) === r).map((k) => k.id);
      const joined = (a: string, b: string) => edges.some((ed) => (ed.sources[0] === a && ed.targets[0] === b) || (ed.sources[0] === b && ed.targets[0] === a));
      for (let i = 1; i < ranks.length; i++) for (const a of at(ranks[i - 1]!)) for (const b of at(ranks[i]!)) if (!joined(a, b)) hidden.push({ id: `order:${a}:${b}`, sources: [a], targets: [b] });
    }
    // A node with self-loops is given room for them (and their labels) around it.
    const extents = new Map(loose.map((k) => [k.id, extentOf(k.id, sizes.get(k.id)!)] as const));
    // The labels of lines lifted onto containers are not given to ELK (#238), but the gap between the containers must still
    // hold them, wrapped as narrow as the renderer wraps them, so that none sits across a container's border (issue 258).
    const lifted = vm.edges.filter((e) => { const s = liftTo(e.source, pid), t = liftTo(e.target, pid); return e.label && s !== undefined && t !== undefined && s !== t && ids.has(s) && ids.has(t) && (s !== e.source || t !== e.target); });
    // Inside a container, a gap whose line carries a label ELK places is already as wide as that label; the full spacing on
    // either side of the label's layer made the container far wider than its contents (issue 281).
    const labelled = pid !== undefined && !downAt(pid) && !lifted.length && edges.some((ed) => ed.labels?.length) && edges.every((ed) => (ed.labels?.length ?? 0) <= 1);
    const between = String(labelled ? 20 : Math.max(70, ...lifted.map((e) => labelSize(e.label!, measure, labelSize(e.label!, measure).w * 0.6).w + 12)));
    // The parts of a whole are kept in the whole's part order, so its composition diamonds run in that order (issue 263).
    const partsOf = new Map<string, string[]>();
    for (const ed of edges) {
      // A row of a definition's compartment gives a composition line (a part) or an association (a reference): both order the blocks (#473, D149).
      const style = vm.edges.find((x) => x.id === ed.id)?.style;
      if (flowsDown(vm) || tree || (style !== "composition" && style !== "association" && !OWNER_LAST.has(style ?? ""))) continue;
      const f = flipped.has(ed.id) !== OWNER_LAST.has(style ?? ""), whole = f ? ed.targets[0]! : ed.sources[0]!, part = f ? ed.sources[0]! : ed.targets[0]!;
      partsOf.set(whole, [...(partsOf.get(whole) ?? []), part]);
    }
    const groups = [...partsOf.values()].filter((g) => g.length > 1);
    const ordered = (): VmNode[] => {
      if (!groups.length) return loose;
      const out: VmNode[] = [], done = new Set<string>();
      const byLoose = new Map(loose.map((k) => [k.id, k] as const));
      for (const k of loose) for (const id of groups.find((g) => g.includes(k.id)) ?? [k.id]) {
        if (!done.has(id) && byLoose.has(id)) { done.add(id); out.push(byLoose.get(id)!); }
      }
      return out;
    };
    // So are the specialisations of a generalization tree, in model order (issue 289).
    const partOrder: Record<string, string> = groups.length || tree ? { "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES", "elk.layered.crossingMinimization.forceNodeModelOrder": "true", ...(tree ? { "elk.layered.nodePlacement.bk.fixedAlignment": "BALANCED" } : {}) } : {};
    const graph: ElkGraph = {
      id: "root",
      layoutOptions: edges.length || hidden.length
        ? { "elk.algorithm": "layered", "elk.direction": downAt(pid) || tree ? "DOWN" : "RIGHT", "elk.edgeRouting": "ORTHOGONAL", ...(flowsDown(vm) ? { "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES", "elk.layered.cycleBreaking.strategy": hasCycle(ids, edges) ? "MODEL_ORDER" : "GREEDY" } : {}), ...partOrder, ...(kept ? { "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES" } : {}), ...(given ? { "elk.layered.crossingMinimization.forceNodeModelOrder": "true" } : {}), "elk.spacing.nodeNode": "40", "elk.layered.spacing.nodeNodeBetweenLayers": between, "elk.padding": "[top=0,left=0,bottom=0,right=0]" }
        : { "elk.algorithm": "rectpacking", "elk.spacing.nodeNode": "40", "elk.aspectRatio": "1.6", "elk.padding": "[top=0,left=0,bottom=0,right=0]" },
      // The start node leads and the done node ends, then the model's own order; ELK keeps it where the edges allow.
      children: (kept ? loose : flowsDown(vm) ? orderLoose(loose, edges) : ordered()).map((k) => { const x = extents.get(k.id)!; return { id: k.id, width: sizes.get(k.id)!.w + x.l + x.r, height: sizes.get(k.id)!.h + x.t + x.b }; }),
      edges: [...edges, ...hidden],
    };
    const out = new Map<string, { x: number; y: number }>();
    const routes: { id: string; pts: Pt[] }[] = [];
    try {
      const retry = JSON.stringify(graph);
      let res = await elk.layout(graph);
      let searched = false;
      // A dense flat level (a state machine, a hub with many interfaces) is laid out with a few other ELK settings and node
      // orders; the result with the fewest crossings is kept (issues 760, 773).
      if (!given && !tree && !hidden.length && edges.length >= 6 && loose.length >= 5 && !loose.some((k) => children.has(k.id)) && (vm.kind === "stateTransition" || hubDegree(edges) >= 6)) { const alt = await candidate(res, graph, edges, loose, flowsDown(vm) && vm.kind === "stateTransition"); if (alt !== res) { searched = true; res = alt; } }
      const firstRes = res;
      // A long chain makes a strip or a column far from the page's shape: wrap it into rows or columns (#215).
      let wrapped = false;
      // Containers drawn with their contents inside are wide: a row of three or more of them is turned the other way
      // (a column), which keeps ELK's routes, when that is closer to the page's shape (#232).
      // So is a row of exactly three plain nodes inside the view's one container (an SV-2 of three systems), which the grid below
      // leaves alone (issue 270).
      const nestedThree = pid !== undefined && !isGroupNode(byId.get(pid)) && (children.get(undefined) ?? []).length === 1 && byId.get(pid)?.parent === undefined && loose.length === 3 && !loose.some((k) => children.has(k.id));
      if (!directed && !flowsDown(vm) && edges.length && loose.length >= 3 && loose.length < 7 && (loose.some((k) => children.has(k.id)) || nestedThree) && aspectOf(res, sizes) > MAX_ASPECT) {
        const turned = JSON.parse(retry) as ElkGraph;
        turned.layoutOptions = { ...turned.layoutOptions, "elk.direction": flowsDown(vm) ? "RIGHT" : "DOWN" };
        // Turned to run down, a line's label is drawn beside it, not across the gap: given to ELK, each label would open
        // that gap by its width (issue 275).
        // The gap between the layers then holds each label beside its line (issue 317).
        const hadLabels = (turned.edges ?? []).some((e) => e.labels?.length);
        for (const e of turned.edges ?? []) delete e.labels;
        if (hadLabels) turned.layoutOptions = { ...turned.layoutOptions, "elk.layered.spacing.nodeNodeBetweenLayers": String(Math.max(Number(between), TURNED_LABEL_GAP)) };
        try {
          const alt = await elk.layout(turned);
          if (aspectOf(alt, sizes) < aspectOf(res, sizes)) { res = alt; columned.add(pid); }
        } catch { /* keep the first layout */ }
        // A chain of three containers stacked in a column makes its lines between nested nodes run down a side margin or
        // across a header: the middle one stands beside the other two instead, its contents running down (issue 263).
        if (!innerDown && res !== firstRes && zigzag(pid, loose, edges, sizes, between)) wantZig = true;
      }
      const z = !directed && innerDown && !flowsDown(vm) ? zigzag(pid, loose, edges, sizes, between) : undefined;
      if (z) { res = { ...res, children: res.children?.map((c) => ({ ...c, ...z.get(c.id)! })) }; wrapped = true; zigged = true; }
      // (A state machine keeps the layered flow chosen above: wrapping it into rows cost crossings.)
      if (edges.length && loose.length >= 7 && aspectOf(res, sizes) > MAX_ASPECT && !(searched && vm.kind === "stateTransition")) {
        const again = JSON.parse(retry) as ElkGraph;
        again.layoutOptions = { ...again.layoutOptions, "elk.layered.wrapping.strategy": "MULTI_EDGE", "elk.aspectRatio": "1.6" };
        try {
          const alt = await elk.layout(again);
          if (aspectOf(alt, sizes) < aspectOf(res, sizes)) { res = alt; wrapped = true; }
        } catch { /* keep the first layout */ }
      }
      // A row of four to six nodes, far wider than tall, scales to tiny text in an exported image: it is wrapped into a
      // grid in flow order (issue 244). Plain nodes fill columns top to bottom, so every line still runs down or to the right;
      // containers fill rows left to right, so a line between nested nodes enters the next container
      // from its side, not across its header.
      if (!directed && !downAt(pid) && !tree && edges.length && (pid !== undefined || loose.some((k) => children.has(k.id))) && loose.length >= 4 && loose.length < 7 && aspectOf(firstRes, sizes) > MAX_ASPECT) {
        const byRows = loose.some((k) => children.has(k.id));
        // The gap between columns holds the labels of every line between them, nested ends included.
        const between = vm.edges.filter((e) => { const s = liftTo(e.source, pid), t = liftTo(e.target, pid); return e.label && s !== undefined && t !== undefined && s !== t && ids.has(s) && ids.has(t); });
        const headH = pid === undefined ? 0 : contentOf(byId.get(pid)!).bodyTop + 2 * PAD;
        const g = gridOf(firstRes, byRows, Math.max(0, ...between.map((e) => labelSize(e.label!, measure).w + 8)), false, edges, headH);
        if (g && (byRows ? pid === undefined || aspectOf(g, sizes) <= MAX_ASPECT : aspectOf(g, sizes) < aspectOf(res, sizes))) { res = g; wrapped = true; if (pid === undefined && byRows) gridded = true; if (!byRows) columned.add(pid); }
      }
      // A chain running down inside an activity that is far taller than wide is wrapped into columns in flow order (issue 253).
      if (!directed && !wrapped && vm.kind === "actionFlow" && pid !== undefined && downAt(pid) && edges.length && loose.length >= 4 && loose.length < 13 && !loose.some((k) => children.has(k.id)) && aspectOf(res, sizes) > MAX_DOWN_ASPECT) {
        const between = vm.edges.filter((e) => { const s = liftTo(e.source, pid), t = liftTo(e.target, pid); return e.label && s !== undefined && t !== undefined && s !== t && ids.has(s) && ids.has(t); });
        const g = gridOf(res, false, Math.max(0, ...between.map((e) => labelSize(e.label!, measure).w + 8)), true, edges);
        if (g && aspectOf(g, sizes) < aspectOf(res, sizes)) { res = g; wrapped = true; }
      }
      // Containers joined only by lines between their nested nodes: ELK sees one edge per pair of containers, not where
      // those nodes sit inside them, so two joined nodes may end up on opposite sides of the drawing (issue 292).
      const arranged = !directed && pid === undefined && !z && !flowsDown(vm) && !tree && loose.length >= 3 && loose.length <= 6 && loose.every((k) => children.has(k.id)) && edges.length > 0 && edges.every((ed) => liftedIds.has(ed.id)) ? arrange(loose, res, sizes, Number(between)) : undefined;
      if (arranged) { res = arranged; wrapped = true; }
      // The nodes of one rank of a generalization tree share a top line, whatever their heights: ELK centres them on the
      // layer, so a shorter sibling stood lower than the others (issue 292).
      if (tree && res.children?.length) {
        const kids2 = [...res.children].sort((p, q) => (p.y ?? 0) - (q.y ?? 0));
        let moved = false;
        const top = new Map<string, number>();
        for (const c of kids2) {
          const y = c.y ?? 0;
          const rank = kids2.find((o) => top.has(o.id) && (o.y ?? 0) < y + c.height && y < (o.y ?? 0) + o.height);
          const t = rank ? top.get(rank.id)! : y;
          top.set(c.id, t);
          if (Math.abs(t - y) > 0.5) moved = true;
        }
        if (moved) { res = { ...res, children: res.children.map((c) => ({ ...c, y: top.get(c.id)! })) }; wrapped = true; }
      }
      // The nodes of a package stacked in one column (a chain, a deep tree) make a page far taller than wide with its lines
      // crossing in the margin: they are put in several columns in the order they stood (issue 728).
      if (ctx.pick >= 0 && !wrapped && pid !== undefined && byId.get(pid)?.shape === "package" && loose.length >= 6 && res.children?.length === loose.length && new Set(res.children.map((c) => Math.round(c.x ?? 0))).size === 1) {
        const order = [...res.children].sort((p, q) => (p.y ?? 0) - (q.y ?? 0));
        const cols = Math.ceil(Math.sqrt(order.length)), perCol = Math.ceil(order.length / cols);
        const colW = Array.from({ length: cols }, (_, c) => Math.max(...order.slice(c * perCol, (c + 1) * perCol).map((k) => k.width)));
        const place2 = new Map<string, { x: number; y: number }>();
        order.forEach((k, i) => {
          const c = Math.floor(i / perCol);
          place2.set(k.id, { x: colW.slice(0, c).reduce((t, w) => t + w + 80, 0), y: order.slice(c * perCol, i).reduce((t, o) => t + o.height + GAP, 0) });
        });
        res = { ...res, children: res.children.map((c) => ({ ...c, ...place2.get(c.id)! })) };
        wrapped = true;
      }
      // A wrapped layout may leave an empty band above its first row or left of its first column: close it (#222).
      const kidsOut = res.children ?? [];
      const dx = wrapped && kidsOut.length ? Math.min(...kidsOut.map((c) => c.x ?? 0)) : 0;
      const dy = wrapped && kidsOut.length ? Math.min(...kidsOut.map((c) => c.y ?? 0)) : 0;
      for (const c of kidsOut) out.set(c.id, { x: (c.x ?? 0) - dx + (extents.get(c.id)?.l ?? 0), y: (c.y ?? 0) - dy + (extents.get(c.id)?.t ?? 0) });
      for (const e of res.edges ?? []) {
        const sec = e.sections?.[0];
        const ge = edges.find((x) => x.id === e.id);
        // Edges of a wrapped layout are routed by the renderer.
        if (!sec || !ge || wrapped || liftedIds.has(e.id)) continue;
        // A route ELK computed against a padded node ends on the padded border: pull it onto the node's own border.
        let pts: Pt[] | undefined = [sec.startPoint, ...(sec.bendPoints ?? []), sec.endPoint].map((q) => ({ x: q.x, y: q.y }));
        for (const [end, id] of [[0, ge.sources[0]!], [1, ge.targets[0]!]] as const) {
          const x = extents.get(id);
          const c = res.children?.find((k) => k.id === id);
          if (!pts || !x || !c || x.l + x.r + x.t + x.b === 0) continue;
          const size = sizes.get(id)!;
          pts = clipEnd(pts, end === 0, { x: c.x ?? 0, y: c.y ?? 0, w: size.w + x.l + x.r, h: size.h + x.t + x.b }, { x: (c.x ?? 0) + x.l, y: (c.y ?? 0) + x.t, w: size.w, h: size.h });
        }
        // A flipped edge's route runs from the line's target: turn it back.
        if (pts) routes.push({ id: e.id, pts: flipped.has(e.id) ? pts.reverse() : pts });
      }
    } catch {
      /* fall through to the grid */
    }
    if (out.size !== loose.length) {
      // Fallback: a simple grid, so a layout failure never leaves nodes stacked on each other.
      out.clear();
      routes.length = 0;
      let x = 0, y = 0, rowH = 0;
      const cols = Math.ceil(Math.sqrt(loose.length));
      loose.forEach((k, i) => {
        const s = sizes.get(k.id)!;
        if (i > 0 && i % cols === 0) { x = 0; y += rowH + GAP; rowH = 0; }
        out.set(k.id, { x, y });
        x += s.w + GAP;
        rowH = Math.max(rowH, s.h);
      });
    }
    roomForLabels(pid, out, sizes, routes);
    return { pos: out, routes };
  };

  /**
   * Two or more labelled lines between two units that face each other are drawn side by side: their labels stand on them one above
   * the other, or each in its line's row (#1014). A gap too small for that is opened: everything beyond it moves away, so no two
   * nodes come nearer to each other.
   */
  const roomForLabels = (pid: string | undefined, pos: Map<string, { x: number; y: number }>, sizes: ReadonlyMap<string, { w: number; h: number }>, routes: { id: string; pts: Pt[] }[]): void => {
    const pairs = new Map<string, { a: string; b: string; labels: { w: number; h: number }[] }>();
    const unit = (id: string): string => byId.get(id)?.attachedTo ?? id;
    for (const e of vm.edges) {
      const a = unit(e.source), b = unit(e.target);
      if (!e.label || e.fixed || a === b || !pos.has(a) || !pos.has(b)) continue;
      const key = [a, b].sort().join("\u0000"), had = pairs.get(key) ?? { a, b, labels: [] };
      had.labels.push(labelSize(e.label, measure));
      pairs.set(key, had);
    }
    for (const { a, b, labels } of pairs.values()) for (const [at, size, across, len] of [["y", "h", "x", "w"], ["x", "w", "y", "h"]] as const) {
      if (labels.length < 2) continue;
      const need = 2 * LABEL_END + (at === "y" ? labels.reduce((n, l) => n + l.h + LABEL_ROW, 0) : Math.max(...labels.map((l) => l.w)));
      const [near, far] = pos.get(a)![at] <= pos.get(b)![at] ? [a, b] : [b, a], p = pos.get(near)!, q = pos.get(far)!, from = q[at];
      const facing = Math.min(p[across] + sizes.get(near)![len], q[across] + sizes.get(far)![len]) - Math.max(p[across], q[across]);
      const gap = from - p[at] - sizes.get(near)![size], add = Math.ceil(need - gap);
      if (facing < 2 * PORT_SIZE || gap <= 0 || add <= 0) continue;
      const stay = new Set([...pos].filter(([, x]) => x[at] < from).map(([id]) => id));
      for (const [id, x] of pos) if (!stay.has(id)) pos.set(id, { ...x, [at]: x[at] + add });
      // A route that ends beyond the gap at a node that stays is left to the renderer.
      for (let i = routes.length - 1; i >= 0; i--) {
        const r = routes[i]!, e = vm.edges.find((x) => x.id === r.id)!, ends = [r.pts[0]!, r.pts.at(-1)!];
        if ([liftTo(e.source, pid), liftTo(e.target, pid)].some((id, k) => id !== undefined && stay.has(id) === ends[k]![at] >= from)) routes.splice(i, 1);
        else for (const w of r.pts) if (w[at] >= from) w[at] += add;
      }
    }
  };

  /**
   * ELK's children in flow order placed on a grid of 2 or more columns (rows when `byRows` is false), the most square one.
   * Columns of plain nodes are chosen by their lines first (issue 258): each line as short as it can be on the grid, none
   * passing over a node of its own column, the columns balanced. Every column reads top to bottom: one longer line joins
   * the bottom of a column to the top of the next (issue 299, which replaced the snake of issue 258).
   */
  const gridOf = (r: ElkGraph, byRows: boolean, labelW: number, down = false, links: NonNullable<ElkGraph["edges"]> = [], headH = 0): ElkGraph | undefined => {
    const kids = [...(r.children ?? [])].sort((a, b) => (down ? (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0) : (a.x ?? 0) - (b.x ?? 0) || (a.y ?? 0) - (b.y ?? 0)));
    // Columns follow the flow (issue 299): ELK may break a cycle against it, which put a later node above an earlier one.
    // ELK's order is kept where the flow allows: each next node is the first in that order whose earlier nodes are placed.
    if (!byRows && kids.every((c) => flowRank.has(c.id))) {
      const ids = new Set(kids.map((c) => c.id));
      const fwd = vm.edges.filter((e) => ids.has(e.source) && ids.has(e.target) && flowRank.get(e.source)! < flowRank.get(e.target)!);
      const done = new Set<string>(), seq: typeof kids = [];
      while (seq.length < kids.length) {
        const next = kids.find((c) => !done.has(c.id) && fwd.every((e) => e.target !== c.id || done.has(e.source)))!;
        done.add(next.id);
        seq.push(next);
      }
      kids.splice(0, kids.length, ...seq);
    }
    const n = kids.length, colGap = byRows ? Math.max(60, labelW + 16) : 60 + labelW, rowGap = 60;
    let best: { g: ElkGraph; a: number; cost: number } | undefined;
    const limit = down ? MAX_DOWN_ASPECT : MAX_ASPECT;
    for (let k = 2; k < n; k++) {
      const cols = byRows ? k : Math.ceil(n / k), rows = byRows ? Math.ceil(n / k) : k;
      const cell = (i: number) => {
        if (byRows) return [i % cols, Math.floor(i / cols)] as [number, number];
        return [Math.floor(i / rows), i % rows] as [number, number];
      };
      const colW = Array<number>(cols).fill(0), rowH = Array<number>(rows).fill(0);
      kids.forEach((c, i) => { const [cx, cy] = cell(i); colW[cx] = Math.max(colW[cx]!, c.width); rowH[cy] = Math.max(rowH[cy]!, c.height); });
      const x0 = colW.map((_, i) => colW.slice(0, i).reduce((t, w) => t + w + colGap, 0)), y0 = rowH.map((_, i) => rowH.slice(0, i).reduce((t, h) => t + h + rowGap, 0));
      // Plain nodes are centred in their column (a line down a column stays straight); containers keep to the top-left.
      // Whole px, and a centre never left of the one above it (a line down the column must not run right to left by half a px).
      const lastC = new Map<number, number>();
      const children = kids.map((c, i) => {
        const [cx, cy] = cell(i);
        let x = x0[cx]! + (byRows ? 0 : Math.round((colW[cx]! - c.width) / 2));
        if (!byRows && x + c.width / 2 < (lastC.get(cx) ?? -Infinity)) x += 1;
        lastC.set(cx, x + c.width / 2);
        return { ...c, x, y: y0[cy]! + (byRows ? 0 : (rowH[cy]! - c.height) / 2) };
      });
      const g = { ...r, children };
      const a = aspectOf(g, new Map());
      let cost = 0;
      // The shape that counts is the container's, its header above the grid included (issue 275: a 2 by 2 grid is not too wide).
      const h = Math.max(...children.map((c) => (c.y ?? 0) + c.height)) + headH, w = Math.max(...children.map((c) => (c.x ?? 0) + c.width));
      if (!byRows) {
        const at = new Map(kids.map((c, i) => [c.id, cell(i)] as const));
        for (const e of links) {
          const p = at.get(e.sources[0]!), q = at.get(e.targets[0]!);
          if (!p || !q) continue;
          cost += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]);
          // A line along a column over another node of it must go around that node.
          if (p[0] === q[0]) cost += 2 * [...at.values()].filter((c) => c[0] === p[0] && c[1] > Math.min(p[1], q[1]) && c[1] < Math.max(p[1], q[1])).length;
        }
        const sizes = Array.from({ length: cols }, (_, c) => Math.min(rows, n - c * rows)).filter((x) => x > 0);
        cost += Math.max(...sizes) - Math.min(...sizes);
        if (Math.max(w / h, h / w) > limit) cost += 100;
      }
      if (!best || cost < best.cost || (cost === best.cost && a < best.a)) best = { g, a, cost };
    }
    return best?.g;
  };

  await level(undefined);
  // Top-level nodes start at a margin.
  const tops = children.get(undefined) ?? [];
  let topShift = 0;
  if (tops.length && tops.every((n) => placed.has(n.id))) {
    topShift = 20;
    for (const n of tops) {
      const b = boxes.get(n.id)!;
      boxes.set(n.id, { ...b, x: b.x + 20, y: b.y + 20 });
    }
  }

  // Ports sit on the owner's border, on the side facing what they connect to; stored positions are kept.
  const abs = absoluteBoxes(vm, boxes);
  const ownerOfEnd = (id: string): string => byId.get(id)?.attachedTo ?? id;
  for (const [ownerId, list] of ports) {
    const ob = boxes.get(ownerId);
    const owner = byId.get(ownerId);
    const oa = abs.get(ownerId);
    if (!ob || !owner || !oa) continue;
    const top = contentOf(owner).headerH;
    const sides: VmNode[][] = [[], []];
    for (const p of list) {
      if (hasPos(p)) continue;
      // Pins: inputs on the left, outputs on the right (D36).
      if (p.pin?.direction === "in") { sides[0]!.push(p); continue; }
      if (p.pin?.direction === "out") { sides[1]!.push(p); continue; }
      let dx = 0;
      for (const e of vm.edges) {
        const other = e.source === p.id ? e.target : e.target === p.id ? e.source : undefined;
        const ba = other !== undefined ? abs.get(ownerOfEnd(other)) : undefined;
        if (ba && ownerOfEnd(other!) !== ownerId) dx += ba.x + ba.w / 2 - (oa.x + oa.w / 2);
      }
      sides[dx === 0 ? (sides[0]!.length <= sides[1]!.length ? 0 : 1) : dx < 0 ? 0 : 1]!.push(p);
    }
    for (const p of list) {
      if (!hasPos(p)) continue;
      // A stored port always lies on the owner's left or right border, whatever happened to the owner's size.
      const w = p.geometry?.w ?? PORT_SIZE;
      const h = p.geometry?.h ?? PORT_SIZE;
      const cx = (p.geometry?.x ?? 0) + w / 2;
      const x = cx < ob.w / 2 ? -w / 2 : ob.w - w / 2;
      const y = Math.min(Math.max(p.geometry?.y ?? 0, top), Math.max(top, ob.h - h));
      boxes.set(p.id, { x, y, w, h });
    }
    sides.forEach((ps, side) => {
      const span = Math.max(ob.h - top, 1);
      ps.forEach((p, k) => {
        const w = p.geometry?.w ?? PORT_SIZE;
        const h = p.geometry?.h ?? PORT_SIZE;
        const cy = top + ((k + 1) * span) / (ps.length + 1);
        boxes.set(p.id, { x: Math.round(side === 0 ? -w / 2 : ob.w - w / 2), y: Math.round(cy - h / 2), w, h });
        placed.add(p.id);
      });
    });
  }
  const routes = new Map<string, Pt[]>();
  const finalAbs = absoluteBoxes(vm, boxes);
  for (const r of pending) {
    // A line that ends at a pin is routed from the pin (ELK routed it between the actions).
    const ve = vm.edges.find((x) => x.id === r.id);
    if (ve && (byId.get(ve.source)?.pin || byId.get(ve.target)?.pin)) continue;
    const o = r.pid === undefined ? { x: 0, y: 0 } : finalAbs.get(r.pid);
    if (!o) continue;
    const shift = r.pid === undefined ? topShift : 0;
    routes.set(r.id, r.pts.map((q) => ({ x: q.x + o.x + shift, y: q.y + o.y + shift })));
  }
  const result = { boxes, placed, mins, routes };
  grownNodes.set(result, grown);
  routeLevels.set(result, new Map(pending.map((r) => [r.id, r.pid] as const)));
  return { result, gridded, wantZig, zigged };
}
