import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { overlappingStretches } from "../../../test/support/line-overlap.js";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import { wholeLayout } from "./auto-layout.js";
import { barProblems } from "./bar.js";
import { type Box, type Measure, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { overlapBetween, overlapsOf, readAsOne, separateOverlaps, type OverlapItem } from "./line-overlap.js";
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
  it("lines less than 4 px apart over more than 24 px are read as one", () => {
    const a = pts([0, 10], [100, 10]);
    expect(readAsOne(a, pts([40, 13.9], [300, 13.9]))).toBe(60);
    expect(readAsOne(a, pts([40, 14], [300, 14]))).toBe(0);
    expect(readAsOne(a, pts([75, 12], [300, 12]))).toBe(25);
    expect(readAsOne(a, pts([76, 12], [300, 12]))).toBe(0);
  });
  it("moves a stretch beside another line to 8 px from it, but takes no crossing for a distance of 4 px or more", () => {
    const a = box(0, 0), b = box(400, 200), c = box(0, 100), d = box(400, 300);
    const one = item(pts([100, 30], [200, 30], [200, 230], [400, 230]), a, b, { movable: false }), two = item(pts([100, 130], [197, 130], [197, 330], [400, 330]), c, d);
    separateOverlaps([one, two]);
    expect(two.pts).toEqual(pts([100, 130], [192, 130], [192, 330], [400, 330]));
    // 5 px off with lines that wall it in on the other side: it stays.
    const x = item(pts([100, 30], [200, 30], [200, 230], [400, 230]), a, b, { movable: false }), y = item(pts([100, 130], [195, 130], [195, 330], [400, 330]), c, d, { ok: (r) => r[1]!.x > 200 });
    separateOverlaps([x, y]);
    expect(y.pts[1]).toEqual({ x: 195, y: 130 });
  });
  it("lines from one vertex may share 24 px, and one that shares more turns off earlier or steps aside", () => {
    const from = box(0, 0, 40, 40), b = box(300, 100), c = box(120, 200);
    const straight = pts([40, 20], [350, 20], [350, 100]);
    expect(overlapBetween(pts([40, 20], [64, 20], [64, 230], [120, 230]), straight)).toBe(0);
    expect(overlapBetween(pts([40, 20], [65, 20], [65, 230], [120, 230]), straight)).toBe(25);
    // The same length elsewhere is an overlap.
    expect(overlapBetween(pts([90, 60], [90, 20], [110, 20], [110, 60]), straight)).toBe(20);
    const one = item(straight.map((p) => ({ ...p })), from, b, { lockStart: true }), two = item(pts([40, 20], [100, 20], [100, 230], [120, 230]), from, c, { lockStart: true });
    separateOverlaps([one, two]);
    expect(overlapsOf([one.pts, two.pts])).toEqual([]);
    expect([one.pts[0], two.pts[0]]).toEqual([{ x: 40, y: 20 }, { x: 40, y: 20 }]);
    // Neither can turn earlier (both end above): one steps aside after the shared stretch.
    const l = item(pts([40, 20], [350, 20], [350, 100]), from, b, { lockStart: true }), m = item(pts([40, 20], [170, 20], [170, 200]), from, c, { lockStart: true, lockEnd: true });
    separateOverlaps([l, m]);
    expect(overlapsOf([l.pts, m.pts])).toEqual([]);
    expect(m.pts[m.pts.length - 1]).toEqual({ x: 170, y: 200 });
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
    // A flow drawn on the line of its succession is one line (issue 248); two connections on the same points are not.
    const same = new Map([["e1", pts([100, 30], [400, 30])], ["e2", pts([100, 30], [400, 30])]]);
    expect(barProblems(vm([edge("e1", "a", "b", { style: "succession" }), edge("e2", "a", "b", { style: "flow" })]), abs, same, new Map()).problems.map((p) => p.code)).not.toContain("line-overlap");
    expect(barProblems(vm([edge("e1", "a", "b"), edge("e2", "a", "b")]), abs, same, new Map()).problems.map((p) => p.code)).toContain("line-overlap");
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
  });
  const four = { nodes: [node("a"), node("b"), node("c"), node("d")], boxes: new Map([["a", box(0, 0)], ["b", box(400, 0)], ["c", box(0, 200)], ["d", box(400, 200)]]) };
  // Both run along y=30 for 40 px: e1 leaves a there and e2 enters b there.
  const r1 = pts([100, 30], [220, 30], [220, 230], [400, 230]), r2 = pts([100, 230], [180, 230], [180, 30], [400, 30]);
  it("a stored route stays as it is stored: the file does not say which ones the user drew", async () => {
    const vm: ViewModel = { kind: "general", root: "R", nodes: four.nodes, edges: [edge("e1", "a", "d", { points: r1 }), edge("e2", "c", "b", { points: r2 })] };
    const { svg, over } = await overlaps(vm, { boxes: four.boxes, routes: new Map() });
    expect(svg.routes.get("e1")).toEqual(r1);
    expect(svg.routes.get("e2")).toEqual(r2);
    expect(over.length).toBe(1);
    // The automatic line gives way to the stored one, and to one being dragged.
    const auto = { ...vm, edges: [edge("e1", "a", "d", { points: r1 }), edge("e2", "c", "b")] };
    const one = await overlaps(auto, { boxes: four.boxes, routes: new Map([["e2", r2]]) });
    expect(one.svg.routes.get("e1")).toEqual(r1);
    expect(one.over).toEqual([]);
    const drag = buildSvg({ ...vm, edges: [edge("e1", "a", "d"), edge("e2", "c", "b")] }, four.boxes, measure, {}, { routes: new Map([["e2", r2]]), overrides: new Map([["e1", { points: r1 }]]) });
    expect(drag.routes.get("e1")).toEqual(r1);
    expect(named(drag.routes)).toEqual([]);
  });
  it("the routes a layout stores are drawn as they are stored", async () => {
    const nodes = ["a", "b", "c", "d", "e", "f"].map((id) => node(id));
    const pairs: [string, string][] = [["a", "d"], ["a", "e"], ["b", "d"], ["b", "f"], ["c", "e"], ["c", "d"], ["d", "a"], ["f", "a"]];
    const vm: ViewModel = { kind: "general", root: "R", nodes, edges: pairs.map(([x, y], i) => edge(`e${i}`, x, y)) };
    const l = await wholeLayout(vm, new Map(), new Set(), elk, measure);
    const box = new Map(l.boxes.map((b) => [b.id, b])), route = new Map(l.edges.map((e) => [e.id, e.points]));
    const saved: ViewModel = { ...vm, nodes: nodes.map((n) => { const { x, y, w, h } = box.get(n.id)!; return { ...n, geometry: { x, y, w, h } }; }), edges: vm.edges.map((e) => ({ ...e, points: route.get(e.id)! })) };
    const { svg, over } = await overlaps(saved);
    expect(over).toEqual([]);
    expect(Object.fromEntries(svg.routes)).toEqual(Object.fromEntries(route));
  });
});
