import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-dispatch");

async function run(plan = false, strip = false) {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
  index.setDocument("file:///w/Model.sysml", readFileSync(join(dir, "Model.sysml"), "utf8").replace(strip ? /^.*\bmessage\b.*$/gm : /$^/g, ""));
  const out = new Map<string, string | Uint8Array>();
  const diagrams = new FakeDiagrams();
  const report = await generateDocument({
    index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async (p) => out.has(p), writeText: async (p, t) => void out.set(p, t), writeBytes: async (p, b) => void out.set(p, b), readBytes: async () => { throw new Error("none"); } },
    diagrams,
  });
  const stats = new Map<string, string>();
  for (const v of report.views) {
    if (!v.diagram) continue;
    const d = diagrams.files.get(v.diagram);
    if (d && d !== "invalid") stats.set(v.diagram.replace(/^.*Model-/, "").replace(".sysmld", ""), `${d.root} n=${d.nodes.length} e=${d.edges.length}`);
  }
  return { report, diagrams, stats };
}

describe("DoDAF generator on a package root (emergency dispatch)", () => {
  it("draws each view from the tagged element with the right content", async () => {
    const { stats, report } = await run();
    expect(Object.fromEntries(stats)).toEqual({
      "CV-2": "Model::Capabilities n=7 e=0",
      "OV-1": "Model::Operational::EmergencyResponseOperations n=9 e=25",
      "OV-2": "Model::Operational::EmergencyResponseOperations n=9 e=25",
      "OV-5b-HandleEmergency": "Model::Operational::HandleEmergency n=14 e=13",
      "OV-6c": "Model::Operational::EmergencyResponseOperations n=9 e=9",
      "SV-1": "Model::Systems::EmergencyDispatchSystem n=10 e=11",
      "SV-2": "Model::Systems::EmergencyDispatchSystem n=10 e=6",
      "SV-4": "Model::Systems::AnswerAndRouteCall n=11 e=0",
      "SV-10c": "Model::Systems::EmergencyDispatchSystem n=10 e=6",
    });
    expect(report.views.filter((v) => v.status === "skipped")).toEqual([]);
  });
  it("reports a gap naming what to add when no tagged context owns messages", async () => {
    const { report, stats } = await run(true, true);
    expect(stats.has("OV-6c") || stats.has("SV-10c")).toBe(false);
    expect(report.gaps.filter((g) => g.view === "OV-6c" || g.view === "SV-10c").map((g) => g.message)).toEqual([
      expect.stringContaining("add messages between @OperationalPerformer"),
      expect.stringContaining("add messages between the parts of a @System"),
    ]);
  });
});
