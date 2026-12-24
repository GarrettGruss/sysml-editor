/**
 * Fewer turns after a layout (issue 1037). The layout engine's lines are kept by Auto Layout and never meet the router's goals; here each
 * line that the user has not routed is compared with routes of fewer turns (straight, one turn, two; every side; several places along a
 * side), and the simpler one replaces it when it is no worse in goals 1 to 6 (routing-intents.ts), adds no crossing, runs no nearer than
 * 8 px beside another line, keeps the run out of its ends and leaves room for its label. No DOM, no `vscode`.
 */
import type { VmEdge, ViewModel } from "../../diagram/view-model.js";
import { boxRouteDist, contains, cornerClear, routeThroughBox, rectsOverlap, crossCount, intentSetup, path, placeLabelNear, clean, overlapsWith, LABEL_MIN_PAD, MIN_END_GAP, type Side } from "./routing.js";
import { intentCosts, SETBACK } from "./routing-intents.js";
import { describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import { COVER, labelOnOwnLine } from "./label-on-line.js";
import { loopSpace } from "./loops.js";
import { hasFixedSnaps } from "./snap.js";

export const turnsOf = (r: readonly Pt[]): number => Math.max(0, r.length - 2);
/** Parallel lines keep at least this far apart: nearer ones read as one double line, and the drawing keeps 8 px too (#1016) (TBR). */
export const PARALLEL_GAP = 8;
/** Lines between the same two nodes run at least this far apart, as the drawing fans them (MIN_END_GAP): two arrow heads side by side are 10 px wide each (TBR). */
export const SIDE_GAP = 16;
/** Two ends on one side of a node nearer than this are spread when the diagram is drawn (`spreadEnds`), which could make them cross. */
const END_GAP = MIN_END_GAP + 2;
/** In the header of a node a line keeps this far from its top corner, and this far from the lines across the node (the drawing moves an end off them). */
const CORNER = 16, DIVIDER_CLEAR = 5;
/** The part of a node with compartments that takes lines at its left and right, and the lines drawn across the node, from its top. */
interface Header { h: number; dividers: readonly number[] }
/** The most candidates of one shape (the number of turns and the two sides) measured for one line. */
const MAX_TRIED = 40;
const FRACTIONS = [0.5, 0.25, 0.75, 0.125, 0.875, 0.375, 0.625];
const SIDES: Side[] = ["R", "L", "D", "U"];
const horiz = (s: Side): boolean => s === "L" || s === "R";
const run = (p: Pt, q: Pt): number => Math.abs(p.x - q.x) + Math.abs(p.y - q.y);

export interface RouteContext { obstacles: readonly Box[]; frames: readonly Box[] }
export interface SimplifyInput {
  vm: ViewModel;
  /** Absolute node boxes. */
  abs: ReadonlyMap<string, Box>;
  /** The routes as drawn. */
  routes: ReadonlyMap<string, readonly Pt[]>;
  /** The labels as placed. */
  labels: ReadonlyMap<string, Box>;
  /** What each auto-routed line keeps off (buildSvg's `routeContext`); a line not in it stays. */
  context: ReadonlyMap<string, RouteContext>;
  /** Lines drawn on another line (flows on their succession): they stay. */
  merged: ReadonlyMap<string, string>;
  measure: Measure;
  /** Lines that keep their route: a try showed that a simpler one leaves a label worse off. */
  keep?: ReadonlySet<string>;
  /** Only routes with a place for the label beside the line; else one on the line is enough. */
  beside?: boolean;
  /** One search only: for comparing layouts. */
  quick?: boolean;
}

/**
 * How badly each label stands, for comparing two drawings of the same nodes: 0 beside its line, 1 on its own line, 1 more when it stands
 * against a node, HARD_FAULT more when it touches another line or one is nearer to it than its own. Only labels with a fault are listed.
 */
export const HARD_FAULT = 3;
export function labelFaults(vm: ViewModel, abs: ReadonlyMap<string, Box>, routes: ReadonlyMap<string, readonly Pt[]>, labels: ReadonlyMap<string, Box>, merged: ReadonlyMap<string, string>): Map<string, number> {
  const out = new Map<string, number>(), parents = new Set(vm.nodes.map((n) => n.parent));
  const leaves = vm.nodes.filter((n) => n.shape !== "port" && !parents.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!);
  const lines = [...routes].filter(([k]) => !merged.has(k)).map(([k, r]) => ({ k, r, b: bounds(r, 0) }));
  for (const [id, l] of labels) {
    const own = routes.get(id), line = merged.get(id) ?? id;
    if (!own) continue;
    const d = boxRouteDist(l, own), near = { x: l.x - 1, y: l.y - 1, w: l.w + 2, h: l.h + 2 };
    const other = lines.some(({ k, r, b }) => k !== line && b[0] <= l.x + l.w + d && b[2] >= l.x - d && b[1] <= l.y + l.h + d && b[3] >= l.y - d && boxRouteDist(l, r) <= d);
    const f = (d === 0 ? 1 : 0) + (other ? HARD_FAULT : 0) + (leaves.some((n) => rectsOverlap(near, n)) ? 1 : 0);
    if (f) out.set(id, f);
  }
  return out;
}

/** Where the first segment of `pts` leaves `box`, when it does so square. */
function outward(pts: readonly Pt[], box: Box, atStart: boolean): Side | undefined {
  const p = atStart ? pts[0]! : pts[pts.length - 1]!, q = atStart ? pts[1]! : pts[pts.length - 2]!;
  const dx = q.x - p.x, dy = q.y - p.y;
  const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
  if (Math.abs(dy) < 0.5 && dx > 0.5 && near(p.x, box.x + box.w)) return "R";
  if (Math.abs(dy) < 0.5 && dx < -0.5 && near(p.x, box.x)) return "L";
  if (Math.abs(dx) < 0.5 && dy > 0.5 && near(p.y, box.y + box.h)) return "D";
  if (Math.abs(dx) < 0.5 && dy < -0.5 && near(p.y, box.y)) return "U";
  return undefined;
}

const attach = (b: Box, s: Side, along: number): Pt => (s === "R" ? { x: b.x + b.w, y: along } : s === "L" ? { x: b.x, y: along } : s === "D" ? { x: along, y: b.y + b.h } : { x: along, y: b.y });

/** Places along a side where an end may attach: the fractions of this box and of the other one (so that a straight line can exist), kept off the corners. */
function alongs(box: Box, s: Side, other: Box, header?: Header, places: HeaderPlaces = "middle"): number[] {
  const lo = horiz(s) ? box.y : box.x, len = horiz(s) ? box.h : box.w;
  // A node with compartments takes a line on a side in its header only: in the middle, or else elsewhere in it, so that two lines fit.
  if (header !== undefined && horiz(s)) {
    const top = Math.min(CORNER, header.h - 1), out = [box.y + Math.max(header.h / 2, top)];
    if (places === "middle") return out;
    for (let y = top; y <= header.h - DIVIDER_CLEAR; y += PARALLEL_GAP) if (header.dividers.every((d) => Math.abs(d - y) >= DIVIDER_CLEAR) && Math.abs(box.y + y - out[0]!) >= PARALLEL_GAP) out.push(box.y + y);
    return out;
  }
  const clear = cornerClear(len), a = lo + clear, z = lo + len - clear;
  if (z < a) return [lo + len / 2];
  const olo = horiz(s) ? other.y : other.x, olen = horiz(s) ? other.h : other.w;
  const cands = [...FRACTIONS.map((f) => lo + len * f), ...FRACTIONS.map((f) => olo + olen * f)];
  // The common range of the two boxes: a straight line lies in it.
  const c0 = Math.max(lo, olo), c1 = Math.min(lo + len, olo + olen);
  if (c1 - c0 >= 4) {
    cands.push(...[0.5, 0.25, 0.75].map((f) => c0 + (c1 - c0) * f));
    // Every few px across it, so that several lines side by side each find a place.
    const cc = cornerClear(Math.min(len, olen)), from = Math.ceil((c0 + cc) / 4) * 4;
    for (let v = from, n = 0; v <= c1 - cc && n < 40; v += 4, n++) cands.push(v);
  }
  const out: number[] = [];
  for (const v of cands) { const c = Math.round(Math.min(z, Math.max(a, v))); if (!out.includes(c)) out.push(c); }
  return out;
}

/** The length of the segments of `r` that run beside a segment of another route nearer than PARALLEL_GAP, in whole pieces (a count of pairs). */
export function nearParallel(r: readonly Pt[], others: readonly (readonly Pt[])[], gap = PARALLEL_GAP): number {
  let n = 0;
  const b = bounds(r, gap);
  for (const o of others) {
    const ob = bounds(o, 0);
    if (ob[0] > b[2] || ob[2] < b[0] || ob[1] > b[3] || ob[3] < b[1]) continue;
    for (let i = 1; i < r.length; i++) {
      const p = r[i - 1]!, q = r[i]!;
      for (let j = 1; j < o.length; j++) {
        const s = o[j - 1]!, t = o[j]!;
        if (Math.abs(p.y - q.y) < 0.01 && Math.abs(s.y - t.y) < 0.01) { if (Math.abs(p.y - s.y) < gap && Math.min(Math.max(p.x, q.x), Math.max(s.x, t.x)) - Math.max(Math.min(p.x, q.x), Math.min(s.x, t.x)) > 4) n++; }
        else if (Math.abs(p.x - q.x) < 0.01 && Math.abs(s.x - t.x) < 0.01) { if (Math.abs(p.x - s.x) < gap && Math.min(Math.max(p.y, q.y), Math.max(s.y, t.y)) - Math.max(Math.min(p.y, q.y), Math.min(s.y, t.y)) > 4) n++; }
      }
    }
  }
  return n;
}
const samePlace = (r: readonly Pt[], q: readonly Pt[]): boolean => r.length === q.length && r.every((p, i) => Math.abs(p.x - q[i]!.x) < 1 && Math.abs(p.y - q[i]!.y) < 1);
function bounds(r: readonly Pt[], m: number): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of r) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  return [x0 - m, y0 - m, x1 + m, y1 + m];
}
const overlapLen = (p: Pt, q: Pt, s: Pt, t: Pt): number => {
  if (Math.abs(p.y - q.y) < 0.01 && Math.abs(s.y - t.y) < 0.01 && Math.abs(p.y - s.y) < 1) return Math.min(Math.max(p.x, q.x), Math.max(s.x, t.x)) - Math.max(Math.min(p.x, q.x), Math.min(s.x, t.x));
  if (Math.abs(p.x - q.x) < 0.01 && Math.abs(s.x - t.x) < 0.01 && Math.abs(p.x - s.x) < 1) return Math.min(Math.max(p.y, q.y), Math.max(s.y, t.y)) - Math.max(Math.min(p.y, q.y), Math.min(s.y, t.y));
  return 0;
};

/**
 * The ways in which the lines are gone through. Each line takes the first simpler route it finds, which may be in the way of the next line;
 * so the whole search is made in a few orders, and the result with the fewest turns is taken. A count, not a time: the same diagram gets
 * the same lines on every machine.
 */
const ORDERS: readonly Order[] = (["any", "middle", "low"] as const).flatMap((header) => [false, true].map((reverse) => ({ header, reverse })));
interface Order { /** Where in the header of a node a line may end at its left or right. */ header: HeaderPlaces; reverse: boolean }
type HeaderPlaces = "any" | "middle" | "low";
/** Above this many lines only the first order is tried (TBR). */
export const MANY_LINES = 60;

/** The new routes (only those that changed), by line id. The same input gives the same answer. */
export function simplifyRoutes(input: SimplifyInput): Map<string, Pt[]> {
  const steps = simplifySteps(input);
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}

/** `simplifyRoutes` in pieces: between two of them the caller can let the page answer the user. */
export function* simplifySteps(input: SimplifyInput): Generator<void, Map<string, Pt[]>> {
  let best = new Map<string, Pt[]>(), bestTurns = 0, bestCross = 0, bestOrder: Order | undefined;
  const crossings = (m: ReadonlyMap<string, Pt[]>): number => { const all = [...input.routes].filter(([k]) => !input.merged.has(k)).map(([k, r]) => m.get(k) ?? r); return all.reduce((n, r, i) => n + crossCount(r as Pt[], all.slice(i + 1)), 0); };
  const consider = (o: Order, swap: boolean): void => {
    const out = simplifyInOrder(input, o, swap);
    const saved = [...out].reduce((n, [k, r]) => n + turnsOf(input.routes.get(k)!) - turnsOf(r), 0);
    if (saved < bestTurns || saved === 0) return;
    const c = crossings(out);
    if (saved > bestTurns || c < bestCross) { best = out; bestTurns = saved; bestCross = c; bestOrder = o; }
  };
  const one = input.quick || input.routes.size > MANY_LINES;
  for (const o of one ? ORDERS.slice(0, 1) : ORDERS) { consider(o, false); yield; }
  // The best of them once more, now with lines that take the place of another one.
  if (!one) consider(bestOrder ?? ORDERS[0]!, true);
  return best;
}

function simplifyInOrder(input: SimplifyInput, how: Order, swap: boolean): Map<string, Pt[]> {
  const { vm, abs, context, merged, measure } = input;
  const out = new Map<string, Pt[]>();
  if (vm.kind === "sequence") return out;
  const byNode = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const edges = vm.edges.filter((e) => input.routes.has(e.id) && !e.fixed);
  const cur = new Map<string, Pt[]>(vm.edges.flatMap((e) => (input.routes.has(e.id) ? [[e.id, input.routes.get(e.id)!.map((p) => ({ x: p.x, y: p.y }))] as const] : [])));
  // Lines that share a stem on purpose (a tree) stay as they are, and so do the branches of a tree of specialisations.
  const locked = new Set<string>();
  for (const e of edges) {
    if (input.keep?.has(e.id) || e.style === "specialization" || e.style === "variant" || e.style === "portion" || merged.has(e.id)) locked.add(e.id);
    else if ([...merged.values()].includes(e.id)) locked.add(e.id);
  }
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const p = edges[i]!, q = edges[j]!;
    if (p.source !== q.source && p.source !== q.target && p.target !== q.source && p.target !== q.target) continue;
    const a = cur.get(p.id)!, b = cur.get(q.id)!;
    let shared = 0;
    for (let k = 1; k < a.length && !shared; k++) for (let l = 1; l < b.length; l++) if (overlapLen(a[k - 1]!, a[k]!, b[l - 1]!, b[l]!) > 4) { shared = 1; break; }
    if (shared) { locked.add(p.id); locked.add(q.id); }
  }
  const nodeBoxes = vm.nodes.filter((n) => n.shape !== "port" && abs.has(n.id)).map((n) => abs.get(n.id)!);
  const parents = new Set(vm.nodes.map((n) => n.parent));
  const leafBoxes = vm.nodes.filter((n) => n.shape !== "port" && !parents.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!);
  const containers = vm.nodes.filter((n) => parents.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!);
  // The space inside a self loop belongs to the loop: a line that ends at the node does not end in it (other lines have it as an obstacle).
  const loops = edges.filter((e) => e.source === e.target).map((e) => ({ node: e.source, box: loopSpace(cur.get(e.id)!) }));
  const headerOf = (id: string): Header | undefined => {
    const n = byNode.get(id), b = abs.get(id);
    if (!n || !b || n.attachedTo !== undefined || !n.compartments?.length) return undefined;
    const { headerH: h, dividers } = describeBox(n, measure, b.w);
    return h < b.h - 2 ? { h, dividers } : undefined;
  };
  const pinned = (e: VmEdge, atStart: boolean): boolean => {
    const id = atStart ? e.source : e.target, n = byNode.get(id);
    if (!n || n.attachedTo !== undefined || n.shape === "port" || hasFixedSnaps(n.shape)) return true;
    if ((atStart ? e.snap?.src : e.snap?.tgt) !== undefined) return true;
    // A composition (or an association with a row of the owner) starts at its part's row.
    return atStart && (e.style === "composition" || e.style === "association") && (!!e.label || e.ownerRow !== undefined) && (n.compartments?.length ?? 0) > 0;
  };
  /** The ends of other lines at the two nodes of `e`. */
  const endsAt = (e: VmEdge, counts: (id: string) => boolean): Pt[] => edges.filter((x) => x.id !== e.id && !merged.has(x.id) && counts(x.id)).flatMap((x) => { const q = cur.get(x.id)!; return [...(x.source === e.source || x.source === e.target ? [q[0]!] : []), ...(x.target === e.source || x.target === e.target ? [q[q.length - 1]!] : [])]; });
  /** How many of `ends` stand nearer than END_GAP to an end of `r` on the same side. */
  const tooNear = (r: readonly Pt[], ends: readonly Pt[]): number => [r[0]!, r[r.length - 1]!].reduce((n, p) => n + ends.filter((q) => (Math.abs(p.x - q.x) < 1 && Math.abs(p.y - q.y) < END_GAP) || (Math.abs(p.y - q.y) < 1 && Math.abs(p.x - q.x) < END_GAP)).length, 0);
  /** The rules that a new route of `e` has to meet, against the lines as they are now but those in `ignore`. Undefined when `e` has no simpler route to look for. */
  const rulesFor = (e: VmEdge, ignore: ReadonlySet<string>) => {
    const pts = cur.get(e.id)!, ctxIn = context.get(e.id), a = abs.get(e.source), b = abs.get(e.target);
    if (locked.has(e.id) || !ctxIn || !a || !b || e.source === e.target || turnsOf(pts) === 0 || contains(a, b) || contains(b, a)) return undefined;
    const pa = pinned(e, true), pb = pinned(e, false);
    const sa0 = outward(pts, a, true), sb0 = outward(pts, b, false);
    if (pa && !sa0 || pb && !sb0) return undefined;
    const others = [...cur].filter(([k]) => k !== e.id && !merged.has(k) && !ignore.has(k)).map(([, v]) => v);
    const setup = intentSetup(a, b, [...ctxIn.obstacles], others, [...ctxIn.frames]);
    const now = intentCosts(pts, setup.ctx);
    const nowCross = crossCount(pts, others), nowNear = nearParallel(pts, others);
    // Lines between the same two nodes run at least SIDE_GAP apart.
    const twins = edges.filter((x) => x.id !== e.id && !merged.has(x.id) && !ignore.has(x.id) && ((x.source === e.source && x.target === e.target) || (x.source === e.target && x.target === e.source))).map((x) => cur.get(x.id)!);
    const nowSide = nearParallel(pts, twins, SIDE_GAP);
    const startMin = e.style === "composition" ? 24 : SETBACK, endMin = SETBACK;
    const first = run(pts[0]!, pts[1]!), last = run(pts[pts.length - 2]!, pts[pts.length - 1]!);
    const label = input.labels.get(e.id);
    const spot = (r: Pt[], beside: readonly (readonly Pt[])[] = []): boolean => !label || !input.beside && (labelOnOwnLine(r, [{ w: label.w, h: label.h, lines: [] }], { others: [...others, ...beside], labels: [], heads: [], ok: (t) => !leafBoxes.some((n) => rectsOverlap(t, n)) })?.cost ?? 1) < COVER.line || placeLabelNear(r, label.w, label.h, [a, b], { nodes: nodeBoxes, containers, routes: [...others, ...beside], pad: LABEL_MIN_PAD }) !== undefined;
    const labelNow = e.label ? spot(pts) : false;
    const need = turnsOf(pts);
    const ownLoops = loops.filter((l) => l.node === e.source || l.node === e.target).map((l) => l.box);
    const inLoops = (r: Pt[]): number => ownLoops.filter((l) => routeThroughBox(r, l)).length, nowLoops = inLoops(pts);
    // Two ends on one side of a node stand END_GAP apart: nearer ones look like one line, and the drawing would spread them again.
    const near = endsAt(e, (k) => !ignore.has(k)), crowded = (r: Pt[]): number => tooNear(r, near), nowCrowded = crowded(pts);
    const allowed = (r: Pt[], beside: readonly (readonly Pt[])[] = []): boolean => {
      // Its ends lie on their sides and the run out of each end is long enough.
      const f = run(r[0]!, r[1]!), l = run(r[r.length - 2]!, r[r.length - 1]!);
      if (r.length > 2 && (f < Math.min(startMin, first) - 0.5 || l < Math.min(endMin, last) - 0.5)) return false;
      const costs = intentCosts(r, setup.ctx);
      for (let i = 0; i < 6; i++) if (costs[i]! > now[i]!) return false;
      if (inLoops(r) > nowLoops || crowded(r) > nowCrowded || crossCount(r, others) > nowCross) return false;
      if (nearParallel(r, others) > nowNear || nearParallel(r, twins, SIDE_GAP) > nowSide) return false;
      return !(e.label && labelNow && !spot(r, beside));
    };
    return { pts, a, b, pa, pb, sa0, sb0, need, allowed };
  };
  /** Looks for a simpler route for `e` (with `fits`: also one of as many turns, for which `fits` holds once it is in place); the lines in `ignore` are taken as not there. True when it found one. */
  const improve = (e: VmEdge, ignore: ReadonlySet<string>, fits?: () => boolean): boolean => {
    const rules = rulesFor(e, ignore);
    if (!rules) return false;
    const { pts, a, b, pa, pb, sa0, sb0, need, allowed } = rules;
    // Candidates: both ends over their sides and places; a pinned end keeps its point and side.
    const endsOf = (box: Box, other: Box, atStart: boolean, isPinned: boolean, side: Side | undefined, id: string): { side: Side; at: Pt }[] => {
      if (isPinned) return [{ side: side!, at: atStart ? pts[0]! : pts[pts.length - 1]! }];
      const list: { side: Side; at: Pt }[] = [];
      const here = atStart ? pts[0]! : pts[pts.length - 1]!;
      if (side) list.push({ side, at: here });
      for (const s of SIDES) for (const v of alongs(box, s, other, headerOf(id), how.header)) { const at = attach(box, s, v); if (!list.some((x) => x.side === s && Math.abs(x.at.x - at.x) < 0.5 && Math.abs(x.at.y - at.y) < 0.5)) list.push({ side: s, at }); }
      return list;
    };
    const A = endsOf(a, b, true, pa, sa0, e.source), B = endsOf(b, a, false, pb, sb0, e.target);
    const cands: { r: Pt[]; kind: string; turns: number; off: number; len: number; k: number }[] = [];
    const centre = (p: Pt, box: Box) => Number(Math.abs(p.x - (box.x + box.w / 2)) > 1 && Math.abs(p.y - (box.y + box.h / 2)) > 1);
    for (const x of A) for (const y of B) {
      const r = clean(path(x.at, x.side, y.at, y.side));
      const t = turnsOf(r);
      if (t > need - (fits ? 0 : 1) || r.length < 2) continue;
      cands.push({ r, kind: `${t}${x.side}${y.side}`, turns: t, off: centre(r[0]!, a) + centre(r[r.length - 1]!, b), len: r.reduce((n, p, i) => (i ? n + run(p, r[i - 1]!) : 0), 0) - (how.header === "low" ? 4 * (r[0]!.y + r[r.length - 1]!.y) : 0), k: cands.length });
    }
    cands.sort((p, q) => p.turns - q.turns || p.off - q.off || p.len - q.len || p.k - q.k);
    const tried = new Map<string, number>();
    for (const c of cands) {
      const n = (tried.get(c.kind) ?? 0) + 1;
      tried.set(c.kind, n);
      if (n > MAX_TRIED) continue;
      const r = c.r;
      if (!allowed(r)) continue;
      cur.set(e.id, r);
      if (fits && !fits()) { cur.set(e.id, pts); continue; }
      out.set(e.id, r);
      return true;
    }
    return false;
  };
  /** Lines between two boxes that face each other, all drawn straight side by side in their common range, in the order they have now. True when there is room for all of them. */
  const straighten = (group: readonly VmEdge[]): boolean => {
    const ids = new Set(group.map((e) => e.id)), e0 = group[0]!, a = abs.get(e0.source)!, b = abs.get(e0.target)!;
    const upright = b.y >= a.y + a.h || a.y >= b.y + b.h, level = b.x >= a.x + a.w || a.x >= b.x + b.w;
    if (upright === level || group.some((e) => pinned(e, true) || pinned(e, false))) return false;
    if (level && (headerOf(e0.source) !== undefined || headerOf(e0.target) !== undefined)) return false;
    const [alo, alen, blo, blen] = upright ? [a.x, a.w, b.x, b.w] : [a.y, a.h, b.y, b.h];
    const lo = Math.ceil(Math.max(alo + cornerClear(alen), blo + cornerClear(blen))), hi = Math.floor(Math.min(alo + alen - cornerClear(alen), blo + blen - cornerClear(blen)));
    if (hi - lo < SIDE_GAP * (group.length - 1)) return false;
    const mid = (e: VmEdge): number => { const r = cur.get(e.id)!; return upright ? r[0]!.x + r[r.length - 1]!.x : r[0]!.y + r[r.length - 1]!.y; };
    const sorted = [...group].sort((p, q) => mid(p) - mid(q));
    // A line that is straight already has no rules: its place is checked against the others all the same.
    const rules = sorted.map((e) => rulesFor(e, ids));
    if (rules.some((r, i) => !r && turnsOf(cur.get(sorted[i]!.id)!) > 0)) return false;
    const lineAt = (e: VmEdge, v: number): Pt[] => {
      const s = abs.get(e.source)!, t = abs.get(e.target)!;
      if (upright) return t.y >= s.y + s.h ? [{ x: v, y: s.y + s.h }, { x: v, y: t.y }] : [{ x: v, y: s.y }, { x: v, y: t.y + t.h }];
      return t.x >= s.x + s.w ? [{ x: s.x + s.w, y: v }, { x: t.x, y: v }] : [{ x: s.x, y: v }, { x: t.x + t.w, y: v }];
    };
    const widest = group.length > 1 ? Math.floor((hi - lo) / (group.length - 1)) : 0;
    for (const step of [...new Set([Math.min(widest, 48), Math.min(widest, 32), Math.min(widest, 24), SIDE_GAP])]) {
      const room = hi - lo - step * (group.length - 1), starts: number[] = [];
      for (let v = 0; v <= room; v += 4) starts.push(v);
      starts.sort((p, q) => Math.abs(p - room / 2) - Math.abs(q - room / 2) || p - q);
      for (const from of starts) {
        const lines = sorted.map((e, i) => lineAt(e, lo + from + i * step));
        if (!lines.every((r, i) => (rules[i] ? rules[i]!.allowed(r, lines.filter((x) => x !== r)) : samePlace(r, cur.get(sorted[i]!.id)!)))) continue;
        sorted.forEach((e, i) => { if (rules[i]) { cur.set(e.id, lines[i]!); out.set(e.id, lines[i]!); } });
        return true;
      }
    }
    return false;
  };
  const byTurns = (): VmEdge[] => { const l = [...edges].sort((p, q) => turnsOf(cur.get(q.id)!) - turnsOf(cur.get(p.id)!)); return how.reverse ? l.reverse() : l; };
  const order = byTurns();
  // Lines between the same two nodes are looked at together first: each blocks the others while they all still bend.
  const pairs = new Map<string, VmEdge[]>();
  for (const e of order) if (!locked.has(e.id) && e.source !== e.target) { const k = [e.source, e.target].sort().join("\u0000"); pairs.set(k, [...(pairs.get(k) ?? []), e]); }
  const byEdge = new Map(edges.map((e) => [e.id, e] as const));
  const trouble = (ids: ReadonlySet<string>): number => {
    let n = 0;
    const all = [...cur].filter(([k]) => !merged.has(k));
    for (const [k, r] of all) if (ids.has(k)) { const rest = all.filter(([o]) => o !== k && !(ids.has(o) && o < k)).map(([, v]) => v); n += crossCount(r, rest) + nearParallel(r, rest) + overlapsWith(r, rest) + tooNear(r, endsAt(byEdge.get(k)!, (o) => !(ids.has(o) && o < k))); }
    return n;
  };
  for (const group of pairs.values()) {
    if (group.length < 2 || group.every((e) => turnsOf(cur.get(e.id)!) === 0)) continue;
    const ids = new Set(group.map((e) => e.id));
    if (straighten(group)) continue;
    const saved = new Map(group.map((e) => [e.id, cur.get(e.id)!] as const)), before = trouble(ids);
    const done = new Set<string>();
    let any = false;
    for (const e of group) { const ignore = new Set([...ids].filter((k) => k !== e.id && !done.has(k))); if (improve(e, ignore)) any = true; done.add(e.id); }
    if (any && trouble(ids) > before) for (const [k, r] of saved) { cur.set(k, r); if (r === input.routes.get(k) || JSON.stringify(r) === JSON.stringify(input.routes.get(k))) out.delete(k); else out.set(k, r); }
  }
  for (let pass = 0; pass < 3; pass++) {
    let any = false;
    for (const e of byTurns()) if (improve(e, new Set())) any = true;
    if (!any) break;
  }
  // A line that still goes round with three turns or more: it takes the place of one other line, when that one finds another place with no more turns.
  if (swap) for (const e of byTurns()) {
    if (turnsOf(cur.get(e.id)!) < 3 || locked.has(e.id) || e.source === e.target) continue;
    for (const x of edges) {
      if (x === e || locked.has(x.id) || x.source === x.target) continue;
      const ids = new Set([e.id, x.id]), was = [e, x].map((y) => [y.id, cur.get(y.id)!, out.get(y.id)] as const), before = trouble(ids);
      if (improve(e, new Set([x.id])) && (trouble(ids) <= before || improve(x, new Set(), () => trouble(ids) <= before))) break;
      for (const [k, r, o] of was) { cur.set(k, r); if (o) out.set(k, o); else out.delete(k); }
    }
  }
  // Two lines that cross and end on one side of a node trade their places there, when that takes the crossing away.
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const p = edges[i]!, q = edges[j]!;
    if (locked.has(p.id) || locked.has(q.id) || p.source === p.target || q.source === q.target || crossCount(cur.get(p.id)!, [cur.get(q.id)!]) === 0) continue;
    for (const [ps, qs] of [[true, true], [true, false], [false, true], [false, false]] as const) {
      const node = ps ? p.source : p.target;
      if (node !== (qs ? q.source : q.target) || pinned(p, ps) || pinned(q, qs)) continue;
      const a = cur.get(p.id)!, b = cur.get(q.id)!, box = abs.get(node)!, side = outward(a, box, ps);
      if (!side || side !== outward(b, box, qs) || a.length < 3 || b.length < 3) continue;
      const at = (r: Pt[], start: boolean): number => { const e = start ? r[0]! : r[r.length - 1]!; return horiz(side) ? e.y : e.x; };
      const moved = (r: Pt[], start: boolean, v: number): Pt[] => r.map((pt, k) => ((start ? k < 2 : k >= r.length - 2) ? (horiz(side) ? { x: pt.x, y: v } : { x: v, y: pt.y }) : pt));
      const a2 = moved(a, ps, at(b, qs)), b2 = moved(b, qs, at(a, ps)), ids = new Set([p.id, q.id]), before = trouble(ids);
      if (!rulesFor(p, ids)?.allowed(a2) || !rulesFor(q, ids)?.allowed(b2)) continue;
      cur.set(p.id, a2); cur.set(q.id, b2);
      if (trouble(ids) < before) { out.set(p.id, a2); out.set(q.id, b2); break; }
      cur.set(p.id, a); cur.set(q.id, b);
    }
  }
  return out;
}
