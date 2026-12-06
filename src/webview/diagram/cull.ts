/** Viewport culling for very large diagrams (SR-PERF-02): nodes outside the visible area are not drawn. Pure; no DOM. */
import type { Box } from "./geometry.js";

/** Culling starts at this many nodes; smaller diagrams are always drawn whole. */
export const CULL_MIN_NODES = 300;

export interface ViewState {
  x: number;
  y: number;
  k: number;
}

/** The ids of the boxes that are outside the view (plus `margin` screen pixels around it): to be hidden. */
export function culledIds(boxes: ReadonlyMap<string, Box>, view: ViewState, canvas: { w: number; h: number }, margin = 200): Set<string> {
  const k = view.k || 1;
  const left = (-margin - view.x) / k, top = (-margin - view.y) / k;
  const right = (canvas.w + margin - view.x) / k, bottom = (canvas.h + margin - view.y) / k;
  const out = new Set<string>();
  for (const [id, b] of boxes) if (b.x > right || b.x + b.w < left || b.y > bottom || b.y + b.h < top) out.add(id);
  return out;
}
