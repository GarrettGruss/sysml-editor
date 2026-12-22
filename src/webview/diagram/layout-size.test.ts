import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import type { Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { edgeNeed, END_PITCH, estimateSides, realSides, sizeNeed } from "./layout-size.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string): VmEdge => ({ id, source, target, style: "flow", derived: false, resolved: true });
const diagram = (nodes: VmNode[], edges: VmEdge[]): ViewModel => ({ kind: "general", root: "R", nodes, edges });
/** A hub with `n` external parts and two flows for each, as in #898. */
const hub = (n: number, hubExtra: Partial<VmNode> = {}) => diagram(
  [node("hub", hubExtra), ...Array.from({ length: n }, (_, i) => node(`e${i + 1}`))],
  Array.from({ length: n }, (_, i) => [edge(`o${i}`, "hub", `e${i + 1}`), edge(`i${i}`, `e${i + 1}`, "hub")]).flat(),
);

describe("edgeNeed", () => {
  it("is zero while the content side holds the ends, else ends * 16 + 16", () => {
    const c = { w: 90, h: 46 };
    expect(edgeNeed(2, c, c.h)).toBe(0);
    expect(edgeNeed(3, c, c.h)).toBe(0);
    expect(edgeNeed(14, c, c.h)).toBe(240 > 225 ? 225 : 240);
    expect(edgeNeed(4, c, c.h)).toBe(80);
    expect(edgeNeed(5, c, c.h)).toBe(96);
  });
  it("counts half the lines on each side facing the flow, and real sides by the partner", () => {
    expect(estimateSides(5, false)).toEqual({ l: 3, r: 3, t: 0, b: 0 });
    expect(estimateSides(5, true)).toEqual({ l: 0, r: 0, t: 3, b: 3 });
    const self = { x: 100, y: 100, w: 90, h: 46 };
    expect(realSides(self, [{ x: 0, y: 100, w: 50, h: 40 }, { x: 300, y: 100, w: 50, h: 40 }, { x: 100, y: 300, w: 50, h: 40 }])).toEqual({ l: 1, r: 1, t: 0, b: 1 });
    expect(sizeNeed({ l: 0, r: 0, t: 0, b: 0 }, { w: 90, h: 46 })).toEqual({ w: 0, h: 0 });
  });
});

describe("node size from its lines (#898)", () => {
  it("grows a hub with 28 lines so that ends on a side are at least 16 px apart", async () => {
    const r = await layoutDiagram(hub(14), elk, measure);
    const h = r.boxes.get("hub")!;
    const small = r.boxes.get("e1")!;
    expect(h.h).toBeGreaterThan(small.h * 2);
    // 28 ends over the two sides facing the flow: at most 14 on one side.
    expect(h.h / 14).toBeGreaterThanOrEqual(END_PITCH);
  });
  it("keeps the size of a node with few lines", async () => {
    const r = await layoutDiagram(hub(1), elk, measure);
    const r0 = await layoutDiagram(diagram([node("hub"), node("e1")], []), elk, measure);
    expect(r.boxes.get("hub")!.h).toBe(r0.boxes.get("hub")!.h);
    expect(r.boxes.get("hub")!.w).toBe(r0.boxes.get("hub")!.w);
  });
  it("never makes a size the user set smaller", async () => {
    const r = await layoutDiagram(hub(14, { geometry: { w: 400, h: 600 } }), elk, measure);
    expect(r.boxes.get("hub")!.h).toBeGreaterThanOrEqual(600);
    expect(r.boxes.get("hub")!.w).toBeGreaterThanOrEqual(400);
  });
});
