/**
 * The outline of layout groups (add-layout-groups D210, D217). A group with `hull: "dashed"` is drawn always, with its title, and is part of
 * exports. Any other group is drawn faintly only while one of its nodes is selected, so the user sees what is grouped; exports have no
 * selection, so they leave it out. No DOM.
 */
import { resolveGroups, type DiagramGroup } from "../../shared/diagram-groups.js";
import type { ViewModel } from "../../diagram/view-model.js";
import type { Box } from "./geometry.js";
import { HULL_PAD } from "./layout-groups.js";

export interface Hull {
  id: string;
  title: string;
  box: Box;
  /** Drawn whatever the selection (the file asks for it). */
  always: boolean;
}

/** The hulls to draw, outer groups first. */
export function groupHulls(vm: ViewModel, abs: ReadonlyMap<string, Box>, selected: ReadonlySet<string>): Hull[] {
  if (!vm.groups?.length || vm.kind === "sequence" || vm.swimlanes) return [];
  const resolved = resolveGroups(vm.groups, vm.nodes.map((n) => ({ id: n.id, ...((n.attachedTo ?? n.parent) !== undefined ? { parent: (n.attachedTo ?? n.parent)! } : {}) })));
  const byId = new Map(resolved.groups.map((g) => [g.id, g] as const));
  const nodesOf = (g: DiagramGroup, seen = new Set<string>()): string[] => (seen.has(g.id) ? [] : (seen.add(g.id), g.members.flatMap((m) => (byId.has(m) ? nodesOf(byId.get(m)!, seen) : [m]))));
  // The space the groups inside take, so that an outline encloses the outlines of the groups it holds.
  const padOf = (g: DiagramGroup, seen = new Set<string>()): number => {
    if (seen.has(g.id)) return 0;
    seen.add(g.id);
    return (g.hull === "dashed" ? HULL_PAD : 0) + Math.max(0, ...g.members.filter((m) => byId.has(m)).map((m) => padOf(byId.get(m)!, seen)));
  };
  const out: { hull: Hull; size: number }[] = [];
  for (const g of resolved.groups) {
    const nodes = nodesOf(g);
    const always = g.hull === "dashed";
    if (!always && !nodes.some((n) => selected.has(n))) continue;
    const boxes = nodes.map((n) => abs.get(n)).filter((b): b is Box => b !== undefined);
    if (!boxes.length) continue;
    const pad = Math.max(HULL_PAD, padOf(g) + (always ? 0 : HULL_PAD));
    const x = Math.min(...boxes.map((b) => b.x)) - pad, y = Math.min(...boxes.map((b) => b.y)) - pad;
    out.push({ size: nodes.length, hull: { id: g.id, title: g.title ?? (always ? g.id : ""), always, box: { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) + pad - x, h: Math.max(...boxes.map((b) => b.y + b.h)) + pad - y } } });
  }
  return out.sort((a, b) => b.size - a.size).map((x) => x.hull);
}
