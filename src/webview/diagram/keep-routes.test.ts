import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import { drawnSelectionEdges } from "./drawn-routes.js";
import type { Box, Pt } from "./geometry.js";
import { placeGroups } from "./group-placement.js";
import { carryRoute, hugging, keepRoutes, sameShape } from "./keep-routes.js";
import type { ElkLike } from "./layout.js";
import { routeFits, routeThroughBox } from "./routing.js";
import { layoutSelection } from "./selection-layout.js";
import { buildSvg } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: object = {}) => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (source: string, target: string, extra: object = {}) => ({ id: `${source}-${target}`, source, target, style: "association", resolved: true, ...extra });
const vmOf = (nodes: object[], edges: object[]) => ({ kind: "general", root: "P", nodes, edges } as unknown as ViewModel);
const pts = (...v: number[]): Pt[] => Array.from({ length: v.length / 2 }, (_, i) => ({ x: v[2 * i]!, y: v[2 * i + 1]! }));
const box = (x: number, y: number, w = 100, h = 50): Box => ({ x, y, w, h });
const ways = (r: readonly Pt[]) => r.slice(1).map((p, i) => (p.x > r[i]!.x ? "R" : p.x < r[i]!.x ? "L" : p.y > r[i]!.y ? "D" : "U")).join("");

describe("a route drawn by hand goes along with its nodes (#1073)", () => {
  // Out of a to the right, down, and into b from below.
  const under = pts(100, 25, 150, 25, 150, 80, 250, 80, 250, 50);
  const vm = vmOf([node("a"), node("b"), node("c")], [edge("a", "b", { byHand: true, points: under }), edge("a", "c", { points: under })]);
  const e = vm.edges[0]!, before = new Map([["a", box(0, 0)], ["b", box(200, 0)], ["c", box(600, 400)]]);
  const carried = (a: Box, b: Box, c = box(600, 400)) => carryRoute(vm, e, under, before, new Map([["a", a], ["b", b], ["c", c]]));

  it("to the pixel when both nodes moved together, and only marked lines are looked at", () => {
    const r = keepRoutes(vm, before, new Map([["a", box(40, 10.5)], ["b", box(240, 10.5)], ["c", box(600, 400)]]));
    expect([...r.kept.keys()]).toEqual(["a-b"]);
    expect(r.kept.get("a-b")).toEqual(under.map((p) => ({ x: p.x + 40, y: p.y + 10.5 })));
    expect(r.redrawn).toEqual([]);
  });
  it("in the same shape when they moved far apart: same sides, same bends, as far below as it was", () => {
    const r = carried(box(0, 0), box(700, 60))!;
    expect(ways(r)).toBe(ways(under));
    expect(r[0]).toEqual({ x: 100, y: 25 });
    expect(r[r.length - 1]).toEqual({ x: 750, y: 110 });
    expect(r[2]!.y).toBe(140);
  });
  it("round a node that came in its way", () => {
    const c = box(300, 60, 200, 60), r = carried(box(0, 0), box(700, 0), c)!;
    expect(ways(r)).toBe(ways(under));
    expect(routeThroughBox(r, c)).toBe(false);
  });
  it("not when its shape no longer fits: b is now to the left of a", () => {
    const r = keepRoutes(vm, before, new Map([["a", box(400, 0)], ["b", box(0, 0)], ["c", box(180, 60)]]));
    expect(r.redrawn.length + r.kept.size).toBe(1);
    for (const k of r.kept.values()) { expect(sameShape(k, under)).toBe(true); expect(routeFits(k, box(400, 0), box(0, 0))).toBe(true); }
    expect(carryRoute(vm, { ...e, points: pts(100, 25, 200, 25) }, pts(100, 25, 200, 25), before, new Map([["a", box(400, 0)], ["b", box(0, 0)]]))).toBeUndefined();
  });
  it("two of them that the user put on each other stay so; two that would come to lie on each other do not", () => {
    const two = vmOf([node("a"), node("b"), node("c")], [edge("a", "b", { byHand: true, points: under }), edge("a", "b", { id: "twin", byHand: true, points: under })]);
    const r = keepRoutes(two, before, before);
    expect(r.kept.get("twin")).toEqual(under);
    const apart = vmOf([node("a"), node("b"), node("c")], [edge("a", "b", { byHand: true, points: under }), edge("a", "b", { id: "twin", byHand: true, points: under.map((p, i) => (i === 2 || i === 3 ? { ...p, y: 110 } : p)).map((p, i) => (i === 1 || i === 2 ? { ...p, x: 170 } : p)).map((p, i) => (i > 2 ? { ...p, x: 270 } : p)).map((p, i) => (i < 2 ? { ...p, y: 37 } : p)) })]);
    const k = [...keepRoutes(apart, before, new Map([["a", box(0, 0)], ["b", box(500, 0)], ["c", box(600, 400)]])).kept.values()];
    expect(k.length).toBe(2);
    expect(Math.abs(k[0]![2]!.y - k[1]![2]!.y)).toBeGreaterThanOrEqual(8);
  });
});

describe("Auto Layout with a line routed by hand (#1073)", () => {
  // The diagram of the review: alpha to beta was led below both.
  const names = ["alpha", "beta", "gamma", "delta"], at: Record<string, Box> = { alpha: box(100, 95, 90, 30), beta: box(260, 90, 90, 30), gamma: box(290, 250, 90, 30), delta: box(870, 295, 90, 30) };
  const mine = pts(145, 125, 145, 165, 305, 165, 305, 120), rel = new Map(Object.entries(at));
  const vm = vmOf(names.map((n) => node(n, { geometry: at[n] })), [edge("alpha", "beta", { byHand: true, points: mine }), edge("beta", "gamma"), edge("alpha", "delta"), edge("gamma", "delta")]);

  it("places the nodes as without the mark, keeps the line, and no other line runs along a node", async () => {
    const r = await wholeLayout(vm, rel, new Set(), elk, measure);
    const plain = await wholeLayout({ ...vm, edges: vm.edges.map(({ byHand: _h, ...e }) => e) }, rel, new Set(), elk, measure);
    expect(plain.hand).toBeUndefined();
    expect(r.boxes).toEqual(plain.boxes);
    expect(r.hand).toEqual({ kept: ["alpha-beta"], redrawn: 0, crossings: 0, problems: 0 });
    expect(ways(r.edges.find((e) => e.id === "alpha-beta")!.points)).toBe("DRU");
    for (const l of [r, plain]) expect(hugging(vm, new Map(l.boxes.map((b) => [b.id, b])), new Map(l.edges.map((e) => [e.id, e.points])), new Set())).toBe(0);
  });
  it("what it stores is drawn as stored", async () => {
    const r = await wholeLayout(vm, rel, new Set(), elk, measure), byId = new Map(r.edges.map((e) => [e.id, e.points]));
    const file = { ...vm, edges: vm.edges.map((e) => ({ ...e, points: byId.get(e.id)! })) };
    const drawn = buildSvg(file, new Map(r.boxes.map((b) => [b.id, b])), measure).routes;
    for (const e of vm.edges) expect(drawn.get(e.id)).toEqual(byId.get(e.id));
  });
  it("counts the crossings that a kept line brings", async () => {
    // b to d goes round below c, across the line from c to e.
    const nodes = ["b", "c", "d", "e"], place = new Map([["b", box(0, 0)], ["c", box(200, 0)], ["d", box(400, 0)], ["e", box(200, 200)]]);
    const v = vmOf(nodes.map((n) => node(n, { geometry: place.get(n), pinned: true })), [edge("c", "e", { points: pts(250, 50, 250, 200) }), edge("b", "d", { byHand: true, points: pts(50, 50, 50, 100, 450, 100, 450, 50) })]);
    const r = await wholeLayout(v, place, new Set(nodes), elk, measure);
    expect(r.hand!.kept).toEqual(["b-d"]);
    const plain = await wholeLayout({ ...v, edges: v.edges.map(({ byHand: _h, points: _p, ...e }) => e) }, place, new Set(nodes), elk, measure);
    expect(r.hand!.crossings).toBe(Math.max(0, r.bar.crossings - plain.bar.crossings));
  });
  it("of a selection: a marked line outside of it stays, one that joins it goes along, and both keep the mark", async () => {
    const place = new Map([["a", box(0, 0)], ["b", box(300, 0)], ["c", box(0, 300)], ["d", box(300, 300)]]);
    const outside = pts(50, 350, 50, 400, 350, 400, 350, 350), joins = pts(300, 25, 200, 25, 200, 325, 100, 325);
    const v = vmOf([...place].map(([n, g]) => node(n, { geometry: g })), [edge("a", "b"), edge("c", "d", { byHand: true, points: outside }), edge("b", "c", { byHand: true, points: joins })]);
    const part = (await layoutSelection(v, ["a", "b"], place, elk, measure))!;
    expect(part.keptRoutes.sort()).toEqual(["b-c", "c-d"]);
    const stored = new Map(drawnSelectionEdges(v, place, part, measure).map((e) => [e.id, e.points]));
    expect(stored.get("c-d")).toEqual(outside);
    expect(sameShape(stored.get("b-c")!, joins)).toBe(true);
  });
  it("of a group: the marked lines go along", async () => {
    const place = new Map([["a", box(0, 0)], ["b", box(300, 0)], ["c", box(0, 300)], ["d", box(300, 300)]]), outside = pts(50, 350, 50, 400, 350, 400, 350, 350);
    const v = vmOf([...place].map(([n, g]) => node(n, { geometry: g })), [edge("a", "b"), edge("c", "d", { byHand: true, points: outside })]);
    const r = await placeGroups(undefined, { ...v, groups: [{ id: "g", members: ["a", "b"] }] } as unknown as ViewModel, place, elk, measure);
    expect(r.keptRoutes).toEqual(["c-d"]);
    expect(sameShape(r.edges.find((e) => e.id === "c-d")!.points, outside)).toBe(true);
  });
});

describe("drawing a marked route (#1073)", () => {
  const place = new Map([["a", box(0, 0)], ["b", box(300, -100)], ["c", box(300, 100)]]);
  const v = (hand: Pt[]) => vmOf([...place].map(([n, g]) => node(n, { geometry: g })), [edge("a", "b", { byHand: true, points: hand }), edge("a", "c", { points: pts(100, 25, 220, 25, 220, 125, 300, 125) })]);
  it("as it is stored; an automatic line that starts at its end moves off it", () => {
    const hand = pts(100, 25, 180, 25, 180, -75, 300, -75), r = buildSvg(v(hand), place, measure).routes;
    expect(r.get("a-b")).toEqual(hand);
    expect(Math.abs(r.get("a-c")![0]!.y - 25)).toBeGreaterThanOrEqual(8);
  });
  it("as an automatic line when it no longer joins its nodes", () => {
    const r = buildSvg(v(pts(900, 900, 950, 900)), place, measure).routes.get("a-b")!;
    expect(routeFits(r, place.get("a")!, place.get("b")!)).toBe(true);
  });
});
