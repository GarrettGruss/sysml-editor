import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { FONT_SIZE, type Box } from "./geometry.js";
import { buildSvg } from "./svg.js";
import { fitName, isLowDetail, MIN_NAME_PX, nameOverlays, titleSize, zoomBucket, HYSTERESIS } from "./zoom-detail.js";

const vm: ViewModel = {
  kind: "general", root: "P", edges: [], descriptions: true,
  nodes: [
    { id: "a", shape: "definition", label: "FlightControlSystem", keyword: "«part def»", resolved: true, compartments: [{ title: "attributes", lines: ["mass : Real"] }] },
    { id: "w", shape: "package", label: "Whole", resolved: true },
    { id: "c", shape: "usage", label: "child", resolved: true, parent: "w" },
  ],
};
const rel = new Map<string, Box>([["a", { x: 0, y: 0, w: 160, h: 90 }], ["w", { x: 200, y: 0, w: 300, h: 200 }], ["c", { x: 10, y: 60, w: 100, h: 50 }]]);

describe("less detail when zoomed out (#883)", () => {
  it("switches below a name of 7 px and back only past a gap, so that the wheel does not flicker", () => {
    const edge = MIN_NAME_PX / FONT_SIZE;
    expect(isLowDetail(edge * 0.99, false)).toBe(true);
    expect(isLowDetail(edge * 1.01, false)).toBe(false);
    expect(isLowDetail(edge * 1.05, true)).toBe(true);
    expect(isLowDetail(edge * (HYSTERESIS + 0.01), true)).toBe(false);
  });
  it("draws the name larger than before, inside its box, on at most three lines", () => {
    const fit = fitName("FlightControlSystem", "«part def»", { w: 160, h: 90 }, 0.3, measure)!;
    const size = Math.max(...fit.lines.filter((l) => !l.keyword).map((l) => l.size));
    expect(size).toBeGreaterThan(FONT_SIZE);
    expect(fit.lines.filter((l) => !l.keyword).length).toBeLessThanOrEqual(3);
    for (const l of fit.lines) {
      expect(l.y).toBeLessThanOrEqual(90);
      expect((measure(l.text, l.keyword ? "italic" : "bold") * l.size) / FONT_SIZE).toBeLessThanOrEqual(160);
    }
    expect(fit.truncated).toBe(false);
  });
  it("never goes below the old size and cuts with an ellipsis only when the box is too small", () => {
    const fit = fitName("An extremely long name that cannot possibly fit into this small box at all", undefined, { w: 70, h: 40 }, 0.2, measure)!;
    expect(fit.truncated).toBe(true);
    expect(fit.lines.at(-1)!.text.endsWith("\u2026")).toBe(true);
    expect(Math.min(...fit.lines.map((l) => l.size))).toBeGreaterThanOrEqual(FONT_SIZE);
    expect(fitName("X", undefined, { w: 6, h: 6 }, 0.2, measure)).toBeUndefined();
  });
  it("rebuilds only when the zoom crosses a step, and titles grow within bounds", () => {
    expect(zoomBucket(0.30)).toBe(zoomBucket(0.31));
    expect(zoomBucket(0.30)).not.toBe(zoomBucket(0.2));
    expect(titleSize(0.05)).toBeLessThanOrEqual(30);
    expect(titleSize(2)).toBe(FONT_SIZE);
  });
  it("builds an overlay for a leaf and for a container's header strip, with the full name as a title", () => {
    const boxes = new Map([["a", rel.get("a")!], ["w", { x: 200, y: 0, w: 300, h: 200 }], ["c", rel.get("c")!]]);
    const o = nameOverlays(vm, boxes, 0.3, measure);
    expect(o.get("a")).toContain("<title>«part def» FlightControlSystem</title>");
    expect(o.has("w")).toBe(true);
    expect(o.has("c")).toBe(true);
  });
  it("marks detail only in the drawing for the screen: an export is byte for byte the same", () => {
    const plain = buildSvg(vm, rel, measure).content;
    expect(plain).not.toContain("data-zd");
    const screen = buildSvg(vm, rel, measure, { screen: true }).content;
    expect(screen).toContain('data-zd="d"');
    expect(screen).toContain('data-zd="n"');
    expect(screen.replace(/ data-zd="[dnt]"/g, "")).toBe(plain);
  });
});
