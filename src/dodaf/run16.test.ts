import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { structureDiagrams } from "./structure.js";
import { buildAv2 } from "./tables/index.js";
import { buildRequirementTrace } from "./tables/matrix.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run16");
const index = new ModelIndex();
index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
index.setDocument("file:///w/Model.sysml", readFileSync(join(dir, "Model.sysml"), "utf8"));
const root = index.findByQualifiedName("Model")[0]!;

describe("SV-5a requirement id", () => {
  it("reads only the requirement's own id attribute, not a nested one", () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/R.sysml", `package P { part def S; requirement outer { doc /* x */ requirement inner { attribute id = "IN-1"; } } requirement withId { attribute id = "R-2"; } satisfy outer by S; }`);
    const t = buildRequirementTrace(ix, ix.findByQualifiedName("P")[0]!);
    const byName = new Map(t.rows.map((r) => [r[1], r[0]]));
    expect(byName.get("outer")).toBe("");
    expect(byName.get("inner")).toBe("IN-1");
    expect(byName.get("withId")).toBe("R-2");
  });
});

describe("run 16 (#243)", () => {
  it("OV-5b of lone actions is a gap, not a diagram", async () => {
    const out = new Map<string, string | Uint8Array>();
    const diagrams = new FakeDiagrams();
    const report = await generateDocument({
      index, root, folder: "docs/dodaf", imageFormat: "svg", plan: false, views: ["OV-5b"],
      uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
      files: {
        isTrusted: () => true,
        exists: async (p) => out.has(p) || diagrams.files.has(p),
        writeText: async (p, t) => void out.set(p, t),
        writeBytes: async (p, b) => void out.set(p, b),
        readBytes: async () => new Uint8Array(),
        remove: async () => undefined,
      },
      diagrams,
    });
    const gaps = report.gaps.filter((g) => g.view === "OV-5b" && /no child actions or successions/.test(g.message));
    expect(gaps.length).toBe(4);
    expect([...diagrams.files.keys()].some((p) => p.includes("OV-5b"))).toBe(false);
  });
  it("SV-5a satisfied-by uses short names", () => {
    const t = buildRequirementTrace(index, root);
    expect(t.rows.map((r) => r[3]).join(" ")).not.toContain("::");
    expect(t.rows.map((r) => r[3])).toContain("CallHandlingSystem");
  });
  it("AV-2 lists untagged system-level flows but not flows between actions (#584)", () => {
    const names = buildAv2(index, root).rows.map((r) => r[0]!.split("::").pop());
    for (const n of ["callData", "orderData", "statusRelay"]) expect(names).toContain(n);
    for (const n of ["callToIncident", "incidentToUnit"]) expect(names).not.toContain(n);
  });
  it("SV-1-Structure drops ref item citations", () => {
    const ds = structureDiagrams(index, root, "Model");
    expect(ds.length).toBeGreaterThan(0);
    for (const d of ds) expect(d.build.dropRefItems).toBe(true);
  });
});
