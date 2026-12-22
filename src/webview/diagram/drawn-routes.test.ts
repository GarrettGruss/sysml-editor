import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram, type DiagramDocument } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { drawnRoutes } from "./drawn-routes.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg } from "./svg.js";

const dir = "docs/gallery/0.13.0/syson-parity/model/";
const same = (a: readonly { x: number; y: number }[], b: readonly { x: number; y: number }[]) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i]!.x) < 0.01 && Math.abs(p.y - b[i]!.y) < 0.01);

describe("the stored routes are the drawn routes (issue 873)", () => {
  it("HandleCall: drawnRoutes is what buildSvg draws, which differs from ELK's own routes", async () => {
    const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml", "DispatchUseCases.sysml", "RuleCheck.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(dir + f, "utf8")])));
    const r = parseDiagram(readFileSync(`${dir}diagrams/HandleCall.sysmld`, "utf8"));
    if (!r.ok) throw new Error("parse");
    const doc: DiagramDocument = r.doc;
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const lay = await layoutDiagram(vm, new ELK() as unknown as ElkLike, measure);
    const svg = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
    const drawn = drawnRoutes(vm, lay, measure);
    let differs = 0;
    for (const [id, pts] of lay.routes) {
      expect(same(drawn.get(id)!, svg.routes.get(id)!), id).toBe(true);
      if (!same(pts, drawn.get(id)!)) differs++;
    }
    expect(differs).toBeGreaterThan(0);
  }, 60000);
});

describe("the subject of a use case is shown (issue 888)", () => {
  it("a General View with the use case and its subject's type joins them with a line", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": "package P { part def Sys; use case def Report { subject s : Sys; } }\n" });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P::Report", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Report" }, { id: "n2", ref: "P::Sys" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.filter((e) => e.style === "association" && e.source === "n1" && e.target === "n2")).toHaveLength(1);
  });
});
