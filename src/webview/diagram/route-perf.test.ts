/** #292 review: the bounded maze fallback must not stall a large diagram. */
import ELK from "elkjs/lib/elk.bundled.js";
import { expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import type { Box, Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { mazeRoute } from "./routing.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;

it("a dense diagram of nested nodes with far-apart lines renders in reasonable time", async () => {
  const nodes: VmNode[] = [], edges: VmEdge[] = [];
  const node = (id: string, label: string, parent?: string): VmNode => ({ id, shape: "usage", label, resolved: true, ...(parent ? { parent } : {}) } as unknown as VmNode);
  const C = 8, F = 8;
  for (let c = 0; c < C; c++) {
    nodes.push(node(`c${c}`, `System${c}`));
    for (let f = 0; f < F; f++) nodes.push(node(`c${c}f${f}`, `function${c}_${f}`, `c${c}`));
  }
  const edge = (id: string, s: string, t: string): VmEdge => ({ id, source: s, target: t, style: "flow", label: "Item", derived: false, resolved: true });
  for (let c = 0; c < C; c++) for (let f = 0; f + 1 < F; f++) edges.push(edge(`i${c}_${f}`, `c${c}f${f}`, `c${c}f${f + 1}`));
  // Lines between systems far apart in the drawing, from deep inside each, so routes fall back to the maze.
  for (let k = 0; k < 40; k++) edges.push(edge(`x${k}`, `c${k % C}f${(k * 3) % F}`, `c${(k * 5 + 3) % C}f${(k * 7 + 1) % F}`));
  const vm = { kind: "general", root: "R", nodes, edges } as unknown as ViewModel;
  const lay = await layoutDiagram(vm, elk, measure);
  const t0 = performance.now();
  const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
  const ms = performance.now() - t0;
  expect(svg.routes.size).toBe(edges.length);
  // 72 nodes and 96 lines (issue 296): about 3.6 s before the route cost and label spot scans were pruned, about 0.6 s now; generous for CI.
  expect(ms, `${ms.toFixed(0)} ms`).toBeLessThan(5000);
}, 60000);

it("the maze search on a dense grid of boxes and drawn lines takes milliseconds", () => {
  // 10 by 8 boxes, 100 drawn lines across them, a route between opposite corners.
  const obstacles: Box[] = [];
  for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) obstacles.push({ x: 60 + i * 120, y: 60 + j * 100, w: 80, h: 50 });
  const others: Pt[][] = Array.from({ length: 100 }, (_, k) => [{ x: 40 + (k % 10) * 120, y: 30 }, { x: 40 + (k % 10) * 120, y: 30 + (k % 8) * 100 }, { x: 1200, y: 30 + (k % 8) * 100 }]);
  const a = { x: 0, y: 0, w: 40, h: 30 }, b = { x: 1260, y: 860, w: 40, h: 30 };
  const bound = { x: -40, y: -40, w: 1380, h: 970 };
  const t0 = performance.now();
  let found = 0;
  for (let n = 0; n < 20; n++) if (mazeRoute(a, b, undefined, undefined, obstacles, bound, others)) found++;
  const ms = performance.now() - t0;
  expect(found).toBe(20);
  expect(ms, `${ms.toFixed(0)} ms for 20 searches`).toBeLessThan(2000);
});
