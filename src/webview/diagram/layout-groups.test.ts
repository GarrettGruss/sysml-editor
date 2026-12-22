import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import { absoluteBoxes, type Box, type Measure } from "./geometry.js";
import { routedTogether } from "./layout-lines.js";
import { layoutDiagram, type ElkLike, type LayoutResult } from "./layout.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, style: VmEdge["style"] = "connection"): VmEdge => ({ id, source, target, style, derived: false, resolved: true });
const diagram = (nodes: VmNode[], edges: VmEdge[], groups?: DiagramGroup[]): ViewModel => ({ kind: "general", root: "R", nodes, edges, ...(groups ? { groups } : {}) });
const ids = (n: number, p = "n", extra: Partial<VmNode> = {}) => Array.from({ length: n }, (_, i) => node(`${p}${i + 1}`, extra));

/** Boxes of nodes that are not nested in each other, absolute: do any two overlap? */
function overlaps(vm: ViewModel, r: LayoutResult): [string, string][] {
  const abs = absoluteBoxes(vm, r.boxes);
  const anc = (id: string) => { const out = new Set<string>(); for (let p = vm.nodes.find((n) => n.id === id)?.parent; p !== undefined; p = vm.nodes.find((n) => n.id === p)?.parent) out.add(p); return out; };
  const out: [string, string][] = [];
  const list = vm.nodes.filter((n) => n.attachedTo === undefined);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = abs.get(list[i]!.id)!, b = abs.get(list[j]!.id)!;
    if (anc(a === undefined ? "" : list[i]!.id).has(list[j]!.id) || anc(list[j]!.id).has(list[i]!.id)) continue;
    if (a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5) out.push([list[i]!.id, list[j]!.id]);
  }
  return out;
}
const hull = (r: LayoutResult, members: string[]): Box => {
  const bs = members.map((m) => r.boxes.get(m)!);
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
};
const inside = (a: Box, b: Box) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5;
const disjoint = (a: Box, b: Box) => a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5;

describe("a diagram without groups", () => {
  it("is laid out exactly as before (no group node, no report)", async () => {
    const vm = diagram(ids(5), [edge("e1", "n1", "n2"), edge("e2", "n2", "n3"), edge("e3", "n3", "n4")]);
    const a = await layoutDiagram(vm, elk, measure);
    expect(a.groups).toBeUndefined();
    expect([...a.boxes.keys()]).toEqual(["n1", "n2", "n3", "n4", "n5"]);
    // Groups that cannot be used leave the layout unchanged, too.
    const b = await layoutDiagram({ ...vm, groups: [{ id: "g", members: ["zz"] }] }, elk, measure);
    expect([...b.boxes]).toEqual([...a.boxes]);
  });
});

describe("groups as levels", () => {
  it("lays a group out as its own level and keeps its members together", async () => {
    const vm = diagram(ids(7), [edge("e1", "n1", "n2"), edge("e2", "n2", "n3"), edge("e3", "n4", "n5"), edge("e4", "n3", "n6"), edge("e5", "n5", "n7")], [{ id: "g1", members: ["n1", "n2", "n3"] }, { id: "g2", members: ["n4", "n5"] }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(overlaps(vm, r)).toEqual([]);
    expect([...r.boxes.keys()].sort()).toEqual(vm.nodes.map((n) => n.id).sort());
    expect(r.groups).toEqual({ lifted: [], ignored: [], fallbacks: [] });
    const g1 = hull(r, ["n1", "n2", "n3"]), g2 = hull(r, ["n4", "n5"]);
    expect(disjoint(g1, g2)).toBe(true);
    // No other node stands inside the hull of a group.
    for (const other of ["n4", "n5", "n6", "n7"]) expect(disjoint(g1, r.boxes.get(other)!)).toBe(true);
    // Boxes are relative to the real parent again: all are on the canvas.
    expect(r.placed.has("n1") && r.placed.has("n6")).toBe(true);
  });

  it("nested groups: each level has its own order, the inner group stays together", async () => {
    const vm = diagram(ids(6), [edge("e1", "n1", "n2"), edge("e2", "n2", "n3"), edge("e3", "n3", "n4"), edge("e4", "n4", "n5")], [{ id: "outer", members: ["n1", "n2", "inner"], layout: { algorithm: "columns" } }, { id: "inner", members: ["n3", "n4"], layout: { algorithm: "layered", direction: "down" } }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(overlaps(vm, r)).toEqual([]);
    const inner = hull(r, ["n3", "n4"]), outer = hull(r, ["n1", "n2", "n3", "n4"]);
    expect(inside(inner, outer)).toBe(true);
    // The inner group runs down: n4 below n3, in one column.
    const [a, b] = [r.boxes.get("n3")!, r.boxes.get("n4")!];
    expect(b.y).toBeGreaterThan(a.y + a.h - 1);
    expect(disjoint(outer, r.boxes.get("n5")!) || disjoint(outer, r.boxes.get("n6")!)).toBe(true);
  });

  it("mixed algorithms: a group in columns and a group as a tree, joined by a line", async () => {
    const nodes = ids(9);
    const edges = [edge("t1", "n2", "n1", "specialization"), edge("t2", "n3", "n1", "specialization"), edge("t3", "n4", "n2", "specialization"), edge("t4", "n9", "n2", "specialization"), edge("c1", "n5", "n6"), edge("c2", "n7", "n8"), edge("x1", "n4", "n5")];
    const vm = diagram(nodes, edges, [{ id: "tree", members: ["n1", "n2", "n3", "n4", "n9"], layout: { algorithm: "tree", direction: "down" } }, { id: "cols", members: ["n5", "n6", "n7", "n8"], layout: { algorithm: "columns" } }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(r.groups!.fallbacks).toEqual([]);
    expect(overlaps(vm, r)).toEqual([]);
    expect(disjoint(hull(r, ["n1", "n2", "n3", "n4"]), hull(r, ["n5", "n6", "n7", "n8"]))).toBe(true);
    // The tree: the general above the special ones, also when one of those has more lines than the root.
    expect(r.boxes.get("n2")!.y).toBeLessThan(r.boxes.get("n4")!.y);
    expect(r.boxes.get("n1")!.y).toBeLessThan(r.boxes.get("n2")!.y);
    // Columns: two sets, sources left of targets.
    expect(r.boxes.get("n5")!.x).toBeLessThan(r.boxes.get("n6")!.x);
    // The line between the groups has no ELK route: it is routed with the others once all nodes have a place (D214).
    expect(routedTogether(r.routes.get("x1"))).toBe(true);
  });

  it("lifts a deeper member to its ancestor in the group's container and says so (D212)", async () => {
    const nodes = [node("pkg", { shape: "package" }), node("a", { parent: "pkg" }), node("b", { parent: "pkg" }), node("deep", { parent: "b" }), node("c", { parent: "pkg" }), node("out")];
    const vm = diagram(nodes, [edge("e1", "a", "deep"), edge("e2", "c", "out")], [{ id: "g", members: ["a", "deep"], layout: { algorithm: "columns" } }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(r.groups!.lifted).toEqual([{ group: "g", member: "deep", as: "b" }]);
    expect(overlaps(vm, r)).toEqual([]);
    // a and b (standing for deep) are in the group; c is not between them.
    const g = hull(r, ["a", "b"]);
    expect(disjoint(g, r.boxes.get("c")!)).toBe(true);
    // The deep node is still inside its real parent.
    expect(r.boxes.has("deep")).toBe(true);
  });

  it("ignores a group that overlaps an earlier one and reports it", async () => {
    const vm = diagram(ids(4), [], [{ id: "g1", members: ["n1", "n2"] }, { id: "g2", members: ["n2", "n3"] }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(r.groups!.ignored).toEqual([{ group: "g2", code: "group-overlap" }]);
    expect(overlaps(vm, r)).toEqual([]);
  });

  it("a group that holds every child of its container sets that container's layout (D212 step 5)", async () => {
    const vm = diagram(ids(4), [edge("e1", "n1", "n2"), edge("e2", "n3", "n4")], [{ id: "all", members: ["n1", "n2", "n3", "n4"], layout: { algorithm: "columns" } }]);
    const r = await layoutDiagram(vm, elk, measure);
    // Four boxes in one or two columns: no group node, nothing else changed.
    expect(r.boxes.size).toBe(4);
    expect(overlaps(vm, r)).toEqual([]);
    expect(new Set([...r.boxes.values()].map((b) => b.x)).size).toBeLessThanOrEqual(2);
  });

  it("gives the same layout twice", async () => {
    const vm = diagram(ids(9), [edge("e1", "n1", "n2"), edge("e2", "n2", "n3"), edge("e3", "n4", "n5"), edge("e4", "n5", "n6"), edge("e5", "n3", "n7")], [{ id: "g1", members: ["n1", "n2", "n3"], layout: { algorithm: "stress" } }, { id: "g2", members: ["n4", "n5", "n6"], layout: { algorithm: "radial" } }]);
    const a = await layoutDiagram(vm, elk, measure), b = await layoutDiagram(vm, elk, measure);
    expect([...b.boxes]).toEqual([...a.boxes]);
    expect(a.groups).toEqual(b.groups);
  });

  it("keeps a node placed by hand where it is and lays the others of its group out beside it", async () => {
    const nodes = ids(4).map((n) => (n.id === "n1" ? { ...n, geometry: { x: 200, y: 100 } } : n));
    const vm = diagram(nodes, [edge("e1", "n1", "n2")], [{ id: "g", members: ["n1", "n2", "n3"] }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(r.boxes.get("n1")).toMatchObject({ x: 200, y: 100 });
    expect(overlaps(vm, r)).toEqual([]);
    expect(r.placed.has("n1")).toBe(false);
  });

  it("mirrors a group that runs left", async () => {
    const mk = (direction: "right" | "left") => diagram(ids(3), [edge("e1", "n1", "n2"), edge("e2", "n2", "n3")], [{ id: "g", members: ["n1", "n2", "n3"], layout: { algorithm: "columns", direction } }, ]);
    const vmL = { ...mk("left"), nodes: [...ids(3), node("o")] }, vmR = { ...mk("right"), nodes: [...ids(3), node("o")] };
    const l = await layoutDiagram(vmL, elk, measure), r = await layoutDiagram(vmR, elk, measure);
    expect(r.boxes.get("n1")!.x).toBeLessThan(r.boxes.get("n2")!.x);
    expect(l.boxes.get("n1")!.x).toBeGreaterThan(l.boxes.get("n2")!.x);
  });
});

/** A star (hub with 8 spokes), a cycle of 6, and two components: no algorithm leaves nodes overlapping (spec: choice of algorithm). */
const shapes: Record<string, { n: number; edges: [number, number][] }> = {
  star: { n: 9, edges: Array.from({ length: 8 }, (_, i) => [0, i + 1] as [number, number]) },
  cycle: { n: 6, edges: Array.from({ length: 6 }, (_, i) => [i, (i + 1) % 6] as [number, number]) },
  "two components": { n: 8, edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 6], [6, 7]] },
  "many lines into one": { n: 14, edges: Array.from({ length: 12 }, (_, i) => [i + 1, 0] as [number, number]) },
};
describe.each(["layered", "columns", "tree", "radial", "stress", "grid"] as const)("algorithm %s", (algorithm) => {
  it.each(Object.keys(shapes))("leaves no overlap on a %s", async (name) => {
    const s = shapes[name]!;
    const nodes = ids(s.n);
    const vm = diagram(nodes, s.edges.map(([a, b], i) => edge(`e${i}`, `n${a + 1}`, `n${b + 1}`)), [{ id: "g", members: nodes.map((n) => n.id).slice(0, s.n - 1), layout: { algorithm } }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(overlaps(vm, r), JSON.stringify(r.groups)).toEqual([]);
    expect(r.boxes.size).toBe(s.n);
    for (const b of r.boxes.values()) { expect(Number.isFinite(b.x) && Number.isFinite(b.y)).toBe(true); }
  });
});

it("an algorithm that fails falls back to layered and says so", async () => {
  const failing: ElkLike = { layout: (g) => (g.layoutOptions?.["elk.algorithm"] === "radial" ? Promise.reject(new Error("no tree")) : elk.layout(g)) };
  const vm = diagram(ids(4), [edge("e1", "n1", "n2"), edge("e2", "n2", "n3")], [{ id: "g", members: ["n1", "n2", "n3"], layout: { algorithm: "radial" } }]);
  const r = await layoutDiagram(vm, failing, measure);
  expect(r.groups!.fallbacks).toHaveLength(1);
  expect(r.groups!.fallbacks[0]).toMatchObject({ group: "g", algorithm: "radial" });
  expect(overlaps(vm, r)).toEqual([]);
});

describe("sequence", () => {
  it("members stand in the order the group lists them", async () => {
    const vm = diagram(ids(5), [], [{ id: "g", members: ["n4", "n2", "n3"], layout: { algorithm: "columns" } }]);
    const r = await layoutDiagram(vm, elk, measure);
    const ys = ["n4", "n2", "n3"].map((id) => r.boxes.get(id)!.y);
    expect(ys[0]).toBeLessThan(ys[1]!);
    expect(ys[1]).toBeLessThan(ys[2]!);
  });
  it("a group that holds every top-level node orders them too", async () => {
    const vm = diagram(ids(3), [], [{ id: "g", members: ["n3", "n1", "n2"], layout: { algorithm: "columns" } }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(r.boxes.get("n3")!.y).toBeLessThan(r.boxes.get("n1")!.y);
    expect(r.boxes.get("n1")!.y).toBeLessThan(r.boxes.get("n2")!.y);
  });
});

/** The maintainer's example (#775): group 1 in the given sequence, groups 1 to 3 in a hierarchy, group 2 sorted a third way, a group in a group. */
describe("the example of issue 775", () => {
  const names = ["e1", "e2", "e3", "e4", "t1", "t2", "t3", "t4", "t5", "s1", "s2", "s3", "p1", "p2", "p3"];
  const pairs = [["e1", "e2"], ["e2", "e3"], ["e3", "e4"], ["e1", "e3"], ["t1", "t2"], ["t1", "t3"], ["t2", "t4"], ["t2", "t5"], ["s1", "s2"], ["s1", "s3"], ["p1", "p2"], ["p2", "p3"], ["e2", "t1"], ["e4", "s1"], ["t4", "p1"], ["s3", "p3"]] as const;
  const groups = (first: string[]): DiagramGroup[] => [
    { id: "all", members: ["g1", "g2", "g3"], layout: { algorithm: "layered", direction: "down" } },
    { id: "g1", members: first, layout: { algorithm: "row" } },
    { id: "g2", members: ["t1", "t2", "t3", "t4", "t5"], layout: { algorithm: "tree", direction: "down" } },
    { id: "g3", members: ["s1", "s2", "s3", "g4"], layout: { algorithm: "columns", direction: "right" } },
    { id: "g4", members: ["p3", "p1", "p2"], layout: { algorithm: "column" } },
  ];
  it.each([[["e1", "e2", "e3", "e4"]], [["e3", "e1", "e4", "e2"]]])("group 1 as %s", async (first) => {
    const vm = diagram(names.map((n) => node(n)), pairs.map(([a, b], i) => edge(`l${i}`, a, b)), groups(first));
    const r = await layoutDiagram(vm, elk, measure);
    const at = (id: string) => r.boxes.get(id)!;
    expect(r.groups).toEqual({ lifted: [], ignored: [], fallbacks: [] });
    expect(overlaps(vm, r)).toEqual([]);
    // Left to right in the given order, on one line, whatever the lines between them say.
    expect([...first].sort((a, b) => at(a).x - at(b).x)).toEqual(first);
    // By their middles: a node with three lines on one side is higher (D220).
    expect(new Set(first.map((id) => at(id).y + at(id).h / 2)).size).toBe(1);
    // Groups 1, 2 and 3 are layers from top to bottom.
    const [g1, g2, g3] = [first, ["t1", "t2", "t3", "t4", "t5"], ["s1", "s2", "s3", "p1", "p2", "p3"]].map((m) => hull(r, m)) as [Box, Box, Box];
    expect(g1.y + g1.h).toBeLessThan(Math.min(g2.y, g3.y));
    expect(disjoint(g2, g3)).toBe(true);
    // Group 2 is a tree: t1 over t2 and t3, t2 over t4 and t5.
    expect(at("t1").y).toBeLessThan(at("t2").y);
    expect(at("t2").y).toBe(at("t3").y);
    expect(at("t2").y).toBeLessThan(at("t4").y);
    // The nested group is a column in its own order, apart from the rest of group 3.
    expect(["p3", "p1", "p2"].map((id) => at(id).y)).toEqual([...["p3", "p1", "p2"].map((id) => at(id).y)].sort((a, b) => a - b));
    const g4 = hull(r, ["p1", "p2", "p3"]);
    for (const s of ["s1", "s2", "s3"]) expect(disjoint(g4, at(s))).toBe(true);
  });
});

describe("the order inside a group (D210)", () => {
  // Two facing columns whose listed orders are opposite: every line crosses every other.
  const facing = (left: DiagramGroup["layout"], right: DiagramGroup["layout"]) => ({
    ...diagram([...ids(5, "a"), ...ids(5, "b")], Array.from({ length: 5 }, (_, i) => edge(`e${i}`, `a${i + 1}`, `b${5 - i}`)), [
      { id: "L", members: ["a1", "a2", "a3", "a4", "a5"], layout: left },
      { id: "R", members: ["b1", "b2", "b3", "b4", "b5"], layout: right },
    ]),
  });
  const down = (r: LayoutResult, p: string) => [1, 2, 3, 4, 5].map((i) => `${p}${i}`).sort((a, b) => r.boxes.get(a)!.y - r.boxes.get(b)!.y);
  it("given: the members stay as listed", async () => {
    const r = await layoutDiagram(facing({ algorithm: "column" }, { algorithm: "column" }), elk, measure);
    expect(down(r, "a")).toEqual(["a1", "a2", "a3", "a4", "a5"]);
    expect(down(r, "b")).toEqual(["b1", "b2", "b3", "b4", "b5"]);
  });
  it.each([["column", "auto"], ["columns", undefined]] as const)("auto (%s): the partners in the other group decide, no line crosses", async (algorithm, order) => {
    const auto = { algorithm, ...(order ? { order } : {}) };
    const r = await layoutDiagram(facing({ algorithm: "column" }, auto), elk, measure);
    expect(down(r, "a")).toEqual(["a1", "a2", "a3", "a4", "a5"]);
    expect(down(r, "b")).toEqual(["b5", "b4", "b3", "b2", "b1"]);
    const both = await layoutDiagram(facing(auto, auto), elk, measure);
    expect(down(both, "b").map((b) => 6 - Number(b[1]))).toEqual(down(both, "a").map((a) => Number(a[1])));
  });
  it("columns with the order given does not sort its two columns", async () => {
    const mk = (order?: "given") => diagram(ids(6), [edge("e1", "n1", "n6"), edge("e2", "n2", "n5"), edge("e3", "n3", "n4")], [{ id: "g", members: ids(6).map((n) => n.id), layout: { algorithm: "columns", ...(order ? { order } : {}) } }]);
    const y = async (vm: ViewModel) => { const r = await layoutDiagram(vm, elk, measure); return ["n4", "n5", "n6"].sort((a, b) => r.boxes.get(a)!.y - r.boxes.get(b)!.y); };
    expect(await y(mk("given"))).toEqual(["n4", "n5", "n6"]);
    expect(await y(mk())).toEqual(["n6", "n5", "n4"]);
  });
});

describe("a group's own direction in a diagram that runs left or up", () => {
  it.each(["left", "up", "right", "down"] as const)("diagram %s: a row runs right, a column down, a group that says left runs left", async (layoutDirection) => {
    const vm: ViewModel = { ...diagram(ids(9), [edge("e1", "n1", "n2"), edge("e2", "n4", "n5"), edge("e3", "n7", "n8"), edge("e4", "n8", "n9"), edge("x", "n3", "n4"), edge("y", "n6", "n7")], [
      { id: "r", members: ["n1", "n2", "n3"], layout: { algorithm: "row" } },
      { id: "c", members: ["n4", "n5", "n6"], layout: { algorithm: "column" } },
      { id: "l", members: ["n7", "n8", "n9"], layout: { algorithm: "layered", direction: "left" } },
    ]), layoutDirection };
    const r = await layoutDiagram(vm, elk, measure);
    const x = (id: string) => r.boxes.get(id)!.x, y = (id: string) => r.boxes.get(id)!.y;
    expect(x("n1") < x("n2") && x("n2") < x("n3")).toBe(true);
    expect(y("n4") < y("n5") && y("n5") < y("n6")).toBe(true);
    expect(x("n7") > x("n8") && x("n8") > x("n9")).toBe(true);
    // A route ELK gave still starts and ends at its nodes.
    for (const [id, pts] of r.routes) {
      const e = vm.edges.find((v) => v.id === id)!, on = (p: { x: number; y: number }, b: Box) => p.x >= b.x - 1 && p.x <= b.x + b.w + 1 && p.y >= b.y - 1 && p.y <= b.y + b.h + 1;
      expect(on(pts[0]!, r.boxes.get(e.source)!) && on(pts.at(-1)!, r.boxes.get(e.target)!), id).toBe(true);
    }
  });
});

describe("groups that do not fit the diagram", () => {
  it("a port stands for its node; members in two groups, cycles, a group in itself, empty groups and unknown members do no harm", async () => {
    const nodes = [...ids(6), node("p", { shape: "port", attachedTo: "n1" }), node("in", { parent: "n2" })];
    const vm = diagram(nodes, [edge("e1", "p", "n2"), edge("e2", "n3", "in")], [
      { id: "g1", members: ["p", "n2"], layout: { algorithm: "row" } },
      { id: "twice", members: ["n2", "n3"] },
      { id: "self", members: ["self", "n3"] },
      { id: "x", members: ["y"] }, { id: "y", members: ["x"] },
      { id: "empty", members: [] },
      { id: "gone", members: ["deleted"] },
      // Its only member stands for n2, which is in g1: nothing is left of it.
      { id: "lift", members: ["in", "n1"], layout: { algorithm: "column" } },
    ]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(overlaps(vm, r)).toEqual([]);
    expect(r.boxes.size).toBe(nodes.length);
    expect(r.groups!.lifted).toContainEqual({ group: "g1", member: "p", as: "n1" });
    expect(new Set(r.groups!.ignored.map((i) => i.code))).toEqual(new Set(["group-overlap", "group-cycle", "group-unknown-member"]));
    expect(r.boxes.get("n1")!.x).toBeLessThan(r.boxes.get("n2")!.x);
  });

  it("the free members of a group with a node placed by hand do not cover other nodes placed by hand", async () => {
    const at = (x: number, y: number) => ({ geometry: { x, y } });
    const vm = diagram([node("a", at(0, 0)), node("b"), node("c"), node("p", at(130, 0)), node("q", at(130, 90)), node("r")], [edge("e", "b", "c")], [{ id: "g", members: ["a", "b", "c"], layout: { algorithm: "layered" } }, { id: "h", members: ["q", "r"], layout: { algorithm: "row" } }]);
    const r = await layoutDiagram(vm, elk, measure);
    expect(overlaps(vm, r)).toEqual([]);
    for (const n of vm.nodes) if (n.geometry) expect(r.boxes.get(n.id)).toMatchObject({ x: n.geometry.x, y: n.geometry.y });
    const pts = r.routes.get("e");
    if (pts) expect(pts[0]!.x).toBeCloseTo(r.boxes.get("b")!.x + r.boxes.get("b")!.w, 0);
  });

  it("180 nodes in nested groups: no overlap, the same twice", async () => {
    const nodes = ids(180), edges = Array.from({ length: 220 }, (_, i) => edge(`e${i}`, `n${(i * 7) % 180 + 1}`, `n${(i * 13 + 5) % 180 + 1}`));
    const algorithms = ["columns", "layered", "column", "tree", "stress", "grid", "row", "radial"] as const;
    const groups: DiagramGroup[] = Array.from({ length: 12 }, (_, g) => ({ id: `g${g}`, members: nodes.slice(g * 15, g * 15 + 15).map((n) => n.id), layout: { algorithm: algorithms[g % 8]!, order: "auto" as const } }));
    groups.push({ id: "half", members: ["g0", "g1", "g2", "g3", "g4", "g5"] });
    const vm = diagram(nodes, edges, groups);
    const a = await layoutDiagram(vm, elk, measure), b = await layoutDiagram(vm, elk, measure);
    expect(overlaps(vm, a)).toEqual([]);
    expect([...b.boxes]).toEqual([...a.boxes]);
  });
});
