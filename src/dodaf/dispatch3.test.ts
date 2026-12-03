import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-dispatch3");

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
describe("SV-2 on the run 4 model (#161)", () => {
  it("draws resource flows between systems only", async () => {
    const { diagrams } = await run();
    const d = [...diagrams.files].find(([k]) => k.endsWith("Model-SV-2.sysmld"))?.[1];
    if (!d || d === "invalid") throw new Error("SV-2");
    const refs = d.edges.map((e) => ("ref" in e ? e.ref!.split("::").pop() : ""));
    expect(refs).toContain("callDelivery");
    expect(refs).not.toContain("classificationToRecord");
    expect(d.edges.filter((e) => e.source === e.target)).toEqual([]);
  });
});
describe("diagram size on the dispatch3 model", () => {
  it("passes no generated diagram over the 20-element lint limit", async () => {
    const { diagrams } = await run();
    for (const d of diagrams.files.values()) if (d !== "invalid") expect(d.nodes.length).toBeLessThanOrEqual(20);
  });
});
