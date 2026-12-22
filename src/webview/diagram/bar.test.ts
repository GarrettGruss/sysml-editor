import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { barLine } from "../../diagram/agent/diagram-tools.js";
import { barProblems } from "./bar.js";

const node = (id: string, extra: object = {}) => ({ id, shape: "box", label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, extra: object = {}) => ({ id, source, target, style: "association", resolved: true, ...extra });
const vmOf = (nodes: object[], edges: object[]): ViewModel => ({ kind: "general", nodes, edges } as unknown as ViewModel);
const box = (x: number, y: number, w = 100, h = 60) => ({ x, y, w, h });
const pts = (...p: [number, number][]) => p.map(([x, y]) => ({ x, y }));
const codes = (r: ReturnType<typeof barProblems>) => r.problems.map((p) => p.code);

const three = vmOf([node("a"), node("b"), node("c")], [edge("e1", "a", "b")]);
const abs3 = new Map([["a", box(0, 0)], ["b", box(300, 0)], ["c", box(150, 0)]]);

describe("the readability bar of a drawn diagram", () => {
  it("a clean diagram is ok", () => {
    const vm = vmOf([node("a"), node("b")], [edge("e1", "a", "b")]);
    const r = barProblems(vm, new Map([["a", box(0, 0)], ["b", box(300, 0)]]), new Map([["e1", pts([100, 30], [300, 30])]]), new Map());
    expect(r.meetsBar).toBe(true);
    expect(barLine(r)).toBe("ok");
  });
  it("line-through-node", () => {
    const r = barProblems(three, abs3, new Map([["e1", pts([100, 30], [300, 30])]]), new Map());
    expect(codes(r)).toContain("line-through-node");
    expect(r.problems.find((p) => p.code === "line-through-node")!.items[0]).toBe("a -> b through c");
  });
  it("node-overlap, but not a node inside its parent", () => {
    const vm = vmOf([node("a"), node("b"), node("k"), node("in", { parent: "k" })], []);
    const abs = new Map([["a", box(0, 0)], ["b", box(50, 20)], ["k", box(400, 0, 200, 200)], ["in", box(420, 40)]]);
    const r = barProblems(vm, abs, new Map(), new Map());
    expect(codes(r)).toEqual(["node-overlap"]);
    expect(r.problems[0]!.items).toEqual(["a / b"]);
  });
  it("crossings only above the limit, and the limit is adjustable", () => {
    const nodes = [node("a"), node("b"), node("c"), node("d")];
    const edges = [edge("h", "a", "b"), ...[0, 1, 2].map((i) => edge(`v${i}`, "c", "d"))];
    const routes = new Map([["h", pts([0, 50], [200, 50])], ...[0, 1, 2].map((i) => [`v${i}`, pts([20 + i * 40, 0], [20 + i * 40, 100])] as const)]);
    const abs = new Map([["a", box(-200, 0)], ["b", box(500, 0)], ["c", box(-200, 300)], ["d", box(500, 300)]]);
    const vm = vmOf(nodes, edges);
    expect(barProblems(vm, abs, routes, new Map()).meetsBar).toBe(true);
    const r = barProblems(vm, abs, routes, new Map(), { maxCrossings: 2 });
    expect(codes(r)).toEqual(["crossings"]);
    expect(r.crossings).toBe(3);
  });
  it("unresolved", () => {
    const vm = vmOf([node("a", { resolved: false, label: "Gone" })], []);
    const r = barProblems(vm, new Map([["a", box(0, 0)]]), new Map(), new Map());
    expect(r.problems[0]).toMatchObject({ code: "unresolved", items: ["Gone"] });
  });
  it("label-over-node and outside", () => {
    const vm = vmOf([node("a"), node("b"), node("c")], [edge("e1", "a", "b")]);
    const abs = new Map([["a", box(0, 0)], ["b", box(300, 0)], ["c", box(150, 100)]]);
    const r1 = barProblems(vm, abs, new Map([["e1", pts([100, 30], [300, 30])]]), new Map([["e1", box(160, 110, 40, 12)]]));
    expect(codes(r1)).toEqual(["label-over-node"]);
    const r2 = barProblems(vm, abs, new Map([["e1", pts([100, 30], [300, 30], [300, 600])]]), new Map());
    expect(codes(r2)).toContain("outside");
  });
  it("a sequence diagram has no through-node or label-over-node rule", () => {
    const r = barProblems(three, abs3, new Map([["e1", pts([100, 30], [300, 30])]]), new Map(), { sequence: true });
    expect(r.meetsBar).toBe(true);
  });
  it("one short line names what is wrong and where, at most three of a kind", () => {
    expect(barLine(barProblems(three, abs3, new Map([["e1", pts([100, 30], [300, 30])]]), new Map()))).toBe("line-through-node (1): a -> b through c");
    const many = vmOf([1, 2, 3, 4].map((i) => node(`n${i}`)), []);
    const r = barProblems(many, new Map([1, 2, 3, 4].map((i) => [`n${i}`, box(i * 10, 0)])), new Map(), new Map());
    expect(r.problems[0]).toMatchObject({ code: "node-overlap", count: 6 });
    expect(barLine(r)).toBe("node-overlap (6): n1 / n2, n1 / n3, n1 / n4, and 3 more");
  });
  it("a port is named with its owner, two nodes with one label by their ids, an unresolved line by its ends", () => {
    const vm = vmOf([node("a", { label: "Pump" }), node("b", { label: "Pump" }), node("p", { label: "out", attachedTo: "c" }), node("c", { label: "Tank" })], [edge("e1", "p", "a", { resolved: false })]);
    const r = barProblems(vm, new Map([["a", box(0, 0)], ["b", box(10, 0)], ["c", box(500, 0)], ["p", box(495, 20, 10, 10)]]), new Map(), new Map());
    expect(barLine(r)).toBe("unresolved (1): Tank.out -> Pump (a); node-overlap (1): Pump (a) / Pump (b)");
  });
});
