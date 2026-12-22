import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { absoluteBoxes, clipToBox, countOutsideParent, countOverCompartments, countOverlaps, describeBox, headPoints, wrapText, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { checkEdges } from "./metrics.js";
import { LIGHT_PALETTE, buildSvg, wrapStandalone } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/workspace-basic/", import.meta.url);

async function vmOf(file: string) {
  const ix = await modelOf({ ["file:///ws/ports.sysml"]: readFileSync(new URL("ports.sysml", dir), "utf8") });
  const r = parseDiagram(readFileSync(new URL(file, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  return buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
}

describe("geometry", () => {
  it("wraps text to a width and splits over-long words", () => {
    const lines = wrapText("the quick brown fox jumps over the lazy dog", 100, measure);
    expect(lines.every((l) => measure(l, "normal") <= 100)).toBe(true);
    expect(lines.join(" ")).toBe("the quick brown fox jumps over the lazy dog");
    const long = wrapText("x".repeat(80), 100, measure);
    expect(long.every((l) => measure(l, "normal") <= 100)).toBe(true);
    expect(long.join("")).toBe("x".repeat(80));
  });
  it("sizes a box to hold its widest line", async () => {
    const vm = await vmOf("ports-general.sysmld");
    const n = vm.nodes.find((x) => x.id === "n4")!;
    const c = describeBox(n, measure);
    for (const r of c.rows) expect(measure(r.text, r.style)).toBeLessThanOrEqual(c.w);
    expect(c.h).toBeGreaterThan(c.rows.at(-1)!.y);
  });
  it("clips a line to the box border and builds arrow heads", () => {
    expect(clipToBox({ x: 0, y: 0, w: 100, h: 50 }, { x: 300, y: 25 })).toEqual({ x: 100, y: 25 });
    const [tip, a, b] = headPoints({ x: 0, y: 0 }, { x: 10, y: 0 }, 4, 2);
    expect(tip).toEqual({ x: 0, y: 0 });
    expect(a).toEqual({ x: 4, y: 2 });
    expect(b).toEqual({ x: 4, y: -2 });
  });
});

describe("layout", () => {
  it("keeps stored positions exactly and places nothing for a fully positioned diagram", async () => {
    const vm = await vmOf("ports-general.sysmld");
    const l = await layoutDiagram(vm, elk, measure);
    expect(l.placed.size).toBe(0);
    expect(l.boxes.get("n2")).toMatchObject({ x: 40, y: 260 });
    expect(l.boxes.get("n4")).toMatchObject({ x: 40, y: 40 });
    expect(countOverlaps(vm, absoluteBoxes(vm, l.boxes))).toBe(0);
  });
  it("positions a coordinate-free diagram without overlaps", async () => {
    const vm = await vmOf("ports-general-auto.sysmld");
    const l = await layoutDiagram(vm, elk, measure);
    expect(l.placed.size).toBe(vm.nodes.length);
    expect(countOverlaps(vm, absoluteBoxes(vm, l.boxes))).toBe(0);
  });
  it("places only the nodes that lack positions, beside the stored ones", async () => {
    const vm = await vmOf("ports-general-auto.sysmld");
    vm.nodes[0]!.geometry = { x: 100, y: 100 };
    const l = await layoutDiagram(vm, elk, measure);
    expect(l.placed.has(vm.nodes[0]!.id)).toBe(false);
    expect(l.boxes.get(vm.nodes[0]!.id)).toMatchObject({ x: 100, y: 100 });
    expect(countOverlaps(vm, absoluteBoxes(vm, l.boxes))).toBe(0);
  });
  it("left and up keep nested nodes in their container below its compartments, ports on borders, and stored positions where they are", async () => {
    for (const d of ["left", "up"] as const) {
      const vm = { ...(await vmOf("drivetrain-interconnection.sysmld")), layoutDirection: d };
      const fwd = await layoutDiagram({ ...vm, layoutDirection: d === "left" ? "right" : "down" }, elk, measure);
      const l = await layoutDiagram(vm, elk, measure);
      const abs = absoluteBoxes(vm, l.boxes);
      expect(countOutsideParent(vm, abs), d).toBe(0);
      expect(countOverCompartments(vm, abs, measure), d).toBe(0);
      expect(countOverlaps(vm, abs), d).toBe(0);
      for (const n of vm.nodes.filter((x) => x.attachedTo !== undefined)) {
        const b = abs.get(n.id)!, o = abs.get(n.attachedTo!)!, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        expect((Math.abs(cx - o.x) <= 2 || Math.abs(cx - (o.x + o.w)) <= 2) && cy >= o.y && cy <= o.y + o.h, `${d} ${n.id}`).toBe(true);
        // left: a port flips to the other side of its owner
        if (d === "left") { const f = fwd.boxes.get(n.id)!, m = l.boxes.get(n.id)!; expect(m.x + m.w / 2, n.id).toBe(fwd.boxes.get(n.attachedTo!)!.w - (f.x + f.w / 2)); }
      }
      for (const b of abs.values()) { expect(b.x, d).toBeGreaterThanOrEqual(0); expect(b.y, d).toBeGreaterThanOrEqual(0); }
    }
    const stored = { ...(await vmOf("ports-general-auto.sysmld")), layoutDirection: "left" as const };
    stored.nodes[0]!.geometry = { x: 100, y: 100 };
    const l = await layoutDiagram(stored, elk, measure);
    expect(l.boxes.get(stored.nodes[0]!.id)).toMatchObject({ x: 100, y: 100 });
    expect(countOverlaps(stored, absoluteBoxes(stored, l.boxes))).toBe(0);
  });
  it("nests children inside their container and puts ports on borders", async () => {
    const vm = await vmOf("drivetrain-interconnection.sysmld");
    const l = await layoutDiagram(vm, elk, measure);
    const abs = absoluteBoxes(vm, l.boxes);
    for (const n of vm.nodes.filter((x) => x.parent !== undefined)) {
      const c = abs.get(n.id)!;
      const p = abs.get(n.parent!)!;
      expect(c.x).toBeGreaterThanOrEqual(p.x);
      expect(c.y).toBeGreaterThanOrEqual(p.y);
      expect(c.x + c.w).toBeLessThanOrEqual(p.x + p.w);
      expect(c.y + c.h).toBeLessThanOrEqual(p.y + p.h);
    }
    for (const n of vm.nodes.filter((x) => x.attachedTo !== undefined)) {
      const b = abs.get(n.id)!;
      const o = abs.get(n.attachedTo!)!;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const onVertical = (Math.abs(cx - o.x) <= 2 || Math.abs(cx - (o.x + o.w)) <= 2) && cy >= o.y && cy <= o.y + o.h;
      expect(onVertical, n.id).toBe(true);
    }
    expect(countOverlaps(vm, abs)).toBe(0);
  });
  it("draws every node and edge into an SVG", async () => {
    const vm = await vmOf("drivetrain-interconnection.sysmld");
    const l = await layoutDiagram(vm, elk, measure);
    const { svg } = wrapStandalone(buildSvg(vm, l.boxes, measure, { palette: LIGHT_PALETTE }), { palette: LIGHT_PALETTE });
    for (const n of vm.nodes) expect(svg).toContain(`data-node="${n.id}"`);
    for (const e of vm.edges) expect(svg).toContain(`data-edge="${e.id}"`);
    expect(svg).toContain("«part»");
    expect(svg).not.toContain("class=");
    expect(svg).not.toContain(" style=");
  });
});

describe("edges between positioned nodes", () => {
  it("no edge runs on top of another in the stored-position General View (#187)", async () => {
    const vm = await vmOf("ports-general.sysmld");
    const l = await layoutDiagram(vm, elk, measure);
    const r = buildSvg(vm, l.boxes, measure, { palette: LIGHT_PALETTE });
    const routes = Object.fromEntries([...r.routes].map(([k, v]) => [k, v.map((p) => `${p.x},${p.y}`).join(" ")]));
    const checks = checkEdges(vm, absoluteBoxes(vm, l.boxes), r.routes, r.labels);
    expect({ overlaps: checks.edgeOverlaps, routes }).toEqual({ overlaps: 0, routes });
  });
});

describe("containers enclose their children", () => {
  it("a stored child at negative coordinates is drawn inside its parent", async () => {
    const vm = await vmOf("drivetrain-interconnection.sysmld");
    const moved = { ...vm, nodes: vm.nodes.map((n) => (n.id === "n2" ? { ...n, geometry: { x: -50, y: -30 } } : n)) };
    const l = await layoutDiagram(moved, elk, measure);
    expect(countOutsideParent(moved, absoluteBoxes(moved, l.boxes))).toBe(0);
    const l0 = await layoutDiagram(vm, elk, measure);
    expect(countOutsideParent(vm, absoluteBoxes(vm, l0.boxes))).toBe(0);
  });
});

describe("children of a definition in a General View", () => {
  const MODEL = `package P {
  part def Vehicle {
    port drive;
    attribute mass;
    part wheel;
    part spare;
  }
}`;
  const build = async (nodes: unknown[]) => {
    const ix = await modelOf({ ["file:///ws/p.sysml"]: MODEL });
    const r = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["p.sysml"], nodes, edges: [] }));
    if (!r.ok) throw new Error("diagram does not parse");
    return buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
  };

  it("are laid out below the compartments; the container grows to fit; a stored position inside the compartment area moves down", async () => {
    // `spare` was dropped at (20, 10): on top of the header and the compartment text.
    const vm = await build([{ id: "n1", ref: "P::Vehicle", x: 0, y: 0 }, { id: "n2", ref: "P::Vehicle::spare", parent: "n1", x: 20, y: 10 }]);
    const l = await layoutDiagram(vm, elk, measure);
    const abs = absoluteBoxes(vm, l.boxes);
    const parent = vm.nodes.find((n) => n.id === "n1")!;
    expect((parent.compartments ?? []).length).toBeGreaterThan(0);
    const body = describeBox(parent, measure);
    expect(body.bodyTop).toBeGreaterThan(body.headerH);
    const child = abs.get("n2")!;
    expect(child.y).toBeGreaterThanOrEqual(abs.get("n1")!.y + body.bodyTop);
    expect(countOverCompartments(vm, abs, measure)).toBe(0);
    expect(countOutsideParent(vm, abs)).toBe(0);
    // the container is at least as tall as the compartments plus the child
    expect(abs.get("n1")!.h).toBeGreaterThanOrEqual(child.y + child.h - abs.get("n1")!.y);
  });

  it("an automatically placed child also starts below the compartments", async () => {
    const vm = await build([{ id: "n1", ref: "P::Vehicle" }, { id: "n2", ref: "P::Vehicle::spare", parent: "n1" }]);
    const l = await layoutDiagram(vm, elk, measure);
    expect(countOverCompartments(vm, absoluteBoxes(vm, l.boxes), measure)).toBe(0);
  });

  it("the metric counts a child drawn over the compartments", async () => {
    const vm = await build([{ id: "n1", ref: "P::Vehicle" }, { id: "n2", ref: "P::Vehicle::spare", parent: "n1" }]);
    const abs = new Map([["n1", { x: 0, y: 0, w: 300, h: 300 }], ["n2", { x: 10, y: 30, w: 60, h: 30 }]]);
    expect(countOverCompartments(vm, abs, measure)).toBe(1);
  });
});

describe("legend (D49)", () => {
  it("lists each node kind and line kind drawn once, and is part of the SVG with the bounds grown to hold it", async () => {
    const vm = await vmOf("drivetrain-interconnection.sysmld");
    const l = await layoutDiagram(vm, elk, measure);
    const plain = buildSvg(vm, l.boxes, measure, { palette: LIGHT_PALETTE });
    expect(plain.content).not.toContain("data-legend");
    const withLegend = buildSvg({ ...vm, legend: true }, l.boxes, measure, { palette: LIGHT_PALETTE });
    expect(withLegend.content).toContain('data-legend="true"');
    expect(withLegend.content).toContain('data-legend-node="Part"');
    expect(withLegend.content).toContain('data-legend-edge="Connection"');
    expect(withLegend.content.match(/data-legend-node="Part"/g)).toHaveLength(1);
    expect(withLegend.bounds.w).toBeGreaterThan(plain.bounds.w);
    expect(wrapStandalone(withLegend, { palette: LIGHT_PALETTE }).svg).toContain("Legend");
  });
});

describe("layout direction and decision rank (D70, D71)", () => {
  const n = (id: string, extra: object = {}) => ({ id, shape: "usage" as const, label: id, resolved: true, ...extra });
  const e = (id: string, source: string, target: string) => ({ id, source, target, style: "succession" as const, derived: false, resolved: true });
  const mk = (kind: "actionFlow" | "general", layoutDirection?: "down" | "right" | "left" | "up") => ({
    kind, root: "r",
    nodes: [n("a"), n("b"), n("c"), n("d1", { variant: "decide" }), n("d2", { variant: "decide" })],
    edges: [e("1", "a", "d1"), e("2", "d1", "b"), e("3", "b", "d2"), e("4", "d2", "c")],
    ...(layoutDirection ? { layoutDirection } : {}),
  });
  it("points no succession upward and puts the decisions in different layers", async () => {
    const r = await layoutDiagram(mk("actionFlow"), elk, measure);
    for (const [s, t] of [["a", "d1"], ["d1", "b"], ["b", "d2"], ["d2", "c"]] as [string, string][]) expect(r.boxes.get(s)!.y).toBeLessThan(r.boxes.get(t)!.y);
    expect(r.boxes.get("d1")!.y).not.toBe(r.boxes.get("d2")!.y);
  });
  it("keeps the per-kind default without a style and follows the style", async () => {
    const down = await layoutDiagram(mk("actionFlow"), elk, measure);
    expect(down.boxes.get("b")!.y).toBeGreaterThan(down.boxes.get("a")!.y);
    const right = await layoutDiagram(mk("general"), elk, measure);
    expect(right.boxes.get("b")!.x).toBeGreaterThan(right.boxes.get("a")!.x);
    const forced = await layoutDiagram(mk("general", "down"), elk, measure);
    expect(forced.boxes.get("b")!.y).toBeGreaterThan(forced.boxes.get("a")!.y);
    const flipped = await layoutDiagram(mk("actionFlow", "right"), elk, measure);
    expect(flipped.boxes.get("b")!.x).toBeGreaterThan(flipped.boxes.get("a")!.x);
  });
  it("lays out left and up as the mirror of right and down", async () => {
    for (const [mirror, base, axis] of [["left", "right", "x"], ["up", "down", "y"]] as const) {
      const f = await layoutDiagram(mk("general", base), elk, measure);
      const m = await layoutDiagram(mk("general", mirror), elk, measure);
      const size = axis === "x" ? "w" : "h";
      const order = (r: typeof f) => ["a", "b", "c"].sort((p, q) => r.boxes.get(p)![axis] - r.boxes.get(q)![axis]);
      expect(order(m)).toEqual(order(f).reverse());
      const ids = ["a", "b", "c", "d1", "d2"];
      for (const p of ids) expect(m.boxes.get(p)![size]).toBe(f.boxes.get(p)![size]);
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const p = m.boxes.get(ids[i]!)!, q = m.boxes.get(ids[j]!)!;
        expect(p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y).toBe(true);
      }
      for (const [id, pts] of m.routes) {
        const e = mk("general").edges.find((x) => x.id === id)!;
        const s = m.boxes.get(e.source)!, t = m.boxes.get(e.target)!;
        const on = (pt: { x: number; y: number }, b: typeof s) => pt.x >= b.x - 1 && pt.x <= b.x + b.w + 1 && pt.y >= b.y - 1 && pt.y <= b.y + b.h + 1;
        expect(on(pts[0]!, s)).toBe(true);
        expect(on(pts[pts.length - 1]!, t)).toBe(true);
      }
    }
  });
});
