/** Lines between layout groups (add-layout-groups D214): which group a node stands in, and the dashed hulls the router keeps off. No DOM, no `vscode`. */
import type { ViewModel } from "../../diagram/view-model.js";
import type { Box } from "./geometry.js";

/** Space a dashed hull keeps round its members; the same as the layout reserves (TBR). */
export const HULL_PAD = 12;

/** The innermost group of every node that stands in one (a node inside a listed container belongs to the container's group). */
export function groupOfNodes(vm: ViewModel): Map<string, string> {
  const out = new Map<string, string>();
  if (!vm.groups?.length) return out;
  const inGroup = new Map<string, string>();
  const groupIds = new Set(vm.groups.map((g) => g.id));
  // A group listed inside another group is deeper; a node's own group is the one that lists it directly.
  for (const g of vm.groups) for (const m of g.members) if (!groupIds.has(m) && !inGroup.has(m)) inGroup.set(m, g.id);
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  for (const n of vm.nodes) {
    for (let cur: string | undefined = n.id, i = 0; cur !== undefined && i < 100; i++) {
      const g = inGroup.get(cur);
      if (g !== undefined) { out.set(n.id, g); break; }
      const c = byId.get(cur);
      cur = c ? (c.attachedTo ?? c.parent) : undefined;
    }
  }
  return out;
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
export function hullBoxes(vm: ViewModel, abs: ReadonlyMap<string, Box>): Box[] {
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
