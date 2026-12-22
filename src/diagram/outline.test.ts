import { describe, expect, it } from "vitest";
import { buildOutline, outlineCounts } from "./outline.js";
import type { ViewModel, VmEdge, VmNode } from "./view-model.js";

const node = (id: string, label: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", keyword: "«part»", label, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, extra: Partial<VmEdge> = {}): VmEdge => ({ id, source, target, style: "connection", derived: false, resolved: true, ...extra });
const vm = (nodes: VmNode[], edges: VmEdge[] = []): ViewModel => ({ nodes, edges } as unknown as ViewModel);

describe("buildOutline", () => {
  it("is empty without a diagram or with an empty one", () => {
    expect(buildOutline(undefined)).toEqual([]);
    expect(buildOutline(vm([]))).toEqual([]);
  });

  it("nests nodes, lists lines under the node, and says the port", () => {
    const o = buildOutline(vm(
      [node("v", "vehicle"), node("e", "engine", { parent: "v" }), node("p1", "p1", { shape: "port", keyword: "«port»", attachedTo: "e" }), node("b", "brakes", { parent: "v" })],
      [edge("c", "p1", "b")],
    ));
    expect(o.map((i) => i.label)).toEqual(["part vehicle"]);
    const [engine, brakes] = o[0]!.children;
    expect(engine!.label).toBe("part engine");
    expect(engine!.children.map((c) => [c.kind, c.label])).toEqual([["line", "connection from p1 to brakes via port p1"], ["node", "port p1"]]);
    expect(brakes!.children.map((c) => c.label)).toEqual(["connection from p1 to brakes"]);
    expect(engine!.children[0]!.id).toBe("c");
  });

  it("gives each row a unique key and lists a line once per end", () => {
    const o = buildOutline(vm([node("a", "a"), node("b", "b")], [edge("f", "a", "b", { style: "flow", label: "callData" })]));
    expect(o[0]!.children[0]!.label).toBe("flow callData from a to b");
    const keys = o.flatMap((i) => [i.key, ...i.children.map((c) => c.key)]);
    expect(new Set(keys).size).toBe(keys.length);
    expect(outlineCounts(o)).toEqual({ nodes: 2, lines: 1 });
  });

  it("marks unresolved nodes and lines", () => {
    const o = buildOutline(vm([node("u", "gone", { shape: "unresolved", keyword: undefined, resolved: false })], [edge("x", "u", "missing", { resolved: false })]));
    expect(o[0]!.resolved).toBe(false);
    expect(o[0]!.label).toBe("missing element gone");
    expect(o[0]!.children[0]!.label).toContain("an element that is not shown");
    expect(o[0]!.children[0]!.resolved).toBe(false);
  });

  it("handles a self line and a node whose parent is missing", () => {
    const o = buildOutline(vm([node("a", "a", { parent: "zz" })], [edge("s", "a", "a")]));
    expect(o).toHaveLength(1);
    expect(o[0]!.children).toHaveLength(1);
  });

  it("handles 180 nodes quickly", () => {
    const nodes = Array.from({ length: 180 }, (_, i) => node(`n${i}`, `n${i}`, i ? { parent: `n${Math.floor((i - 1) / 4)}` } : {}));
    const edges = Array.from({ length: 180 }, (_, i) => edge(`e${i}`, `n${i}`, `n${(i * 7) % 180}`));
    const t = Date.now();
    const o = buildOutline(vm(nodes, edges));
    expect(Date.now() - t).toBeLessThan(500);
    expect(outlineCounts(o).nodes).toBe(180);
  });
});
