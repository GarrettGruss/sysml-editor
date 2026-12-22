import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { overlappingStretches } from "../../../test/support/line-overlap.js";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import { barProblems } from "./bar.js";
import { absoluteBoxes, type Box, type Measure, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { overlapBetween, overlapsOf, separateOverlaps, type OverlapItem } from "./line-overlap.js";
import { buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, extra: Partial<VmEdge> = {}): VmEdge => ({ id, source, target, style: "connection", derived: false, resolved: true, ...extra });
const pts = (...p: [number, number][]): Pt[] => p.map(([x, y]) => ({ x, y }));
const box = (x: number, y: number, w = 100, h = 60): Box => ({ x, y, w, h });
const named = (m: ReadonlyMap<string, readonly Pt[]>) => overlappingStretches(m).map((o) => `${o.a}/${o.b}:${o.len}`);

describe("stretches of different lines on one track (issue 1016)", () => {
  it("overlapBetween: a common stretch longer than a touch, on the same track within 1 px", () => {
    expect(overlapBetween(pts([0, 10], [100, 10]), pts([40, 10], [200, 10]))).toBe(60);
    expect(overlapBetween(pts([0, 10], [100, 10]), pts([40, 11], [200, 11]))).toBe(60);
    expect(overlapBetween(pts([0, 10], [100, 10]), pts([40, 14], [200, 14]))).toBe(0);
    expect(overlapBetween(pts([0, 10], [100, 10]), pts([99, 10], [200, 10]))).toBe(0);
    expect(overlapBetween(pts([0, 10], [100, 10]), pts([50, 0], [50, 100]))).toBe(0);
    expect(overlapBetween(pts([5, 0], [5, 90]), pts([5, 60], [5, 300]))).toBe(30);
  });
  it("overlapsOf names the pairs by index", () => {
    expect(overlapsOf([pts([0, 0], [50, 0]), pts([20, 0], [80, 0]), pts([0, 30], [50, 30])])).toEqual([{ a: 0, b: 1, len: 30 }]);
  });
  it("the oracle in test/support agrees", () => {
    const m = new Map([["a", pts([0, 0], [50, 0])], ["b", pts([20, 0], [80, 0])], ["c", pts([0, 30], [50, 30])]]);
    expect(named(m)).toEqual(["a/b:30"]);
  });

  const item = (p: Pt[], src: Box, tgt: Box, extra: Partial<OverlapItem> = {}): OverlapItem => ({ pts: p, src, tgt, movable: true, ok: () => true, ...extra });
  it("moves a middle stretch onto a free track, 8 px or more away", () => {
    const a = box(0, 0), b = box(400, 0), c = box(0, 200), d = box(400, 200);
    const one = item(pts([100, 30], [150, 30], [150, 230], [400, 230]), a, d), two = item(pts([100, 230], [200, 230], [200, 30], [400, 30]), c, b, { movable: false });
    // Both run along y=30 and y=230 over 50 px.
    const before = overlapsOf([one.pts, two.pts]);
    expect(before.length).toBe(1);
    separateOverlaps([one, two]);
    expect(overlapsOf([one.pts, two.pts])).toEqual([]);
    expect(two.pts).toEqual(pts([100, 230], [200, 230], [200, 30], [400, 30]));
  });
  it("an end that cannot move and a line that has no room stay as they are", () => {
    const a = box(0, 0), b = box(300, 0);
    const x = item(pts([100, 30], [300, 30]), a, b, { lockStart: true }), y = item(pts([100, 30], [300, 30]), a, b, { lockStart: true });
    separateOverlaps([x, y]);
    expect(x.pts).toEqual(pts([100, 30], [300, 30]));
    expect(overlapsOf([x.pts, y.pts]).length).toBe(1);
  });
  it("a route that would leave its node's side or run through a node is not taken", () => {
    const a = box(0, 0, 100, 20), b = box(300, 0, 100, 20);
    const x = item(pts([100, 10], [300, 10]), a, b), y = item(pts([100, 10], [300, 10]), a, b, { movable: false });
    separateOverlaps([x, y]);
    // The sides are 20 px high: no track 8 px off is on both sides, away from the corners.
    expect(x.pts).toEqual(pts([100, 10], [300, 10]));
    const free = item(pts([100, 30], [300, 30]), box(0, 0, 100, 60), box(300, 0, 100, 60), { ok: () => false });
    separateOverlaps([free, item(pts([100, 30], [300, 30]), a, b, { movable: false })]);
    expect(free.pts).toEqual(pts([100, 30], [300, 30]));
  });
});

describe("the bar names lines on one track", () => {
  const vm = (edges: VmEdge[]): ViewModel => ({ kind: "general", root: "R", nodes: ["a", "b", "c", "d"].map((id) => node(id)), edges });
  const abs = new Map([["a", box(0, 0)], ["b", box(400, 0)], ["c", box(0, 200)], ["d", box(400, 200)]]);
  it("line-overlap with the names of both lines, and ok once they are apart", () => {
    const edges = [edge("e1", "a", "b"), edge("e2", "c", "d")];
    const bad = barProblems(vm(edges), abs, new Map([["e1", pts([100, 30], [400, 30])], ["e2", pts([100, 30], [400, 30])]]), new Map());
    expect(bad.meetsBar).toBe(false);
    expect(bad.problems.find((p) => p.code === "line-overlap")!.items).toEqual(["a -> b x c -> d"]);
    const good = barProblems(vm(edges), abs, new Map([["e1", pts([100, 30], [400, 30])], ["e2", pts([100, 45], [400, 45])]]), new Map());
    expect(good.problems.map((p) => p.code)).not.toContain("line-overlap");
  });
  it("lines that only touch, and the branches of a tree of specialisations, are not reported", () => {
    const touch = barProblems(vm([edge("e1", "a", "b"), edge("e2", "c", "d")]), abs, new Map([["e1", pts([100, 30], [200, 30])], ["e2", pts([201, 30], [400, 30])]]), new Map());
    expect(touch.problems.map((p) => p.code)).not.toContain("line-overlap");
    const tree = barProblems(vm([edge("e1", "a", "b", { style: "specialization" }), edge("e2", "c", "b", { style: "specialization" })]), abs, new Map([["e1", pts([100, 30], [400, 30])], ["e2", pts([100, 30], [400, 30])]]), new Map());
    expect(tree.problems.map((p) => p.code)).not.toContain("line-overlap");
  });
});

describe("a drawing has no lines on top of each other", () => {
  /** The routes as drawn, and the pairs that overlap. */
  async function overlaps(vm: ViewModel, lay?: { boxes: ReadonlyMap<string, Box>; routes: ReadonlyMap<string, Pt[]> }) {
    const l = lay ?? await layoutDiagram(vm, elk, measure);
    const svg = buildSvg(vm, l.boxes, measure, {}, { routes: l.routes });
    return { svg, over: named(svg.routes) };
  }
  // The routes of the ELK layout of the first cause: both lines run on one height in the headers of their nodes.
  it("two kept routes that share a height are moved apart", async () => {
    const nodes = [node("n7"), node("n8"), node("n3"), node("n5")];
    const vm: ViewModel = { kind: "general", root: "R", nodes, edges: [edge("e4", "n8", "n3"), edge("e7", "n7", "n5")] };
    const boxes = new Map([["n7", box(0, 0, 200, 100)], ["n8", box(0, 200, 200, 100)], ["n3", box(500, 0, 200, 100)], ["n5", box(500, 140, 200, 100)]]);
    const routes = new Map([["e4", pts([200, 250], [260, 250], [260, 30], [500, 30])], ["e7", pts([200, 30], [400, 30], [400, 190], [500, 190])]]);
    expect(named(routes).length).toBe(1);
    const { svg, over } = await overlaps(vm, { boxes, routes });
    expect(over).toEqual([]);
    expect([...svg.routes.keys()].sort()).toEqual(["e4", "e7"]);
  });
  it("a hub and groups: the lines between groups do not lie on one another", async () => {
    const a = Array.from({ length: 6 }, (_, i) => node(`a${i + 1}`)), b = Array.from({ length: 6 }, (_, i) => node(`b${i + 1}`));
    const order = [3, 1, 5, 0, 4, 2];
    const groups: DiagramGroup[] = [{ id: "ga", members: a.map((n) => n.id) }, { id: "gb", members: b.map((n) => n.id) }];
    const vm: ViewModel = { kind: "general", root: "R", nodes: [...a, ...b], edges: a.map((n, i) => edge(`e${i}`, n.id, b[order[i]!]!.id)), groups };
    expect((await overlaps(vm)).over).toEqual([]);
  });
  it("a state machine in two groups", async () => {
    const s = ["start", "ready", "failed", "stopped", "starting"];
    const t: [string, string][] = [["start", "stopped"], ["stopped", "starting"], ["starting", "ready"], ["starting", "failed"], ["starting", "stopped"], ["ready", "failed"], ["ready", "stopped"], ["failed", "starting"], ["failed", "stopped"], ["ready", "starting"]];
    const nodes = [node("m", { shape: "definition", label: "Lifecycle" }), ...s.map((id) => node(id, { parent: "m", ...(id === "start" ? { shape: "start", label: "" } : {}) }))];
    const vm: ViewModel = { kind: "stateTransition", root: "R", nodes, edges: t.map(([x, y], i) => edge(`t${i}`, x, y, { style: "transition" })), groups: [{ id: "g1", members: s.slice(0, 2) }, { id: "g2", members: s.slice(2) }] };
    expect((await overlaps(vm)).over).toEqual([]);
  });
  it("one line routed again after its node was moved by hand", async () => {
    const nodes = [node("a"), node("b"), node("c"), node("d")];
    const vm: ViewModel = { kind: "general", root: "R", nodes, edges: [edge("e1", "a", "b"), edge("e2", "c", "d"), edge("e3", "a", "d")] };
    const lay = await layoutDiagram(vm, elk, measure);
    const boxes = new Map(lay.boxes);
    const d = boxes.get("d")!;
    boxes.set("d", { ...d, x: d.x + 170, y: d.y - 60 });
    const routes = new Map([...lay.routes].filter(([id]) => id !== "e3"));
    const { svg, over } = await overlaps(vm, { boxes, routes });
    expect(over).toEqual([]);
    expect(svg.routes.has("e3")).toBe(true);
    void absoluteBoxes;
  });
});
