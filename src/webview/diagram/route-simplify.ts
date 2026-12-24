/**
 * Fewer turns after a layout (issue 1037). The layout engine's lines are kept by Auto Layout and never meet the router's goals; here each
 * line that the user has not routed is compared with routes of fewer turns (straight, one turn, two; every side; several places along a
 * side), and the simpler one replaces it when it is no worse in goals 1 to 6 (routing-intents.ts), adds no crossing, runs no nearer than
 * 8 px beside another line, keeps the run out of its ends and leaves room for its label. No DOM, no `vscode`.
 */
import type { VmEdge, ViewModel } from "../../diagram/view-model.js";
import { contains, cornerClear, crossCount, intentSetup, path, placeLabelNear, clean, overlapsWith, LABEL_MIN_PAD, type Side } from "./routing.js";
import { intentCosts, SETBACK } from "./routing-intents.js";
import { describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import { hasFixedSnaps } from "./snap.js";

export const turnsOf = (r: readonly Pt[]): number => Math.max(0, r.length - 2);
/** Parallel lines keep at least this far apart. */
export const PARALLEL_GAP = 8;
/** Lines between the same two nodes run at least this far apart (TBR). */
export const SIDE_GAP = 16;
/** The most candidates of one number of turns measured for one line. */
const MAX_TRIED = 60;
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
function alongs(box: Box, s: Side, other: Box, header?: number): number[] {
  const lo = horiz(s) ? box.y : box.x, len = horiz(s) ? box.h : box.w;
  // A node with compartments takes a line on a side in its header only.
  if (header !== undefined && horiz(s)) return [box.y + Math.max(header / 2, Math.min(16, header - 1))];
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

/** The new routes (only those that changed), by line id. The same input gives the same answer. */
export function simplifyRoutes(input: SimplifyInput): Map<string, Pt[]> {
  const { vm, abs, context, merged, measure } = input;
  const out = new Map<string, Pt[]>();
  if (vm.kind === "sequence") return out;
  const byNode = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const edges = vm.edges.filter((e) => input.routes.has(e.id) && !e.fixed);
  const cur = new Map<string, Pt[]>(vm.edges.flatMap((e) => (input.routes.has(e.id) ? [[e.id, input.routes.get(e.id)!.map((p) => ({ x: p.x, y: p.y }))] as const] : [])));
  // Lines that share a stem on purpose (a tree) stay as they are, and so do the branches of a tree of specialisations.
  const locked = new Set<string>();
  for (const e of edges) {
    if (e.style === "specialization" || e.style === "variant" || e.style === "portion" || merged.has(e.id)) locked.add(e.id);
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
  const containers = vm.nodes.filter((n) => parents.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!);
  const headerOf = (id: string): number | undefined => {
    const n = byNode.get(id), b = abs.get(id);
    if (!n || !b || n.attachedTo !== undefined || !n.compartments?.length) return undefined;
    const h = describeBox(n, measure, b.w).headerH;
    return h < b.h - 2 ? h : undefined;
  };
  const pinned = (e: VmEdge, atStart: boolean): boolean => {
    const id = atStart ? e.source : e.target, n = byNode.get(id);
    if (!n || n.attachedTo !== undefined || n.shape === "port" || hasFixedSnaps(n.shape)) return true;
    if ((atStart ? e.snap?.src : e.snap?.tgt) !== undefined) return true;
    // A composition (or an association with a row of the owner) starts at its part's row.
    return atStart && (e.style === "composition" || e.style === "association") && (!!e.label || e.ownerRow !== undefined) && (n.compartments?.length ?? 0) > 0;
  };
  /** Looks for a simpler route for `e`; the lines in `ignore` are taken as not there. True when it found one. */
  const improve = (e: VmEdge, ignore: ReadonlySet<string>): boolean => {
    const pts = cur.get(e.id)!, ctxIn = context.get(e.id), a = abs.get(e.source), b = abs.get(e.target);
    if (locked.has(e.id) || !ctxIn || !a || !b || e.source === e.target || turnsOf(pts) === 0 || contains(a, b) || contains(b, a)) return false;
    const pa = pinned(e, true), pb = pinned(e, false);
    const sa0 = outward(pts, a, true), sb0 = outward(pts, b, false);
    if (pa && !sa0 || pb && !sb0) return false;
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
    const spot = (r: Pt[]): boolean => !label || placeLabelNear(r, label.w, label.h, [a, b], { nodes: nodeBoxes, containers, routes: others, pad: LABEL_MIN_PAD }) !== undefined;
    const labelNow = e.label ? spot(pts) : false;
    const need = turnsOf(pts);
    // Candidates: both ends over their sides and places; a pinned end keeps its point and side.
    const endsOf = (box: Box, other: Box, atStart: boolean, isPinned: boolean, side: Side | undefined, id: string): { side: Side; at: Pt }[] => {
      if (isPinned) return [{ side: side!, at: atStart ? pts[0]! : pts[pts.length - 1]! }];
      const list: { side: Side; at: Pt }[] = [];
      const here = atStart ? pts[0]! : pts[pts.length - 1]!;
      if (side) list.push({ side, at: here });
      for (const s of SIDES) for (const v of alongs(box, s, other, headerOf(id))) { const at = attach(box, s, v); if (!list.some((x) => x.side === s && Math.abs(x.at.x - at.x) < 0.5 && Math.abs(x.at.y - at.y) < 0.5)) list.push({ side: s, at }); }
      return list;
    };
    const A = endsOf(a, b, true, pa, sa0, e.source), B = endsOf(b, a, false, pb, sb0, e.target);
    const cands: { r: Pt[]; turns: number; off: number; len: number; k: number }[] = [];
    const centre = (p: Pt, box: Box) => Number(Math.abs(p.x - (box.x + box.w / 2)) > 1 && Math.abs(p.y - (box.y + box.h / 2)) > 1);
    for (const x of A) for (const y of B) {
      const r = clean(path(x.at, x.side, y.at, y.side));
      const t = turnsOf(r);
      if (t >= need || r.length < 2) continue;
      cands.push({ r, turns: t, off: centre(r[0]!, a) + centre(r[r.length - 1]!, b), len: r.reduce((n, p, i) => (i ? n + run(p, r[i - 1]!) : 0), 0), k: cands.length });
    }
    cands.sort((p, q) => p.turns - q.turns || p.off - q.off || p.len - q.len || p.k - q.k);
    const tried = new Map<number, number>();
    for (const c of cands) {
      const n = (tried.get(c.turns) ?? 0) + 1;
      tried.set(c.turns, n);
      if (n > MAX_TRIED) continue;
      const r = c.r;
      // Its ends lie on their sides and the run out of each end is long enough.
      const f = run(r[0]!, r[1]!), l = run(r[r.length - 2]!, r[r.length - 1]!);
      if (r.length > 2 && (f < Math.min(startMin, first) - 0.5 || l < Math.min(endMin, last) - 0.5)) continue;
      const costs = intentCosts(r, setup.ctx);
      let worse = false;
      for (let i = 0; i < 6; i++) if (costs[i]! > now[i]!) { worse = true; break; }
      if (worse) continue;
      if (crossCount(r, others) > nowCross) continue;
      if (nearParallel(r, others) > nowNear || nearParallel(r, twins, SIDE_GAP) > nowSide) continue;
      if (e.label && labelNow && !spot(r)) continue;
      cur.set(e.id, r);
      out.set(e.id, r);
      return true;
    }
    return false;
  };
  const order = [...edges].sort((p, q) => turnsOf(cur.get(q.id)!) - turnsOf(cur.get(p.id)!));
  // Lines between the same two nodes are looked at together first: each blocks the others while they all still bend.
  const pairs = new Map<string, VmEdge[]>();
  for (const e of order) if (!locked.has(e.id) && e.source !== e.target) { const k = [e.source, e.target].sort().join("\u0000"); pairs.set(k, [...(pairs.get(k) ?? []), e]); }
  const trouble = (ids: ReadonlySet<string>): number => {
    let n = 0;
    const all = [...cur].filter(([k]) => !merged.has(k));
    for (const [k, r] of all) if (ids.has(k)) { const rest = all.filter(([o]) => o !== k && !(ids.has(o) && o < k)).map(([, v]) => v); n += crossCount(r, rest) + nearParallel(r, rest) + overlapsWith(r, rest); }
    return n;
  };
  for (const group of pairs.values()) {
    if (group.length < 2 || group.every((e) => turnsOf(cur.get(e.id)!) === 0)) continue;
    const ids = new Set(group.map((e) => e.id));
    const saved = new Map(group.map((e) => [e.id, cur.get(e.id)!] as const)), before = trouble(ids);
    const done = new Set<string>();
    let any = false;
    for (const e of group) { const ignore = new Set([...ids].filter((k) => k !== e.id && !done.has(k))); if (improve(e, ignore)) any = true; done.add(e.id); }
    if (any && trouble(ids) > before) for (const [k, r] of saved) { cur.set(k, r); if (r === input.routes.get(k) || JSON.stringify(r) === JSON.stringify(input.routes.get(k))) out.delete(k); else out.set(k, r); }
  }
  for (let pass = 0; pass < 2; pass++) {
    let any = false;
    for (const e of [...edges].sort((p, q) => turnsOf(cur.get(q.id)!) - turnsOf(cur.get(p.id)!))) if (improve(e, new Set())) any = true;
    if (!any) break;
  }
  return out;
}
