import { describe, expect, it } from "vitest";
import type { ViewModel, VmEdge } from "../../diagram/view-model.js";
import { applyFocusClasses, DIM_OPACITY, focusKept } from "./focus.js";

const e = (id: string, source: string, target: string): VmEdge => ({ id, source, target, style: "association", derived: false, resolved: true });
const n = (id: string, over: object = {}) => ({ id, shape: "usage" as const, label: id, resolved: true, ...over });
const vm: ViewModel = {
  kind: "general", root: "P", descriptions: true,
  nodes: [n("frame"), n("a", { parent: "frame" }), n("b", { parent: "frame" }), n("c", { parent: "frame" }), n("d", { parent: "frame" }), n("pin", { shape: "port", attachedTo: "a" })],
  edges: [e("ab", "a", "b"), e("cd", "c", "d"), e("pc", "pin", "c")],
};

describe("focus on the selected element (#884)", () => {
  it("nothing selected: nothing is dimmed", () => {
    expect(focusKept(vm, new Set())).toBeUndefined();
  });
  it("keeps the node, its lines, the other ends and the owners up to the frame", () => {
    const k = focusKept(vm, new Set(["b"]))!;
    expect([...k.nodes].sort()).toEqual(["a", "b", "frame"]);
    expect([...k.edges]).toEqual(["ab"]);
  });
  it("a selected line keeps its two ends; several selected items add up", () => {
    expect([...focusKept(vm, new Set(["cd"]))!.nodes].sort()).toEqual(["c", "d", "frame"]);
    expect([...focusKept(vm, new Set(["b", "d"]))!.edges].sort()).toEqual(["ab", "cd"]);
  });
  it("follows the pins of a node and the holder of a pin", () => {
    const k = focusKept(vm, new Set(["a"]))!;
    expect(k.nodes.has("pin")).toBe(true);
    expect(k.edges.has("pc")).toBe(true);
    expect(k.nodes.has("c")).toBe(true);
  });
  it("a selected node keeps what it holds, with the lines inside it; the lines that leave its parts are not its own", () => {
    const nested: ViewModel = { ...vm, nodes: [...vm.nodes, n("a1", { parent: "a" }), n("a2", { parent: "a" })], edges: [...vm.edges, e("in", "a1", "a2"), e("out", "a1", "d")] };
    const k = focusKept(nested, new Set(["a"]))!;
    expect(k.nodes.has("a1") && k.nodes.has("a2") && k.edges.has("in")).toBe(true);
    expect(k.edges.has("out") || k.nodes.has("d")).toBe(false);
    // A part inside it keeps its owners, not its neighbours in them.
    expect([...focusKept(nested, new Set(["a2"]))!.nodes].sort()).toEqual(["a", "a1", "a2", "frame"]);
  });
  it("a sequence keeps the lifeline with its messages, their other ends and the context box", () => {
    const seq: ViewModel = { kind: "sequence", root: "I", descriptions: true, context: { id: "ctx", keyword: "«part»", label: "ctx" }, nodes: [n("l1", { shape: "lifeline" }), n("l2", { shape: "lifeline" }), n("l3", { shape: "lifeline" })], edges: [e("m1", "l1", "l2"), e("m2", "l2", "l3")] };
    const k = focusKept(seq, new Set(["l1"]))!;
    expect([...k.nodes].sort()).toEqual(["l1", "l2"]);
    expect([...k.edges]).toEqual(["m1"]);
    expect(k.context).toBe(true);
  });
  it("the lane of a kept step stays", () => {
    const lanes: ViewModel = {
      kind: "actionFlow", root: "F", descriptions: true, swimlanes: true,
      nodes: [n("s1", { shape: "action", performer: { id: "p1", path: "p1" } }), n("s2", { shape: "action", performer: { id: "p2", path: "p2" } }), n("s3", { shape: "action", performer: { id: "p3", path: "p3" } })],
      edges: [e("f1", "s1", "s2"), e("f2", "s2", "s3")],
    };
    const k = focusKept(lanes, new Set(["s1"]))!;
    expect(k.lanes.size).toBe(2);
  });
  it("marks kept and dimmed elements, and clears the marks", () => {
    const mk = (attr: string, id: string) => { const cls = new Set<string>(); return { getAttribute: (a: string) => (a === attr ? id : null), classList: { toggle: (c: string, on: boolean) => { if (on) cls.add(c); else cls.delete(c); } }, cls }; };
    const els = { node: [mk("data-node", "a"), mk("data-node", "c")], edge: [mk("data-edge", "ab")] };
    const world = { querySelectorAll: (sel: string) => (sel === "g[data-node]" ? els.node : sel === "g[data-edge]" ? els.edge : []) };
    applyFocusClasses(world, focusKept(vm, new Set(["b"])));
    expect(els.node[0]!.cls.has("fc-keep")).toBe(true);
    expect(els.node[1]!.cls.has("fc-dim")).toBe(true);
    expect(els.edge[0]!.cls.has("fc-keep")).toBe(true);
    applyFocusClasses(world, undefined);
    expect(els.node[1]!.cls.size).toBe(0);
  });
  it("the dimmed text stays above 3:1 against the background in the light and the dark theme", () => {
    const lum = (c: number[]) => { const l = c.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0]! + 0.7152 * l[1]! + 0.0722 * l[2]!; };
    const ratio = (fg: number[], bg: number[]) => { const mix = fg.map((v, i) => DIM_OPACITY * v + (1 - DIM_OPACITY) * bg[i]!); const a = lum(mix), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    expect(ratio([0x1f, 0x23, 0x28], [255, 255, 255])).toBeGreaterThanOrEqual(3);
    expect(ratio([0xcc, 0xcc, 0xcc], [0x1e, 0x1e, 0x1e])).toBeGreaterThanOrEqual(3);
  });
});
