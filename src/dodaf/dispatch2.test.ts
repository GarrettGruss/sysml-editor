import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-dispatch2");

async function run() {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
  index.setDocument("file:///w/Model.sysml", readFileSync(join(dir, "Model.sysml"), "utf8"));
  const out = new Map<string, string | Uint8Array>();
  const diagrams = new FakeDiagrams();
  const report = await generateDocument({
    index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async (p: string) => out.has(p), writeText: async () => undefined, writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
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

describe("DoDAF generator on the nested one-liner model (#153, #154)", () => {
  it("draws nested performers, capabilities, flows between functions and resource flows only", async () => {
    const { stats, diagrams, report } = await run();
    expect(Object.fromEntries(stats)).toEqual({
      "CV-2": "Model::Capabilities n=6 e=0",
      "OV-1": "Model::Operational::dispatchEnterprise n=14 e=0",
      "OV-2": "Model::Operational::dispatchEnterprise n=14 e=11",
      "OV-5b-HandleEmergency": "Model::Operational::HandleEmergency n=13 e=12",
      "OV-6c": "Model::Operational::dispatchEnterprise n=9 e=8",
      "SV-1": "Model::Systems::dispatchSystems n=7 e=6",
      "SV-1-Structure": "Model::Systems n=7 e=0",
      "SV-2": "Model::Systems::dispatchSystems n=7 e=7",
      "SV-4-Overview": "Model::Systems n=7 e=6",
      "SV-4-CallHandlingSystem": "Model::Systems::CallHandlingSystem n=6 e=0",
      "SV-4-ComputerAidedDispatch": "Model::Systems::ComputerAidedDispatch n=9 e=4",
      "SV-4-GeographicInformationService": "Model::Systems::GeographicInformationService n=3 e=0",
      "SV-4-OtherSystems": "Model::Systems n=7 e=0",
      "SV-10c": "Model::Systems::dispatchSystems n=7 e=9",
    });
    expect(report.views.filter((v) => v.status === "skipped")).toEqual([]);
    const file = (n: string) => { const d = [...diagrams.files].find(([k]) => k.endsWith(`Model-${n}.sysmld`))?.[1]; if (!d || d === "invalid") throw new Error(n); return d; };
    // OV-2: no flow starts and ends on the same node, and nested performers are nested in their organization's node.
    const ov2 = file("OV-2");
    expect(ov2.edges.filter((e) => e.source === e.target)).toEqual([]);
    expect(ov2.nodes.filter((n) => n.parent !== undefined && n.parent !== ov2.nodes[0]!.id).length).toBe(7);
    // OV-6c: the nested performer is a lifeline.
    expect(file("OV-6c").nodes.some((n) => "ref" in n && n.ref!.endsWith("telecomProvider::networkOperator"))).toBe(true);
    // SV-4 overview: the systems only, with flows between them.
    const ov = [...diagrams.files].find(([k]) => k.endsWith("SV-4-Overview.sysmld"))![1];
    if (ov === "invalid") throw new Error("overview");
    expect(ov.edges.length).toBeGreaterThan(0);
    expect(ov.nodes.every((n) => n.parent === undefined || n.parent === ov.nodes[0]!.id)).toBe(true);
    // No generated diagram passes the lint limit (SV-4 is split per system).
    for (const d of diagrams.files.values()) if (d !== "invalid") expect(d.nodes.length).toBeLessThanOrEqual(20);
  });
});
