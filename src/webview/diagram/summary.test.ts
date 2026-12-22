import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { diagramDescription, diagramName, diagramSummary } from "./summary.js";
import { LIGHT_PALETTE, wrapStandalone, type SvgResult } from "./svg.js";

const vm = {
  kind: "structure",
  root: "Net::Dispatch",
  nodes: [
    { id: "n1", shape: "box", keyword: "«part»", label: "centre", resolved: true },
    { id: "n2", shape: "box", keyword: "«part»", label: "radio", parent: "n1", resolved: true },
    { id: "n3", shape: "box", label: "units", resolved: true },
  ],
  edges: [{ id: "e1", source: "n1", target: "n3", style: "connection", label: "radioLink", derived: false, resolved: true }],
} as unknown as ViewModel;

describe("diagram name and summary (D202)", () => {
  it("names the diagram by its root and kind", () => {
    expect(diagramName(vm)).toBe("Dispatch (structure)");
    expect(diagramName({ ...vm, frame: { title: "Radio", kind: "IBD" } })).toBe("Radio (IBD)");
  });
  it("lists the nodes nested as drawn and the lines with their ends", () => {
    const s = diagramSummary(vm);
    expect(s.nodes).toEqual([{ depth: 0, text: "part centre" }, { depth: 1, text: "part radio" }, { depth: 0, text: "units" }]);
    expect(s.lines).toEqual(["centre to units: radioLink"]);
    expect(diagramDescription(vm)).toBe("3 elements and 1 line. Elements: part centre, part radio, units. Lines: centre to units: radioLink.");
  });
  it("gives an exported SVG a role, a title and a description, and leaves them out when the drawing has none", () => {
    const r = { content: "", bounds: { x: 0, y: 0, w: 10, h: 10 }, title: "A & B (structure)", desc: "1 element and 0 lines." } as unknown as SvgResult;
    const svg = wrapStandalone(r, { palette: LIGHT_PALETTE }).svg;
    expect(svg).toContain('role="img"');
    expect(svg).toContain('<title id="svg-title">A &amp; B (structure)</title><desc id="svg-desc">1 element and 0 lines.</desc>');
    expect(svg).toContain('aria-labelledby="svg-title" aria-describedby="svg-desc"');
    expect(wrapStandalone({ ...r, title: undefined, desc: undefined } as unknown as SvgResult, { palette: LIGHT_PALETTE }).svg).not.toContain("<title");
  });
});
