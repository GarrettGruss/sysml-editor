import type { ViewModel } from "../../diagram/view-model.js";
import type { Box, Measure, Pt } from "./geometry.js";
import { buildSvg } from "./svg.js";

/**
 * The route of every line as the renderer draws it for a layout (issue 873): after every drawing pass (header moves, spread, stubs,
 * fans), and with the lines the layout has no route for (a second line between two nodes, a derived line of a placed diagram).
 */
export function drawnRoutes(vm: ViewModel, layout: { boxes: ReadonlyMap<string, Box>; routes: ReadonlyMap<string, Pt[]> }, measure: Measure): Map<string, Pt[]> {
  const r = buildSvg(vm, layout.boxes, measure, {}, { routes: layout.routes, routesOnly: true });
  return new Map([...r.routes].filter(([, p]) => p.length >= 2).map(([id, p]) => [id, p.map((q) => ({ x: q.x, y: q.y }))]));
}

/** The routes to store after a layout of a selection: the lines laid out as they will be drawn, a route that stays exactly as it was. */
export function drawnSelectionEdges(vm: ViewModel, rel: ReadonlyMap<string, Box>, part: { boxes: readonly (Box & { id: string })[]; edges: readonly { id: string; points: Pt[] }[]; keptRoutes?: readonly string[] }, measure: Measure): { id: string; points: Pt[] }[] {
  const points = new Map(part.edges.map((e) => [e.id, e.points] as const));
  const before = new Map(vm.edges.map((e) => [e.id, JSON.stringify(e.points)] as const));
  const next: ViewModel = { ...vm, edges: vm.edges.map(({ points: _p, byHand: _h, ...e }) => { const p = points.get(e.id); return p ? { ...e, points: p.map((q) => ({ ...q })), ...(part.keptRoutes?.includes(e.id) ? { byHand: true } : {}) } : e; }) };
  const drawn = drawnRoutes(next, { boxes: new Map([...rel, ...part.boxes.map((b) => [b.id, b] as const)]), routes: new Map() }, measure);
  return part.edges.map((e) => (before.get(e.id) === JSON.stringify(e.points) ? e : { id: e.id, points: drawn.get(e.id) ?? e.points }));
}
