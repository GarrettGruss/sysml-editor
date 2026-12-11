/** D145, D146 (#465, #470, #471): lines end on snap points of a decide node and of ellipses, on auto layout and after a drag. */
import { describe, expect, it } from "vitest";
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { onOutline, onSnap } from "./snap.js";
import { buildSvg } from "./svg.js";

const n = (id: string, shape: VmNode["shape"], label = id): VmNode => ({ id, shape, label, resolved: true });
const ed = (id: string, source: string, target: string, label?: string): VmEdge => ({ id, source, target, style: "succession", derived: false, resolved: true, ...(label ? { label } : {}) } as VmEdge);
const center = (b: Box): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

describe("decide node branches (#471)", () => {
  const vm: ViewModel = {
    kind: "actionFlow", root: "R",
    nodes: [n("in", "action"), n("d", "decision"), n("hi", "action"), n("lo", "action")],
    edges: [ed("e0", "in", "d"), ed("e1", "d", "hi", "[urgent == false]"), ed("e2", "d", "lo", "[urgent]")],
  } as ViewModel;
  const rel = (dy = 0) => new Map<string, Box>([["in", { x: 0, y: 140, w: 120, h: 50 }], ["d", { x: 200, y: 145 + dy, w: 40, h: 40 }], ["hi", { x: 360, y: 40, w: 120, h: 50 }], ["lo", { x: 360, y: 240, w: 120, h: 50 }]]);

  it("starts the two branches on opposite vertices, the incoming line on a remaining one", () => {
    const r = buildSvg(vm, rel(), measure);
    const d = absoluteBoxes(vm, rel()).get("d")!;
    const a = r.routes.get("e1")![0]!, b = r.routes.get("e2")![0]!, i = r.routes.get("e0")!.at(-1)!;
    expect(onSnap("decision", d, a, 0.5)).toBe(true);
    expect(onSnap("decision", d, b, 0.5)).toBe(true);
    expect(onSnap("decision", d, i, 0.5)).toBe(true);
    expect(a).toEqual({ x: 220, y: 145 });
    expect(b).toEqual({ x: 220, y: 185 });
    expect(i).toEqual({ x: 200, y: 165 });
  });

  it("every end lies on the diamond outline after the node is dragged", () => {
    for (const dy of [-60, 35, 90, 160]) {
      const r = buildSvg(vm, rel(dy), measure);
      const d = absoluteBoxes(vm, rel(dy)).get("d")!;
      const ends = [r.routes.get("e0")!.at(-1)!, r.routes.get("e1")![0]!, r.routes.get("e2")![0]!];
      for (const p of ends) { expect(onOutline("decision", d, p, 0.6)).toBe(true); expect(onSnap("decision", d, p, 0.6)).toBe(true); }
      expect(new Set(ends.map((p) => `${p.x},${p.y}`)).size).toBe(3);
    }
  });

  it("puts a guard label next to its own vertex", () => {
    const r = buildSvg(vm, rel(), measure);
    const l = r.labels.get("e1")!, start = r.routes.get("e1")![0]!;
    expect(Math.hypot(center(l).x - start.x, center(l).y - start.y)).toBeLessThan(90);
  });
});

describe("ellipse anchors (#465)", () => {
  it("a line between side-by-side use cases is horizontal at the centre line", () => {
    const vm = { kind: "general", root: "R", nodes: [n("a", "usecase"), n("b", "usecase")], edges: [ed("e", "a", "b", "include")] } as ViewModel;
    const rel = new Map<string, Box>([["a", { x: 0, y: 100, w: 140, h: 80 }], ["b", { x: 300, y: 100, w: 140, h: 80 }]]);
    const pts = buildSvg(vm, rel, measure).routes.get("e")!;
    expect(pts).toEqual([{ x: 140, y: 140 }, { x: 300, y: 140 }]);
  });

  it("an ellipse end is never off its quadrant points", () => {
    const vm = { kind: "general", root: "R", nodes: [n("a", "usecase"), n("b", "usecase"), n("c", "usecase")], edges: [ed("e", "a", "b"), ed("f", "a", "c")] } as ViewModel;
    const rel = new Map<string, Box>([["a", { x: 0, y: 100, w: 140, h: 80 }], ["b", { x: 300, y: 30, w: 140, h: 90 }], ["c", { x: 300, y: 200, w: 140, h: 80 }]]);
    const r = buildSvg(vm, rel, measure);
    const abs = absoluteBoxes(vm, rel);
    for (const [id, e] of [["e", "b"], ["f", "c"]] as const) {
      const pts = r.routes.get(id)!;
      expect(onSnap("usecase", abs.get("a")!, pts[0]!, 0.6)).toBe(true);
      expect(onSnap("usecase", abs.get(e)!, pts.at(-1)!, 0.6)).toBe(true);
    }
  });
});

describe("three or more branches (D145)", () => {
  const mk = (merge: boolean) => {
    const others = [0, 1, 2].map((i) => `x${i}`);
    return {
      kind: "actionFlow", root: "R",
      nodes: [n("d", "decision"), n("one", "action"), ...others.map((id) => n(id, "action"))],
      edges: merge ? [ed("e0", "d", "one"), ...others.map((id, i) => ed(`i${i}`, id, "d"))] : [ed("e0", "one", "d"), ...others.map((id, i) => ed(`o${i}`, "d", id))],
    } as ViewModel;
  };
  const rel = new Map<string, Box>([["d", { x: 300, y: 200, w: 40, h: 40 }], ["one", { x: 0, y: 200, w: 120, h: 50 }], ["x0", { x: 480, y: 40, w: 120, h: 50 }], ["x1", { x: 480, y: 200, w: 120, h: 50 }], ["x2", { x: 480, y: 360, w: 120, h: 50 }]]);
  it.each([false, true])("every end of a decide (merge: %s) node has its own vertex", (merge) => {
    const vm = mk(merge), r = buildSvg(vm, rel, measure), d = rel.get("d")!;
    const ends = vm.edges.map((e) => (e.source === "d" ? r.routes.get(e.id)![0]! : r.routes.get(e.id)!.at(-1)!));
    for (const p of ends) expect(onSnap("decision", d, p, 0.6)).toBe(true);
    expect(new Set(ends.map((p) => `${p.x},${p.y}`)).size).toBe(4);
  });
});

describe("stored routes off a snap point are kept (D145)", () => {
  it("a hand route ending off the quadrant point of an ellipse and a diamond survives, with its end on a snap point", () => {
    const vm = { kind: "general", root: "R", nodes: [n("a", "usecase"), n("b", "decision")], edges: [{ ...ed("e", "a", "b"), points: [{ x: 140, y: 120 }, { x: 220, y: 120 }, { x: 220, y: 40 }, { x: 300, y: 40 }] }] } as ViewModel;
    const rel = new Map<string, Box>([["a", { x: 0, y: 100, w: 140, h: 80 }], ["b", { x: 280, y: 20, w: 40, h: 40 }]]);
    const pts = buildSvg(vm, rel, measure).routes.get("e")!;
    expect(onSnap("usecase", rel.get("a")!, pts[0]!, 0.6)).toBe(true);
    expect(onSnap("decision", rel.get("b")!, pts.at(-1)!, 0.6)).toBe(true);
    expect(pts.some((p) => p.x === 220)).toBe(true);
  });
});

describe("a snapped rectangle end stays off the header", () => {
  it("is drawn at its stored point on side R, not moved into the header", () => {
    const comp = [{ title: "attributes", lines: ["a : A", "b : B", "c : C"] }];
    const vm = { kind: "general", root: "R", nodes: [{ ...n("p", "usage"), compartments: comp }, n("q", "usage")], edges: [{ ...ed("e", "p", "q"), snap: { src: { side: "R", index: 0 } }, points: [{ x: 200, y: 100 }, { x: 300, y: 100 }] }] } as unknown as ViewModel;
    const rel = new Map<string, Box>([["p", { x: 0, y: 0, w: 200, h: 200 }], ["q", { x: 300, y: 60, w: 100, h: 80 }]]);
    const pts = buildSvg(vm, rel, measure).routes.get("e")!;
    expect(pts[0]).toEqual({ x: 200, y: 100 });
  });
});
