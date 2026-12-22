import type { ViewModel } from "../../diagram/view-model.js";
import type { Measure, Pt } from "./geometry.js";
import { buildSvg } from "./svg.js";

/**
 * The routes the renderer will draw for a layout (issue 873): the layout's (ELK) routes after every drawing pass (header moves, spread,
 * stubs, fans). The host stores these, so `sysml_read_diagram` and the saved file report the line that is on the screen.
 */
export function drawnRoutes(vm: ViewModel, layout: { boxes: ReadonlyMap<string, { x: number; y: number; w: number; h: number }>; routes: ReadonlyMap<string, Pt[]> }, measure: Measure): Map<string, Pt[]> {
  const r = buildSvg(vm, layout.boxes, measure, {}, { routes: layout.routes });
  const out = new Map<string, Pt[]>();
  for (const id of layout.routes.keys()) {
    const p = r.routes.get(id);
    if (p && p.length >= 2) out.set(id, p.map((q) => ({ x: q.x, y: q.y })));
  }
  return out;
}
