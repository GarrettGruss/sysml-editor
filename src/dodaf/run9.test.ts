import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run9");
const lib = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");

export async function run(source: string, rootName = "Model") {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", lib);
  index.setDocument("file:///w/Model.sysml", source);
  const diagrams = new FakeDiagrams();
  const out = new Map<string, string | Uint8Array>();
  const report = await generateDocument({
    index, root: index.findByQualifiedName(rootName)[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async (p) => out.has(p), writeText: async (p, t) => void out.set(p, t), writeBytes: async (p, b) => void out.set(p, b), readBytes: async () => new Uint8Array() },
    diagrams,
  });
  return { report, out, diagrams, md: (out.get(`docs/dodaf/${rootName}.md`) ?? "") as string };
}

const model = readFileSync(join(dir, "Model.sysml"), "utf8");

const ref = (d: unknown) => (d as { nodes: { ref?: string }[] }).nodes.map((n) => n.ref);

describe("DoDAF generation on the run 9 model (#204)", () => {
  it("draws only the capabilities in CV-2", async () => {
    const { diagrams } = await run(model);
    const d = diagrams.files.get("Model-CV-2.sysmld");
    expect(d && d !== "invalid").toBeTruthy();
    const refs = ref(d).filter((r): r is string => r !== undefined);
    expect(refs.filter((r) => r.endsWith("Capability")).length).toBe(3);
    expect(refs.some((r) => !/Capability$|^Model::EmergencyDispatch$/.test(r))).toBe(false);
  });

  it("counts `allocate fn to SystemDef` as performing, also when usages are typed by the definition", async () => {
    const m = model.replace(/allocate (\w+) to DispatchSystems\.\w+;/g, "");
    const { md, report } = await run(m);
    expect(md).toMatch(/\| Model::EmergencyDispatch::ComputerAidedDispatchSystem \| RecommendUnits, TrackUnitStatus \|/);
    expect(report.gaps.filter((g) => g.view === "SV-4")).toEqual([]);
  });

  it("omits the container activity from SV-5a", async () => {
    const { md } = await run(model);
    const sv5 = md.slice(md.indexOf("## SV-5a"), md.indexOf("**Requirements traceability**"));
    expect(sv5).not.toContain("| HandleEmergency |");
    expect(sv5).toContain("| AnswerCall |");
  });

  it("lists performers under their organization in OV-4", async () => {
    const m = model.replace("doc /* Organization that operates the 911 call center and the dispatch floor. */", "part callTaker : CallTaker;\n part dispatcher : Dispatcher;");
    const { md } = await run(m);
    const ov4 = md.slice(md.indexOf("## OV-4"), md.indexOf("## OV-5a"));
    expect(ov4).toMatch(/\| 1 \| PublicSafetyAnsweringPoint \|[\s\S]*\| 2 \| (&nbsp;)+callTaker \|/);
  });

  it("makes the SV-1 and SV-2 edges differ: connections against resource flows", async () => {
    const { diagrams } = await run(model);
    const sv1 = diagrams.files.get("Model-SV-1.sysmld");
    const sv2 = diagrams.files.get("Model-SV-2.sysmld");
    if (!sv1 || !sv2 || sv1 === "invalid" || sv2 === "invalid") throw new Error("missing");
    expect(sv1.edges.length).toBeGreaterThan(0);
    expect(sv2.edges.length).toBeGreaterThan(0);
    expect(sv1.edges.every((e) => e.ref === undefined || e.ref === null)).toBe(true);
    expect(sv2.edges.every((e) => typeof e.ref === "string")).toBe(true);
  });
});
