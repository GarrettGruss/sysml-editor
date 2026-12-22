/**
 * Which lane each node of an Action Flow view is in, and the order of the lanes and of the nodes in them (add-action-swimlanes D223,
 * D224.1). No DOM and no `vscode`: the webview draws this plan (`src/webview/diagram/swimlanes.ts`) and the tools list it (`lanes.ts`), so an
 * answer and the drawing agree. The Rust twin is `plan_lanes` in `crates/sysml-core/src/tools/diagram_model.rs`.
 */
import type { VmNode, ViewModel } from "./view-model.js";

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
/** The lines that give the order of a flow. */
export const FLOW_STYLES = new Set(["succession", "flow", "succession-flow", "message", "transition"]);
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

/** The header of a lane in words: "performer host : ExtensionHost", or the name of the view's root. */
export const laneWords = (l: Lane): string => (l.keyword ? `${l.keyword.replace(/[\u00ab\u00bb]/g, "")} ${l.title}` : l.title);

/**
 * The lanes as a tool lists them, in the order they are drawn: the performer (`root` for the lane of the view's root) and its actions in
 * flow order. Empty when swimlanes are on but none is drawn (`noLanesReason` says why); undefined when they are off.
 */
export function lanesSummary(vm: ViewModel, plan = planLanes(vm)): { performer: string; actions: string[] }[] | undefined {
  if (!vm.swimlanes) return undefined;
  const actions = new Set(vm.nodes.filter((n) => n.shape === "action").map((n) => n.id));
  return (plan?.lanes ?? []).map((l) => ({ performer: l.id, actions: l.nodes.filter((n) => actions.has(n)) }));
}

/** Why a view with swimlanes on draws none; undefined when it draws them or they are off. */
export function noLanesReason(vm: ViewModel): string | undefined {
  if (!vm.swimlanes || planLanes(vm)) return undefined;
  return vm.nodes.length && !laneItems(vm) ? "No lanes are drawn: actions are nested in other actions on this diagram." : "No lanes are drawn: no part performs the actions on this diagram.";
}

const named = new WeakMap<ViewModel, ReadonlyMap<string, string>>();

/** What a reader is told about where a node stands: "lane performer host : ExtensionHost". Undefined without lanes, and for start and done. */
export function laneNameOf(vm: ViewModel, id: string): string | undefined {
  if (!vm.swimlanes) return undefined;
  let by = named.get(vm);
  if (!by) named.set(vm, (by = new Map(planLanes(vm)?.lanes.flatMap((l) => l.nodes.map((n) => [n, `lane ${laneWords(l)}`] as const)))));
  return by.get(id);
}
