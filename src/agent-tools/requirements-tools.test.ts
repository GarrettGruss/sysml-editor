import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildState } from "../requirements/view-model.js";
import { describe, expect, it } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { ToolError, invokeTool, toolDefinitions, type ToolContext } from "./index.js";
import { lmToolManifest } from "../mcp/tool-contract.js";

const ROOT = "file:///w/";
const URI = ROOT + "spec.sysml";
const MODEL = `package VehicleSpec {
  private import DocumentAnnotations::*;
  @DocumentRoot { title = "Vehicle SRS"; version = "2"; }
  package 'Performance Requirements' {
    doc /* Scope of performance. */
    requirement <'R3'> massLimit { doc /* Mass --> shall be low. */ }
    requirement <'R4'> chassisMass;
    part def TestRig;
    verification def weigh {
      objective {
        verify massLimit;
      }
    }
  }
  package Glossary { @Appendix; doc /* Terms. */ }
}
`;

function setup(trusted = true) {
  const host = new FakeHost();
  host.addDocument(URI, MODEL);
  const service = new ModelService(host);
  const ctx: ToolContext = {
    index: host.index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: (p) => (host.index.getDocument(ROOT + p) ? ROOT + p : undefined),
    edits: { service, isTrusted: () => trusted, diagramUri: async () => { throw new ToolError("no diagrams"); } },
  };
  return { host, ctx };
}
const call = (ctx: ToolContext, name: string, input: unknown) => Promise.resolve(invokeTool(name, input, ctx));

describe("sysml_read_requirements_document", () => {
  it("returns Markdown with numbering, a table of contents, qualified-name markers and appendices", async () => {
    const { ctx } = setup();
    const r = await call(ctx, "sysml_read_requirements_document", { package: "VehicleSpec" });
    expect(r.isError).toBeUndefined();
    const t = r.text;
    expect(t).toMatch(/^# Vehicle SRS <!-- qn: VehicleSpec -->/);
    expect(t).toContain("Version 2");
    expect(t).toContain("## Table of contents");
    expect(t).toContain("- 1 Performance Requirements\n- Appendix A Glossary");
    expect(t).toContain("## 1 Performance Requirements <!-- qn: VehicleSpec::'Performance Requirements' -->");
    expect(t).toContain("Scope of performance.");
    expect(t).toContain("1.1 **R3 massLimit** (requirement) <!-- qn: VehicleSpec::'Performance Requirements'::massLimit -->");
    expect(t).toContain("- Verified by: weigh");
    expect(t).toContain("Model elements: part def TestRig, verification def weigh");
    expect(t).toContain("## Appendix A Glossary <!-- qn: VehicleSpec::Glossary -->");
    // untrusted text cannot forge or close a marker
    expect(t).toContain("Mass --&gt; shall be low.");
    expect(t).not.toContain("Mass --> shall");
    expect(t.indexOf("## Appendix A Glossary")).toBeGreaterThan(t.indexOf("## 1 Performance Requirements"));
  });
  it("renders nested requirements under their parent, numbered like the matrix", async () => {
    const host = new FakeHost();
    host.addDocument(URI, `package P { requirement top { requirement a { requirement a1; } requirement b; } }`);
    const ctx: ToolContext = { index: host.index, uriToPath: () => undefined, pathToUri: () => undefined };
    const t = (await call(ctx, "sysml_read_requirements_document", { package: "P" })).text;
    const at = (s: string) => t.indexOf(s);
    expect(at("1 **top**")).toBeGreaterThan(-1);
    expect(at("1.1 **a**")).toBeGreaterThan(at("1 **top**"));
    expect(at("1.1.1 **a1**")).toBeGreaterThan(at("1.1 **a**"));
    expect(at("1.2 **b**")).toBeGreaterThan(at("1.1.1 **a1**"));
  });
  it("matrix rolls up children and shows redefined attribute values once", async () => {
    const host = new FakeHost();
    host.addDocument(URI, `package Spec {
  part def Impl;
  enum def St { done; todo; }
  requirement def Cap { attribute area : ScalarValues::String; }
  requirement def Sp { attribute status : St; }
  part impl : Impl;
  requirement <'C'> cap : Cap {
    :>> area = "tables";
    requirement <'C1'> one : Sp { :>> status = St::done; requirement <'C1.1'> crit : Sp { :>> status = St::todo; } }
    requirement <'C2'> two : Sp { :>> status = St::done; }
  }
  satisfy cap::one by impl;
  satisfy cap::two by impl;
}`);
    const ctx: ToolContext = { index: host.index, uriToPath: () => undefined, pathToUri: () => undefined };
    const v = JSON.parse((await call(ctx, "sysml_read_verification_matrix", { package: "Spec" })).text);
    const row = (id: string) => v.rows.find((r: { id: string }) => r.id === id);
    expect(row("C").status).toBe("no verification");
    expect(row("C").satisfiedBy[0].via).toBe("children");
    expect(row("C").attributes.area).toBe("tables");
    expect(row("C1").attributes.status).toBe("St::done");
    expect(row("C1.1").attributes.status).toBe("St::todo");
    expect(v.columns.filter((c: string) => c.toLowerCase() === "status")).toHaveLength(1);
  });
  it("works in an untrusted workspace and refuses unknown packages", async () => {
    const { ctx } = setup(false);
    expect((await call(ctx, "sysml_read_requirements_document", { package: "VehicleSpec" })).isError).toBeUndefined();
    expect((await call(ctx, "sysml_read_requirements_document", { package: "Nope" })).isError).toBe(true);
  });
  it("is bounded", async () => {
    const host = new FakeHost();
    host.addDocument(URI, "package Big {\n" + Array.from({ length: 4000 }, (_v, i) => `  requirement r${i} { doc /* ${"text ".repeat(10)} */ }`).join("\n") + "\n}\n");
    const r = await call({ index: host.index, uriToPath: (u) => u, pathToUri: (p) => p }, "sysml_read_requirements_document", { package: "Big" });
    expect(r.text.length).toBeLessThan(61000);
    expect(r.text).toContain("[Truncated at 60000 characters");
  });
});

describe("requirement edit tools", () => {
  it("create_requirement, verify and derivation", async () => {
    const { host, ctx } = setup();
    const c = await call(ctx, "sysml_create_requirement", { owner: "VehicleSpec::'Performance Requirements'", name: "rangeReq", id: "R9", documentation: "Range." });
    expect(c.isError, c.text).toBeUndefined();
    expect(host.buffers.get(URI)).toContain("requirement <'R9'> rangeReq {");
    const v = await call(ctx, "sysml_create_relationship", { kind: "verify", requirement: "VehicleSpec::'Performance Requirements'::chassisMass", verificationCase: "VehicleSpec::'Performance Requirements'::weigh" });
    expect(v.isError, v.text).toBeUndefined();
    expect(host.buffers.get(URI)).toContain("verify massLimit;\n        verify chassisMass;");
    const n = await call(ctx, "sysml_create_relationship", { kind: "verify", requirement: "VehicleSpec::'Performance Requirements'::rangeReq", newVerificationCase: "checkRange" });
    expect(n.isError, n.text).toBeUndefined();
    expect(host.buffers.get(URI)).toContain("verification checkRange {");
    const d = await call(ctx, "sysml_create_relationship", { kind: "derivation", original: "VehicleSpec::'Performance Requirements'::massLimit", derived: ["VehicleSpec::'Performance Requirements'::chassisMass"] });
    expect(d.isError, d.text).toBeUndefined();
    expect(host.buffers.get(URI)).toMatch(/end #original ::> massLimit;\n\s+end #derive ::> chassisMass;/);
    expect((await call(ctx, "sysml_create_relationship", { kind: "verify", requirement: "VehicleSpec::'Performance Requirements'::massLimit" })).isError).toBe(true);
    expect((await call(ctx, "sysml_create_relationship", { kind: "derivation", original: "VehicleSpec::'Performance Requirements'::massLimit", derived: [] })).isError).toBe(true);
  });
  it("write tools are refused in an untrusted workspace", async () => {
    const { host, ctx } = setup(false);
    for (const [name, input] of [
      ["sysml_create_requirement", { owner: "VehicleSpec", name: "x" }],
      ["sysml_create_relationship", { kind: "derivation", original: "VehicleSpec::'Performance Requirements'::massLimit", derived: ["VehicleSpec::'Performance Requirements'::chassisMass"] }],
      ["sysml_create_relationship", { kind: "verify", requirement: "VehicleSpec::'Performance Requirements'::massLimit", newVerificationCase: "z" }],
    ] as const) {
      const r = await call(ctx, name, input);
      expect(r.isError).toBe(true);
      expect(r.text).toMatch(/not trusted/);
    }
    expect(host.buffers.get(URI)).toBe(MODEL);
  });
  it("agent derivation text equals the editor's service operation", async () => {
    const g = new FakeHost();
    g.addDocument(URI, MODEL);
    const q = (qn: string) => g.index.findByQualifiedName(qn)[0]!;
    const res = await new ModelService(g).derive(q("VehicleSpec::'Performance Requirements'::massLimit"), [q("VehicleSpec::'Performance Requirements'::chassisMass")]);
    expect(res.ok).toBe(true);
    const { host, ctx } = setup();
    await call(ctx, "sysml_create_relationship", { kind: "derivation", original: "VehicleSpec::'Performance Requirements'::massLimit", derived: ["VehicleSpec::'Performance Requirements'::chassisMass"] });
    expect(host.buffers.get(URI)).toBe(g.buffers.get(URI));
    expect(host.buffers.get(URI)).not.toBe(MODEL);
  });
  it("the new tools are in the manifest with the right tags", () => {
    const m = lmToolManifest();
    expect(m.find((t) => t.name === "sysml_read_requirements_document")!.tags).toContain("read-only");
    expect(m.find((t) => t.name === "sysml_create_requirement")!.tags).toContain("edits-model");
    expect(toolDefinitions.filter((t) => !t.readOnly).every((t) => m.find((x) => x.name === t.name)!.tags.includes("read-only") === false)).toBe(true);
  });
});

describe("requirement tools with hostile input", () => {
  const PR = "VehicleSpec::'Performance Requirements'";
  it("writes ids with spaces, quotes, backslashes and > quoted, and the real parser reads them back", async () => {
    const ids = ["R 1", "a'b", "back\\slash", "x>y", "say \"hi\"", "end\\", "'"];
    for (const id of ids) {
      const { host, ctx } = setup();
      const r = await call(ctx, "sysml_create_requirement", { owner: PR, name: "hostile", id, documentation: "text */ here" });
      expect(r.isError, `${id}: ${r.text}`).toBeUndefined();
      const text = host.buffers.get(URI)!;
      expect(defaultDocumentParser(URI, text).errors, `${id}\n${text}`).toEqual([]);
      const ix = new ModelIndex();
      ix.setDocument(URI, text);
      const el = ix.findByQualifiedName(`${PR}::hostile`)[0]!;
      expect(el.shortName).toBe(id);
      expect(el.documentation).toBe("text *\\/ here");
    }
  });
  it("writes <'R 1'> with correct quoting", async () => {
    const { host, ctx } = setup();
    await call(ctx, "sysml_create_requirement", { owner: PR, name: "spaced", id: "R 1" });
    expect(host.buffers.get(URI)).toContain("requirement <'R 1'> spaced;");
  });
  it("hostile qualified names are refused without changing anything", async () => {
    const { host, ctx } = setup();
    for (const owner of ["a'b", "VehicleSpec::", "::", "VehicleSpec::'", "'Perf'::x", "x".repeat(300), "A::'B::C'", "a\nb"]) {
      const r = await call(ctx, "sysml_create_requirement", { owner, name: "x" });
      expect(r.isError, owner).toBe(true);
    }
    expect((await call(ctx, "sysml_read_requirements_document", { package: "'" })).isError).toBe(true);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });
  it("names that are not names are refused", async () => {
    const { host, ctx } = setup();
    for (const name of ["a b\nc", "x;", "}", "a'b"]) {
      const r = await call(ctx, "sysml_create_requirement", { owner: PR, name });
      if (!r.isError) {
        const text = host.buffers.get(URI)!;
        expect(defaultDocumentParser(URI, text).errors, name).toEqual([]);
      }
    }
  });
  it("very long strings are rejected by the schema or written validly", async () => {
    const { host, ctx } = setup();
    expect((await call(ctx, "sysml_create_requirement", { owner: PR, name: "x".repeat(5000) })).isError).toBe(true);
    expect((await call(ctx, "sysml_create_requirement", { owner: PR, name: "ok", documentation: "y".repeat(200000) })).isError).toBe(true);
    expect((await call(ctx, "sysml_create_requirement", { owner: "x".repeat(100000), name: "ok" })).isError).toBe(true);
    const long = await call(ctx, "sysml_create_requirement", { owner: PR, name: "longText", documentation: "word ".repeat(5000) });
    expect(long.isError, long.text.slice(0, 200)).toBeUndefined();
    expect(defaultDocumentParser(URI, host.buffers.get(URI)!).errors).toEqual([]);
  });
  it("kinds outside the enum and a verification case that is not one are refused", async () => {
    const { host, ctx } = setup();
    expect((await call(ctx, "sysml_create_relationship", { kind: "refine", requirement: `${PR}::massLimit` })).isError).toBe(true);
    const r = await call(ctx, "sysml_create_relationship", { kind: "verify", requirement: `${PR}::chassisMass`, verificationCase: `${PR}::TestRig` });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/not a verification case/);
    const r2 = await call(ctx, "sysml_create_relationship", { kind: "verify", requirement: `${PR}::TestRig`, newVerificationCase: "v2" });
    expect(r2.isError).toBe(true);
    const r3 = await call(ctx, "sysml_create_relationship", { kind: "derivation", original: `${PR}::TestRig`, derived: [`${PR}::chassisMass`] });
    expect(r3.isError).toBe(true);
    expect(host.buffers.get(URI)).toBe(MODEL);
  });
});

describe("sysml_read_verification_matrix", () => {
  const FIXTURE = readFileSync(resolve(__dirname, "../../test/fixtures/requirements/verification-matrix.sysml"), "utf8");
  function matrixSetup() {
    const host = new FakeHost();
    host.addDocument(URI, FIXTURE);
    const ctx: ToolContext = { index: host.index, uriToPath: (u) => u, pathToUri: (p) => p };
    return { host, ctx };
  }
  it("returns one row per requirement with satisfied by, method, verified by and status, as the editor shows them", async () => {
    const { host, ctx } = matrixSetup();
    const r = await call(ctx, "sysml_read_verification_matrix", { package: "MiningSpec" });
    expect(r.isError).toBeUndefined();
    const out = JSON.parse(r.text);
    const req = out.rows.filter((x: { kind: string }) => x.kind === "requirement");
    expect(req).toHaveLength(9);
    expect(out.summary).toMatchObject({ total: 9, covered: 4, noVerification: 4, notSatisfied: 1 });
    const q1 = req.find((x: { id: string }) => x.id === "MFRQ01");
    expect(q1).toMatchObject({ number: "1.1", methods: ["test"], status: "covered" });
    expect(q1.verifiedBy.map((v: { label: string }) => v.label)).toEqual(["OreExtractionTest"]);
    expect(q1.satisfiedBy[0]).toMatchObject({ label: "frigate", via: "SYS1 frigateNeeds" });
    // the same rows as the editor's view model
    const state = buildState(host.index, { kind: "package", qualifiedName: "MiningSpec" }, () => true);
    expect(state.matrix!.rows).toEqual(out.rows);
    expect((await call(ctx, "sysml_read_verification_matrix", { package: "MiningSpec", format: "csv" })).text).toMatch(/^Number,Id,Name,Satisfied by,Verification method,Verified by,Status\r\n/);
    expect((await call(ctx, "sysml_read_verification_matrix", { package: "MiningSpec", format: "markdown" })).text).toContain("| 1.1 | MFRQ01 | oreExtraction |");
    expect((await call(ctx, "sysml_read_verification_matrix", { package: "Nope" })).isError).toBe(true);
    expect((await call(ctx, "sysml_read_verification_matrix", { package: "MiningSpec", format: "xml" })).isError).toBe(true);
  });
  it("is read-only", () => {
    expect(toolDefinitions.find((t) => t.name === "sysml_read_verification_matrix")!.readOnly).toBe(true);
  });
});

describe("sysml_read_verification_matrix attribute columns", () => {
  const NASA = `package Spec {
  package Types {
    requirement def NasaRequirement {
      attribute successCriteria : ScalarValues::String;
      attribute facility : ScalarValues::String = "Lab A";
      attribute acceptanceRequirement : ScalarValues::Boolean;
    }
    requirement def FlightRequirement :> NasaRequirement {
      attribute :>> facility = "Pad 39"; // default for flight
      attribute margin : ScalarValues::Real = 1.5 [1];
      attribute turns : ScalarValues::Integer default 3;
      attribute tag : ScalarValues::String default = "t";
    }
  }
  requirement <'R1'> dispatchTime : Types::NasaRequirement {
    attribute :>> successCriteria = "95% in \\"60\\" s, | piped";
    attribute :>> acceptanceRequirement = true;
  }
  requirement <'R2'> boot : Types::FlightRequirement {
    attribute :>> successCriteria = "boots";
  }
  requirement <'R3'> plain;
}
`;
  const setup = (text = NASA) => {
    const host = new FakeHost();
    host.addDocument("file:///w/nasa.sysml", text);
    return { host, ctx: { index: host.index, uriToPath: (u: string) => u, pathToUri: (p: string) => p } as ToolContext };
  };
  const reqs = (text: string) => JSON.parse(text).rows.filter((x: { kind: string }) => x.kind === "requirement");
  it("adds one column per declared attribute, valued by redefinition, else default, else empty", async () => {
    const { host, ctx } = setup();
    const out = JSON.parse((await call(ctx, "sysml_read_verification_matrix", { package: "Spec" })).text);
    expect(out.attributeColumns).toEqual(["successCriteria", "facility", "acceptanceRequirement", "margin", "turns", "tag"]);
    expect(out.columns.slice(0, 7)).toEqual(["Number", "Id", "Name", "Satisfied by", "Verification method", "Verified by", "Status"]);
    expect(out.columns.slice(7)).toEqual(out.attributeColumns);
    const byId = Object.fromEntries(reqs(JSON.stringify(out)).map((r: { id: string }) => [r.id, r]));
    expect(byId.R1.attributes).toEqual({ successCriteria: '95% in "60" s, | piped', facility: "Lab A", acceptanceRequirement: "true" });
    expect(byId.R2.attributes).toEqual({ successCriteria: "boots", facility: "Pad 39", margin: "1.5 [1]", turns: "3", tag: "t" });
    expect(byId.R3.attributes).toBeUndefined();
    const state = buildState(host.index, { kind: "package", qualifiedName: "Spec" }, () => true);
    expect(state.matrix!.rows).toEqual(out.rows);
    expect(state.matrix!.attributeColumns).toEqual(out.attributeColumns);
  });
  it("selects and orders columns with `attributes`, in json, csv and markdown", async () => {
    const { ctx } = setup();
    const pick = { package: "Spec", attributes: ["facility", "successCriteria"] };
    const json = JSON.parse((await call(ctx, "sysml_read_verification_matrix", pick)).text);
    expect(json.columns.slice(7)).toEqual(["facility", "successCriteria"]);
    expect(reqs(JSON.stringify(json)).find((r: { id: string }) => r.id === "R2").attributes).toEqual({ facility: "Pad 39", successCriteria: "boots" });
    const csv = (await call(ctx, "sysml_read_verification_matrix", { ...pick, format: "csv" })).text.split("\r\n");
    expect(csv[0]).toBe("Number,Id,Name,Satisfied by,Verification method,Verified by,Status,facility,successCriteria");
    expect(csv.find((l) => l.includes(",dispatchTime,"))).toContain(',"95% in ""60"" s, | piped"');
    const md = (await call(ctx, "sysml_read_verification_matrix", { ...pick, format: "markdown" })).text;
    expect(md).toContain("| Status | facility | successCriteria |");
    expect(md).toContain('95% in "60" s, \\| piped');
    expect(JSON.parse((await call(ctx, "sysml_read_verification_matrix", { package: "Spec", attributes: [] })).text).columns).toHaveLength(7);
    const bad = await call(ctx, "sysml_read_verification_matrix", { package: "Spec", attributes: ["nope"] });
    expect(bad.isError).toBe(true);
    expect(bad.text).toContain("Available: successCriteria");
  });
  it("keeps the matrix unchanged when no requirement definition declares attributes", async () => {
    const { ctx } = setup("package P { requirement def D; requirement r : D; }");
    const out = JSON.parse((await call(ctx, "sysml_read_verification_matrix", { package: "P" })).text);
    expect(out.attributeColumns).toBeUndefined();
    expect(out.columns).toHaveLength(7);
    expect(out.rows[0].attributes).toBeUndefined();
  });
});
