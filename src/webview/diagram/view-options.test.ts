import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import type { Box } from "./geometry.js";
import { buildSvg } from "./svg.js";

const vm = (over: Partial<ViewModel> = {}, node: object = {}): ViewModel => ({
  kind: "general", root: "P", edges: [], descriptions: true,
  nodes: [{ id: "n1", shape: "definition", label: "A", keyword: "«part def»", resolved: true, ...node }],
  ...over,
});
const rel = new Map<string, Box>([["n1", { x: 0, y: 0, w: 120, h: 60 }]]);

describe("the view options are drawn (D111)", () => {
  it("a faded node is drawn translucent and a pinned node carries a pin mark", () => {
    const plain = buildSvg(vm(), rel, measure).content;
    expect(plain).not.toContain("data-faded");
    expect(plain).not.toContain("data-pinned");
    const marked = buildSvg(vm({}, { faded: true, pinned: true }), rel, measure).content;
    expect(marked).toContain('data-faded="true" opacity="0.35"');
    expect(marked).toContain('data-pinned="true"');
  });
  it("an icon is drawn on each node only when the diagram asks for icons", () => {
    expect(buildSvg(vm(), rel, measure).content).not.toContain("data-icon");
    expect(buildSvg(vm({ icons: true }), rel, measure).content).toContain('data-icon="definition"');
  });
});
