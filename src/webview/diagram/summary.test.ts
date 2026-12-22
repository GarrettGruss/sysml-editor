import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { diagramDescription, diagramName } from "./summary.js";
import { LIGHT_PALETTE, wrapStandalone, type SvgResult } from "./svg.js";

const vm = {
  kind: "interconnection",
  root: "Net::Dispatch",
  nodes: [
    { id: "n1", shape: "box", keyword: "«part»", label: "centre", resolved: true },
    { id: "n2", shape: "box", keyword: "«part»", label: "radio", parent: "n1", resolved: true },
    { id: "n3", shape: "usage", label: "units", resolved: true },
  ],
  edges: [{ id: "e1", source: "n1", target: "n3", style: "connection", label: "radioLink", derived: false, resolved: true }],
} as unknown as ViewModel;

describe("diagram name and description (D202)", () => {
  it("names the diagram by its root and kind, or by its frame", () => {
    expect(diagramName(vm)).toBe("Dispatch (interconnection view)");
    expect(diagramName({ ...vm, kind: "actionFlow" })).toBe("Dispatch (action flow view)");
    expect(diagramName({ ...vm, frame: { title: "Radio", kind: "IBD" } })).toBe("Radio (IBD)");
  });
  it("describes the picture in sentences: kind, counts and the outermost elements", () => {
    expect(diagramDescription(vm)).toBe("An interconnection view of Dispatch with 3 elements and 1 line. It shows part centre, element units.");
    expect(diagramDescription({ ...vm, nodes: vm.nodes.slice(0, 2), edges: [] })).toBe("An interconnection view of Dispatch with 2 elements and 0 lines. It shows part radio.");
    expect(diagramDescription({ ...vm, nodes: [], edges: [] })).toBe("An interconnection view of Dispatch with 0 elements and 0 lines.");
  });
  it("gives an exported SVG a role, a title and a description without ids, so several fit on one page", () => {
    const r = { content: "", bounds: { x: 0, y: 0, w: 10, h: 10 } } as unknown as SvgResult;
    const svg = wrapStandalone(r, { palette: LIGHT_PALETTE }, { title: "A & <B> (structure)", desc: "1 element" }).svg;
    expect(svg).toMatch(/^<svg [^>]* role="img"><title>A &amp; &lt;B&gt; \(structure\)<\/title><desc>1 element<\/desc><rect/);
    expect(svg).not.toContain(" id=");
    expect(wrapStandalone(r, { palette: LIGHT_PALETTE }).svg).not.toMatch(/<title|role=/);
  });
});
