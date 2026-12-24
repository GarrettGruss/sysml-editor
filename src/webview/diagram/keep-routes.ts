import type { ViewModel } from "../../diagram/view-model.js";
import type { Box } from "./geometry.js";
import { adjustRoute, staleRoute } from "./route-edit.js";

/**
 * How far the two ends of a line may move against each other (px, TBR) for the route that the user drew to stay. Beyond it the ends are
 * so far from where the route was drawn that it is routed again. Sizes may change by the same amount.
 */
export const KEEP_SHIFT = 24;

export interface KeptRoutes {
  /** The routes that stay, moved with their ends where both moved together. */
  kept: Map<string, { x: number; y: number }[]>;
  /** The lines the user routed by hand that have to be drawn again. */
  redrawn: string[];
}

/**
 * Which of the lines routed by hand (`byHand`) keep their route when the nodes move from `before` to `after` (absolute boxes): the two ends
 * stay close enough to each other (`KEEP_SHIFT`), and the adjusted route still joins both borders and runs through no other box (#1073).
 * `skip`: lines the layout draws on another line (a merged flow) are not routes of their own.
 */
export function keepRoutes(vm: Pick<ViewModel, "nodes" | "edges" | "kind">, before: ReadonlyMap<string, Box>, after: ReadonlyMap<string, Box>, skip: ReadonlySet<string> = new Set()): KeptRoutes {
  const kept = new Map<string, { x: number; y: number }[]>(), redrawn: string[] = [];
  if (vm.kind === "sequence") return { kept, redrawn };
  for (const e of vm.edges) {
    if (e.byHand !== true || !e.points || e.points.length < 2 || e.fixed || e.source === e.target || skip.has(e.id)) continue;
    const os = before.get(e.source), ot = before.get(e.target), ns = after.get(e.source), nt = after.get(e.target);
    const close = os && ot && ns && nt
      && Math.abs((nt.x - ot.x) - (ns.x - os.x)) <= KEEP_SHIFT && Math.abs((nt.y - ot.y) - (ns.y - os.y)) <= KEEP_SHIFT
      && Math.abs(ns.w - os.w) <= KEEP_SHIFT / 3 && Math.abs(ns.h - os.h) <= KEEP_SHIFT / 3 && Math.abs(nt.w - ot.w) <= KEEP_SHIFT / 3 && Math.abs(nt.h - ot.h) <= KEEP_SHIFT / 3;
    const route = close ? adjustRoute(e.points, os, ot, ns, nt) : undefined;
    if (route && !staleRoute(vm, e, route, after)) kept.set(e.id, route.map((p) => ({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 })));
    else redrawn.push(e.id);
  }
  return { kept, redrawn };
}
