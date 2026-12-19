/** Issue 789: node colours must not use inline style attributes (blocked by the webview CSP). */
import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import type { Box, Measure } from "./geometry.js";
import { LIGHT_PALETTE, applyNodeStyles, buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);

describe("node colours under the webview CSP (issue 789)", () => {
  const vm: ViewModel = { kind: "general", root: "R", nodes: [{ id: "a", shape: "usage", label: "A", resolved: true, style: { fill: "#ff0000", line: "#00ff00" } }], edges: [] };
  const rel = new Map<string, Box>([["a", { x: 0, y: 0, w: 120, h: 60 }]]);
  it("the webview branch emits data attributes and no style attribute", () => {
    const r = buildSvg(vm, rel, measure);
    expect(r.content).not.toMatch(/\sstyle="/);
    expect(r.content).toContain('data-fill="#ff0000"');
    expect(r.content).toContain('data-stroke="#00ff00"');
  });
  it("the export branch keeps fill and stroke attributes", () => {
    const r = buildSvg(vm, rel, measure, { palette: LIGHT_PALETTE });
    expect(r.content).toContain('fill="#ff0000"');
  });
  const fake = (attrs: Record<string, string>) => {
    const props: Record<string, string> = {};
    return { props, getAttribute: (k: string) => attrs[k] ?? null, style: { setProperty: (k: string, v: string) => { props[k] = v; } } };
  };
  it("applyNodeStyles sets fill and stroke through the CSSOM", () => {
    const el = fake({ "data-fill": "#f00", "data-stroke": "#0f0" });
    applyNodeStyles({ querySelectorAll: () => [el] } as never);
    expect(el.props).toEqual({ fill: "#f00", stroke: "#0f0" });
  });
  it("high contrast keeps the outline", () => {
    const el = fake({ "data-fill": "#f00", "data-stroke": "#0f0" });
    applyNodeStyles({ querySelectorAll: () => [el] } as never, true);
    expect(el.props).toEqual({ fill: "#f00" });
  });
});
