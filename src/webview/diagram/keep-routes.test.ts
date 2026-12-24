import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import { buildSvg } from "./svg.js";
import type { Box } from "./geometry.js";
import { KEEP_SHIFT, keepRoutes } from "./keep-routes.js";
import type { ElkLike } from "./layout.js";

const elk = new ELK() as unknown as ElkLike;
const node = (id: string) => ({ id, shape: "usage", label: id, resolved: true });
const edge = (source: string, target: string, extra: object = {}) => ({ id: `${source}-${target}`, source, target, style: "association", resolved: true, ...extra });
const vmOf = (nodes: object[], edges: object[]) => ({ kind: "general", root: "P", nodes, edges } as unknown as ViewModel);

describe("which routes drawn by hand stay (#1073)", () => {
  const a: Box = { x: 0, y: 0, w: 100, h: 50 }, b: Box = { x: 200, y: 0, w: 100, h: 50 };
  const route = [{ x: 100, y: 25 }, { x: 150, y: 25 }, { x: 150, y: 80 }, { x: 250, y: 80 }, { x: 250, y: 50 }];
  const vm = vmOf([node("a"), node("b"), node("c")], [edge("a", "b", { byHand: true, points: route }), edge("a", "c", { points: route })]);
  const before = new Map([["a", a], ["b", b], ["c", b]]);

  it("a line whose two nodes moved together keeps its route, moved with them", () => {
    const after = new Map([["a", { ...a, x: 40, y: 10 }], ["b", { ...b, x: 240, y: 10 }], ["c", b]]);
    const r = keepRoutes(vm, before, after);
    expect(r.redrawn).toEqual([]);
    expect([...r.kept.keys()]).toEqual(["a-b"]);
    expect(r.kept.get("a-b")![0]).toEqual({ x: 140, y: 35 });
  });
  it("a line whose nodes moved apart is drawn again; a line without the mark is not looked at", () => {
    const after = new Map([["a", a], ["b", { ...b, x: 200 + KEEP_SHIFT + 20 }], ["c", b]]);
    const r = keepRoutes(vm, before, after);
    expect(r.kept.size).toBe(0);
    expect(r.redrawn).toEqual(["a-b"]);
  });
  it("a route that would now run through another box is drawn again", () => {
    const across = new Map([["a", a], ["b", b], ["c", { x: 120, y: 60, w: 120, h: 40 }]]);
    const withC = vmOf([node("a"), node("b"), node("c")], [edge("a", "b", { byHand: true, points: route })]);
    expect(keepRoutes(withC, before, across).redrawn).toEqual(["a-b"]);
  });
});

describe("Auto Layout with a line routed by hand (#1073)", () => {
  const ids = ["a", "b", "c", "d"];
  const nodes = ids.map(node);
  const lines = [edge("a", "b"), edge("b", "c"), edge("a", "d"), edge("c", "d")];
  const plain = vmOf(nodes, lines);

  it("keeps the line, tells so and the other lines go on round it", async () => {
    const free = await wholeLayout(plain, new Map(), new Set(), elk, measure);
    const rel = new Map(free.boxes.map((b) => [b.id, b as Box]));
    const mine = free.edges.find((e) => e.id === "a-b")!.points;
    const vm = vmOf(nodes, lines.map((e) => (e.id === "a-b" ? { ...e, byHand: true, points: mine } : e)));
    const r = await wholeLayout(vm, rel, new Set(), elk, measure);
    expect(r.keptRoutes).toEqual(["a-b"]);
    expect(r.redrawnRoutes).toBe(0);
    expect(r.edges.find((e) => e.id === "a-b")!.points).toEqual(mine);
    expect(r.edges.map((e) => e.id).sort()).toEqual(["a-b", "a-d", "b-c", "c-d"]);
  });
  it("draws the line again when its nodes were far from each other before", async () => {
    const free = await wholeLayout(plain, new Map(), new Set(), elk, measure);
    const rel = new Map(free.boxes.map((b) => [b.id, b as Box]));
    const mine = free.edges.find((e) => e.id === "a-b")!.points;
    const apart = new Map(rel).set("b", { ...rel.get("b")!, x: rel.get("b")!.x + 400, y: rel.get("b")!.y + 300 });
    const vm = vmOf(nodes, lines.map((e) => (e.id === "a-b" ? { ...e, byHand: true, points: mine } : e)));
    const r = await wholeLayout(vm, apart, new Set(), elk, measure);
    expect(r.keptRoutes).toEqual([]);
    expect(r.redrawnRoutes).toBe(1);
  });
  it("a diagram without marks keeps and redraws nothing", async () => {
    const r = await wholeLayout(plain, new Map(), new Set(), elk, measure);
    expect(r.keptRoutes).toEqual([]);
    expect(r.redrawnRoutes).toBe(0);
  });
});

describe("drawing a route drawn by hand (#1073)", () => {
  const geo = (x: number, y: number) => ({ x, y, w: 90, h: 30 });
  const n = (id: string, x: number, y: number) => ({ ...node(id), geometry: geo(x, y) });
  const U = [{ x: 105, y: 85 }, { x: 105, y: 125 }, { x: 265, y: 125 }, { x: 265, y: 80 }];
  const draw = (byHand: boolean) => {
    const vm = vmOf([n("alpha", 60, 55), n("beta", 220, 50), n("delta", 830, 255)], [edge("alpha", "beta", { points: U, ...(byHand ? { byHand: true } : {}) }), edge("alpha", "delta")]);
    return buildSvg(vm, new Map(vm.nodes.map((x) => [x.id, x.geometry as Box])), measure, {}, {}).routes.get("alpha-beta");
  };
  it("stays as stored where another line shares an end with it; an unmarked one may be moved", () => {
    expect(draw(true)).toEqual(U);
    expect(draw(false)).not.toEqual(U);
  });
});
