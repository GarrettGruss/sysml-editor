import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { resolveDiagram } from "../diagram/resolve.js";
import { buildViewModel } from "../diagram/view-model.js";
import { candidateBuilds, makeDiagram } from "./diagram-builds.js";
import { buildAv2, buildCv1, buildSv5a } from "./tables/index.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run15");
const index = new ModelIndex();
index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
index.setDocument("file:///w/Model.sysml", readFileSync(join(dir, "Model.sysml"), "utf8"));
const root = index.findByQualifiedName("Model")[0]!;

describe("run 15 (#237, #239)", () => {
  it("CV-2 has no frame and no edges besides specialisations", () => {
    const b = candidateBuilds(index, "CV-2", "general", root)[0]!;
    const doc = makeDiagram(index, b, (() => ({ file: "x", line: 0 })) as never);
    expect(doc.nodes.some((n) => n.ref === "Model")).toBe(false);
    const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
    expect(vm.edges.filter((e) => e.style === "specialization").length).toBeGreaterThan(0);
    const ids = new Set(doc.nodes.map((n) => n.id));
    expect(doc.edges.every((e) => ids.has(e.source) && ids.has(e.target) && e.source !== e.target)).toBe(true);
  });
  it("AV-2 omits the wiring container", () => {
    const names = buildAv2(index, root).rows.map((r) => r[0]);
    expect(names).not.toContain("Model::DispatchSystems");
  });
  it("SV-5a header has a single slash", () => {
    expect(buildSv5a(index, root).columns[0]).toBe("Activity / Function");
  });
  it("CV-1 lists parents before children", () => {
    const names = buildCv1(index, root).rows.map((r) => r[0]);
    expect(names.indexOf("EmergencyResponse")).toBeLessThan(names.indexOf("CallHandling"));
    expect(names.indexOf("EmergencyResponse")).toBeLessThan(names.indexOf("ResponderDispatch"));
  });
});
