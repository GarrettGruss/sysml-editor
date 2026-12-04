import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run6");

describe("OV-5b and SV-4 on the run 6 model (#189, #167)", () => {
  it("draws one OV-5b per owning action and one SV-4 grouped by system", async () => {
    const index = new ModelIndex();
    index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
    index.setDocument("file:///w/Model.sysml", readFileSync(join(dir, "Model.sysml"), "utf8"));
    const diagrams = new FakeDiagrams();
    const out = new Map<string, string>();
    const report = await generateDocument({
      index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
      uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
      files: { isTrusted: () => true, exists: async () => false, writeText: async (p: string, t: string) => void out.set(p, t), writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
      diagrams,
    });
    const stats = report.views.filter((v) => v.diagram && (v.id === "OV-5b" || v.id === "SV-4")).map((v) => {
      const d = diagrams.files.get(v.diagram!);
      return d && d !== "invalid" ? `${v.id} ${d.root} n=${d.nodes.length} e=${d.edges.length}` : "invalid";
    });
    expect(stats).toEqual(["OV-5b Model::Ops::HandleEmergencyCall n=11 e=9", "SV-4 Model::Sys n=19 e=9"]);
    for (const d of diagrams.files.values()) if (d !== "invalid") expect(d.nodes.length).toBeLessThanOrEqual(20);
    const sv4 = [...diagrams.files.values()].find((d) => d !== "invalid" && d.root === "Model::Sys");
    expect(sv4 && sv4 !== "invalid" && sv4.nodes.filter((n) => n.ref?.startsWith("Model::Sys::") && n.ref.split("::").length === 3 && !n.ref.endsWith("DispatchSystemOfSystems")).length).toBe(9); // all nine systems, peers inside the Sys package frame
    const md = [...out.values()].find((t) => t.includes("## SV-4"))!;
    expect(md).toContain("_OV-5b: flow of the operational activity HandleEmergencyCall");
    expect(md).toContain("_SV-4: the system functions, grouped by the system");
  }, 30_000); // full DoDAF generation; slow CI runners exceed the 5 s default
});
