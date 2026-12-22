/**
 * The lines the layout routes together (add-layout-groups D214, D220): every line of a diagram with layout groups, and the lines of a
 * node that grew because of the number of its lines. This file says where each line may start, end and run; `channel-router.ts` finds
 * the ways. The renderer draws these routes as they are. No DOM, no `vscode`.
 */
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { LABEL_MARGIN, labelSpots, routeChannels, type EndSide, type RouterEnd, type RouterLine, type Side } from "./channel-router.js";
import { describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import { HULL_PAD } from "./layout-groups.js";
import { laneBorders, laneFrames } from "./swimlanes.js";
import { labelSize, loopSidesFor, planSelfLoops } from "./loops.js";
import { boxRouteDist, contains, labelOnRoute, outwardSide, rectsOverlap } from "./routing.js";
import { hasFixedSnaps, middleSnap, opposite, planSnapSides, snapPointAt } from "./snap.js";

/** Lines keep this far inside the border of the container they stand in. */
const FRAME_CLEAR = 10;
/** An end keeps this far from a corner of its node, where the side has room for it. */
const CORNER = 16;

const together = new WeakSet<readonly Pt[]>();
/** Whether a route of a layout result was found together with the other lines: the renderer then draws it as it is. */
export const routedTogether = (r: readonly Pt[] | undefined): boolean => r !== undefined && together.has(r);

/** The containers above a node (a port stands in its owner), nearest first. */
function above(byId: ReadonlyMap<string, VmNode>, id: string): string[] {
  const out: string[] = [];
  for (let n = byId.get(id); n && out.length < 100;) { const up: string | undefined = n.attachedTo ?? n.parent; if (up === undefined || !byId.has(up)) break; out.push(up); n = byId.get(up); }
  return out;
}

/**
 * Routes for the lines of `vm` that `wanted` names, on the boxes `abs`. Not for a line the user or a saved file gave a route, a
 * message, a loop, a flow drawn on its succession, a line between a node and what stands in it, or specialisations that share a trunk.
 * `merged` are the flows drawn on a succession; `routes` are the routes there are already: those of other lines are kept off.
 */
export function routeTogether(vm: ViewModel, abs: ReadonlyMap<string, Box>, measure: Measure, routes: ReadonlyMap<string, readonly Pt[]>, merged: ReadonlyMap<string, string>, wanted: (e: VmEdge) => boolean): Map<string, Pt[]> {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const heads = new Map<string, number>();
  for (const e of vm.edges) if (e.style === "specialization") heads.set(e.target, (heads.get(e.target) ?? 0) + 1);
  const mine = vm.edges.filter((e) => wanted(e) && !e.fixed && !e.points?.length && e.source !== e.target && !merged.has(e.id) && abs.has(e.source) && abs.has(e.target)
    && !(e.style === "specialization" && heads.get(e.target)! > 1) && !above(byId, e.source).includes(e.target) && !above(byId, e.target).includes(e.source));
  if (!mine.length) return new Map();

  const holders = new Set(vm.nodes.map((n) => n.parent).filter((x): x is string => x !== undefined));
  const obstacles: { box: Box; id?: string }[] = [];
  for (const n of vm.nodes) if (n.shape !== "port" && abs.has(n.id)) obstacles.push({ box: abs.get(n.id)!, id: n.id });
  const contents = new Map<string, ReturnType<typeof describeBox>>();
  const content = (n: VmNode) => { let c = contents.get(n.id); if (!c) contents.set(n.id, (c = describeBox(n, measure))); return c; };
  for (const n of vm.nodes) if (holders.has(n.id) && abs.has(n.id)) { const b = abs.get(n.id)!; obstacles.push({ box: { ...b, h: Math.min(b.h, content(n).bodyTop) } }); }
  const loops = new Map<string, (string | undefined)[]>();
  for (const e of vm.edges) if (e.source === e.target && !e.fixed && abs.has(e.source)) loops.set(e.source, [...(loops.get(e.source) ?? []), e.label]);
  for (const [id, ls] of loops) for (const p of planSelfLoops(abs.get(id)!, ls, measure, loopSidesFor(vm.kind))) {
    const x = p.pts.map((q) => q.x), y = p.pts.map((q) => q.y);
    obstacles.push({ box: { x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) } });
    if (p.label) obstacles.push({ box: p.label });
  }

  // With swimlanes, lines keep off the lanes' headers and off pins that are not their ends: an end at a pin seems to be a flow of that pin.
  const lanes = laneFrames(vm, abs, measure), pinsOf = new Map<string, Record<Side, number[]>>();
  for (const l of lanes) obstacles.push({ box: l.head });
  if (lanes.length) for (const n of vm.nodes) {
    const b = abs.get(n.id), o = n.attachedTo !== undefined ? abs.get(n.attachedTo) : undefined;
    if (n.shape !== "port" || !b || !o) continue;
    obstacles.push({ box: b, id: n.id });
    const at = pinsOf.get(n.attachedTo!) ?? { L: [], R: [], U: [], D: [] }, side = outwardSide(b, o);
    at[side].push(side === "L" || side === "R" ? b.y + b.h / 2 : b.x + b.w / 2);
    pinsOf.set(n.attachedTo!, at);
  }

  const snapSides = planSnapSides(vm.nodes, vm.edges, abs, (id) => vm.edges.find((x) => x.id === id)?.points);
  const endOf = (e: VmEdge, atStart: boolean): RouterEnd => {
    const id = atStart ? e.source : e.target, other = atStart ? e.target : e.source, n = byId.get(id)!, box = abs.get(id)!;
    const one = (side: Side, at: Pt): EndSide => { const v = side === "L" || side === "R" ? at.y : at.x; return { side, lo: v, hi: v, at: [v] }; };
    const mid = (side: Side): Pt => ({ x: side === "L" ? box.x : side === "R" ? box.x + box.w : box.x + box.w / 2, y: side === "U" ? box.y : side === "D" ? box.y + box.h : box.y + box.h / 2 });
    const owner = n.attachedTo !== undefined ? abs.get(n.attachedTo) : undefined;
    if (owner) {
      // A port leaves outward; toward a part inside its owner it leaves inward (#772).
      const out = outwardSide(box, owner), side = above(byId, other).includes(n.attachedTo!) && byId.get(other)?.attachedTo !== n.attachedTo ? opposite[out] : out;
      return { id, box, sides: [one(side, mid(side))] };
    }
    const ref = atStart ? e.snap?.src : e.snap?.tgt, snapped = ref ? snapPointAt(n.shape, box, ref) : undefined;
    if (snapped) return { id, box, sides: [one(snapped.side, snapped.at)] };
    if (hasFixedSnaps(n.shape)) { const s = snapSides.get(`${e.id}:${atStart ? "s" : "t"}`); return { id, box, sides: (s ? [s] : (["L", "R", "U", "D"] as const)).map((x) => one(x, middleSnap(n.shape, box, x).at)) }; }
    const c = content(n);
    // A composition or a reference of a whole that lists the part starts at the part's row (issues 270, 473).
    if (atStart && (e.style === "composition" || e.style === "association") && (e.label || e.ownerRow)) {
      const row = (e.ownerRow !== undefined ? c.rows.find((r) => r.ref === e.ownerRow) : undefined) ?? c.rows.find((r) => r.kind === "cline" && (r.text === e.label || r.text.startsWith(`${e.label} :`)));
      if (row) { const y = Math.round(box.y + row.y - 4); return { id, box, sides: [one("L", { x: box.x, y }), one("R", { x: box.x + box.w, y })] }; }
    }
    const range = (from: number, len: number) => { const m = Math.min(CORNER, len / 4); return { lo: from + m, hi: from + len - m }; };
    const pins = pinsOf.get(id), off = (side: Side) => (pins?.[side].length ? { off: pins[side] } : {});
    return { id, box, avoid: c.dividers.map((y) => box.y + y), sides: [{ side: "L", ...range(box.y, box.h), ...off("L") }, { side: "R", ...range(box.y, box.h), ...off("R") }, { side: "U", ...range(box.x, box.w), ...off("U") }, { side: "D", ...range(box.x, box.w), ...off("D") }] };
  };

  const lines: RouterLine[] = mine.map((e) => {
    const a = above(byId, e.source), b = above(byId, e.target), hold = new Set([...a, ...b]);
    // A port's owner is no way through for its line, unless the line goes inward.
    for (const [end, chain] of [[e.source, b], [e.target, a]] as const) { const o = byId.get(end)?.attachedTo; if (o !== undefined && !chain.includes(o)) hold.delete(o); }
    const common = a.find((x) => b.includes(x) && byId.get(x)?.shape !== "port"), box = common !== undefined ? abs.get(common) : undefined;
    const top = common !== undefined ? content(byId.get(common)!).bodyTop : 0;
    return {
      id: e.id, src: endOf(e, true), tgt: endOf(e, false),
      ...(box ? { within: { x: box.x + FRAME_CLEAR, y: box.y + top + FRAME_CLEAR, w: box.w - 2 * FRAME_CLEAR, h: box.h - top - 2 * FRAME_CLEAR } } : {}),
      free: new Set(obstacles.flatMap((o, i) => (o.id !== undefined && hold.has(o.id) ? [i] : []))),
      ...(e.label ? { label: labelSize(e.label, measure) } : {}),
    };
  });
  const all = vm.nodes.flatMap((n) => (abs.has(n.id) ? [abs.get(n.id)!] : []));
  const x = Math.min(...all.map((b) => b.x)), y = Math.min(...all.map((b) => b.y));
  const ids = new Set(mine.map((e) => e.id));
  const res = routeChannels({
    obstacles: obstacles.map((o) => o.box), lines,
    borders: [...vm.nodes.filter((n) => holders.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!), ...hullBoxes(vm, abs, measure)],
    ...(lanes.length ? { labelsOff: laneBorders(lanes) } : {}),
    fixed: vm.edges.flatMap((e) => { const r = ids.has(e.id) || merged.has(e.id) ? undefined : (e.points?.length ? e.points : routes.get(e.id)); return r && r.length > 1 ? [r] : []; }),
    extent: { x, y, w: Math.max(...all.map((b) => b.x + b.w)) - x, h: Math.max(...all.map((b) => b.y + b.h)) - y },
  });
  for (const r of res.values()) together.add(r);
  return res;
}

/** The members of a group, nested groups included, as node ids. */
function memberNodes(vm: ViewModel, gid: string, seen = new Set<string>()): string[] {
  if (seen.has(gid)) return [];
  seen.add(gid);
  const g = vm.groups?.find((x) => x.id === gid);
  if (!g) return [];
  return g.members.flatMap((m) => (vm.groups!.some((x) => x.id === m) ? memberNodes(vm, m, seen) : [m]));
}

/** The box of each dashed hull: its members' boxes grown by the hull padding. A line may cross it but should not run along it. */
export function hullBoxes(vm: ViewModel, abs: ReadonlyMap<string, Box>, measure?: Measure): Box[] {
  // The lanes of an Action Flow view are dashed hulls made on the fly (add-action-swimlanes D222).
  // Stored groups are not used while lanes are drawn.
  const lanes = measure && vm.swimlanes ? laneFrames(vm, abs, measure).map((f) => f.box) : [];
  if (lanes.length) return lanes;
  const out: Box[] = [];
  for (const g of vm.groups ?? []) {
    if (g.hull !== "dashed") continue;
    const bs = memberNodes(vm, g.id).map((m) => abs.get(m)).filter((b): b is Box => b !== undefined);
    if (!bs.length) continue;
    const x = Math.min(...bs.map((b) => b.x)) - HULL_PAD, y = Math.min(...bs.map((b) => b.y)) - HULL_PAD;
    out.push({ x, y, w: Math.max(...bs.map((b) => b.x + b.w)) + HULL_PAD - x, h: Math.max(...bs.map((b) => b.y + b.h)) + HULL_PAD - y });
  }
  return out;
}

/** What a label keeps off. */
export interface LabelRoom { nodes: readonly Box[]; containers: readonly Box[]; labels: readonly Box[]; others: readonly (readonly Pt[])[]; frame: Box }

/** Whether it is unclear which line a label names: another line runs through it, or hardly further from it than its own. */
export const unclearLabel = (label: Box, own: readonly Pt[], others: readonly (readonly Pt[])[]): boolean => {
  const d = boxRouteDist(label, own) + LABEL_MARGIN;
  return others.some((r) => labelOnRoute(label, r) || boxRouteDist(label, r) < d);
};

/** The place for a label beside a line where it clearly names that line; undefined when there is none. */
export function clearLabelSpot(pts: readonly Pt[], w: number, h: number, room: LabelRoom): Box | undefined {
  const near = (a: Box, b: Box, m: number) => rectsOverlap(a, { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });
  return labelSpots(pts, w, h).find((s) => contains(room.frame, s) && !room.labels.some((l) => near(s, l, 6))
    && !room.nodes.some((n) => near(s, n, 4) && !(room.containers.includes(n) && contains(n, s))) && !labelOnRoute(s, pts) && !unclearLabel(s, pts, room.others));
}
