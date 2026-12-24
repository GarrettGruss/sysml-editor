import { describe, expect, test } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { buildDocumentModel } from "./document-model.js";
import { documentToMarkdown } from "./document-markdown.js";
import { buildMatrix } from "./matrix.js";
import { buildState } from "./view-model.js";
import { annotations, artifactsOf, ownAttributeValues, planned } from "./planning.js";
import { resolveArtifactPath } from "./artifact-path.js";

const URI = "file:///w/pl.sysml";
// The same model as `PLANNED` in crates/sysml-core/tests/tools_service.rs: both sides give the same text.
const PLANNED = `package Pl {
    private import ScalarValues::*;
    item def Artifact { attribute path : String; attribute role : String; }
    requirement def Risky { attribute risk : String; }
    item sch : Artifact {
        attribute :>> path = "a/b.json";
        attribute :>> role = "contract";
        @StatusInfo { status = StatusKind::tbc; }
    }
    requirement <'PL-1'> New : Risky {
        doc /* The new text. */
        @StatusInfo { status = StatusKind::open; }
        @Rationale { text = "Because \\"x\\" and a \\\\ slash."; }
        @Issue { text = "Who decides?"; }
        attribute :>> risk = "high";
        verification <'PL-1.1'> Case { doc /* WHEN a THEN b */ @StatusInfo { status = StatusKind::open; } @Rationale { text = "not yet"; } }
    }
    metadata Rationale about New { text = "Second reason."; }
    dependency from New to sch;
    requirement <'PL-2'> Old { doc /* The old text. */ }
    part impl;
    satisfy Old by impl;
}
`;
async function setup(src = PLANNED) {
  const ix = await modelOf({ [URI]: src });
  expect(ix.getDocument(URI)!.errors).toEqual([]);
  return ix;
}

describe("planning values", () => {
  test("annotation values are read without quotes and escapes, several of them, and the about form", async () => {
    const ix = await setup();
    const n = ix.findByQualifiedName("Pl::New")[0]!;
    const notes = annotations(ix, n);
    expect(notes.map((a) => [a.name, a.about])).toEqual([["StatusInfo", false], ["Rationale", false], ["Issue", false], ["Rationale", true]]);
    expect(notes[1]!.values).toEqual([["text", 'Because "x" and a \\ slash.']]);
    const p = planned(ix, n);
    expect(p).toEqual({ status: "open", rationale: ['Because "x" and a \\ slash.', "Second reason."], issue: ["Who decides?"] });
  });
  test("an annotation without values has none, and an element without annotations is empty", async () => {
    const ix = await setup("package A { metadata def Tag; part x { @Tag; } }");
    const x = ix.findByQualifiedName("A::x")[0]!;
    expect(annotations(ix, x).map((a) => [a.name, a.values])).toEqual([["Tag", []]]);
    expect(planned(ix, x)).toEqual({ rationale: [], issue: [] });
  });
  test("attributes that an element gives a value, and artifacts by their path and role", async () => {
    const ix = await setup();
    expect(ownAttributeValues(ix, ix.findByQualifiedName("Pl::sch")[0]!)).toEqual([["path", "a/b.json"], ["role", "contract"]]);
    expect(artifactsOf(ix, ix.findByQualifiedName("Pl::New")[0]!).map((a) => [a.name, a.role, a.status, a.path])).toEqual([["sch", "contract", "tbc", "a/b.json"]]);
    expect(artifactsOf(ix, ix.findByQualifiedName("Pl::Old")[0]!)).toEqual([]);
  });
});

describe("document and matrix show planned work", () => {
  test("the export shows status, reasons, attributes, artifacts and scenario status; an element without any looks as before", async () => {
    const ix = await setup();
    const t = documentToMarkdown(buildDocumentModel(ix, ix.findByQualifiedName("Pl")[0]!)).text;
    expect(t).toContain("**PL-1 New** (requirement, open) <!-- qn: Pl::New -->");
    expect(t).toContain('- Rationale: Because "x" and a \\ slash.');
    expect(t).toContain("- Rationale: Second reason.");
    expect(t).toContain("- Issue: Who decides?");
    expect(t).toContain("- risk: high");
    expect(t).toContain("- **sch** (contract, tbc) a/b.json <!-- qn: Pl::sch -->");
    expect(t).toContain("- **PL-1.1 Case** (open) <!-- qn: Pl::New::Case -->");
    expect(t).toContain("  Rationale: not yet");
    expect(t).toContain("**PL-2 Old** (requirement) <!-- qn: Pl::Old -->");
    expect(t).not.toContain("Status");
  });
  test("an open requirement is neither covered nor a gap, and counted by itself", async () => {
    let src = "package M {\n";
    for (let i = 1; i <= 12; i++) src += `requirement <'M-${i}'> R${i} { verification V${i} { @VerificationMethod { kind = VerificationMethodKind::test; } objective { verify R${i}; } } }\n part p${i};\n satisfy R${i} by p${i};\n`;
    src += "requirement <'M-13'> Open1 { @StatusInfo { status = StatusKind::open; } }\n}\n";
    const ix = await setup(src);
    const m = buildMatrix(ix, ix.findByQualifiedName("M")[0]!, () => true);
    expect(m.rows.find((r) => r.id === "M-13")!.status).toBe("open");
    expect(m.summary).toMatchObject({ total: 13, covered: 12, open: 1, notSatisfied: 0, percentCovered: 100 });
  });
  test("the status comes from the nearest owner that has one", async () => {
    const ix = await setup("package M { package Planned { @StatusInfo { status = StatusKind::open; } requirement <'M-1'> A; requirement <'M-2'> B { @StatusInfo { status = StatusKind::done; } } } }");
    const m = buildMatrix(ix, ix.findByQualifiedName("M")[0]!, () => true);
    expect(m.rows.filter((r) => r.kind === "requirement").map((r) => [r.id, r.status])).toEqual([["M-1", "open"], ["M-2", "not satisfied"]]);
  });
  test("the page gets the status, reasons, attributes, files and the status of a scenario", async () => {
    const ix = await setup();
    const s = buildState(ix, { kind: "package", qualifiedName: "Pl" } as never, () => true) as { document?: { blocks: { kind: string; qn?: string; planning?: unknown; artifacts?: unknown; attributes?: unknown; scenarios?: { planning?: unknown }[]; status?: string }[] } };
    const it = s.document!.blocks.find((b) => b.qn === "Pl::New")!;
    expect(it.planning).toEqual({ status: "open", rationale: ['Because "x" and a \\ slash.', "Second reason."], issue: ["Who decides?"] });
    expect(it.artifacts).toEqual([{ qn: "Pl::sch", name: "sch", role: "contract", status: "tbc", path: "a/b.json" }]);
    expect(it.attributes).toEqual([["risk", "high"]]);
    expect(it.status).toBe("open");
    expect(it.scenarios![0]!.planning).toEqual({ status: "open", rationale: ["not yet"] });
  });
});

describe("where an artifact is opened from", () => {
  const roots = ["file:///w"];
  test("the path starts at the folder of the SysML file", () => {
    expect(resolveArtifactPath("file:///w/arch/cli.sysml", "cli/x.schema.json", roots)).toEqual({ uri: "file:///w/arch/cli/x.schema.json", html: false });
    expect(resolveArtifactPath("file:///w/arch/cli.sysml", "../docs/m.html", roots)).toEqual({ uri: "file:///w/docs/m.html", html: true });
  });
  test("a path outside the workspace, absolute, or with a scheme is refused", () => {
    for (const p of ["../../etc/passwd", "/etc/passwd", "https://x.test/a.html", "C:\\a.txt", "a/../../../b", ""]) {
      expect(resolveArtifactPath("file:///w/arch/cli.sysml", p, roots), p).toHaveProperty("error");
    }
  });
});
