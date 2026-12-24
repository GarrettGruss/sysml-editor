/**
 * What a layout does with the lines that the user routed by hand (`byHand`, #1073). The nodes are placed as if there were none; then each
 * such route is taken along to the new places of its two nodes (`carryRoute`): it keeps its shape - the sides on which it leaves and enters,
 * the number and the order of its bends - while its legs keep their relation to the nodes. The result has to meet the rules of the router;
 * where the plain transfer does not, the legs are moved a little until it does. No DOM, no `vscode`.
 */
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import type { Box, Pt } from "./geometry.js";
import { overlapBetween, readAsOne } from "./line-overlap.js";
import { nearParallel, PARALLEL_GAP } from "./route-simplify.js";
import { isSimple } from "./route-edit.js";
import { SETBACK } from "./routing-intents.js";
import { alongBorder, clean, contains, cornerClear, crossCount, MIN_END_GAP, routeFits, routeThroughBox, type Side } from "./routing.js";
import { hasFixedSnaps, snapPointAt, snapPointsOf } from "./snap.js";

/** A leg may stand this far (px, TBR) from where the plain transfer puts it: farther, it is no longer what the user drew. */
const FARTHEST = 160;
/** A leg keeps this far (px) from nodes, unless the user drew it nearer. */
const CLEAR = 8;
/** Where a leg is put beside a node in its way (px from it). */
const BESIDE = [16, 24, 40];
/** The shortest leg between two bends, unless the user drew a shorter one (px). */
const MIN_LEG = 8;
/** How many routes are looked at for one line, and how many good ones are compared: a count, so that every machine finds the same. */
const MOST_TRIED = 4000, MOST_GOOD = 24;
/** What a fault that is allowed costs in px of moving a leg: a crossing with an automatic line, one beside it too near, an end next to another. */
const CROSSING = 40, TOO_NEAR = 30, END_NEAR = 24;
/** A leg that runs the other way than the user drew it (its node is now on the other side) costs this. */
const TURNED = 120;

export interface KeptRoutes {
  /** The routes that stay, at their new places. */
  kept: Map<string, Pt[]>;
  /** The lines the user routed by hand that have to be drawn again. */
  redrawn: string[];
}

const horiz = (s: Side): boolean => s === "L" || s === "R";
const lo = (b: Box, x: boolean): number => (x ? b.x : b.y);
const len = (b: Box, x: boolean): number => (x ? b.w : b.h);
const hi = (b: Box, x: boolean): number => lo(b, x) + len(b, x);
const grown = (b: Box, m: number): Box => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });
const dirOf = (p: Pt, q: Pt): Side | undefined => {
  const dx = q.x - p.x, dy = q.y - p.y;
  if (Math.abs(dy) < 0.5 && Math.abs(dx) >= 0.5) return dx > 0 ? "R" : "L";
  if (Math.abs(dx) < 0.5 && Math.abs(dy) >= 0.5) return dy > 0 ? "D" : "U";
  return undefined;
};
const legsOf = (r: readonly Pt[]): (Side | undefined)[] => r.slice(1).map((p, i) => dirOf(r[i]!, p));
const legLen = (r: readonly Pt[], i: number): number => Math.abs(r[i + 1]!.x - r[i]!.x) + Math.abs(r[i + 1]!.y - r[i]!.y);
/** The side of `b` a route ends on, by the way of its last leg. */
function sideAt(p: Pt, b: Box, leg: Side): Side | undefined {
  const near = (v: number, w: number) => Math.abs(v - w) <= 1.5;
  if (horiz(leg)) return near(p.x, b.x) ? "L" : near(p.x, b.x + b.w) ? "R" : undefined;
  return near(p.y, b.y) ? "U" : near(p.y, b.y + b.h) ? "D" : undefined;
}

/** What a line has around it: the nodes it must not cross, the containers it stands in, the boxes it only should not be worse with. */
interface Room { solid: Box[]; near: Box[]; frames: Box[]; within?: Box }
function roomOf(vm: Pick<ViewModel, "nodes">, e: VmEdge, boxes: ReadonlyMap<string, Box>): Room {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const chain = (id: string): string[] => { const out: string[] = []; for (let n: VmNode | undefined = byId.get(id); n && out.length < 100;) { const up: string | undefined = n.attachedTo ?? n.parent; if (up === undefined || !byId.has(up)) break; out.push(up); n = byId.get(up); } return out; };
  const a = chain(e.source), b = chain(e.target), hold = new Set([...a, ...b]);
  const inEnd = (id: string): boolean => chain(id).some((x) => x === e.source || x === e.target);
  // A port's owner is no way through for its line, unless the line goes inward.
  const owners = ([[e.source, b], [e.target, a]] as const).flatMap(([id, other]) => { const o = byId.get(id)?.attachedTo; return o !== undefined && !other.includes(o) && boxes.has(o) ? [boxes.get(o)!] : []; });
  const others = vm.nodes.filter((n) => n.shape !== "port" && n.id !== e.source && n.id !== e.target && !hold.has(n.id) && !inEnd(n.id) && boxes.has(n.id)).map((n) => boxes.get(n.id)!);
  const common = a.find((id) => b.includes(id) && byId.get(id)?.shape !== "port"), within = common !== undefined ? boxes.get(common) : undefined;
  return { solid: others, near: owners, frames: [...hold].filter((id) => boxes.has(id)).map((id) => boxes.get(id)!), ...(within ? { within } : {}) };
}
const passes = (r: readonly Pt[], b: Box): number => r.reduce((n, p, i) => n + (i && routeThroughBox([r[i - 1]!, p], b) ? 1 : 0), 0);
const inside = (r: readonly Pt[], b: Box): boolean => r.every((p) => p.x >= b.x - 1 && p.y >= b.y - 1 && p.x <= b.x + b.w + 1 && p.y <= b.y + b.h + 1);

/** How far a route breaks the rules that the user may have broken on purpose: a carried route is no worse in any of them. */
function habits(r: readonly Pt[], room: Room, src: Box, tgt: Box): number[] {
  const nested = contains(src, tgt) || contains(tgt, src), inner = r.slice(1, -1);
  return [
    room.solid.reduce((n, b) => n + passes(r, grown(b, CLEAR - 1)), 0),
    // The legs between the first and the last one do not run along the two nodes themselves.
    nested || inner.length < 2 ? 0 : passes(inner, grown(src, CLEAR - 1)) + passes(inner, grown(tgt, CLEAR - 1)),
    room.near.reduce((n, b) => n + passes(r, b), 0),
    room.frames.filter((b) => alongBorder(r, b)).length,
    room.within && !inside(r, room.within) ? 1 : 0,
  ];
}

interface Place { at: number; cost: number }
/** The places tried for one leg, the plain transfer first. */
const listed = (places: readonly Place[]): Place[] => {
  const out: Place[] = [];
  for (const p of [...places].sort((a, b) => a.cost - b.cost)) { const at = Math.round(p.at); if (!out.some((q) => q.at === at)) out.push({ at, cost: p.cost }); }
  return out.slice(0, 24);
};

/** Where the end of a line goes on its side (`x`: a coordinate along x). */
function endPlaces(v: number, was: Box, now: Box, x: boolean, side: Side, shape: string, ref: { side: Side; index: number } | undefined): Place[] {
  const snapped = ref && ref.side === side ? snapPointAt(shape, now, ref) : undefined;
  if (snapped) return [{ at: x ? snapped.at.x : snapped.at.y, cost: 0 }];
  if (hasFixedSnaps(shape)) return snapPointsOf(shape, now).filter((p) => p.side === side).map((p) => ({ at: x ? p.at.x : p.at.y, cost: 0 }));
  const from = v - lo(was, x), clear = Math.min(cornerClear(len(now, x)), Math.max(2, from), Math.max(2, len(was, x) - from));
  const keep = (at: number) => Math.min(Math.max(at, lo(now, x) + clear), hi(now, x) - clear);
  const same = Math.abs(len(was, x) - len(now, x)) < 1;
  const first = same ? lo(now, x) + from : lo(now, x) + (from / Math.max(1, len(was, x))) * len(now, x);
  const out = [{ at: keep(first), cost: 0 }, { at: keep(lo(now, x) + from), cost: 1 }, { at: keep(hi(now, x) - (len(was, x) - from)), cost: 2 }];
  for (let d = PARALLEL_GAP; d <= len(now, x); d += PARALLEL_GAP) for (const at of [first - d, first + d]) if (at === keep(at)) out.push({ at, cost: d });
  return out;
}

/** Where a leg between two bends goes: it keeps its relation to the two nodes, beside, between or in line with them. */
function legPlaces(v: number, src: { was: Box; now: Box }, tgt: { was: Box; now: Box }, x: boolean, blocks: readonly Box[]): Place[] {
  const ends = [src, tgt], first: Place[] = [];
  const low = ends.reduce((a, b) => (lo(b.was, x) < lo(a.was, x) ? b : a)), high = ends.reduce((a, b) => (hi(b.was, x) > hi(a.was, x) ? b : a));
  if (v <= lo(low.was, x)) {
    const d = lo(low.was, x) - v;
    first.push({ at: Math.min(lo(src.now, x), lo(tgt.now, x)) - d, cost: 0 });
  } else if (v >= hi(high.was, x)) {
    const d = v - hi(high.was, x);
    first.push({ at: Math.max(hi(src.now, x), hi(tgt.now, x)) + d, cost: 0 });
  } else {
    const on = ends.find((b) => v >= lo(b.was, x) && v <= hi(b.was, x));
    if (on) first.push({ at: lo(on.now, x) + ((v - lo(on.was, x)) / Math.max(1, len(on.was, x))) * len(on.now, x), cost: 0 });
    else {
      // Between the two nodes: as near to the nearer one as it was, or the same part of the way.
      const [p, q] = lo(src.was, x) < lo(tgt.was, x) ? [src, tgt] : [tgt, src];
      const a = v - hi(p.was, x), b = lo(q.was, x) - v, part = a / Math.max(1, a + b);
      const swap = lo(p.now, x) > lo(q.now, x), from = swap ? lo(p.now, x) : hi(p.now, x), to = swap ? hi(q.now, x) : lo(q.now, x), way = Math.sign(to - from) || 1;
      if (Math.min(a, b) > 48 || Math.abs(a - b) < 8) first.push({ at: from + (to - from) * part, cost: 0 });
      else first.push({ at: a < b ? from + way * a : to - way * b, cost: 0 }, { at: from + (to - from) * part, cost: 8 });
    }
  }
  const at = first[0]!.at, out = [...first];
  for (const d of [8, 16, 24, 32, 48, 64]) out.push({ at: at - d, cost: d }, { at: at + d, cost: d });
  // Beside the nodes that are in the way.
  for (const b of blocks) for (const g of BESIDE) for (const p of [lo(b, x) - g, hi(b, x) + g]) if (Math.abs(p - at) <= FARTHEST) out.push({ at: p, cost: Math.abs(p - at) });
  return listed(out);
}

export interface Around {
  /** The lines of the user that have their place already, and where they were: a carried route keeps off them, unless the user drew the two so. */
  fixed: readonly { now: readonly Pt[]; was: readonly Pt[] }[];
  /** Automatic lines: they can go out of the way, but a place without trouble is better. */
  auto: readonly (readonly Pt[])[];
}

/**
 * The route `pts` of `e` at the new places of the nodes: the same sides, as many bends, in the same order. `before` and `after` are absolute
 * boxes. Undefined when no such route meets the rules.
 */
export function carryRoute(vm: Pick<ViewModel, "nodes">, e: VmEdge, pts: readonly Pt[], before: ReadonlyMap<string, Box>, after: ReadonlyMap<string, Box>, around: Around = { fixed: [], auto: [] }): Pt[] | undefined {
  const os = before.get(e.source), ot = before.get(e.target), ns = after.get(e.source), nt = after.get(e.target);
  const own = clean(pts.map((p) => ({ x: p.x, y: p.y })));
  if (!os || !ot || !ns || !nt || own.length < 2) return undefined;
  const legs = legsOf(own), last = legs.length - 1;
  if (legs.some((l) => !l)) return undefined;
  const sa = sideAt(own[0]!, os, legs[0]!), sb = sideAt(own[own.length - 1]!, ot, legs[last]!);
  if (!sa || !sb) return undefined;
  const room = roomOf(vm, e, after), oldRoom = roomOf(vm, e, before), used = habits(own, oldRoom, os, ot);
  const lines = [...around.fixed.map((o) => o.now), ...around.auto];
  /** What a route costs besides its distance from the plain transfer; undefined when it breaks a rule. `at` then gets the leg that does, when it is one. */
  const judge = (r: Pt[], at: { leg?: number } = {}): number | undefined => {
    let cost = 0;
    for (let i = 0; i <= last; i++) {
      const d = dirOf(r[i]!, r[i + 1]!);
      at.leg = i;
      if (!d) return undefined;
      if (d !== legs[i]) { if (i === 0 || i === last || horiz(d) !== horiz(legs[i]!)) return undefined; cost += TURNED; }
      if (legLen(r, i) < Math.min(last > 0 && (i === 0 || i === last) ? SETBACK : MIN_LEG, legLen(own, i)) - 0.5) return undefined;
      const leg = [r[i]!, r[i + 1]!];
      if (room.solid.some((b) => routeThroughBox(leg, b))) return undefined;
    }
    delete at.leg;
    if (!routeFits(r, ns, nt) || !isSimple(r)) return undefined;
    const now = habits(r, room, ns, nt);
    if (now.some((n, i) => n > used[i]!)) return undefined;
    cost += TOO_NEAR * now.reduce((n, x) => n + x, 0);
    const onto = around.fixed.filter((o) => overlapBetween(r, o.now, PARALLEL_GAP - 0.01) > 0);
    if (onto.some((o) => overlapBetween(own, o.was, PARALLEL_GAP - 0.01) === 0)) return undefined;
    cost += 2 * TOO_NEAR * onto.length;
    const ends = (o: readonly Pt[]) => [o[0]!, o[o.length - 1]!];
    const crowd = lines.reduce((n, o) => n + ends(o).filter((q) => ends(r).some((p) => (Math.abs(p.x - q.x) < 1 && Math.abs(p.y - q.y) < MIN_END_GAP) || (Math.abs(p.y - q.y) < 1 && Math.abs(p.x - q.x) < MIN_END_GAP))).length, 0);
    return cost + CROSSING * crossCount(r, lines) + TOO_NEAR * nearParallel(r, around.auto) + END_NEAR * crowd;
  };
  // Both nodes moved together and nothing came in the way: the route goes along, to the pixel.
  const dx = ns.x - os.x, dy = ns.y - os.y, still = (a: Box, b: Box) => Math.abs(b.x - a.x - dx) < 0.01 && Math.abs(b.y - a.y - dy) < 0.01 && Math.abs(a.w - b.w) < 0.01 && Math.abs(a.h - b.h) < 0.01;
  if (still(os, ns) && still(ot, nt)) { const moved = own.map((p) => ({ x: p.x + dx, y: p.y + dy })); if (judge(moved) !== undefined) return moved; }
  const shapeOf = (id: string) => vm.nodes.find((n) => n.id === id)?.shape ?? "usage";
  // One number per leg: where a horizontal leg stands (y), or a vertical one (x). The first and the last are the places of the ends.
  const at = (i: number): number => (horiz(legs[i]!) ? own[i]!.y : own[i]!.x);
  const places = legs.map((l, i): Place[] => {
    const x = !horiz(l!);
    if (last === 0) return listed([...endPlaces(at(0), os, ns, x, sa, shapeOf(e.source), e.snap?.src), ...endPlaces(at(0), ot, nt, x, sb, shapeOf(e.target), e.snap?.tgt)]);
    if (i === 0) return listed(endPlaces(at(0), os, ns, x, sa, shapeOf(e.source), e.snap?.src));
    if (i === last) return listed(endPlaces(at(last), ot, nt, x, sb, shapeOf(e.target), e.snap?.tgt));
    return legPlaces(at(i), { was: os, now: ns }, { was: ot, now: nt }, x, [ns, nt, ...room.solid]);
  });
  if (places.some((p) => !p.length)) return undefined;
  const border = (b: Box, s: Side): number => (s === "L" ? b.x : s === "R" ? b.x + b.w : s === "U" ? b.y : b.y + b.h);
  const routeAt = (v: readonly number[]): Pt[] => {
    const out: Pt[] = [horiz(legs[0]!) ? { x: border(ns, sa), y: v[0]! } : { x: v[0]!, y: border(ns, sa) }];
    for (let i = 1; i <= last; i++) out.push(horiz(legs[i]!) ? { x: v[i - 1]!, y: v[i]! } : { x: v[i]!, y: v[i - 1]! });
    out.push(horiz(legs[last]!) ? { x: border(nt, sb), y: v[last]! } : { x: v[last]!, y: border(nt, sb) });
    return out;
  };
  // The nearest to the plain transfer first: combinations of places in the order of their costs.
  const seen = new Set<string>(), heap: { k: number[]; cost: number }[] = [];
  const add = (k: number[]): void => {
    const key = k.join();
    if (seen.has(key)) return;
    seen.add(key);
    const c = { k, cost: k.reduce((n, j, i) => n + places[i]![j]!.cost, 0) };
    let a = 0, z = heap.length;
    while (a < z) { const m = (a + z) >> 1; if (heap[m]!.cost > c.cost) a = m + 1; else z = m; }
    heap.splice(a, 0, c);
  };
  add(legs.map(() => 0));
  let best: { r: Pt[]; cost: number } | undefined;
  for (let n = 0, good = 0; heap.length && n < MOST_TRIED && good < MOST_GOOD; n++) {
    const { k, cost } = heap.pop()!;
    if (best && cost >= best.cost) break;
    const r = routeAt(k.map((j, i) => places[i]![j]!.at)), fault: { leg?: number } = {}, more = judge(r, fault);
    if (more !== undefined) { good++; if (!best || cost + more < best.cost) best = { r, cost: cost + more }; }
    // Where one leg is at fault, only a move of it or of its neighbours, which bound it, can help.
    k.forEach((j, i) => { if ((fault.leg === undefined || Math.abs(i - fault.leg) <= 1) && j + 1 < places[i]!.length) add(k.map((q, m) => (m === i ? j + 1 : q))); });
  }
  return best?.r;
}

/** Whether `r` still has the shape of `own`: as many bends, the first and the last leg the same way. */
export function sameShape(r: readonly Pt[], own: readonly Pt[]): boolean {
  const a = legsOf(clean(r.map((p) => ({ ...p })))), b = legsOf(clean(own.map((p) => ({ ...p }))));
  return a.length === b.length && a[0] === b[0] && a[a.length - 1] === b[b.length - 1];
}

/**
 * The lines routed by hand when the nodes move from `before` to `after` (absolute boxes): which keep their route, and where it runs then.
 * `auto` are the routes the layout has for the other lines. A route that nothing disturbed stays to the pixel.
 */
export function keepRoutes(vm: Pick<ViewModel, "nodes" | "edges" | "kind">, before: ReadonlyMap<string, Box>, after: ReadonlyMap<string, Box>, auto: ReadonlyMap<string, readonly Pt[]> = new Map()): KeptRoutes {
  const kept = new Map<string, Pt[]>(), redrawn: string[] = [];
  if (vm.kind === "sequence") return { kept, redrawn };
  const mine = vm.edges.filter(isByHand), ids = new Set(mine.map((e) => e.id));
  const others = [...auto].filter(([id]) => !ids.has(id)).map(([, r]) => r);
  for (const e of mine) {
    const r = carryRoute(vm, e, e.points!, before, after, { fixed: [...kept].map(([id, now]) => ({ now, was: mine.find((x) => x.id === id)!.points! })), auto: others });
    if (r) kept.set(e.id, r); else redrawn.push(e.id);
  }
  return { kept, redrawn };
}

/** Whether the user routed this line by hand and it has a route of its own. */
export const isByHand = (e: VmEdge): boolean => e.byHand === true && (e.points?.length ?? 0) >= 2 && !e.fixed && e.source !== e.target;

/** Whether the automatic line `r` is in the way of one of the kept lines: it crosses it, runs beside it too near, or ends next to its end. */
export const disturbs = (r: readonly Pt[], kept: Iterable<readonly Pt[]>): boolean => [...kept].some((k) => crossCount(r, [k]) > 0 || nearParallel(r, [k]) > 0 || readAsOne(r, k) > 0
  || [r[0]!, r[r.length - 1]!].some((p) => [k[0]!, k[k.length - 1]!].some((q) => (Math.abs(p.x - q.x) < 1 && Math.abs(p.y - q.y) < MIN_END_GAP) || (Math.abs(p.y - q.y) < 1 && Math.abs(p.x - q.x) < MIN_END_GAP))));

/** How many legs of the lines run along a node they do not end at, nearer than `CLEAR` (the readability bar counts only lines through a node). */
export function hugging(vm: Pick<ViewModel, "nodes" | "edges">, boxes: ReadonlyMap<string, Box>, routes: ReadonlyMap<string, readonly Pt[]>, skip: ReadonlySet<string>): number {
  const parents = new Set(vm.nodes.map((n) => n.parent));
  const leaves = vm.nodes.filter((n) => n.shape !== "port" && n.attachedTo === undefined && !parents.has(n.id) && boxes.has(n.id));
  return vm.edges.reduce((t, e) => { const r = routes.get(e.id); return !r || skip.has(e.id) || e.source === e.target ? t : t + leaves.reduce((n, b) => n + (b.id !== e.source && b.id !== e.target ? passes(r, grown(boxes.get(b.id)!, CLEAR - 1)) : 0), 0); }, 0);
}
