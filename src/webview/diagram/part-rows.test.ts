import { describe, expect, it } from "vitest";
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { describeBox, partRows, type Box } from "./geometry.js";
import { buildSvg } from "./svg.js";

const props = (name: string) => ({ kind: "part", isUsage: true, qualifiedName: `P::Arch::${name}`, name });
const owner = (withRows: boolean): VmNode => ({
  id: "n1", shape: "definition", label: "Arch", keyword: "«part def»", resolved: true,
  compartments: withRows ? [{ title: "parts", lines: ["dispatcher : Dispatcher", "ambulance : Ambulance"], rows: { 0: { qualifiedName: "P::Arch::dispatcher", props: props("dispatcher") }, 1: { qualifiedName: "P::Arch::ambulance", props: props("ambulance") } } }] : [],
});
const part = (id: string, label: string): VmNode => ({ id, shape: "definition", label, keyword: "«part def»", resolved: true });
const comp = (target: string, name: string, extra: Partial<VmEdge> = {}): VmEdge => ({ id: `d:composition:n1:${target}`, source: "n1", target, style: "composition", derived: true, resolved: true, label: name, ownerRow: `P::Arch::${name}`, ...extra });
const vm = (withRows: boolean, edges: VmEdge[]): ViewModel => ({ kind: "general", root: "P", descriptions: true, nodes: [owner(withRows), part("n2", "Dispatcher"), part("n3", "Ambulance")], edges });
const rel = (x2: number, x3: number): Map<string, Box> => {
  const h = describeBox(owner(true), measure).h;
  return new Map<string, Box>([["n1", { x: 300, y: 0, w: 220, h: Math.max(h, 90) }], ["n2", { x: x2, y: 200, w: 120, h: 50 }], ["n3", { x: x3, y: 320, w: 120, h: 50 }]]);
};

describe("composition lines start at the part's row (issue 681)", () => {
  it("lists the rows of a parts compartment as boxes of their own", () => {
    const boxes = rel(0, 0);
    const rows = partRows(owner(true), boxes.get("n1")!, measure);
    expect(rows.map((r) => r.ref)).toEqual(["P::Arch::dispatcher", "P::Arch::ambulance"]);
    expect(rows[1]!.box.y).toBeGreaterThan(rows[0]!.box.y);
  });
  it("gives two parts two distinct starts on the row's edge facing the other end", () => {
    const r = buildSvg(vm(true, [comp("n2", "dispatcher"), comp("n3", "ambulance")]), rel(0, 760), measure);
    const a = r.routes.get("d:composition:n1:n2")![0]!, b = r.routes.get("d:composition:n1:n3")![0]!;
    expect(a.x).toBe(300); // left: the dispatcher lies left of the owner
    expect(b.x).toBe(520); // right
    const rows = partRows(owner(true), rel(0, 760).get("n1")!, measure);
    expect(Math.abs(a.y - (rows[0]!.box.y + 8))).toBeLessThanOrEqual(6);
    expect(Math.abs(b.y - (rows[1]!.box.y + 8))).toBeLessThanOrEqual(6);
  });
  it("starts two lines on one side at different rows", () => {
    const r = buildSvg(vm(true, [comp("n2", "dispatcher"), comp("n3", "ambulance")]), rel(700, 760), measure);
    const a = r.routes.get("d:composition:n1:n2")![0]!, b = r.routes.get("d:composition:n1:n3")![0]!;
    expect(a.x).toBe(520);
    expect(b.x).toBe(520);
    expect(a.y).not.toBe(b.y);
  });
  it("falls back to distinct ends on the box when the compartment is hidden", () => {
    const r = buildSvg(vm(false, [comp("n2", "dispatcher"), comp("n3", "ambulance")]), rel(300, 330), measure);
    const a = r.routes.get("d:composition:n1:n2")![0]!, b = r.routes.get("d:composition:n1:n3")![0]!;
    expect(`${a.x},${a.y}`).not.toBe(`${b.x},${b.y}`);
  });
  it("keeps an end the user placed", () => {
    const placed = comp("n2", "dispatcher", { snap: { src: { side: "D", index: 0 } } });
    const plain = buildSvg(vm(true, [comp("n2", "dispatcher")]), rel(0, 760), measure).routes.get("d:composition:n1:n2")![0]!;
    const kept = buildSvg(vm(true, [placed]), rel(0, 760), measure).routes.get("d:composition:n1:n2")![0]!;
    expect(kept.y).not.toBe(plain.y);
  });
  it("enters a box straight below the owner square, not along its top edge", () => {
    for (const x of [300, 340, 420]) {
      const boxes = rel(x, 760);
      const pts = buildSvg(vm(true, [comp("n2", "dispatcher")]), boxes, measure).routes.get("d:composition:n1:n2")!;
      const a = pts[pts.length - 2]!, b = pts[pts.length - 1]!, t = boxes.get("n2")!;
      expect(Math.abs(b.y - t.y)).toBeLessThan(1);
      expect(a.x).toBe(b.x);
      expect(a.y).toBeLessThan(b.y);
    }
  });
});

describe("rows of other compartments change neither the drawing nor the lines (#1034)", () => {
  const attr = (withRows: boolean): VmNode => ({
    ...owner(true),
    compartments: [...owner(true).compartments!, { title: "attributes", lines: ["speed : Real", "mass : Real"], ...(withRows ? { rows: { 0: { qualifiedName: "P::Arch::speed", props: { ...props("speed"), kind: "attribute" } }, 1: { qualifiedName: "P::Arch::mass", props: { ...props("mass"), kind: "attribute" } } } } : {}) }],
  });
  const withNode = (n: VmNode): ViewModel => ({ ...vm(true, [comp("n2", "dispatcher"), comp("n3", "ambulance")]), nodes: [n, part("n2", "Dispatcher"), part("n3", "Ambulance")] });
  it("describeBox, the drawing and the starts of composition lines are the same with and without them", () => {
    const boxes = rel(0, 760);
    expect(describeBox(attr(true), measure).h).toBe(describeBox(attr(false), measure).h);
    const a = buildSvg(withNode(attr(true)), boxes, measure), b = buildSvg(withNode(attr(false)), boxes, measure);
    expect(a.content).toBe(b.content);
    expect([...a.routes]).toEqual([...b.routes]);
  });
  it("lists the rows of every compartment as boxes, below the parts rows", () => {
    const rows = partRows(attr(true), rel(0, 0).get("n1")!, measure);
    expect(rows.map((r) => r.ref)).toEqual(["P::Arch::dispatcher", "P::Arch::ambulance", "P::Arch::speed", "P::Arch::mass"]);
    expect(rows[2]!.box.y).toBeGreaterThan(rows[1]!.box.y);
  });
});

