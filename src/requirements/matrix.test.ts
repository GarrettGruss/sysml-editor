import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { type ModelReader } from "../shared/model/reader.js";
import { buildState } from "./view-model.js";
import { buildDocumentModel } from "./document-model.js";
import { featureValueText } from "./matrix-attributes.js";
import { buildMatrix, filterRows, matrixToCsv, matrixToMarkdown, traceLine, verificationMethodsOf } from "./matrix.js";

const URI = "file:///w/matrix.sysml";
const text = readFileSync(resolve(__dirname, "../../test/fixtures/requirements/verification-matrix.sysml"), "utf8");
async function setup(src = text) {
  const ix = await modelOf({ [URI]: src });
  expect(ix.getDocument(URI)!.errors).toEqual([]);
  return ix;
}
const matrix = (ix: ModelReader) => buildMatrix(ix, ix.findByQualifiedName("MiningSpec")[0]!, () => true);

describe("verification matrix", () => {
  test("rows are nested and numbered by ownership", async () => {
    const m = matrix(await setup());
    expect(m.rows.map((r) => `${r.number} ${r.id || r.name}`)).toEqual([
      "1 MFRD", "1.1 MFRQ01", "1.2 MFRQ02", "1.2.1 MFRQ02.1", "1.3 MFRQ03",
      "2 SYS1",
      "3 Standalone", "3.1 S1", "3.1.1 S1.1", "3.2 S2",
    ]);
    expect(m.rows.find((r) => r.id === "S1.1")!.depth).toBe(2);
  });

  test("the method is read from VerificationMethod metadata on the verification case", async () => {
    const ix = await setup();
    const m = matrix(ix);
    const r = m.rows.find((x) => x.id === "MFRQ01")!;
    expect(r.methods).toEqual(["test"]);
    expect(r.verifiedBy.map((v) => v.label)).toEqual(["OreExtractionTest"]);
    expect(m.rows.find((x) => x.id === "MFRQ02")!.methods).toEqual(["inspect"]);
    expect(m.rows.find((x) => x.id === "S1.1")!.methods).toEqual(["analyze"]);
    expect(m.rows.find((x) => x.id === "MFRQ03")!.methods).toEqual([]);
    expect(verificationMethodsOf(ix, ix.findByQualifiedName("MiningSpec::OreExtractionTest")[0]!)).toEqual(["test"]);
  });

  test("a method list and the definition's metadata are read", async () => {
    const ix = await setup(`package P { requirement r; part p { satisfy r; }
      verification def V { @VerificationMethod { kind = (VerificationMethodKind::demo, VerificationMethodKind::test); } objective { verify r; } }
      verification v : V; }`);
    expect(buildMatrix(ix, ix.findByQualifiedName("P")[0]!, () => true).rows[0]!.methods).toEqual(["demo", "test"]);
  });

  test("status counts a parent's satisfy for its children, and a usage's satisfy for the definition", async () => {
    const m = matrix(await setup());
    const by = (id: string) => m.rows.find((r) => r.id === id)!;
    expect(by("S1").status).toBe("no verification");
    const child = by("S1.1");
    expect(child.satisfiedBy.map((s) => [s.label, s.via])).toEqual([["rig", "S1 parentReq"]]);
    expect(child.status).toBe("covered");
    expect(by("S2").status).toBe("not satisfied");
    // the usage SYS1 is satisfied by the part; what its definition owns counts it
    expect(by("SYS1").satisfiedBy.map((s) => s.label)).toEqual(["frigate"]);
    expect(by("MFRQ01").satisfiedBy[0]).toMatchObject({ label: "frigate", via: "SYS1 frigateNeeds" });
    expect(by("MFRQ01").status).toBe("covered");
    expect(by("MFRQ02.1").status).toBe("covered");
    expect(by("MFRQ02.1").verifiedBy.map((v) => [v.label, v.via])).toEqual([["CargoInspection", "MFRQ02 cargoCapacity"]]);
    expect(by("MFRQ02.1").methods).toEqual(["inspect"]);
    expect(by("MFRQ03").status).toBe("no verification");
  });

  test("the summary counts each status and filters show only those rows", async () => {
    const m = matrix(await setup());
    expect(m.summary).toEqual({ total: 9, covered: 4, noVerification: 4, noMethod: 0, open: 0, notSatisfied: 1, partlySatisfied: 0, percentCovered: 44 });
    expect(filterRows(m.rows, "no verification").map((r) => r.id)).toEqual(["MFRD", "MFRQ03", "SYS1", "S1"]);
    expect(filterRows(m.rows, "not satisfied").map((r) => r.id)).toEqual(["S2"]);
    expect(filterRows(m.rows, "gaps").every((r) => r.kind === "requirement" && r.status !== "covered")).toBe(true);
    expect(filterRows(m.rows, "all")).toHaveLength(m.rows.length);
  });

  test("CSV and Markdown carry the same rows and columns; fields are escaped", async () => {
    const m = matrix(await setup());
    const csv = matrixToCsv(m.rows).trimEnd().split("\r\n");
    expect(csv[0]).toBe("Number,Id,Name,Satisfied by,Verification method,Verified by,Status");
    expect(csv).toHaveLength(m.rows.length + 1);
    expect(csv.find((l) => l.startsWith("1.1,MFRQ01"))).toBe("1.1,MFRQ01,oreExtraction,frigate (via SYS1 frigateNeeds) [1 of 1 usage],test,OreExtractionTest,covered");
    const md = matrixToMarkdown(m.rows).trimEnd().split("\n");
    expect(md).toHaveLength(m.rows.length + 2);
    expect(md[0]).toBe("| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |");
    expect(md.find((l) => l.startsWith("| 3.2 |"))).toBe("| 3.2 | S2 | lonely |  |  |  | not satisfied |");
    const ix = await setup(`package P { requirement <'a,"b"'> r; }`);
    expect(matrixToCsv(buildMatrix(ix, ix.findByQualifiedName("P")[0]!, () => true).rows)).toContain(`"a,""b"""`);
  });

  test("the trace line uses plain words for gaps", async () => {
    const m = matrix(await setup());
    const by = (id: string) => m.rows.find((r) => r.id === id)!;
    expect(traceLine(by("S2"))).toBe("Not satisfied yet · Not verified yet");
    expect(traceLine(by("MFRQ01"))).toBe("Satisfied by: frigate (via SYS1 frigateNeeds) · Verified by: OreExtractionTest");
  });

  test("a definition is satisfied only when every usage is; partly satisfied otherwise", async () => {
    const ix = await setup(`package P {
      requirement def D { requirement <'D1'> inner; }
      requirement <'U1'> u1 : D;
      requirement <'U2'> u2 : D;
      part p { satisfy u1; }
      verification def V { objective { verify D; } }
    }`);
    const m = buildMatrix(ix, ix.findByQualifiedName("P")[0]!, () => true);
    const by = (id: string) => m.rows.find((r) => r.id === id || r.name === id)!;
    for (const id of ["D", "D1"]) {
      expect(by(id).usages).toEqual({ satisfied: 1, total: 2 });
      expect(by(id).status).toBe("partly satisfied");
      expect(by(id).satisfiedBy.map((l) => [l.label, l.via])).toEqual([["p", "U1 u1"]]);
    }
    expect(m.summary.partlySatisfied).toBe(2);
    expect(filterRows(m.rows, "partly satisfied").map((r) => r.name)).toEqual(["D", "inner"]);
    expect(traceLine(by("D"))).toBe("Partly satisfied (1 of 2 usages) by p (via U1 u1) · Verified by: V");
    // the second usage is satisfied too: now the definition is
    const ix2 = await setup(`package P { requirement def D; requirement u1 : D; requirement u2 : D; part p { satisfy u1; satisfy u2; } }`);
    const r = buildMatrix(ix2, ix2.findByQualifiedName("P")[0]!, () => true).rows[0]!;
    expect(r.usages).toEqual({ satisfied: 2, total: 2 });
    expect(r.status).toBe("no verification");
  });

  test("a usage counts the verification of its definition unless it adds a claim of its own (#1054)", async () => {
    const ix = await setup(`package P {
      requirement def D { attribute level : ScalarValues::Integer; }
      requirement <'U1'> u1 : D;
      requirement <'U2'> u2 : D { doc /* its own text */ }
      requirement <'U3'> u3 : D { attribute :>> level = 3; }
      requirement <'U4'> u4 : D { require constraint { true } }
      requirement <'U5'> u5 : D { }
      requirement def E;
      requirement <'U6'> u6 : E;
      part p { satisfy u1; satisfy u2; satisfy u3; satisfy u4; satisfy u5; satisfy u6; }
      verification def V { objective { verify D; } }
      verification def W { objective { verify u5; } }
      constraint def C;
      requirement <'U7'> u7 : D { require C; }
      requirement <'U8'> u8 : D { requirement <'U81'> sub; }
      requirement <'U9'> u9 :>> u2 : D;
      requirement <'U10'> u10 : D { subject s; }
      requirement def M { verification m { @VerificationCases::VerificationMethod { kind = VerificationCases::VerificationMethodKind::test; } objective { verify M; } } }
      requirement <'U11'> u11 : M;
      requirement def N { verification n { objective { verify N; } } verification n2 { @VerificationCases::VerificationMethod { kind = VerificationCases::VerificationMethodKind::test; } objective { verify N; } } }
      requirement <'U12'> u12 : N;
      part p2 { satisfy u7; satisfy u8; satisfy u9; satisfy u10; satisfy u11; satisfy u12; }
    }`);
    const m = buildMatrix(ix, ix.findByQualifiedName("P")[0]!, () => true);
    const by = (id: string) => m.rows.find((r) => r.id === id)!;
    const verified = (id: string) => by(id).verifiedBy.map((l) => [l.label, l.via ?? null]);
    // no content of its own: the verification of the definition counts
    expect(verified("U1")).toEqual([["V", "D"]]);
    expect(by("U1").status).toBe("no method");
    // its own text, attribute value or constraint: a different claim, not verified
    for (const id of ["U2", "U3", "U4", "U7", "U8", "U81", "U9"]) {
      expect(verified(id)).toEqual([]);
      expect(by(id).status).toBe("no verification");
    }
    // a subject alone is no claim; a scenario inside the definition counts, and each needs a method
    expect(verified("U10")).toEqual([["V", "D"]]);
    expect([verified("U11"), by("U11").status]).toEqual([[["m", "M"]], "covered"]);
    expect([verified("U12"), by("U12").status]).toEqual([[["n", "N"], ["n2", "N"]], "no method"]);
    // its own verify wins over the definition's
    expect(verified("U5")).toEqual([["W", null]]);
    // a definition nobody verifies gives nothing
    expect(verified("U6")).toEqual([]);
  });

  test("VerificationMethod is read in every form, through specializations, and not from comments", { timeout: 60000 }, async () => {
    const methods = async (body: string, extra = "") => {
      const ix = await modelOf({ [URI]: `package P { ${extra} verification def V ${body} }` });
      return verificationMethodsOf(ix, ix.findByQualifiedName("P::V")[0]!);
    };
    expect(await methods("{ metadata vm : VerificationMethod { kind = VerificationMethodKind::demo; } }")).toEqual(["demo"]);
    expect(await methods("{ metadata VerificationMethod { kind = VerificationMethodKind::analyze; } }")).toEqual(["analyze"]);
    expect(await methods("{ @vm : VerificationMethod { kind = VerificationMethodKind::inspect; } }")).toEqual(["inspect"]);
    expect(await methods("{ @VerificationCases::VerificationMethod { kind = VerificationMethodKind::test; } }")).toEqual(["test"]);
    expect(await methods("{ @VM { kind = VerificationMethodKind::test; } }", "alias VM for VerificationCases::VerificationMethod;")).toEqual(["test"]);
    expect(await methods("{ @Other { kind = VerificationMethodKind::test; } }")).toEqual([]);
    expect(await methods("{ @VerificationMethod { /* kind = test */ // kind = demo\n kind = VerificationMethodKind::inspect; } }")).toEqual(["inspect"]);
    expect(await methods("{ doc /* @VerificationMethod { kind = test; } */ }")).toEqual([]);
    expect(await methods("{ @VerificationMethod { kind = (VerificationMethodKind::demo, VerificationMethodKind::test); } }")).toEqual(["demo", "test"]);
    // through the definition the case is typed by and the definitions that one specializes (a cycle ends)
    const ix = await modelOf({ [URI]: `package P { verification def A :> B { @VerificationMethod { kind = VerificationMethodKind::demo; } } verification def B :> A { @VerificationMethod { kind = VerificationMethodKind::test; } } verification def C :> A; verification c : C; }` });
    expect(verificationMethodsOf(ix, ix.findByQualifiedName("P::c")[0]!)).toEqual(["demo", "test"]);
  });

  test("CSV cells that look like formulas are neutralised", async () => {
    const ix = await setup(`package P { requirement <'=1+1'> r; requirement <'-x'> q; requirement <'@a'> a; requirement <'+b'> b; }`);
    const csv = matrixToCsv(buildMatrix(ix, ix.findByQualifiedName("P")[0]!, () => true).rows);
    for (const f of ["'=1+1", "'-x", "'@a", "'+b"]) expect(csv).toContain("," + f + ",");
  });
  test("a requirement and a section have the same number in the matrix and in the document", async () => {
    const src = "package P {\n  requirement <'A'> a;\n  package S {\n    requirement <'B'> b {\n      requirement <'C'> c;\n    }\n  }\n  requirement <'D'> d;\n}";
    const ix = await setup(src);
    const root = ix.findByQualifiedName("P")[0]!;
    const doc = buildDocumentModel(ix, root);
    const fromDoc = new Map(doc.toc.map((t) => [t.qualifiedName, t.number]));
    const rows = buildMatrix(ix, root, () => true).rows;
    expect(rows.length).toBe(5);
    for (const r of rows) expect(r.number, r.qn).toBe(fromDoc.get(r.qn));
    expect(rows.map((r) => r.number)).toEqual(["1", "2", "2.1", "2.1.1", "3"]);
  });
  test("matrix rows carry the requirement's doc text, as the document view does (#872)", async () => {
    const ix = await setup("package P {\n  requirement <'A'> a { doc /* The A text. */ }\n  requirement <'B'> b;\n}");
    const st = buildState(ix, { kind: "package", qualifiedName: "P" });
    const rows = st.matrix!.rows;
    expect(rows.find((r) => r.id === "A")!.text).toBe("The A text.");
    expect(rows.find((r) => r.id === "B")!.text).toBeUndefined();
  });
  test("the document items carry the matrix status and trace line, not a second calculation", async () => {
    const ix = await setup();
    const st = buildState(ix, { kind: "package", qualifiedName: "MiningSpec" });
    const rows = new Map(st.matrix!.rows.filter((r) => r.kind === "requirement").map((r) => [r.qn, r]));
    const items: { qn: string; status?: string; trace?: string }[] = [];
    const walkItems = (l: any[]) => l.forEach((b) => { if (b.kind === "item") { items.push(b); walkItems(b.children); } });
    const walkSec = (s: any) => { walkItems(s.blocks); s.children.forEach(walkSec); };
    walkItems(st.document!.blocks);
    st.document!.sections.forEach(walkSec);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) {
      expect(it.status, it.qn).toBe(rows.get(it.qn)!.status);
      expect(it.trace, it.qn).toBe(traceLine(rows.get(it.qn)!));
    }
  });
});

describe("attribute columns", () => {
  const src = `package P {
  requirement def Base { attribute a : ScalarValues::String; attribute b : ScalarValues::Integer = 3; }
  requirement <'R1'> one : Base { attribute :>> a = "x"; }
  requirement <'R2'> two : Base;
}`;
  test("collects declared attributes, redefinitions and defaults; exports them after the seven columns", async () => {
    const ix = await modelOf({ "file:///w/p.sysml": src });
    const m = buildMatrix(ix, ix.findByQualifiedName("P")[0]!, () => true);
    expect(m.attributeColumns).toEqual(["a", "b"]);
    const by = Object.fromEntries(m.rows.map((r) => [r.id || r.name, r.attributes]));
    expect(by.R1).toEqual({ a: "x", b: "3" });
    expect(by.R2).toEqual({ b: "3" });
    const csv = matrixToCsv(m.rows, ["b", "a"]).split("\r\n");
    expect(csv[0]).toBe("Number,Id,Name,Satisfied by,Verification method,Verified by,Status,b,a");
    expect(csv.find((l) => l.includes(",R2,"))).toMatch(/,3,$/);
    expect(matrixToMarkdown(m.rows, ["a"]).split("\n")[1]).toBe("| --- | --- | --- | --- | --- | --- | --- | --- |");
    expect(matrixToCsv(m.rows).split("\r\n")[0]).toBe("Number,Id,Name,Satisfied by,Verification method,Verified by,Status");
  });
  test("featureValueText reads values and ignores comments", async () => {
    expect(featureValueText("attribute x : T = 5 /* c */ [kg]; // z")).toBe("5 [kg]");
    expect(featureValueText('attribute :>> s = "a;b {c}";')).toBe("a;b {c}");
    expect(featureValueText("attribute x : T;")).toBeUndefined();
    expect(featureValueText("attribute x { attribute y = 1; }")).toBeUndefined();
    expect(featureValueText("attribute x = a == b;")).toBe("a == b");
    expect(featureValueText("attribute b : Integer default 3;")).toBe("3");
    expect(featureValueText('attribute b : String default = "q r";')).toBe("q r");
    expect(featureValueText("attribute b : Integer := 4;")).toBe("4");
    expect(featureValueText("attribute defaultValue : Integer;")).toBeUndefined();
  });
});

describe("NASA SE library", () => {
  test("NasaRequirement gives the six Table D-1 columns, in declaration order", async () => {
    const lib = readFileSync(resolve(__dirname, "../../resources/nasa-se/NasaSE.sysml"), "utf8");
    const ix = await modelOf({ "file:///w/NasaSE.sysml": lib, "file:///w/m.sysml": `package M { requirement dispatchTime : NasaSE::NasaRequirement { attribute :>> successCriteria = "95% within 60 s"; attribute :>> phase = NasaSE::VerificationPhase::qualification; } }` });
    expect(ix.getDocument("file:///w/NasaSE.sysml")!.errors).toEqual([]);
    const m = buildMatrix(ix, ix.findByQualifiedName("M")[0]!, () => true);
    expect(m.attributeColumns).toEqual(["successCriteria", "facility", "phase", "acceptanceRequirement", "preflightAcceptance", "performingOrganization"]);
    expect(m.rows[0]!.attributes).toEqual({ successCriteria: "95% within 60 s", phase: "NasaSE::VerificationPhase::qualification" });
  });
});

describe("status no method (D274)", () => {
  const SRC = `package Cli {
    part def Impl; part impl : Impl;
    requirement <'A'> a { verification <'A.1'> a1 { @VerificationMethod { kind = VerificationMethodKind::test; } objective { verify a; } } }
    requirement <'B'> b { verification <'B.1'> b1 { objective { verify b; } } }
    verification def Insp { @VerificationMethod { kind = VerificationMethodKind::inspect; } }
    requirement <'C'> c;
    verification <'C.1'> c1 : Insp { objective { verify c; } }
    requirement <'D'> d { verification <'D.1'> d1 { objective { verify d; } } }
    satisfy a by impl; satisfy b by impl; satisfy c by impl;
  }`;
  test("a satisfied requirement whose cases name no method is a gap; the definition of a case counts", async () => {
    const ix = await setup(SRC);
    const m = buildMatrix(ix, ix.findByQualifiedName("Cli")[0]!, () => true);
    const status = (id: string) => m.rows.find((r) => r.id === id)!.status;
    expect([status("A"), status("B"), status("C"), status("D")]).toEqual(["covered", "no method", "covered", "not satisfied"]);
    expect(m.summary).toMatchObject({ covered: 2, noMethod: 1, notSatisfied: 1 });
    expect(filterRows(m.rows, "no method").map((r) => r.id)).toEqual(["B"]);
    expect(filterRows(m.rows, "gaps").map((r) => r.id)).toEqual(["B", "D"]);
    expect(traceLine(m.rows.find((r) => r.id === "B")!)).toBe("Satisfied by: impl · Verification method missing");
    // A case inside is shown as a scenario and not named again, as in the export.
    expect(traceLine(m.rows.find((r) => r.id === "A")!)).toBe("Satisfied by: impl");
    expect(traceLine(m.rows.find((r) => r.id === "C")!)).toBe("Satisfied by: impl · Verified by: c1");
  });

  // The same model and statuses as in `matrix_needs_a_method_on_every_scenario` (tools_service.rs).
  const RULE = `package Cli {
    part def Impl; part impl : Impl;
    requirement <'TWO'> two {
      verification t1 { @VerificationMethod { kind = VerificationMethodKind::test; } objective { verify two; } }
      verification t2 { objective { verify two; } }
    }
    requirement <'MIX'> mix {
      verification m1 { objective { verify mix; } }
      requirement <'KID'> kid;
    }
    requirement <'OUT'> outer;
    requirement <'BARE'> bare;
    requirement <'LOOSE'> loose { verification l1; }
    verification e1 { @VerificationMethod { kind = VerificationMethodKind::demo; } objective { verify mix; verify outer; verify loose; } }
    verification e2 { objective { verify outer; verify bare; } }
    satisfy two by impl; satisfy mix by impl; satisfy outer by impl; satisfy bare by impl; satisfy loose by impl;
  }`;
  test("every scenario needs a method; of the cases elsewhere one is enough", async () => {
    const ix = await setup(RULE);
    const m = buildMatrix(ix, ix.findByQualifiedName("Cli")[0]!, () => true);
    expect(m.rows.map((r) => [r.id, r.status])).toEqual([["TWO", "no method"], ["MIX", "no method"], ["KID", "no method"], ["OUT", "covered"], ["BARE", "no method"], ["LOOSE", "no method"]]);
    const line = (id: string) => traceLine(m.rows.find((r) => r.id === id)!);
    expect(line("TWO")).toBe("Satisfied by: impl · Verification method missing");
    expect(line("MIX")).toBe("Satisfied by: impl · Verified by: e1 · Verification method missing");
    // The case stands inside the parent, not here: it is named.
    expect(line("KID")).toContain("Verified by: m1 (via MIX mix), e1 (via MIX mix)");
    expect(line("OUT")).toBe("Satisfied by: impl · Verified by: e1, e2");
  });
});
