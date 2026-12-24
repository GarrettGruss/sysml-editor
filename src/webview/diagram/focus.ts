/**
 * Focus on the selected element (#884). View state only: with items selected, they, their lines and the other ends of those lines stay as drawn,
 * with their owners up to the frame; the rest is dimmed (CSS classes, never in the high contrast themes). Pure functions, no DOM.
 */
import type { ViewModel } from "../../diagram/view-model.js";
import { laneIdOf, planLanes } from "../../diagram/lane-plan.js";

export interface Kept { nodes: Set<string>; edges: Set<string>; lanes: Set<string>; /** Parents whose shared arrow head ends a kept line. */ heads: Set<string>; context: boolean }

/** What stays undimmed for the selected (or current) ids; undefined with nothing to focus on. */
export function focusKept(vm: ViewModel, ids: ReadonlySet<string>): Kept | undefined {
  const nodeIds = new Set(vm.nodes.map((n) => n.id));
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const seeds = [...ids].filter((id) => nodeIds.has(id) || vm.edges.some((e) => e.id === id));
  const context = vm.context !== undefined && ids.has(vm.context.id);
  if (!seeds.length && !context) return undefined;
  const nodes = new Set<string>(), edges = new Set<string>();
  const keepEdge = (id: string) => { const e = vm.edges.find((x) => x.id === id); if (e) { edges.add(id); nodes.add(e.source); nodes.add(e.target); } };
  const seedNodes = new Set<string>();
  for (const id of seeds) {
    if (nodeIds.has(id)) {
      seedNodes.add(id);
      nodes.add(id);
      // The pins of a node, and the node of a pin, are one thing to follow.
      const n = byId.get(id)!;
      if (n.attachedTo !== undefined) seedNodes.add(n.attachedTo);
      for (const p of vm.nodes) if (p.attachedTo === id) seedNodes.add(p.id);
    } else keepEdge(id);
  }
  for (const e of vm.edges) if (seedNodes.has(e.source) || seedNodes.has(e.target)) keepEdge(e.id);
  for (const id of seedNodes) nodes.add(id);
  // What a selected node holds is part of it, with the lines that stay inside; the lines that leave its parts are not its own.
  const held = new Set<string>();
  const holds = (id: string | undefined): boolean => { for (let up = id, guard = 0; up !== undefined && guard < 200; guard++) { if (seedNodes.has(up) && byId.get(up)?.attachedTo === undefined) return true; const n = byId.get(up); up = n?.attachedTo ?? n?.parent; } return false; };
  for (const n of vm.nodes) if (holds(n.id)) { held.add(n.id); nodes.add(n.id); }
  for (const e of vm.edges) if (held.has(e.source) && held.has(e.target)) edges.add(e.id);
  // A pin stays with its holder, and every kept node with its owners up to the frame.
  for (const id of [...nodes]) {
    const n = byId.get(id);
    if (n?.attachedTo !== undefined) nodes.add(n.attachedTo);
    for (let up = n?.attachedTo !== undefined ? byId.get(n.attachedTo)?.parent : n?.parent, guard = 0; up !== undefined && guard < 200; guard++) { nodes.add(up); up = byId.get(up)?.parent; }
  }
  // A flow with swimlanes: the lane of a kept step stays.
  const lanes = new Set<string>();
  const plan = vm.swimlanes ? planLanes(vm) : undefined;
  if (plan) { const of = laneIdOf(plan); for (const id of nodes) { const l = of.get(id); if (l !== undefined) lanes.add(l); } }
  const heads = new Set(vm.edges.filter((e) => edges.has(e.id)).map((e) => e.target));
  return { nodes, edges, lanes, heads, context: context || (vm.kind === "sequence" && nodes.size > 0) };
}

/** The slice of the DOM the application below needs, so that a test can stand in for it. */
export interface FocusEl { getAttribute(n: string): string | null; classList: { toggle(c: string, on: boolean): unknown } }
export interface FocusRoot { querySelectorAll(sel: string): Iterable<FocusEl> }

/** Mark every node, line, line label, lane and context box as kept or dimmed; `undefined` clears the marks. */
export function applyFocusClasses(world: FocusRoot, kept: Kept | undefined): void {
  const mark = (sel: string, attr: string, set: ReadonlySet<string> | undefined) => {
    for (const el of world.querySelectorAll(sel)) {
      const keep = kept !== undefined && (set?.has(el.getAttribute(attr) ?? "") ?? false);
      el.classList.toggle("fc-keep", keep);
      el.classList.toggle("fc-dim", kept !== undefined && !keep);
    }
  };
  mark("g[data-node]", "data-node", kept?.nodes);
  mark("g[data-edge]", "data-edge", kept?.edges);
  mark("g[data-edge-label]", "data-edge-label", kept?.edges);
  mark("text[data-port-label]", "data-port-label", kept?.nodes);
  mark("polygon[data-tree-head]", "data-tree-head", kept?.heads);
  mark("g[data-lane]", "data-lane", kept?.lanes);
  for (const el of world.querySelectorAll("g[data-context]")) { el.classList.toggle("fc-keep", kept?.context === true); el.classList.toggle("fc-dim", kept !== undefined && !kept.context); }
}

/** Opacity of a dimmed element: with the text colours of the light and dark themes this keeps at least 3:1 against the background. */
export const DIM_OPACITY = 0.6;
