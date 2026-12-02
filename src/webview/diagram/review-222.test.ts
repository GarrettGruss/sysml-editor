import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { type Box, type Measure } from "./geometry.js";
import { buildSvg, fanRoute } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const n = (id: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const ed = (id: string, source: string, target: string, style: VmEdge["style"] = "flow"): VmEdge => ({ id, source, target, style, derived: false, resolved: true });
const orth = (p: { x: number; y: number }[]) => p.every((q, i) => i === 0 || Math.abs(q.x - p[i - 1]!.x) < 0.01 || Math.abs(q.y - p[i - 1]!.y) < 0.01);
const DOC = "Some documentation text for the container.";

describe("review fixes (#222)", () => {
  it("fanRoute keeps an L-shaped route orthogonal", () => {
    const a = { x: 0, y: 0, w: 100, h: 60 }, b = { x: 200, y: 100, w: 100, h: 60 };
    const L = [{ x: 100, y: 30 }, { x: 250, y: 30 }, { x: 250, y: 100 }];
    for (const k of [1, 2, 3]) expect(orth(fanRoute(L, k, a, b))).toBe(true);
  });

  it("keeps a user override that crosses a parent's header", () => {
    const vm: ViewModel = { kind: "general", root: "R", nodes: [n("C", { doc: DOC }), n("k", { parent: "C" }), n("X")], edges: [ed("e", "X", "k")] };
    const rel = new Map<string, Box>([["C", { x: 200, y: 0, w: 300, h: 220 }], ["k", { x: 50, y: 120, w: 100, h: 50 }], ["X", { x: 0, y: 10, w: 80, h: 40 }]]);
    const pts = [{ x: 80, y: 30 }, { x: 300, y: 30 }, { x: 300, y: 120 }];
    const r = buildSvg(vm, rel, measure, {}, { overrides: new Map([["e", { points: pts }]]) });
    expect(r.routes.get("e")).toEqual(pts);
  });

  it("routes an edge to a port on a container's top side", () => {
    const vm: ViewModel = { kind: "general", root: "R", nodes: [n("C", { doc: DOC }), n("k", { parent: "C" }), n("p", { shape: "port", attachedTo: "C" }), n("X")], edges: [ed("e", "p", "X")] };
    const rel = new Map<string, Box>([["C", { x: 100, y: 200, w: 300, h: 220 }], ["k", { x: 50, y: 120, w: 100, h: 50 }], ["p", { x: 132, y: -8, w: 16, h: 16 }], ["X", { x: 220, y: 20, w: 80, h: 40 }]]);
    const pts = buildSvg(vm, rel, measure).routes.get("e")!;
    expect(pts.length).toBeGreaterThanOrEqual(2);
    expect(orth(pts)).toBe(true);
    expect(pts[0]!.y).toBeLessThanOrEqual(208);
  });
});
