/**
 * Automatic lines do not lie on the border of a box (issue 1085): not on those of their own two ends, nor on a third box's.
 * Every case here fails on the router as it was before the fix. The diagrams of the issue are in layout-real.test.ts.
 */
import { describe, expect, it } from "vitest";
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import { arialMeasure } from "./arial-measure.js";
import type { Box, Pt } from "./geometry.js";
import { onBorders, routeOrthogonal } from "./routing.js";
import { buildSvg } from "./svg.js";

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const turned = (b: Box): Box => ({ x: b.y, y: b.x, w: b.h, h: b.w });
/** The routes of the lines (pairs of box numbers) between boxes at fixed places. */
const routesOf = (boxes: readonly Box[], lines: readonly (readonly [number, number])[]): Pt[][] => {
  const nodes = boxes.map((b, i) => ({ id: `b${i}`, shape: "usage", label: `B${i}`, resolved: true, geometry: b }) as unknown as VmNode);
  const edges = lines.map(([s, t], i): VmEdge => ({ id: `e${i}`, source: `b${s}`, target: `b${t}`, style: "dependency", derived: false, resolved: true }));
  const vm = { kind: "general", root: "R", nodes, edges } as unknown as ViewModel;
  const { routes } = buildSvg(vm, new Map(boxes.map((b, i) => [`b${i}`, b])), arialMeasure, {}, {});
  return edges.map((e) => routes.get(e.id)!);
};
const expectClear = (boxes: readonly Box[], lines: readonly (readonly [number, number])[]) => {
  for (const r of routesOf(boxes, lines)) expect(onBorders(r, boxes), JSON.stringify(r)).toBe(0);
};

describe("a line lies on no border", () => {
  // `SkillsInstall` and its three modules in tooling-commands: the bottom of the first box is level with the top of the second.
  const real = [box(20, 246, 233, 84), box(451, 330, 160, 46), box(451, 416, 198, 46), box(451, 244, 191, 46)];
  const lines = [[0, 2], [0, 1], [0, 3]] as const;
  it("source bottom level with target top", () => expectClear(real, lines));
  it("the same turned by 90 degrees", () => expectClear(real.map(turned), lines));
  it("the router alone, with a node next to the target", () => {
    for (const f of [(b: Box) => b, turned]) {
      const [a, b, c] = real.map(f) as [Box, Box, Box];
      expect(onBorders(routeOrthogonal(a, b, undefined, undefined, [c]), [a, b, c])).toBe(0);
    }
  });
  it("a third box whose top is level with a line", () => {
    expectClear([box(290, 310, 125, 50), box(240, 85, 150, 50), box(440, 260, 150, 50), box(40, 60, 100, 50)], [[2, 1], [2, 0], [0, 2], [2, 3]]);
  });
  it("a second line between two nodes, moved aside from the first one, onto the bottom of a box between them", () => {
    expectClear([box(465, 160, 150, 50), box(240, 85, 125, 50), box(40, 85, 100, 50), box(465, 85, 150, 50)], [[3, 2], [3, 2], [2, 1]]);
  });
});
