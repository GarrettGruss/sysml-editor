import type { DiagramGroup, GroupAlgorithm } from "../../shared/diagram-groups.js";
import { isLayoutStrategy, LAYOUT_STRATEGIES } from "../../shared/diagram-groups.js";
import type { ViewModel } from "../../diagram/view-model.js";

/**
 * The automatic strategies of a layout (add-layout-groups D216): which arrangement a level of a diagram is tried with, decided by the
 * lines between its units. A strategy is only a set of layout groups that the diagram does not store (so it is made again when the model
 * changes): the layout of groups (D213) does the placing. No `vscode` import.
 */
export type Strategy = "tree" | "two-sided" | "hub";
export const STRATEGIES: readonly Strategy[] = LAYOUT_STRATEGIES;

/** A level needs at least this many units with lines to be arranged by a strategy (TBR). */
const MIN_UNITS = 4;
/** Share of the lines that must join the two sets of `two-sided` (TBR, as `columns`). */
const TWO_SIDED = 0.8;
/** A hub has at least this many lines to this many nodes (the threshold of today's code). */
const HUB_LINES = 6, HUB_PARTNERS = 5;
/** A hub has at least this share of the lines of its level: with more lines past it than to it, its sides only tangle them (TBR). */
const HUB_SHARE = 0.4;
/** From this many partners the hub is also tried with partners on four sides (TBR). */
const FOUR_SIDES = 8;
/** A set of more than this many nodes facing a set of at most half its size stands in two columns (TBR). */
const WIDE_SET = 12;

/** The arrangement of one level: the groups that make it, and what to call it. */
export interface Arrangement {
  strategy: Strategy;
  /** Variant name when a strategy has more than one arrangement (`hub`, `hub:4`). */
  name: string;
  /** The container this level lies in; undefined for the canvas. */
  pid: string | undefined;
  groups: DiagramGroup[];
}

interface Pair { a: string; b: string; /** The direction of most lines: a to b. */ forward: number; backward: number; specialization: number; composition: number; other: number }
interface Level { pid: string | undefined; units: string[]; pairs: Pair[] }

const OWNER_LAST: ReadonlySet<string> = new Set(["variant", "portion"]);

/** The levels of a diagram (the canvas and every container with enough units) with the lines lifted onto their units. */
function levelsOf(vm: ViewModel): Level[] {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const kids = new Map<string | undefined, string[]>();
  for (const n of vm.nodes) if (n.attachedTo === undefined) kids.set(n.parent && byId.has(n.parent) ? n.parent : undefined, [...(kids.get(n.parent && byId.has(n.parent) ? n.parent : undefined) ?? []), n.id]);
  const liftTo = (id: string, pid: string | undefined): string | undefined => {
    for (let cur: string | undefined = id, i = 0; cur !== undefined && i < 100; i++) {
      const n = byId.get(cur);
      if (!n) return undefined;
      const up = n.attachedTo ?? (n.parent && byId.has(n.parent) ? n.parent : undefined);
      if (up === pid) return cur;
      cur = up;
    }
    return undefined;
  };
  const out: Level[] = [];
  for (const [pid, units] of kids) {
    if (units.length < MIN_UNITS) continue;
    const set = new Set(units), pairs = new Map<string, Pair>();
    for (const e of vm.edges) {
      // From the general to the special, from the owner to its part, as the layered layout reads them.
      const back = e.style === "specialization" || OWNER_LAST.has(e.style);
      const s = liftTo(back ? e.target : e.source, pid), t = liftTo(back ? e.source : e.target, pid);
      if (s === undefined || t === undefined || s === t || !set.has(s) || !set.has(t)) continue;
      const key = s < t ? `${s}\u0000${t}` : `${t}\u0000${s}`;
      const p = pairs.get(key) ?? { a: s < t ? s : t, b: s < t ? t : s, forward: 0, backward: 0, specialization: 0, composition: 0, other: 0 };
      if (s === p.a) p.forward++; else p.backward++;
      if (e.style === "specialization") p.specialization++; else if (e.style === "composition") p.composition++; else p.other++;
      pairs.set(key, p);
    }
    out.push({ pid, units, pairs: [...pairs.values()] });
  }
  return out;
}

/** The arrangements a level can have, in the order of the rules (D216): `tree`, `two-sided`, `hub` (also with four sides). */
function arrangementsOf(lv: Level, order: ReadonlyMap<string, number>): Arrangement[] {
  const out: Arrangement[] = [];
  if (lv.pairs.length < 2) return out;
  const tree = treeOf(lv);
  if (tree) out.push(tree);
  const two = twoSided(lv, order);
  if (two) {
    out.push(two);
    // The big set on both sides of the small one, also when it is not wide.
    const mid = twoSided(lv, order, true);
    if (mid && mid.groups.length > two.groups.length) out.push({ ...mid, name: "two-sided:middle" });
  }
  out.push(...hubOf(lv, order));
  return out;
}

/** `tree`: only specializations and compositions, and every unit has at most one parent (and the lines make no cycle). */
function treeOf(lv: Level): Arrangement | undefined {
  const parent = new Map<string, string>();
  for (const p of lv.pairs) {
    if (p.other > 0 || p.specialization + p.composition === 0) return undefined;
    // A specialization points from the general (first) to the special; a composition from the whole to its part, as laid out.
    const [up, down] = p.forward >= p.backward ? [p.a, p.b] : [p.b, p.a];
    if (parent.has(down) && parent.get(down) !== up) return undefined;
    parent.set(down, up);
  }
  for (const start of parent.keys()) { const seen = new Set<string>(); for (let c: string | undefined = start; c !== undefined; c = parent.get(c)) { if (seen.has(c)) return undefined; seen.add(c); } }
  return { strategy: "tree", name: "tree", pid: lv.pid, groups: [{ id: `auto:tree:${lv.pid ?? ""}`, members: lv.units, layout: { algorithm: "tree", order: "given" } }] };
}

/** Breadth-first two-colouring of the units with lines, from the first one in diagram order. */
function colouring(lv: Level, order: ReadonlyMap<string, number>): Map<string, 0 | 1> {
  const adj = new Map<string, string[]>(lv.units.map((u) => [u, []]));
  for (const p of lv.pairs) { adj.get(p.a)!.push(p.b); adj.get(p.b)!.push(p.a); }
  const colour = new Map<string, 0 | 1>();
  for (const id of [...lv.units].sort((x, y) => order.get(x)! - order.get(y)!)) {
    if (colour.has(id) || !adj.get(id)!.length) continue;
    colour.set(id, 0);
    for (const queue = [id]; queue.length;) {
      const x = queue.shift()!;
      for (const y of adj.get(x)!) if (!colour.has(y)) { colour.set(y, colour.get(x) === 0 ? 1 : 0); queue.push(y); }
    }
  }
  return colour;
}

/**
 * `two-sided`: the units with lines split in two sets with at least 80% of the lines between them. They stand as `columns`; a set of
 * more than 12 units facing one of at most half its size is split into two columns, one on each side of the small set.
 */
function twoSided(lv: Level, order: ReadonlyMap<string, number>, around = false): Arrangement | undefined {
  const colour = colouring(lv, order);
  const between = lv.pairs.filter((p) => colour.get(p.a) !== colour.get(p.b)).length;
  if (colour.size < MIN_UNITS || between < TWO_SIDED * lv.pairs.length) return undefined;
  const forward = lv.pairs.filter((p) => (colour.get(p.a) === 0) === (p.forward >= p.backward)).length;
  // The line direction gives the sets: the lines run from one set to the other (a chain alternates, and is not two-sided).
  if (Math.max(forward, lv.pairs.length - forward) < TWO_SIDED * lv.pairs.length) return undefined;
  // The sources of most lines stand on the left.
  const flip = forward < lv.pairs.length / 2;
  const sets: [string[], string[]] = [[], []];
  for (const u of lv.units) if (colour.has(u)) sets[(colour.get(u) === 0) === !flip ? 0 : 1].push(u);
  const loose = lv.units.filter((u) => !colour.has(u));
  const [left, right] = sets;
  const big = left.length >= right.length ? 0 : 1;
  const many = sets[big]!, few = sets[1 - big]!;
  if (around ? many.length >= 6 && few.length <= many.length : many.length > WIDE_SET && few.length <= many.length / 2) {
    // The small set between two columns of the big one.
    const id = `auto:two-sided:${lv.pid ?? ""}`;
    const [a, mid, c] = middleOrder(lv, many, few);
    const groups: DiagramGroup[] = [
      { id: `${id}:a`, members: a, layout: { algorithm: "column", direction: "down", order: "given" } },
      { id: `${id}:b`, members: mid, layout: { algorithm: "column", direction: "down", order: "given" } },
      { id: `${id}:c`, members: c, layout: { algorithm: "column", direction: "down", order: "given" } },
      { id: id, members: [`${id}:a`, `${id}:b`, `${id}:c`, ...loose], layout: { algorithm: "row", direction: "right", order: "given" } },
    ];
    return { strategy: "two-sided", name: "two-sided", pid: lv.pid, groups };
  }
  return { strategy: "two-sided", name: "two-sided", pid: lv.pid, groups: [{ id: `auto:two-sided:${lv.pid ?? ""}`, members: lv.units, layout: { algorithm: "columns", order: "auto" } }] };
}

/**
 * The big set in two columns, the small set between them, each column sorted by where its partners stand in the other (three sweeps),
 * so that lines run level. The big set alternates between the two sides to cover the same height.
 */
function middleOrder(lv: Level, many: string[], few: string[]): [string[], string[], string[]] {
  const adj = new Map<string, string[]>(lv.units.map((u) => [u, []]));
  for (const p of lv.pairs) { adj.get(p.a)!.push(p.b); adj.get(p.b)!.push(p.a); }
  let mid = [...few], big = [...many];
  const sortBy = (list: string[], at: Map<string, number>): string[] => {
    const key = (u: string): number | undefined => { const ps = adj.get(u)!.filter((x) => at.has(x)).map((x) => at.get(x)!); return ps.length ? ps.reduce((t, v) => t + v, 0) / ps.length : undefined; };
    return list.map((u, i) => ({ u, i, k: key(u) })).sort((x, y) => (x.k ?? x.i / list.length) - (y.k ?? y.i / list.length) || x.i - y.i).map((x) => x.u);
  };
  for (let sweep = 0; sweep < 3; sweep++) {
    big = sortBy(big, new Map(mid.map((u, i) => [u, i / Math.max(1, mid.length - 1)] as const)));
    mid = sortBy(mid, new Map(big.map((u, i) => [u, i / Math.max(1, big.length - 1)] as const)));
  }
  return [big.filter((_, i) => i % 2 === 0), mid, big.filter((_, i) => i % 2 === 1)];
}

/** `hub`: a unit with at least 6 lines to at least 5 units, the partners in columns on two sides of it, or on four. */
function hubOf(lv: Level, order: ReadonlyMap<string, number>, named = false): Arrangement[] {
  const nbrs = new Map<string, Pair[]>(lv.units.map((u) => [u, []]));
  for (const p of lv.pairs) { nbrs.get(p.a)!.push(p); nbrs.get(p.b)!.push(p); }
  const lines = (u: string) => nbrs.get(u)!.reduce((t, p) => t + p.forward + p.backward, 0);
  let hub: string | undefined;
  for (const u of lv.units) if (nbrs.get(u)!.length >= HUB_PARTNERS && lines(u) >= HUB_LINES && (hub === undefined || nbrs.get(u)!.length > nbrs.get(hub)!.length)) hub = u;
  if (hub === undefined || (!named && lines(hub) < HUB_SHARE * lv.pairs.reduce((t, p) => t + p.forward + p.backward, 0))) return [];
  const partners = nbrs.get(hub)!.map((p) => ({ id: p.a === hub ? p.b : p.a, into: p.a === hub ? p.backward : p.forward, from: p.a === hub ? p.forward : p.backward }));
  const partnerIds = new Set(partners.map((p) => p.id));
  const ranked = (ids: string[]) => [...ids].sort((x, y) => order.get(x)! - order.get(y)!);
  // The partners that have lines only into the hub on the left, only out of it on the right, the rest on the shorter side.
  let left = partners.filter((p) => p.into > 0 && p.from === 0).map((p) => p.id);
  let right = partners.filter((p) => p.from > 0 && p.into === 0).map((p) => p.id);
  for (const p of partners.filter((q) => (q.into > 0) === (q.from > 0))) (left.length <= right.length ? left : right).push(p.id);
  // Nodes move from the end of the longer column until the heights differ by less than one node.
  while (Math.abs(left.length - right.length) > 1) { const [from, to] = left.length > right.length ? [left, right] : [right, left]; to.push(from.pop()!); }
  left = ranked(left); right = ranked(right);
  const rest = lv.units.filter((u) => u !== hub && !partnerIds.has(u));
  const id = `auto:hub:${lv.pid ?? ""}`;
  const col = (suffix: string, members: string[]): DiagramGroup => ({ id: `${id}:${suffix}`, members, layout: { algorithm: "column", direction: "down", order: "given" } });
  const row = (suffix: string, members: string[]): DiagramGroup => ({ id: `${id}:${suffix}`, members, layout: { algorithm: "row", direction: "right", order: "given" } });
  const two: Arrangement = {
    strategy: "hub", name: "hub", pid: lv.pid,
    groups: [col("l", left), col("r", right), ...(rest.length ? [col("o", ranked(rest))] : []), row("all", [`${id}:l`, hub, `${id}:r`, ...(rest.length ? [`${id}:o`] : [])])],
  };
  const out = [two];
  if (partners.length >= FOUR_SIDES) {
    // Rows above and below the hub, columns beside it.
    const all = ranked(partners.map((p) => p.id));
    const side = Math.max(1, Math.round(all.length / 4));
    const nSide = Math.ceil(side), nRow = Math.ceil((all.length - 2 * nSide) / 2);
    const pick = (a: number, b: number) => all.slice(a, b);
    const l = pick(0, nSide), r = pick(nSide, 2 * nSide), t = pick(2 * nSide, 2 * nSide + nRow), b = pick(2 * nSide + nRow, all.length);
    const groups = [col("l", l), col("r", r), row("t", t), row("b", b), row("m", [`${id}:l`, hub, `${id}:r`])];
    const stack = [...(t.length ? [`${id}:t`] : []), `${id}:m`, ...(b.length ? [`${id}:b`] : []), ...(rest.length ? [`${id}:o`] : [])];
    out.push({
      strategy: "hub", name: "hub:4", pid: lv.pid,
      groups: [...groups.filter((g) => g.members.length), ...(rest.length ? [row("o", ranked(rest))] : []), { id: `${id}:all`, members: stack, layout: { algorithm: "column", direction: "down", order: "given" } }],
    });
  }
  return out;
}

/** One candidate: the diagram with the groups of its strategies, and the strategy to report. */
export interface StrategyCandidate { strategy: string; vm: ViewModel }

/**
 * The automatic arrangements of a diagram without groups of its own: candidate k takes the k-th arrangement of each level that has one
 * (the first when it has fewer). Empty when no level matches, for a sequence diagram, state machine or action flow, and for a diagram that stores groups.
 */
export function strategyCandidates(vm: ViewModel): StrategyCandidate[] {
  if (vm.groups?.length || vm.kind === "sequence" || vm.kind === "stateTransition" || vm.kind === "actionFlow") return [];
  const order = new Map(vm.nodes.map((n, i) => [n.id, i] as const));
  const levels = levelsOf(vm).map((lv) => ({ lv, options: arrangementsOf(lv, order) })).filter((l) => l.options.length);
  if (!levels.length) return [];
  const count = Math.max(...levels.map((l) => l.options.length));
  const out: StrategyCandidate[] = [];
  const seen = new Set<string>();
  for (let k = 0; k < count; k++) {
    const picked = levels.map((l) => l.options[Math.min(k, l.options.length - 1)]!);
    const groups = picked.flatMap((a) => a.groups);
    const key = JSON.stringify(groups);
    if (seen.has(key)) continue;
    seen.add(key);
    // Groups of the same level are nested last-first by `withGroups`; the order of the list is the file's.
    out.push({ strategy: (picked.find((a) => a.pid === undefined) ?? picked[0]!).strategy, vm: { ...vm, groups, autoGroups: true } });
  }
  return out;
}

/**
 * A state machine or action flow has no strategy, but when today's layout of it misses the bar its lines are also routed together
 * (D214), as those of a diagram with groups are: one group round everything, laid out as before.
 */
export function jointLines(vm: ViewModel): StrategyCandidate | undefined {
  if (vm.groups?.length || vm.swimlanes || (vm.kind !== "stateTransition" && vm.kind !== "actionFlow")) return undefined;
  const ids = new Set(vm.nodes.map((n) => n.id));
  const members = vm.nodes.filter((n) => n.attachedTo === undefined && !(n.parent !== undefined && ids.has(n.parent))).map((n) => n.id);
  return members.length ? { strategy: "layered", vm: { ...vm, autoGroups: true, groups: [{ id: "auto:joint", members, layout: { algorithm: "layered" } }] } } : undefined;
}

/** What `style.layoutStrategy` may name: a strategy or an algorithm of D215. */
export const isKnownStrategy = isLayoutStrategy;

/**
 * The one candidate for a strategy that the user or the caller asked for (D216): the level of the canvas is arranged by it even when
 * the rule does not match; an algorithm of D215 sets that algorithm for the canvas. Undefined for `auto`, an unknown name, or when
 * the diagram stores groups (the file's groups win).
 */
export function namedCandidate(vm: ViewModel, name: string | undefined): StrategyCandidate | undefined {
  if (name === undefined || name === "auto" || name === "layered" || !isKnownStrategy(name) || vm.groups?.length) return undefined;
  const kids = vm.nodes.filter((n) => n.attachedTo === undefined && (n.parent === undefined || !vm.nodes.some((x) => x.id === n.parent))).map((n) => n.id);
  if (!kids.length) return undefined;
  if (!(STRATEGIES as readonly string[]).includes(name)) return { strategy: name, vm: { ...vm, autoGroups: true, groups: [{ id: "auto:named", members: kids, layout: { algorithm: name as GroupAlgorithm } }] } };
  const order = new Map(vm.nodes.map((n, i) => [n.id, i] as const));
  const lv = levelsOf(vm).find((l) => l.pid === undefined) ?? { pid: undefined, units: kids, pairs: [] };
  const a = name === "tree" ? { strategy: "tree" as const, name, pid: undefined, groups: [{ id: "auto:tree:", members: kids, layout: { algorithm: "tree" as const, order: "given" as const } }] } : name === "two-sided" ? twoSided({ ...lv, units: kids }, order) : hubOf({ ...lv, units: kids }, order, true)[0];
  return { strategy: name, vm: { ...vm, autoGroups: true, groups: a?.groups ?? [{ id: "auto:named", members: kids, layout: { algorithm: name === "two-sided" ? "columns" : "layered" } }] } };
}
