import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { boundsOf, type Box, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { routeThroughBox, spreadEnds } from "./routing.js";
import { buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const node = (id: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, style: VmEdge["style"], label?: string): VmEdge => ({ id, source, target, style, ...(label ? { label } : {}), derived: false, resolved: true });
const vmOf = (nodes: VmNode[], edges: VmEdge[], kind: ViewModel["kind"] = "general"): ViewModel => ({ kind, root: "R", nodes, edges });
const sample = (pts: { x: number; y: number }[]) => pts.flatMap((p, i) => (i === 0 ? [p] : Array.from({ length: 21 }, (_, k) => ({ x: pts[i - 1]!.x + ((p.x - pts[i - 1]!.x) * k) / 20, y: pts[i - 1]!.y + ((p.y - pts[i - 1]!.y) * k) / 20 }))));
const dist = (b: Box, route: { x: number; y: number }[]) => Math.min(...sample(route).map((p) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h))));

describe("#215", () => {
  const rel = new Map<string, Box>([["a", { x: 20, y: 40, w: 120, h: 60 }], ["b", { x: 300, y: 40, w: 120, h: 60 }]]);
  const vm = vmOf([node("a"), node("b")], [edge("e1", "a", "b", "connection"), edge("e2", "a", "b", "flow", "data")]);

  it("a connect and a flow on the same pair get distinct, separated routes", () => {
    const r = buildSvg(vm, rel, measure, {}, { routes: new Map([["e1", [{ x: 140, y: 70 }, { x: 300, y: 70 }]]]) });
    const y1 = r.routes.get("e1")![0]!.y, y2 = r.routes.get("e2")![0]!.y;
    expect(Math.abs(y1 - y2)).toBeGreaterThanOrEqual(10);
  });

  it("a label stays near its own edge", () => {
    const r = buildSvg(vm, rel, measure, {}, { routes: new Map([["e1", [{ x: 140, y: 70 }, { x: 300, y: 70 }]]]) });
    expect(dist(r.labels.get("e2")!, r.routes.get("e2")!)).toBeLessThanOrEqual(20);
  });

  it("composition source anchors on one side are spread", () => {
    const box: Box = { x: 0, y: 0, w: 100, h: 60 };
    const mk = (x: number) => ({ pts: [{ x: 50, y: 60 }, { x: 50, y: 100 }, { x, y: 100 }, { x, y: 140 }], src: box, tgt: { x: x - 20, y: 140, w: 40, h: 40 } });
    const items = [mk(10), mk(50), mk(90)];
    spreadEnds(items);
    const xs = items.map((i) => i.pts[0]!.x);
    expect(new Set(xs.map(Math.round)).size).toBe(3);
    for (const i of items) expect(i.pts.every((p, k) => k === 0 || p.x === i.pts[k - 1]!.x || p.y === i.pts[k - 1]!.y)).toBe(true);
  });

  it("a long chain is laid out with an aspect ratio of at most 3:1", async () => {
    const ids = Array.from({ length: 9 }, (_, i) => `n${i}`);
    const v = vmOf(ids.map((i) => node(i)), ids.slice(1).map((t, i) => edge(`c${i}`, ids[i]!, t, "flow")));
    const res = await layoutDiagram(v, new ELK() as unknown as ElkLike, measure);
    const b = boundsOf(res.boxes.values(), 0);
    expect(Math.max(b.w / b.h, b.h / b.w)).toBeLessThanOrEqual(3);
  });

  it("an edge does not cross the header of its own end node", () => {
    const rb = new Map<string, Box>([["a", { x: 20, y: 40, w: 120, h: 60 }], ["b", { x: 300, y: 40, w: 120, h: 60 }]]);
    const bad = [{ x: 140, y: 50 }, { x: 160, y: 50 }, { x: 160, y: 70 }, { x: 20, y: 70 }, { x: 20, y: 60 }];
    const r = buildSvg(vmOf([node("a"), node("b")], [edge("e", "b", "a", "flow")]), rb, measure, {}, { routes: new Map([["e", bad]]) });
    expect(routeThroughBox(r.routes.get("e")!, rb.get("a")!)).toBe(false);
  });
});
