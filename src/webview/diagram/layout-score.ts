/**
 * How many crossings a laid-out set of boxes will draw: every line is routed the way the renderer starts (ELK's route while
 * it fits, else a computed orthogonal one that avoids the other boxes and keeps off the lines before it) and the drawn
 * crossings are counted. Used to choose between candidate layouts. No DOM and no `vscode`.
 */
import { drawnCrossings } from "./crossings.js";
import type { Box, Pt } from "./geometry.js";
import { edgeRoute } from "./routing.js";

export function routedCrossings(boxes: ReadonlyMap<string, Box>, edges: readonly { id: string; source: string; target: string }[], stored: ReadonlyMap<string, readonly Pt[]> = new Map()): number {
  const routes = new Map<string, Pt[]>();
  const done: Pt[][] = [];
  for (const e of edges) {
    const a = boxes.get(e.source), b = boxes.get(e.target);
    if (!a || !b || e.source === e.target) continue;
    const obstacles = [...boxes].filter(([id]) => id !== e.source && id !== e.target).map(([, box]) => box);
    const pts = edgeRoute({ box: a }, { box: b }, stored.get(e.id), obstacles, done);
    routes.set(e.id, pts);
    done.push(pts);
  }
  return drawnCrossings(routes, [...routes.keys()]).length;
}
