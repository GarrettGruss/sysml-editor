/** #788 the owner of a Sequence View drawn as its context, #680 the lifeline quick handle. View-model inputs only. */
import { describe, expect, it } from "vitest";
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import { applyDiagramStyle } from "../../diagram/edits.js";
import { flowPinEnd } from "../../diagram/view-model.js";
import { afterIndexOf, hasHandles, landingIndex, lifelineHandle, messageRowYs, ordinalOf } from "./connect.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { SEQ_CTX_HEAD, layoutSequence, sequenceContext } from "./sequence-layout.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const life = (id: string): VmNode => ({ id, shape: "lifeline", label: id, resolved: true });
const msg = (id: string, source: string, target: string, order: number): VmEdge => ({ id, source, target, style: "message", derived: false, resolved: true, order });
const base = (extra: Partial<ViewModel> = {}): ViewModel => ({ kind: "sequence", root: "P::Flow", nodes: [life("a"), life("b")], edges: [msg("e1", "a", "b", 0), msg("e2", "b", "a", 1)], ...extra } as ViewModel);
const ctx = { id: "n1", keyword: "\u00abpart def\u00bb", label: "Flow", qualifiedName: "P::Flow" };

describe("sequence context (issue 788)", () => {
  it("without a context the lifelines start at the top, as before", () => {
    const r = layoutSequence(base(), measure);
    expect(r.boxes.get("a")!.y).toBe(0);
    expect(sequenceContext(base(), r.boxes, measure)).toBeUndefined();
  });
  it("with a context the lifelines and messages move down by the header; their order and columns are unchanged", () => {
    const plain = layoutSequence(base(), measure), withCtx = layoutSequence(base({ context: ctx }), measure);
    const dy = withCtx.boxes.get("a")!.y;
    expect(dy).toBeGreaterThan(SEQ_CTX_HEAD);
    expect(withCtx.boxes.get("a")!.x).toBe(plain.boxes.get("a")!.x);
    expect(withCtx.routes.get("e1")![0]!.y - plain.routes.get("e1")![0]!.y).toBe(dy);
    expect(withCtx.routes.get("e2")![0]!.y - plain.routes.get("e2")![0]!.y).toBe(dy);
  });
  it("the context box encloses every lifeline and message", () => {
    const vm = base({ context: ctx });
    const r = layoutSequence(vm, measure);
    const c = sequenceContext(vm, r.boxes, measure)!;
    for (const id of ["a", "b"]) {
      const b = r.boxes.get(id)!;
      expect(b.x).toBeGreaterThanOrEqual(c.x);
      expect(b.x + b.w).toBeLessThanOrEqual(c.x + c.w);
      expect(b.y).toBeGreaterThanOrEqual(c.y + SEQ_CTX_HEAD);
      expect(b.y + b.h).toBeLessThanOrEqual(c.y + c.h);
    }
  });
  it("the drawing carries the keyword and the name, and the export bounds include the box", () => {
    const vm = base({ context: ctx });
    const lay = layoutSequence(vm, measure);
    const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
    expect(svg.content).toContain('data-context="n1"');
    expect(svg.content).toContain("part def");
    expect(svg.content).toContain(">Flow<");
    const c = sequenceContext(vm, lay.boxes, measure)!;
    expect(svg.bounds.x).toBeLessThanOrEqual(c.x);
    expect(svg.bounds.y + svg.bounds.h).toBeGreaterThanOrEqual(c.y + c.h);
    const none = layoutSequence(base(), measure);
    expect(buildSvg(base(), none.boxes, measure, { palette: LIGHT_PALETTE }, { routes: none.routes }).content).not.toContain("data-context");
  });
  it("the style stores only the off state and old files read as on", () => {
    const doc = { version: 1, kind: "sequence", root: "P::Flow", sources: [], nodes: [], edges: [] } as never;
    const off = applyDiagramStyle(doc, { sequenceContext: false })!;
    expect(off.style).toEqual({ sequenceContext: false });
    expect(applyDiagramStyle(off, { sequenceContext: true })!.style).toBeUndefined();
    expect(applyDiagramStyle(doc, { sequenceContext: true })).toBeUndefined();
  });
});

describe("lifeline quick handle (#680)", () => {
  const box = { x: 100, y: 0, w: 120, h: 400 };
  it("is one square on the line, at the pointer's height, and follows it", () => {
    const a = lifelineHandle(box, 40, 120, 10)!, b = lifelineHandle(box, 40, 220, 10)!;
    expect(a.x + a.w / 2).toBe(160);
    expect(a.y + a.h / 2).toBe(120);
    expect(b.y + b.h / 2).toBe(220);
  });
  it("is kept on the line below the part box and above its end", () => {
    expect(lifelineHandle(box, 40, 20, 10)).toBeUndefined();
    expect(lifelineHandle(box, 40, 41, 10)!.y + 5).toBe(50);
    expect(lifelineHandle(box, 40, 999, 10)!.y + 5).toBe(388); // 7 above the end: clear of the resize handle at the bottom (#1036)
  });
  it("the place in time order comes from the pointer height, before the first message too", () => {
    const rows = [100, 150, 200];
    expect(landingIndex(rows, 160)).toBe(2);
    expect(afterIndexOf(rows, 160)).toBe(1);
    expect(landingIndex(rows, 10)).toBe(0);
    expect(afterIndexOf(rows, 10)).toBe(-1);
    expect(afterIndexOf(rows, 999)).toBe(2);
    expect(afterIndexOf([], 50)).toBeUndefined();
    expect(["1st", "2nd", "3rd", "4th", "11th", "22nd"].map((s) => s)).toEqual([0, 1, 2, 3, 10, 21].map((i) => ordinalOf(i).split(" ")[0]));
  });
  it("message rows are read in time order", () => {
    const vm = base();
    const routes = new Map([["e1", [{ x: 0, y: 80 }]], ["e2", [{ x: 0, y: 30 }]]]);
    expect(messageRowYs({ ...vm, edges: [vm.edges[1]!, vm.edges[0]!] }, routes)).toEqual([80, 30]);
  });
  it("the toggle turns every handle off and old diagrams keep them", () => {
    const on = base(), off = base({ quickHandles: false });
    expect(hasHandles(on, on.nodes[0]!)).toBe(true);
    expect(hasHandles(off, off.nodes[0]!)).toBe(false);
    const doc = { version: 1, kind: "general", root: "P", sources: [], nodes: [], edges: [] } as never;
    const stored = applyDiagramStyle(doc, { quickHandles: false })!;
    expect(stored.style).toEqual({ quickHandles: false });
    expect(applyDiagramStyle(stored, { quickHandles: true })!.style).toBeUndefined();
  });
});

describe("flow ends at the action's own parameters (#728)", () => {
  const pins = new Map([["root", new Map([["text", "pin:root:text"]])], ["parse", new Map([["text", "pin:parse:text"]])]]);
  const endNodeOf = (p: string) => (p === "parse" ? "parse" : undefined);
  it("a bare name is a pin of the owning action; a path names a step's pin", () => {
    expect(flowPinEnd("text", "root", "root", endNodeOf, pins)).toBe("pin:root:text");
    expect(flowPinEnd("parse.text", "x", "root", endNodeOf, pins)).toBe("pin:parse:text");
  });
  it("a name with no pin keeps the default end", () => {
    expect(flowPinEnd("other", "root", "root", endNodeOf, pins)).toBe("root");
  });
});

describe("flow ends at the right pin of an in and an out with one name (#956)", () => {
  const m = (a: string) => new Map([["in:md", `pin:${a}:in:md`], ["out:md", `pin:${a}:out:md`]]);
  const pins = new Map([["root", m("root")], ["parse", m("parse")]]);
  const endNodeOf = (p: string) => (p === "parse" ? "parse" : undefined);
  it("a step's source is its out pin, its target the in pin; the owner's own parameters are the opposite", () => {
    expect(flowPinEnd("parse.md", "x", "root", endNodeOf, pins, "source")).toBe("pin:parse:out:md");
    expect(flowPinEnd("parse.md", "x", "root", endNodeOf, pins, "target")).toBe("pin:parse:in:md");
    expect(flowPinEnd("md", "x", "root", endNodeOf, pins, "source")).toBe("pin:root:in:md");
    expect(flowPinEnd("md", "x", "root", endNodeOf, pins, "target")).toBe("pin:root:out:md");
  });
  it("an inout pin takes the end that has no pin of its own direction", () => {
    const io = new Map([["parse", new Map([["in:md", "i"], ["inout:md", "io"]])]]);
    expect(flowPinEnd("parse.md", "x", "root", endNodeOf, io, "source")).toBe("io");
    expect(flowPinEnd("parse.md", "x", "root", endNodeOf, io, "target")).toBe("i");
  });
});
