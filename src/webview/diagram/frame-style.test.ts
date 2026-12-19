import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import type { Box } from "./geometry.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const vm = (over: Partial<ViewModel> = {}, node: object = {}): ViewModel => ({
  kind: "general", root: "P", edges: [], descriptions: true,
  nodes: [{ id: "n1", shape: "definition", label: "A", keyword: "«part def»", resolved: true, ...node }],
  ...over,
});
const rel = new Map<string, Box>([["n1", { x: 0, y: 0, w: 120, h: 60 }]]);

describe("frame, banner and node style are drawn (D112)", () => {
  it("draw nothing extra when absent", () => {
    const c = buildSvg(vm(), rel, measure).content;
    expect(c).not.toContain("data-frame");
    expect(c).not.toContain("data-banner");
    expect(c).not.toContain(" style=\"");
  });
  it("a frame and a banner surround the drawing and enlarge the bounds so exports carry them", () => {
    const plain = buildSvg(vm(), rel, measure);
    const r = buildSvg(vm({ frame: { title: "Overview", kind: "bdd" }, banner: "UNCLASSIFIED" }), rel, measure);
    expect(r.content).toContain('data-frame="true"');
    expect(r.content).toContain("bdd Overview");
    expect(r.content).toContain('data-banner="top"');
    expect(r.content).toContain('data-banner="bottom"');
    expect(r.bounds.w).toBeGreaterThan(plain.bounds.w);
    expect(r.bounds.h).toBeGreaterThan(plain.bounds.h + 40);
    expect(r.bounds.x).toBeLessThan(plain.bounds.x);
  });
  it("a node style sets the fill, line and text colour on the node only, live and in an export", () => {
    const styled = vm({}, { style: { fill: "#102030", line: "red", fontColor: "blue", bold: true } });
    const live = buildSvg(styled, rel, measure).content;
    expect(live).toContain('data-fill="#102030"');
    expect(live).toContain('data-stroke="red"');
    expect(live).toContain('data-fill="blue"');
    expect(live).toContain('font-weight="bold"');
    const exported = buildSvg(styled, rel, measure, { palette: LIGHT_PALETTE }).content;
    expect(exported).toContain('fill="#102030"');
    expect(exported).toContain('stroke="red"');
    expect(exported).toContain('fill="blue"');
  });
  it("one styled node does not restyle the next", () => {
    const two = vm({}, { style: { fill: "#102030" } });
    two.nodes.push({ id: "n2", shape: "definition", label: "B", resolved: true });
    const c = buildSvg(two, new Map([...rel, ["n2", { x: 200, y: 0, w: 120, h: 60 }]]), measure).content;
    expect(c.split('data-fill="#102030"').length - 1).toBe(1);
  });
});
