import { describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { serializeDiagram } from "../shared/diagram-format.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";
import { gradeWorkspace } from "../../test/acceptance/grade.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run8");
const lib = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");

async function run(source: string, plan = false, rootName = "Model") {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", lib);
  index.setDocument("file:///w/Model.sysml", source);
  const diagrams = new FakeDiagrams();
  const out = new Map<string, string | Uint8Array>();
  const report = await generateDocument({
    index, root: index.findByQualifiedName(rootName)[0]!, folder: "docs/dodaf", imageFormat: "svg", plan,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async (p) => out.has(p), writeText: async (p, t) => void out.set(p, t), writeBytes: async (p, b) => void out.set(p, b), readBytes: async () => new Uint8Array() },
    diagrams,
  });
  return { report, out, diagrams, md: (out.get(`docs/dodaf/${rootName}.md`) ?? "") as string };
}

const model = readFileSync(join(dir, "Model.sysml"), "utf8");

describe("DoDAF generation on the run 8 model (#199)", () => {
  it("draws the untagged composite in SV-1-Structure and passes the sv1-structure grade check", async () => {
    const { diagrams, out } = await run(model);
    const d = diagrams.files.get("Model-SV-1-Structure.sysmld");
    expect(d && d !== "invalid" && d.nodes.some((n) => n.ref === "Model::Systems::EmergencyDispatchSystem")).toBe(true);
    const root = mkdtempSync(join(tmpdir(), "run8-"));
    try {
      writeFileSync(join(root, "Model.sysml"), model);
      writeFileSync(join(root, "DoDAF.sysml"), lib);
      for (const [p, doc] of diagrams.files) if (doc !== "invalid") writeFileSync(join(root, p), serializeDiagram(doc));
      for (const [p, c] of out) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), c); }
      const g = await gradeWorkspace(root);
      expect(g.checks.find((c) => c.id === "sv1-structure")!.details).toEqual([]);
    } finally { rmSync(root, { recursive: true, force: true }); }
  }, 30_000); // full DoDAF generation; slow CI runners exceed the 5 s default

  it("StdV-1 cites standards and DIV-2 lists only definitions with attributes", async () => {
    const { md, report } = await run(model);
    expect(report.gaps.filter((g) => g.view === "StdV-1")).toEqual([]);
    expect(md).not.toContain("| ApcoP25 |");
    expect(md).toContain("| DispatchOrder | unitCount |");
  });

  it("lists requirements with their satisfy links in SV-5a", async () => {
    const { md } = await run(model);
    expect(md).toMatch(/\*\*Requirements traceability\*\*[\s\S]*AnswerCallPromptly[\s\S]*\| CallAnsweringSystem \|/);
    expect(md).toContain("LocateCaller");
  });

  it("describes SV-4 as ungrouped and warns when no system performs the functions", async () => {
    const { md, report } = await run(model);
    expect(md).not.toContain("drawn inside the system that performs each one");
    expect(md).toContain("not grouped by system");
    expect(report.gaps.some((g) => g.view === "SV-4" && g.message.includes("allocate <function> to <system>"))).toBe(true);
  });

  it("makes SV-1 and SV-2 differ: SV-2 leaves out systems with no resource flow", async () => {
    const { diagrams } = await run(model);
    const sv1 = diagrams.files.get("Model-SV-1.sysmld");
    const sv2 = diagrams.files.get("Model-SV-2.sysmld");
    expect(sv1 !== "invalid" && sv2 !== "invalid" && sv1 && sv2 && sv2.nodes.length < sv1.nodes.length).toBe(true);
  });

  it("notes, without a gap, that CV-2 has no capability specialisation", async () => {
    const { report, md } = await run(model);
    expect(report.gaps.filter((g) => g.view === "CV-2")).toEqual([]);
    expect(report.views.find((v) => v.id === "CV-2")!.note).toContain("flat");
    expect(md).toContain("taxonomy is flat");
  });

  it("plan mode does not claim a diagram was created", async () => {
    const { report } = await run(model, true);
    const drawn = report.views.filter((v) => v.diagram);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.every((v) => v.diagramCreated === false)).toBe(true);
  });
});

describe("SV-4 with allocate fn to sys (#199)", () => {
  const src = `package M {
    private import DoDAF::*;
    package Sys {
      #System part def A { }
      #System part def B { }
      #SystemFunction action def F1 { }
      #SystemFunction action def F2 { }
      #SystemFunction action def F3 { }
      allocate F1 to A;
      allocate F2 to A;
      allocate F3 to B;
      flow f12 of Item from F1 to F2 { }
      flow f23 of Item from F2 to F3 { }
    }
  }`;
  it("draws each function inside its system and lists them per system", async () => {
    const { md, diagrams, report } = await run(src, false, "M");
    const sv4 = [...diagrams.files].find(([p]) => p.includes("SV-4"))![1];
    if (sv4 === "invalid") throw new Error("invalid");
    const idOf = (q: string) => sv4.nodes.find((n) => n.ref === q)?.id;
    expect(sv4.nodes.find((n) => n.ref === "M::Sys::F1")?.parent).toBe(idOf("M::Sys::A"));
    expect(sv4.nodes.find((n) => n.ref === "M::Sys::F3")?.parent).toBe(idOf("M::Sys::B"));
    expect(md).toContain("drawn inside the system that performs each one");
    expect(md).toContain("| A | F1, F2 |");
    expect(md).toContain("| B | F3 |");
    expect(report.gaps.some((g) => g.message.includes("not performed by any system"))).toBe(false);
  });
});

describe("StdV-1 with a tagged item def cited by ref usages (#199)", () => {
  it("does not make the ref usages standards and counts the def's id", async () => {
    const { md, report } = await run(`package M {
      private import DoDAF::*;
      #Standard item def Std { attribute id = "X-1"; doc /* A standard. */ }
      part def S { ref item std : Std; }
    }`, false, "M");
    expect(report.gaps.filter((g) => g.view === "StdV-1")).toEqual([]);
    expect(md).toMatch(/\| Std \| X-1 \|[^\n]*S \|/);
    expect(md).not.toContain("| std |");
  });
});
