/**
 * Layout groups (add-layout-groups D210 to D215). No DOM: ELK is injected like in `layout.ts`.
 *
 * A group is one more level of the layout's recursion (D213). `withGroups` gives the layout a copy of the diagram in which every
 * group is a node without header or border, its members are its children and it stands in the container of D212; `layout.ts` then
 * lays every level out as it always did (a group is a level like a container). `unwrapGroups` takes the group nodes away again and
 * puts the members' boxes back relative to their real parent, so a saved diagram does not change shape. A diagram without groups
 * is never touched: `withGroups` returns undefined.
 *
 * What a group's level may use is small, to be built on by the later groups (lines across groups, strategies, editor):
 *  - `withGroups(vm)` / `unwrapGroups(result, wrapped)`: the two ends of the wrapper;
 *  - `specOf(vm, pid)`: the algorithm and direction of the level `pid` (a group node, a container that one group covers, or
 *    undefined for the canvas), used by `layout.ts`;
 *  - `outsideOf(...)` with `GroupSpec.near`: how the partners outside a group order its members (`order: "auto"`, D210);
 *  - `line(...)`, `columns(...)`: `row`, `column` and `columns`; `layoutByAlgorithm(...)`: the algorithms `tree`, `radial`, `stress` and `grid`, each returning boxes that do not overlap
 *    or undefined (the caller then uses `layered` and the answer says so).
 */
import type { VmNode, ViewModel } from "../../diagram/view-model.js";
import { resolveGroups, type DiagramGroup, type GroupAlgorithm, type GroupDirection, type GroupOrder } from "../../shared/diagram-groups.js";
import type { Box, Pt } from "./geometry.js";
import type { ElkGraph, ElkLike, LayoutResult } from "./layout.js";

const GAP = 40;
/** Space a dashed hull keeps round its members (TBR). */
export const HULL_PAD = 12;
/** The line a drawn hull keeps free above its members for its title, on top of `HULL_PAD` (TBR). */
export const HULL_TITLE = 16;
/** Space between two columns, before the widest label of the lines across it is added (D215). */
const COLUMN_GAP = 70;
const GROUP_PREFIX = "group:";

/**
 * The outline of each group that `drawn` names: round the boxes of its members and the outlines of the groups in it, `HULL_PAD` away and
 * with a line for its title on top. So every nesting level has its own padding and title line.
 */
export function outlineBoxes(groups: readonly DiagramGroup[], abs: ReadonlyMap<string, Box>, drawn: (g: DiagramGroup) => boolean): Map<string, Box> {
  const byId = new Map(groups.map((g) => [g.id, g] as const));
  const out = new Map<string, Box>(), done = new Map<string, Box | undefined>();
  const extent = (g: DiagramGroup): Box | undefined => {
    if (done.has(g.id)) return done.get(g.id);
    done.set(g.id, undefined); // a group that holds itself
    const bs = g.members.flatMap((m) => { const inner = byId.get(m), b = inner ? extent(inner) : abs.get(m); return b ? [b] : []; });
    if (!bs.length) return undefined;
    const pad = drawn(g) ? HULL_PAD : 0, top = drawn(g) ? HULL_PAD + HULL_TITLE : 0;
    const x = Math.min(...bs.map((b) => b.x)) - pad, y = Math.min(...bs.map((b) => b.y)) - top;
    const box = { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) + pad - x, h: Math.max(...bs.map((b) => b.y + b.h)) + pad - y };
    done.set(g.id, box);
    if (drawn(g)) out.set(g.id, box);
    return box;
  };
  for (const g of groups) extent(g);
  return out;
}

/** What the layout needs to know about one group level. */
export interface GroupSpec {
  /** The group's id in the file; absent for the canvas. */
  group?: string;
  algorithm?: GroupAlgorithm;
  direction?: GroupDirection;
  /** Whether the members stand in the listed order (`given`), or the layout may order them (`auto`). */
  order: GroupOrder;
  /** Set between two runs of the layout (`order` is `auto`): where the partners outside the group of each unit stand, on average. */
  near?: ReadonlyMap<string, Pt>;
  /** Space inside the group's border: 0, or `HULL_PAD` with a dashed hull. */
  pad: number;
  /** More space at the top, for the title of a dashed hull. */
  title?: number;
  /** Set by the layout when the algorithm could not lay the level out and `layered` was used. */
  fallback?: string;
}

/** What `withGroups` found; `unwrapGroups` gives it back in the result. */
export interface GroupReport {
  /** Members that stand deeper than the group's container and were replaced by their ancestor there (D212). */
  lifted: { group: string; member: string; as: string }[];
  /** Groups and members the layout did not use, with the code of the warning. */
  ignored: { group: string; member?: string; code: string }[];
  /** Levels whose algorithm failed and used `layered`. */
  fallbacks: { group?: string; algorithm: GroupAlgorithm; reason: string }[];
}

export interface WrappedGroups {
  /** The diagram the layout runs on: group nodes in, members under them. */
  vm: ViewModel;
  report: GroupReport;
  /** Ids of the group nodes. */
  nodes: ReadonlySet<string>;
  specs: ReadonlyMap<string | undefined, GroupSpec>;
}

const specsOf = new WeakMap<ViewModel["nodes"], ReadonlyMap<string | undefined, GroupSpec>>();
const groupNodes = new WeakSet<VmNode>();

/** Whether a node of the diagram the layout runs on is a group. */
export const isGroupNode = (n: VmNode | undefined): boolean => n !== undefined && groupNodes.has(n);

/** The spec of the level `pid` (a node id, or undefined for the canvas) in a diagram prepared by `withGroups`. */
export function specOf(vm: ViewModel, pid: string | undefined): GroupSpec | undefined {
  return specsOf.get(vm.nodes)?.get(pid);
}

/** The orders that hold when a group has none (D210). */
const defaultOrder = (a: GroupAlgorithm | undefined): GroupOrder => (a === "row" || a === "column" || a === "grid" ? "given" : "auto");
/**
 * Whether the level `pid` keeps its left-to-right (top-to-bottom) sense when the whole diagram is mirrored for the direction left or
 * up: its group says which way it runs, so the diagram's direction does not apply to it.
 */
export function keepsDirection(vm: ViewModel, pid: string | undefined): boolean {
  const s = specOf(vm, pid);
  return s !== undefined && (s.direction !== undefined || s.algorithm === "row" || s.algorithm === "column");
}
/** Whether a level is mirrored for its own group's direction; a row only runs left, a column only up. */
export const mirrorOf = (s: GroupSpec | undefined): "left" | "up" | undefined => {
  const d = s?.direction;
  if ((d !== "left" && d !== "up") || (s!.algorithm === "row" && d === "up") || (s!.algorithm === "column" && d === "left")) return undefined;
  return d;
};

const directionIsDown = (d: GroupDirection | undefined): boolean | undefined => (d === undefined ? undefined : d === "down" || d === "up");
/** Whether a level runs top to bottom by its group's own direction; undefined when the group has none. */
export const specDown = (s: GroupSpec | undefined): boolean | undefined => directionIsDown(s?.direction);

interface Unit { id: string; group?: DiagramGroup }

/**
 * Put the groups of `vm` into its node tree (D212, D213). Returns undefined when nothing is to be done: no groups, or none that
 * can be used. The input is not changed.
 */
export function withGroups(vm: ViewModel): WrappedGroups | undefined {
  if (!vm.groups?.length || vm.kind === "sequence") return undefined;
  const plain = vm.nodes.filter((n) => n.attachedTo === undefined);
  const byId = new Map(plain.map((n) => [n.id, n] as const));
  const parentOf = (id: string): string | undefined => { const p = byId.get(id)?.parent; return p !== undefined && byId.has(p) ? p : undefined; };
  // A port stands for the node it is on (a deeper member, D212).
  const ownerOf = new Map(vm.nodes.flatMap((n) => (n.attachedTo !== undefined && byId.has(n.attachedTo) ? [[n.id, n.attachedTo] as const] : [])));
  const up = (id: string) => ownerOf.get(id) ?? parentOf(id);
  const resolved = resolveGroups(vm.groups, vm.nodes.map((n) => ({ id: n.id, ...(up(n.id) !== undefined ? { parent: up(n.id)! } : {}) })));
  const report: GroupReport = { lifted: [], ignored: resolved.ignored.map((i) => ({ group: i.group, code: i.code })), fallbacks: [] };
  for (const d of resolved.droppedMembers) report.ignored.push({ group: d.group, member: d.member, code: d.code });
  for (const g of resolved.groups) for (const m of g.members) if (ownerOf.has(m)) report.lifted.push({ group: g.id, member: m, as: ownerOf.get(m)! });
  const groups = new Map(resolved.groups.map((g) => [g.id, { ...g, members: [...new Set(g.members.map((m) => ownerOf.get(m) ?? m))] } as DiagramGroup] as const));
  if (!groups.size) return undefined;
  /** The chain of containers above a node, nearest first. */
  const above = (id: string): string[] => { const out: string[] = []; for (let p = parentOf(id); p !== undefined && out.length < 100; p = parentOf(p)) out.push(p); return out; };

  // Bottom-up: a group's container needs the containers of the groups it holds.
  const order: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const m of groups.get(id)!.members) if (groups.has(m)) visit(m);
    order.push(id);
  };
  for (const id of groups.keys()) visit(id);
  const container = new Map<string, string | undefined>();
  const chainOf = (m: string): string[] => { const c = groups.has(m) ? container.get(m) : undefined; return groups.has(m) ? (c !== undefined ? [c, ...above(c)] : []) : above(m); };
  /** Nodes that stand in a group at its container's level after lifting, nested groups flattened. */
  const covered = new Map<string, Set<string>>();
  const claimed = new Map<string, string>();
  const units = new Map<string, Unit[]>();
  /** The outer group of a group that stands inside it. */
  const outerOf = new Map<string, string>();
  for (const gid of order) {
    const g = groups.get(gid)!;
    const chains = g.members.map(chainOf);
    // The lowest container that holds every member; the canvas when there is none.
    const c = chains.length && chains.every((x) => x.length) ? chains[0]!.find((x) => chains.every((ch) => ch.includes(x))) : undefined;
    container.set(gid, c);
    const mine: Unit[] = [];
    const flat = new Set<string>();
    const lift = (m: string, from: string[], via: string): string => {
      // A deeper member stands for its ancestor that lies directly in the container.
      const at = c === undefined ? from.length : from.indexOf(c);
      const u = at > 0 ? from[at - 1]! : via;
      if (u !== via) report.lifted.push({ group: gid, member: m, as: u });
      return u;
    };
    for (const m of g.members) {
      if (groups.has(m) && !units.get(m)!.length) continue; // nothing of that group is left
      if (groups.has(m) && container.get(m) === c && !outerOf.has(m)) { outerOf.set(m, gid); mine.push({ id: m, group: groups.get(m)! }); for (const x of covered.get(m) ?? []) flat.add(x); continue; }
      let u = m;
      if (groups.has(m)) u = lift(m, chainOf(m), "");
      else if (parentOf(m) !== c) u = lift(m, above(m), m);
      if (u === "") continue;
      const other = claimed.get(u);
      if (other !== undefined && other !== gid) { report.ignored.push({ group: gid, member: m, code: "group-overlap" }); continue; }
      claimed.set(u, gid);
      if (!mine.some((x) => x.id === u)) { mine.push({ id: u }); flat.add(u); }
    }
    covered.set(gid, flat);
    units.set(gid, mine);
  }

  // The level each group sets: its own node, or, when it holds every child of its container, that container (D212 step 5).
  const children = new Map<string | undefined, string[]>();
  for (const n of plain) { const p = parentOf(n.id); children.set(p, [...(children.get(p) ?? []), n.id]); }
  const inherit = (gid: string): { algorithm?: GroupAlgorithm; direction?: GroupDirection; order?: GroupOrder } => {
    // Absent: the parent group's, else the diagram's (D210).
    const own = groups.get(gid)!.layout ?? {};
    const up = outerOf.get(gid);
    const from = up !== undefined ? inherit(up) : {};
    const algorithm = own.algorithm ?? from.algorithm, direction = own.direction ?? from.direction, order = own.order ?? from.order;
    return { ...(algorithm ? { algorithm } : {}), ...(direction ? { direction } : {}), ...(order ? { order } : {}) };
  };
  const levelOf = (gid: string) => { const l = inherit(gid); return { ...l, order: l.order ?? defaultOrder(l.algorithm) }; };
  const specs = new Map<string | undefined, GroupSpec>();
  const roomFor = (gid: string) => (groups.get(gid)!.hull === "dashed" ? { pad: HULL_PAD, title: HULL_TITLE } : { pad: 0 });
  const synthetic = new Map<string, string>(); // group id -> id of its node
  for (const gid of order) {
    // Every member was taken by another group or lifted into one: nothing to lay out.
    if (!units.get(gid)!.length) continue;
    const c = container.get(gid);
    const flat = covered.get(gid)!;
    const kids = children.get(c) ?? [];
    if (!outerOf.has(gid) && flat.size && kids.length && kids.every((k) => flat.has(k)) && !specs.has(c)) specs.set(c, { group: gid, ...levelOf(gid), ...roomFor(gid) });
    else synthetic.set(gid, uniqueId(GROUP_PREFIX + gid, byId));
  }
  if (!synthetic.size && !specs.size) return undefined;

  // The group nodes. A member's stored position is relative to its real parent: it becomes relative to the group, which stands where
  // the top-left corner of its fixed members is (so nodes placed by hand keep their place).
  const geometry = new Map<string, { x: number; y: number }>();
  const holder = new Map<string, string>(); // member node id -> its group node
  const nodeOf = new Map<string, VmNode>();
  for (const gid of order) {
    const node = synthetic.get(gid);
    if (node === undefined) continue;
    const own = units.get(gid)!;
    const fixed = own.map((u) => (u.group ? geometry.get(synthetic.get(u.id) ?? "") : fixedBox(byId.get(u.id)))).filter((x): x is { x: number; y: number } => x !== undefined);
    if (fixed.length) geometry.set(node, { x: Math.min(...fixed.map((f) => f.x)), y: Math.min(...fixed.map((f) => f.y)) });
    for (const u of own) if (!u.group) holder.set(u.id, node);
    const outer = outerOf.get(gid);
    const parent = outer !== undefined ? (synthetic.get(outer) ?? container.get(gid)) : container.get(gid);
    const v: VmNode = { id: node, shape: "package", label: groups.get(gid)!.title ?? gid, resolved: true, ...(parent !== undefined ? { parent } : {}) };
    groupNodes.add(v);
    nodeOf.set(gid, v);
    specs.set(node, { group: gid, ...levelOf(gid), ...roomFor(gid) });
  }
  for (const [gid, v] of nodeOf) {
    const mine = geometry.get(v.id);
    const outer = outerOf.get(gid);
    const o = outer !== undefined ? geometry.get(synthetic.get(outer) ?? "") : undefined;
    if (mine) v.geometry = { x: mine.x - (o?.x ?? 0), y: mine.y - (o?.y ?? 0) };
  }
  // Each group node stands where its first member does, so the order of the nodes at a level is the diagram's.
  const firstLeaf = (gid: string): string | undefined => { for (const u of units.get(gid)!) { const l = u.group ? firstLeaf(u.id) : u.id; if (l !== undefined) return l; } return undefined; };
  const before = new Map<string, VmNode[]>();
  const unplaced: VmNode[] = [];
  for (const gid of [...order].reverse()) {
    const v = nodeOf.get(gid);
    if (!v) continue;
    const at = firstLeaf(gid);
    if (at === undefined) unplaced.push(v); else before.set(at, [...(before.get(at) ?? []), v]);
  }
  const nodes: VmNode[] = [];
  for (const n of vm.nodes) {
    nodes.push(...(before.get(n.id) ?? []));
    const h = holder.get(n.id);
    const o = h !== undefined ? geometry.get(h) : undefined;
    const g = n.geometry;
    nodes.push(h === undefined ? n : { ...n, parent: h, ...(g && o && (g.x !== undefined || g.y !== undefined) ? { geometry: { ...g, ...(g.x !== undefined ? { x: g.x - o.x } : {}), ...(g.y !== undefined ? { y: g.y - o.y } : {}) } } : {}) });
  }
  nodes.push(...unplaced);
  // The members of a group stand in the order the group lists them ("in the given sequence"): the nodes at one level take each
  // other's places in the node list, so the order of everything else at that level is unchanged.
  const nodeIdOf = (u: Unit): string => (u.group ? synthetic.get(u.id)! : u.id);
  for (const gid of order) {
    const want = units.get(gid)!.map(nodeIdOf);
    const slots = nodes.flatMap((n, i) => (want.includes(n.id) ? [i] : []));
    const by = new Map(slots.map((i) => [nodes[i]!.id, nodes[i]!] as const));
    const listed = want.filter((id) => by.has(id));
    slots.forEach((slot, k) => { nodes[slot] = by.get(listed[k]!)!; });
  }
  const wrapped: ViewModel = { ...vm, nodes };
  specsOf.set(nodes, specs);
  return { vm: wrapped, report, nodes: new Set(synthetic.values()), specs };
}

/**
 * Let every group that names no algorithm and has no line between its members stand as a column, and the level that holds it run to
 * the right, unless its group gives a direction. As a grid, the nodes in the middle can only be reached between the others. False when
 * there is no such group.
 */
export function asColumns(w: WrappedGroups): boolean {
  const { vm } = w, specs = w.specs as Map<string | undefined, GroupSpec>;
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const inside = (id: string | undefined, pid: string): boolean => { for (let n = id === undefined ? undefined : byId.get(id), i = 0; n && i < 100; i++) { const up: string | undefined = n.attachedTo ?? n.parent; if (up === pid) return true; n = up === undefined ? undefined : byId.get(up); } return false; };
  let any = false;
  for (const pid of w.nodes) {
    const s = specs.get(pid)!;
    // Three nodes or fewer make no grid.
    if (s.algorithm !== undefined || vm.nodes.filter((n) => n.parent === pid).length < 4 || vm.edges.some((e) => inside(e.source, pid) && inside(e.target, pid)) || !vm.edges.some((e) => inside(e.source, pid) !== inside(e.target, pid))) continue;
    s.algorithm = "column";
    const up = byId.get(pid)!.parent, holder = specs.get(up) ?? { order: "auto" as const, pad: 0 };
    if (holder.direction === undefined) specs.set(up, { ...holder, direction: "right" });
    any = true;
  }
  return any;
}

/** The stored top-left corner of a node, when it has a position. */
const fixedBox = (n: VmNode | undefined): { x: number; y: number } | undefined => (n?.geometry && (n.geometry.x !== undefined || n.geometry.y !== undefined) ? { x: n.geometry.x ?? 0, y: n.geometry.y ?? 0 } : undefined);

function uniqueId(id: string, taken: ReadonlyMap<string, unknown>): string {
  let out = id;
  while (taken.has(out)) out += ":";
  return out;
}

/**
 * The result of a layout of the wrapped diagram, as a layout of the diagram it was made from: group nodes are gone and every member's
 * box is relative to its real parent again. Routes are absolute and stay.
 */
export function unwrapGroups(res: LayoutResult, w: WrappedGroups, original: ViewModel): LayoutResult {
  const byId = new Map(w.vm.nodes.map((n) => [n.id, n] as const));
  const boxes = new Map<string, Box>();
  for (const [id, b] of res.boxes) {
    if (w.nodes.has(id)) continue;
    let x = b.x, y = b.y;
    // Add the boxes of the group nodes between the node and its real parent.
    for (let p = byId.get(id)?.parent, i = 0; p !== undefined && w.nodes.has(p) && i < 100; p = byId.get(p)?.parent, i++) {
      const g = res.boxes.get(p);
      if (!g) break;
      x += g.x; y += g.y;
    }
    boxes.set(id, { ...b, x, y });
  }
  const real = new Map(original.nodes.map((n) => [n.id, n] as const));
  // Keep the order of the original nodes.
  const ordered = new Map<string, Box>();
  for (const n of original.nodes) { const b = boxes.get(n.id); if (b) ordered.set(n.id, b); }
  for (const [id, b] of boxes) if (!ordered.has(id) && real.has(id)) ordered.set(id, b);
  const fallbacks = [...w.specs.values()].filter((s) => s.fallback !== undefined).map((s) => ({ ...(s.group !== undefined ? { group: s.group } : {}), algorithm: s.algorithm!, reason: s.fallback! }));
  return {
    ...res,
    boxes: ordered,
    placed: new Set([...res.placed].filter((id) => !w.nodes.has(id))),
    mins: new Map([...res.mins].filter(([id]) => !w.nodes.has(id))),
    groups: { ...w.report, fallbacks },
  };
}

// ---- Algorithms (D215) -------------------------------------------------------------------------------------------------------

/** What an algorithm gets: the units of one level in diagram order, their sizes (self-loop room included) and the lines lifted onto them. */
export interface LevelInput {
  ids: string[];
  sizes: ReadonlyMap<string, { w: number; h: number }>;
  /** One entry per pair of units joined by lines, in the direction most lines take; `label` is the widest label's width. */
  edges: { id: string; source: string; target: string; label?: number }[];
  down: boolean;
  /** Keep the units in the given order. */
  given?: boolean;
  /** Where the partners outside the group stand, by unit (`GroupSpec.near`). */
  near?: ReadonlyMap<string, Pt>;
}
export type Placed = Map<string, { x: number; y: number }>;

const overlapping = (ids: string[], at: Placed, sizes: LevelInput["sizes"]): boolean => {
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = at.get(ids[i]!), b = at.get(ids[j]!), sa = sizes.get(ids[i]!)!, sb = sizes.get(ids[j]!)!;
    if (a && b && a.x < b.x + sb.w - 0.5 && b.x < a.x + sa.w - 0.5 && a.y < b.y + sb.h - 0.5 && b.y < a.y + sa.h - 0.5) return true;
  }
  return false;
};

/** The units sorted by `key`; ties keep their order, and a unit without a key keeps its own place. */
function sortedBy(ids: readonly string[], key: (id: string) => number | undefined): string[] {
  const linked = ids.map((id, i) => ({ id, i, k: key(id) })).filter((u): u is { id: string; i: number; k: number } => u.k !== undefined).sort((a, b) => a.k - b.k || a.i - b.i);
  let next = 0;
  return ids.map((id) => (key(id) === undefined ? id : linked[next++]!.id));
}

/** The units of a level in the order their partners outside the group ask for: along x or y. The given order without such partners. */
export const orderedByNear = (ids: readonly string[], near: ReadonlyMap<string, Pt> | undefined, axis: "x" | "y"): string[] => (near ? sortedBy(ids, (id) => near.get(id)?.[axis]) : [...ids]);

/**
 * Where the partners outside the level `pid` of each of its units stand, on average, in a layout of the wrapped diagram (`abs`: absolute
 * boxes). A unit without such a partner has no entry; undefined when none has one.
 */
export function outsideOf(vm: ViewModel, pid: string, abs: ReadonlyMap<string, Box>): Map<string, Pt> | undefined {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const unitOf = (id: string): string | undefined => {
    for (let cur: string | undefined = id, i = 0; cur !== undefined && i < 100; i++) {
      const n = byId.get(cur), up: string | undefined = n?.attachedTo ?? n?.parent;
      if (up === pid) return cur;
      cur = up;
    }
    return undefined;
  };
  const sums = new Map<string, { x: number; y: number; n: number }>();
  for (const e of vm.edges) {
    const s = unitOf(e.source), t = unitOf(e.target);
    const unit = s !== undefined && t === undefined ? s : t !== undefined && s === undefined ? t : undefined;
    const b = unit === undefined ? undefined : abs.get(unit === s ? e.target : e.source);
    if (unit === undefined || !b) continue;
    const at = sums.get(unit) ?? { x: 0, y: 0, n: 0 };
    sums.set(unit, { x: at.x + b.x + b.w / 2, y: at.y + b.y + b.h / 2, n: at.n + 1 });
  }
  return sums.size ? new Map([...sums].map(([id, s]) => [id, { x: s.x / s.n, y: s.y / s.n }] as const)) : undefined;
}

/** `row` and `column` (D215): every unit in one line, centred on each other, in the given order or the one the partners outside ask for. */
export function line(inp: LevelInput, row: boolean): Placed {
  const ids = inp.given ? inp.ids : orderedByNear(inp.ids, inp.near, row ? "x" : "y");
  const across = Math.max(0, ...ids.map((id) => (row ? inp.sizes.get(id)!.h : inp.sizes.get(id)!.w)));
  const out: Placed = new Map();
  let at = 0;
  ids.forEach((id, i) => {
    const s = inp.sizes.get(id)!;
    out.set(id, row ? { x: at, y: Math.round((across - s.h) / 2) } : { x: Math.round((across - s.w) / 2), y: at });
    // A line between two neighbours keeps room for its label.
    const next = ids[i + 1];
    const label = Math.max(0, ...inp.edges.filter((e) => (e.source === id && e.target === next) || (e.target === id && e.source === next)).map((e) => e.label ?? 0));
    at += (row ? s.w : s.h) + (label ? (row ? Math.max(GAP, label + 24) : COLUMN_GAP) : GAP);
  });
  return out;
}

/** Connected components of the units, each in diagram order, in the order of their first unit. */
function components(ids: string[], edges: LevelInput["edges"]): string[][] {
  const adj = new Map<string, string[]>(ids.map((i) => [i, []]));
  for (const e of edges) { adj.get(e.source)?.push(e.target); adj.get(e.target)?.push(e.source); }
  const done = new Set<string>(), out: string[][] = [];
  for (const id of ids) {
    if (done.has(id)) continue;
    const comp = new Set<string>(), stack = [id];
    while (stack.length) { const x = stack.pop()!; if (comp.has(x)) continue; comp.add(x); done.add(x); stack.push(...(adj.get(x) ?? [])); }
    out.push(ids.filter((i) => comp.has(i)));
  }
  return out;
}

/** Components next to each other (in a row, or a column when `down`), each from its own origin, with a gap. */
function packed(parts: { ids: string[]; at: Placed }[], sizes: LevelInput["sizes"], down: boolean): Placed {
  const out: Placed = new Map();
  let offset = 0;
  for (const part of parts) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const id of part.ids) { const p = part.at.get(id)!, s = sizes.get(id)!; minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x + s.w); maxY = Math.max(maxY, p.y + s.h); }
    for (const id of part.ids) { const p = part.at.get(id)!; out.set(id, down ? { x: p.x - minX, y: p.y - minY + offset } : { x: p.x - minX + offset, y: p.y - minY }); }
    offset += (down ? maxY - minY : maxX - minX) + GAP;
  }
  return out;
}

/**
 * `columns` (D215): the units split into two sets by breadth-first two-colouring when at least 80% (TBR) of the lines join the two
 * sets, the sources of the lines on the left; otherwise they stand in one column. Four sweeps sort each column by the mean position
 * of its line partners in the column before it, and of those outside the group; ties keep their order. A single column takes the order
 * its partners outside ask for. With the order `given` nothing is sorted. Columns are centred on each other; the gap holds the widest
 * label of the lines across it. With `down` the columns are rows.
 */
export function columns(inp: LevelInput): Placed {
  const { ids, sizes, edges, down, given } = inp;
  const axis = down ? "x" : "y";
  const colour = new Map<string, 0 | 1>();
  const adj = new Map<string, string[]>(ids.map((i) => [i, []]));
  for (const e of edges) { adj.get(e.source)?.push(e.target); adj.get(e.target)?.push(e.source); }
  for (const id of ids) {
    if (colour.has(id) || !adj.get(id)!.length) continue;
    colour.set(id, 0);
    for (const queue = [id]; queue.length;) {
      const x = queue.shift()!;
      for (const y of adj.get(x)!) if (!colour.has(y)) { colour.set(y, colour.get(x) === 0 ? 1 : 0); queue.push(y); }
    }
  }
  const between = edges.filter((e) => colour.get(e.source) !== colour.get(e.target)).length;
  const two = edges.length > 0 && between >= 0.8 * edges.length;
  // The sources of most lines stand in the first column.
  const forward = edges.filter((e) => colour.get(e.source) === 0 && colour.get(e.target) === 1).length;
  const flip = two && forward < between - forward;
  const cols: string[][] = two ? [[], []] : [[]];
  const rest: string[] = [];
  for (const id of ids) {
    if (!two || !colour.has(id)) { (two ? rest : cols[0]!).push(id); continue; }
    cols[(colour.get(id) === 0) === !flip ? 0 : 1]!.push(id);
  }
  // Units without lines go to the shorter column, in diagram order.
  const span = (c: string[]) => c.reduce((t, id) => t + (down ? sizes.get(id)!.w : sizes.get(id)!.h) + GAP, 0);
  for (const id of rest) { const c = span(cols[0]!) <= span(cols[1]!) ? cols[0]! : cols[1]!; c.push(id); }
  const col = new Map<string, number>();
  cols.forEach((c, i) => c.forEach((id) => col.set(id, i)));
  const pos = (id: string) => cols[col.get(id)!]!.indexOf(id);
  // The partners outside a unit, as a place among the units that have such partners: 0 for the first, 1 for the last.
  const outer = new Map<string, number>();
  if (!given && inp.near) {
    const places = [...new Set([...inp.near.values()].map((p) => p[axis]))].sort((a, b) => a - b);
    for (const [id, p] of inp.near) outer.set(id, places.length > 1 ? places.indexOf(p[axis]) / (places.length - 1) : 0.5);
  }
  if (cols.length === 1 && !given) cols[0] = orderedByNear(cols[0]!, inp.near, axis);
  if (cols.length === 2 && !given) {
    for (let sweep = 0; sweep < 4; sweep++) {
      const from = sweep % 2 === 0 ? 0 : 1, to = 1 - from;
      const mean = (id: string): number | undefined => {
        const ps = edges.filter((e) => (e.source === id && col.get(e.target) === from) || (e.target === id && col.get(e.source) === from)).map((e) => pos(e.source === id ? e.target : e.source));
        if (outer.has(id)) ps.push(outer.get(id)! * Math.max(0, cols[from]!.length - 1));
        return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : undefined;
      };
      const key = new Map(cols[to]!.map((id) => [id, mean(id)] as const));
      cols[to] = sortedBy(cols[to]!, (id) => key.get(id));
    }
  }
  // Extents: along the column and across it.
  const along = (id: string) => (down ? sizes.get(id)!.w : sizes.get(id)!.h);
  const across = (id: string) => (down ? sizes.get(id)!.h : sizes.get(id)!.w);
  const total = cols.map((c) => c.reduce((t, id) => t + along(id), 0) + GAP * Math.max(0, c.length - 1));
  const tallest = Math.max(...total);
  const out: Placed = new Map();
  let offset = 0;
  cols.forEach((c, i) => {
    const width = Math.max(0, ...c.map(across));
    let at = (tallest - total[i]!) / 2;
    for (const id of c) {
      const a = Math.round(at), b = Math.round(offset + (width - across(id)) / 2);
      out.set(id, down ? { x: a, y: b } : { x: b, y: a });
      at += along(id) + GAP;
    }
    const labels = Math.max(0, ...edges.filter((e) => cols.length === 2 && col.get(e.source) !== col.get(e.target)).map((e) => e.label ?? 0));
    offset += width + COLUMN_GAP + labels;
  });
  return out;
}

const nodeSpacing = "40";

/** The graph an ELK algorithm gets: the units as boxes, the given lines. */
const graphOf = (inp: LevelInput, ids: string[], options: Record<string, string>, edges: { id: string; source: string; target: string }[]): ElkGraph => ({
  id: "root",
  layoutOptions: { "elk.randomSeed": "1", "elk.spacing.nodeNode": nodeSpacing, ...options },
  children: ids.map((id) => ({ id, width: inp.sizes.get(id)!.w, height: inp.sizes.get(id)!.h })),
  edges: edges.map((e) => ({ id: e.id, sources: [e.source], targets: [e.target] })),
});

const positions = (res: ElkGraph): Placed => new Map((res.children ?? []).map((c) => [c.id, { x: c.x ?? 0, y: c.y ?? 0 }] as const));

/** The breadth-first spanning forest of a component from `root`, every line pointing away from the root. Other lines are left to the router. */
function spanning(comp: string[], edges: LevelInput["edges"], root: string): { id: string; source: string; target: string }[] {
  const adj = new Map<string, { id: string; other: string }[]>(comp.map((i) => [i, []]));
  for (const e of edges) if (adj.has(e.source) && adj.has(e.target)) { adj.get(e.source)!.push({ id: e.id, other: e.target }); adj.get(e.target)!.push({ id: e.id, other: e.source }); }
  const seen = new Set([root]), out: { id: string; source: string; target: string }[] = [];
  for (const queue = [root]; queue.length;) {
    const x = queue.shift()!;
    for (const { id, other } of adj.get(x)!) if (!seen.has(other)) { seen.add(other); out.push({ id, source: x, target: other }); queue.push(other); }
  }
  return out;
}

/** The unit of a component with the most lines (the first of them on a tie). */
const hubOf = (comp: string[], edges: LevelInput["edges"]): string => {
  const d = new Map<string, number>(comp.map((i) => [i, 0] as const));
  for (const e of edges) { if (d.has(e.source)) d.set(e.source, d.get(e.source)! + 1); if (d.has(e.target)) d.set(e.target, d.get(e.target)! + 1); }
  return comp.reduce((best, id) => (d.get(id)! > d.get(best)! ? id : best), comp[0]!);
};

/** The root of a component drawn as a tree: of the units no line enters, the one that reaches the most units; the hub when every unit is entered. */
const rootOf = (comp: string[], edges: LevelInput["edges"]): string => {
  const out = new Map<string, string[]>(comp.map((i) => [i, []]));
  const entered = new Set<string>();
  for (const e of edges) if (out.has(e.source) && out.has(e.target)) { out.get(e.source)!.push(e.target); entered.add(e.target); }
  const reach = (id: string): number => { const seen = new Set([id]); for (const q = [id]; q.length;) for (const t of out.get(q.shift()!)!) if (!seen.has(t)) { seen.add(t); q.push(t); } return seen.size; };
  const tops = comp.filter((id) => !entered.has(id)).map((id) => ({ id, n: reach(id) }));
  return tops.length ? tops.reduce((best, t) => (t.n > best.n ? t : best)).id : hubOf(comp, edges);
};

/**
 * `tree`, `radial`, `stress` and `grid` through ELK, one connected component at a time, the components then packed (D215). The
 * conditions found with the bundled elkjs: `radial` gets only the spanning tree from the unit with the most lines, all lines outward
 * (on 12 lines into the centre it put 13 boxes on 3 places, and it throws on a cycle); `stress` ignores box sizes, so it gets an edge
 * length of the mean box width plus 70 px and `sporeOverlap` runs after it; `tree` gets the spanning forest from the unit no line enters. The other lines are only
 * routed by the renderer. Undefined when ELK fails or boxes still overlap: the caller then uses `layered` and says so.
 */
export async function layoutByAlgorithm(algorithm: Exclude<GroupAlgorithm, "layered" | "row" | "column" | "columns">, inp: LevelInput, elk: ElkLike): Promise<{ at: Placed } | { reason: string }> {
  try {
    const parts: { ids: string[]; at: Placed }[] = [];
    const dir = inp.down ? "DOWN" : "RIGHT";
    const comps = algorithm === "grid" ? [inp.ids] : components(inp.ids, inp.edges);
    for (const comp of comps) {
      if (algorithm === "grid") {
        const inOrder = inp.given ? comp : orderedByNear(orderedByNear(comp, inp.near, "x"), inp.near, "y");
        const res = await elk.layout(graphOf(inp, inOrder, { "elk.algorithm": "rectpacking", "elk.aspectRatio": "1.6", "elk.padding": "[top=0,left=0,bottom=0,right=0]" }, []));
        parts.push({ ids: comp, at: positions(res) });
      } else if (comp.length === 1) parts.push({ ids: comp, at: new Map([[comp[0]!, { x: 0, y: 0 }]]) });
      else if (algorithm === "stress") {
        const mean = comp.reduce((t, id) => t + inp.sizes.get(id)!.w, 0) / comp.length;
        const own = inp.edges.filter((e) => comp.includes(e.source) && comp.includes(e.target));
        const first = await elk.layout(graphOf(inp, comp, { "elk.algorithm": "stress", "elk.stress.desiredEdgeLength": String(Math.round(mean + 70)) }, own));
        const spread: ElkGraph = { ...graphOf(inp, comp, { "elk.algorithm": "sporeOverlap", "elk.spacing.nodeNode": nodeSpacing }, []), children: (first.children ?? []).map((c) => ({ id: c.id, width: c.width, height: c.height, x: c.x ?? 0, y: c.y ?? 0 })) };
        parts.push({ ids: comp, at: positions(await elk.layout(spread)) });
      } else {
        const root = algorithm === "tree" ? rootOf(comp, inp.edges) : hubOf(comp, inp.edges);
        const tree = spanning(comp, inp.edges, root);
        const opts: Record<string, string> = algorithm === "radial" ? { "elk.algorithm": "radial" } : { "elk.algorithm": "mrtree", "elk.direction": dir };
        const res = await elk.layout(graphOf(inp, comp, opts, tree));
        parts.push({ ids: comp, at: positions(res) });
      }
    }
    const at = parts.length === 1 ? parts[0]!.at : packed(parts, inp.sizes, inp.down);
    for (const p of at.values()) { if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return { reason: `${algorithm} gave no position` }; }
    if (overlapping(inp.ids, at, inp.sizes)) return { reason: `${algorithm} left boxes overlapping` };
    return { at };
  } catch (e) {
    return { reason: `${algorithm} failed: ${(e as Error).message ?? e}` };
  }
}

export { components, packed };
