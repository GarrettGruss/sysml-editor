import { describe, expect, it } from "vitest";
import type { EdgeStyle, ViewModel } from "../../diagram/view-model.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";
import { legendEntries } from "./legend.js";

const measure = (t: string) => t.length * 6.5;
const STYLES: EdgeStyle[] = ["interface", "binding", "allocation", "subsetting", "redefinition", "connection", "dependency"];

describe("connector line styles (D113)", () => {
  const vm: ViewModel = {
    kind: "general", root: "P",
    nodes: [{ id: "a", shape: "usage", label: "a", resolved: true }, { id: "b", shape: "usage", label: "b", resolved: true }],
    edges: STYLES.map((style, i) => ({ id: `e${i}`, source: "a", target: "b", style, derived: true, resolved: true })),
  };
  const rel = new Map([["a", { x: 0, y: 0, w: 80, h: 40 }], ["b", { x: 300, y: 0, w: 80, h: 40 }]]);
  const routes = new Map(vm.edges.map((e, i) => [e.id, [{ x: 80, y: 10 + i * 3 }, { x: 300, y: 10 + i * 3 }]]));
  const markup = buildSvg(vm, rel, measure, { palette: LIGHT_PALETTE }, { routes }).content;
  const edge = (style: string) => new RegExp(`<g data-edge="[^"]*" data-style="${style}"[^>]*>(?:(?!</g>).)*</g>`, "s").exec(markup)?.[0] ?? "";

  it("gives an interface usage squares and a binding dots at the ends", () => {
    expect(edge("interface")).toContain("<rect");
    expect(edge("binding")).toContain("<circle");
    expect(edge("connection")).not.toContain("<rect");
  });
  it("draws subsetting dotted, redefinition dash-dot, allocation dashed and a connection solid", () => {
    expect(edge("subsetting")).toContain('stroke-dasharray="2 4"');
    expect(edge("redefinition")).toContain('stroke-dasharray="10 3 2 3"');
    expect(edge("allocation")).toContain('stroke-dasharray="6 4"');
    expect(edge("connection")).not.toContain("stroke-dasharray");
  });
  it("lists each style in the legend with its own name", () => {
    const labels = legendEntries(vm).edges.map((e) => e.label);
    expect(labels).toEqual(expect.arrayContaining(["Interface", "Binding", "Allocation", "Subsetting", "Redefinition"]));
    expect(new Set(labels).size).toBe(labels.length);
  });
});
