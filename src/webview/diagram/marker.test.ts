import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { LIGHT_PALETTE, buildSvg } from "./svg.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { MARKER_HIT, MARKER_SIZE, markerAt, markerHit, markerLabel, markerRect, markerSvg } from "./marker.js";

const box = { x: 100, y: 50, w: 200, h: 80 };

describe("marker geometry", () => {
  it("sits at the top-right corner inside the node, with the same screen size from 100% zoom and smaller with the diagram below it", () => {
    for (const k of [0.1, 0.5, 1, 2]) {
      const r = markerRect(box, k);
      expect(r.w * k).toBeCloseTo(MARKER_SIZE * Math.min(k, 1));
      expect(r.w).toBeLessThanOrEqual(MARKER_SIZE);
      expect(r.x + r.w).toBeLessThanOrEqual(box.x + box.w);
      expect(r.y).toBeGreaterThanOrEqual(box.y);
      expect(r.x + r.w).toBeGreaterThan(box.x + box.w - 30);
    }
  });
  it("has a hit area of at least 24 px at 100% zoom, centred on the square", () => {
    const h = markerHit(box, 1), r = markerRect(box, 1);
    expect(h.w).toBeGreaterThanOrEqual(MARKER_HIT);
    expect(h.x + h.w / 2).toBeCloseTo(r.x + r.w / 2);
  });
  it("finds the marker under a point and none elsewhere", () => {
    const specs = [{ id: "a", name: "a", box }, { id: "b", name: "b", box: { x: 0, y: 0, w: 50, h: 50 } }];
    const r = markerRect(box, 1);
    expect(markerAt(specs, { x: r.x + 1, y: r.y + 1 }, 1)).toBe("a");
    expect(markerAt(specs, { x: box.x + 5, y: box.y + 60 }, 1)).toBeUndefined();
  });
  it("leaves the margin around the square to another node there, such as a port on the border", () => {
    const specs = [{ id: "a", name: "a", box }], r = markerRect(box, 1), margin = { x: r.x + r.w + 3, y: r.y + r.h + 2 };
    expect(markerAt(specs, margin, 1, "a")).toBe("a");
    expect(markerAt(specs, margin, 1, "port")).toBeUndefined();
    expect(markerAt(specs, { x: r.x + 1, y: r.y + 1 }, 1, "port")).toBe("a");
  });
});

describe("marker drawing", () => {
  it("is a shape with an accessible name, in the theme's colours or fixed ones", () => {
    const svg = markerSvg([{ id: "n1", name: "centre", box }], 1);
    expect(svg).toContain('data-marker="n1"');
    expect(svg).toContain('aria-label="Open Inside centre"');
    expect(svg).toContain("<title>Open Inside</title>");
    expect(svg.match(/<rect/g)).toHaveLength(2);
    expect(markerSvg([{ id: "n1", name: "centre", box }], 1, { bg: "#fff", text: "#000" })).toContain('stroke="#000"');
    expect(markerLabel("x")).toBe("Open Inside x");
  });
  it("escapes names", () => {
    expect(markerSvg([{ id: "a\"", name: "<b>", box }], 1)).not.toContain("<b>");
  });
});

describe("markers are not part of the diagram", () => {
  const vm = { nodes: [{ id: "n1", shape: "part", label: "centre", resolved: true, props: { kind: "part", name: "centre" } }], edges: [], kind: "general" } as unknown as ViewModel;
  it("buildSvg (image export, Markdown preview) draws none, whatever the theme", () => {
    const r = buildSvg(vm, new Map([["n1", { x: 0, y: 0, w: 120, h: 60 }]]), measure, { palette: LIGHT_PALETTE }, { routes: new Map(), selected: new Set<string>() });
    expect(r.content).not.toMatch(/data-marker|class="marker|has a diagram|Open Inside/);
  });
  it("only the renderer imports the marker module; export, preview and svg do not", () => {
    for (const f of ["svg.ts", "export-map.ts", "../markdown/preview.ts", "../../markdown/preview.ts"]) {
      const text = (() => { try { return readFileSync(new URL(f, import.meta.url), "utf8"); } catch { return ""; } })();
      expect(text).not.toMatch(/marker\.js/);
    }
  });
  it("the renderer draws them in the overlay and in the window image only", () => {
    const src = readFileSync(new URL("renderer.ts", import.meta.url), "utf8");
    expect(src).toMatch(/if \(o\.markers\) r\.content \+= markerSvg/);
    expect(src).toMatch(/theme: PngTheme, o: \{ markers\?: boolean \}/);
    const main = readFileSync(new URL("main.ts", import.meta.url), "utf8");
    expect((main.match(/markers: true/g) ?? []).length).toBe(1);
    expect(main).toMatch(/windowSvg[\s\S]*markers: true/);
  });
});
