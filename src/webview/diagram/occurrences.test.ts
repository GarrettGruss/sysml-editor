/** Timeslices and snapshots are drawn with a dashed border (D113); other parts are not. */
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import type { DiagramDocument } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;

describe("occurrence nodes in the SVG", () => {
  it("a timeslice has a dashed border and a keyword, a plain part has neither", async () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///ws/m.sysml", "package P { part def Car { timeslice t1; } part plain; }");
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Car::t1" }, { id: "n2", ref: "P::plain" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const lay = await layoutDiagram(vm, elk, measure);
    const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes }).content;
    const group = (id: string) => new RegExp(`<g data-node="${id}"[\\s\\S]*?</g>`).exec(svg)![0];
    expect(group("n1")).toContain("stroke-dasharray");
    expect(group("n1")).toContain("«timeslice»");
    expect(group("n2")).not.toContain("stroke-dasharray");
  });
});
