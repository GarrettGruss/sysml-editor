import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { diagramDescription, diagramName, diagramSummary } from "./summary.js";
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

describe("diagram name and summary (D202)", () => {
  it("names the diagram by its root and kind, or by its frame", () => {
    expect(diagramName(vm)).toBe("Dispatch (interconnection view)");
    expect(diagramName({ ...vm, kind: "actionFlow" })).toBe("Dispatch (action flow view)");
    expect(diagramName({ ...vm, frame: { title: "Radio", kind: "IBD" } })).toBe("Radio (IBD)");
  });
  it("lists the nodes nested as drawn and the lines with their kind and ends", () => {
    const s = diagramSummary(vm);
    expect(s.nodes).toEqual([{ text: "part centre", children: [{ text: "part radio", children: [] }] }, { text: "element units", children: [] }]);
    expect(s.lines).toEqual(["connection radioLink from centre to units"]);
    expect([s.moreNodes, s.moreLines]).toEqual([0, 0]);
  });
  it("says how many it leaves out", () => {
    const nodes = Array.from({ length: 70 }, (_, i) => ({ id: `n${i}`, shape: "box", keyword: "«part»", label: `p${i}`, resolved: true, ...(i % 2 ? { parent: `n${i - 1}` } : {}) }));
    const s = diagramSummary({ ...vm, nodes, edges: [] } as unknown as ViewModel);
    expect(s.nodes.reduce((k, n) => k + 1 + n.children.length, 0) + s.moreNodes).toBe(70);
    expect(s.moreNodes).toBe(10);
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
