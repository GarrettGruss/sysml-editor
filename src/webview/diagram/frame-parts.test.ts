import { describe, expect, it } from "vitest";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";
import { applyFramePart, frameOf } from "../../diagram/style.js";
import { parseDiagram, type DiagramDocument } from "../../shared/diagram-format.js";
import { arialMeasure as measure } from "./arial-measure.js";
import type { Box } from "./geometry.js";
import { buildSvg, wrapLegend } from "./svg.js";

const node = (over: Partial<VmNode> = {}): VmNode => ({ id: "n1", shape: "definition", label: "A", keyword: "«part def»", resolved: true, ...over });
const vm = (over: Partial<ViewModel> = {}, n: Partial<VmNode> = {}): ViewModel => ({ kind: "general", root: "P", edges: [], descriptions: true, nodes: [node(n)], ...over });
const rel = new Map<string, Box>([["n1", { x: 0, y: 0, w: 120, h: 60 }]]);
const doc = (extra: object = {}): DiagramDocument => {
  const r = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "P", sources: [], nodes: [], edges: [], ...extra }));
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.doc;
};

describe("frame legend, banner and selectable parts (issues 771 and 790)", () => {
  it("draws the legend once inside the frame, after 200 characters, and the banner above and below", () => {
    const legend = Array.from({ length: 60 }, (_, i) => `entry${i}`).join(" ");
    expect(legend.length).toBeGreaterThan(200);
    const plain = buildSvg(vm({ frame: { title: "T" } }), rel, measure);
    const r = buildSvg(vm({ frame: { title: "T", legend }, banner: "SECRET" }), rel, measure);
    expect(r.content.match(/data-frame-part="legend"/g)).toHaveLength(1);
    expect(r.content.match(/data-banner="(top|bottom)"/g)).toHaveLength(2);
    expect(r.content).toContain("entry59");
    expect(r.bounds.h).toBeGreaterThan(plain.bounds.h + 20);
  });
  it("puts the legend below the title tab and above the drawing; the frame grows upwards and no element moves (#1035)", () => {
    const plain = buildSvg(vm({ frame: { title: "T" } }), rel, measure);
    const r = buildSvg(vm({ frame: { title: "T", legend: "first line\nsecond line" } }), rel, measure);
    const box = /data-legend-box="([-\d.]+),([-\d.]+),([-\d.]+),([-\d.]+)"/.exec(r.content)!.map(Number) as [number, number, number, number, number];
    const f = r.frameBox!, p = plain.frameBox!;
    expect(box[2]).toBeGreaterThanOrEqual(f.y + 22 + 6); // clear of the title tab
    expect(box[2] + box[4]).toBeLessThanOrEqual(0);
    expect(f.y + f.h).toBe(p.y + p.h);
    expect(f.y).toBeLessThan(p.y);
    expect(r.content.match(/<rect x="0" y="0" width="120" height="60"/g)).toEqual(plain.content.match(/<rect x="0" y="0" width="120" height="60"/g));
  });
  it("marks the title tab, the legend and both banners as parts the user can pick", () => {
    const r = buildSvg(vm({ frame: { title: "T", legend: "L" }, banner: "B" }), rel, measure);
    expect(r.content.match(/data-frame-part="frame"/g)).toHaveLength(1);
    expect(r.content.match(/data-frame-part="banner"/g)).toHaveLength(2);
    expect(r.content).not.toContain(' style="');
  });
  it("wraps a legend at words and keeps its line breaks", () => {
    expect(wrapLegend("a b\nc", 1000, measure)).toEqual(["a b", "c"]);
    expect(wrapLegend("aaaa bbbb cccc", 30, measure).length).toBeGreaterThan(1);
  });
  it("stores a legend and a long title, and old frames still load", () => {
    const d = doc({ frame: { title: "t".repeat(900), kind: "bdd", legend: "x".repeat(900) } });
    expect(frameOf(d)!.legend).toHaveLength(900);
    expect(frameOf(doc({ frame: { title: "Old", kind: "ibd" } }))).toEqual({ title: "Old", kind: "ibd" });
  });
  it("edits one part; an empty title removes the frame, an empty banner or legend removes only that part", () => {
    let d = applyFramePart(doc(), "frame", "Overview")!;
    expect(frameOf(d)).toEqual({ title: "Overview" });
    d = applyFramePart(d, "legend", "key")!;
    d = applyFramePart(d, "banner", "UNCLASSIFIED")!;
    expect(d.banner).toBe("UNCLASSIFIED");
    expect(frameOf(applyFramePart(d, "legend", "")!)).toEqual({ title: "Overview" });
    expect(applyFramePart(d, "banner", "")!.banner).toBeUndefined();
    expect(applyFramePart(d, "title", "")!.frame).toBeUndefined();
    expect(applyFramePart(d, "frame", "")!.frame).toBeUndefined();
  });
});

describe("inherited features use the ^ prefix, not a dashed outline (#792)", () => {
  it("draws an inherited node solid with a ^ label", () => {
    const c = buildSvg(vm({}, { inherited: { from: "P::Base" } }), rel, measure).content;
    expect(c).toContain("^A");
    expect(c).toContain('data-inherited="true"');
    expect(c).not.toContain("stroke-dasharray");
  });
  it("draws an inherited pin solid with a ^ label", () => {
    const pin = node({ id: "pin1", shape: "port", label: "request", attachedTo: "n1", pin: { direction: "in" }, tooltip: "in request", inherited: { from: "P::Base" } });
    const r = vm({ nodes: [node(), pin] });
    const c = buildSvg(r, new Map<string, Box>([["n1", { x: 0, y: 0, w: 120, h: 60 }], ["pin1", { x: -6, y: 20, w: 12, h: 12 }]]), measure).content;
    expect(c).toContain("^request");
    expect(c).not.toContain("stroke-dasharray");
  });
  it("keeps the dashed warning outline for an unresolved item", () => {
    const c = buildSvg(vm({}, { shape: "unresolved", resolved: false, keyword: undefined }), rel, measure).content;
    expect(c).toContain("stroke-dasharray");
    expect(c).toContain("s-warn");
  });
});
