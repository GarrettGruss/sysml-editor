import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { describeBox, type Box, type Measure } from "./geometry.js";
import { routeThroughBox } from "./routing.js";
import { buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const node = (id: string, label: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label, resolved: true, ...extra });
const flow = (id: string, source: string, target: string, label: string): VmEdge => ({ id, source, target, style: "flow", label, derived: false, resolved: true });
const vmOf = (nodes: VmNode[], edges: VmEdge[]): ViewModel => ({ kind: "general", root: "R", nodes, edges });
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("parallel flows (#210)", () => {
  it("three flows between the same two nodes get distinct routes and labels that do not overlap", () => {
    const vm = vmOf([node("a", "A"), node("b", "B")], [flow("e1", "a", "b", "alpha data"), flow("e2", "a", "b", "beta data"), flow("e3", "b", "a", "gamma data")]);
    const rel = new Map<string, Box>([["a", { x: 0, y: 0, w: 120, h: 60 }], ["b", { x: 300, y: 0, w: 120, h: 60 }]]);
    const r = buildSvg(vm, rel, measure);
    const keys = new Set([...r.routes.values()].map((p) => JSON.stringify(p)));
    expect(keys.size).toBe(3);
    const labels = [...r.labels.values()];
    expect(labels).toHaveLength(3);
    for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) expect(hit(labels[i]!, labels[j]!)).toBe(false);
  });
});

describe("routes keep off unrelated boxes (#210)", () => {
  it("a flow between nodes in different containers avoids a sibling of its target", () => {
    const nodes = [
      node("P", "Pkg", { shape: "package" }),
      node("s1", "Sys1", { parent: "P" }), node("s2", "Sys2", { parent: "P" }),
      node("src", "Src", { parent: "s1" }), node("mid", "Mid", { parent: "s2" }), node("dst", "Dst", { parent: "s2" }),
    ];
    const rel = new Map<string, Box>([
      ["P", { x: 0, y: 0, w: 800, h: 400 }], ["s1", { x: 20, y: 40, w: 200, h: 200 }], ["s2", { x: 300, y: 40, w: 460, h: 340 }],
      ["src", { x: 20, y: 60, w: 160, h: 80 }], ["mid", { x: 30, y: 60, w: 160, h: 80 }], ["dst", { x: 280, y: 200, w: 160, h: 80 }],
    ]);
    const r = buildSvg(vmOf(nodes, [flow("e", "src", "dst", "")]), rel, measure);
    const route = r.routes.get("e")!;
    // absolute box of mid: s2 (300,40) + (30,60)
    const mid: Box = { x: 330, y: 100, w: 160, h: 80 };
    expect(routeThroughBox(route, mid)).toBe(false);
  });
});

describe("package frame (#210)", () => {
  it("the name is drawn inside the tab, left-aligned, not centred in the body", () => {
    const n = node("p", "Capabilities", { shape: "package" });
    const row = describeBox(n, measure).rows.find((x) => x.kind === "label")!;
    expect(row.tab).toBe(true);
    expect(row.y).toBeLessThanOrEqual(16);
    const svg = buildSvg(vmOf([n], []), new Map([["p", { x: 0, y: 0, w: 300, h: 120 }]]), measure).content;
    const tab = /<rect width="([\d.]+)" height="16"/.exec(svg)!;
    expect(Number(tab[1])).toBeGreaterThanOrEqual(measure("Capabilities", "bold"));
    const t = /<text x="([\d.]+)" y="([\d.]+)"[^>]*text-anchor="start"[^>]*>Capabilities</.exec(svg)!;
    expect(Number(t[2])).toBeLessThan(16);
    expect(Number(t[1])).toBeLessThan(10);
  });
});
