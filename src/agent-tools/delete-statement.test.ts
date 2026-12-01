import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, ToolError, type ToolContext } from "./index.js";
import { FakeDiagrams } from "./test-support.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const OTHER = ROOT + "dodaf.sysml";
function setup(model: string, other?: string) {
  const host = new FakeHost();
  host.addDocument(URI, model);
  if (other) host.addDocument(OTHER, other);
  const ctx: ToolContext = {
    index: host.index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: () => undefined,
    diagrams: new FakeDiagrams(),
    edits: { service: new ModelService(host), isTrusted: () => true, diagramUri: async (p) => { throw new ToolError(`No diagram file "${p}".`); } },
  };
  return { host, ctx };
}

describe("sysml_delete_element with a statement locator (#162)", () => {
  it("deletes unnamed dependency, satisfy and derivation statements", async () => {
    const { host, ctx } = setup("package P { part a; part b; requirement def R1; requirement def R2; dependency from a to b; satisfy R1 by a; #derivation connection { end #original ::> R1; end #derive ::> R2; } }");
    const un = ctx.index.findByQualifiedName("P")[0]!.members.filter((m) => m.qualifiedName === undefined);
    expect(un.map((m) => m.kind)).toEqual(["dependency", "satisfy", "connection"]);
    for (const m of un) {
      const r = await invokeTool("sysml_delete_element", { statement: { owner: "P", kind: m.kind, ends: m.ends } }, ctx);
      expect(r.isError, r.text).toBeUndefined();
    }
    expect(host.disk.get(URI)).toBe("package P { part a; part b; requirement def R1; requirement def R2; }");
  });
});

describe("metadata names (#159)", () => {
  const lib = "package DoDAF { metadata def ArchitectureDescription; metadata def Capability; }";
  it("resolves an unqualified name and adds one package import", async () => {
    const { host, ctx } = setup("package Model { part def Q; part def R; }", lib);
    const r = await invokeTool("sysml_set_element_properties", { element: "Model::Q", addMetadata: [{ name: "ArchitectureDescription", hash: true }] }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    const r2 = await invokeTool("sysml_set_element_properties", { element: "Model::R", addMetadata: [{ name: "Capability", hash: true }, { name: "ArchitectureDescription" }] }, ctx);
    expect(r2.isError, r2.text).toBeUndefined();
    const t = host.disk.get(URI)!;
    expect(t).toContain("#ArchitectureDescription part def Q");
    expect(t).toContain("#Capability");
    expect(t.match(/import/g)).toHaveLength(1);
    expect(t).toContain("private import DoDAF::*;");
  });
  it("reports ambiguity with the candidates", async () => {
    const { ctx } = setup("package Model { part def Q; } package A { metadata def T; } package B { metadata def T; }");
    const r = await invokeTool("sysml_set_element_properties", { element: "Model::Q", addMetadata: [{ name: "T", hash: true }] }, ctx);
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/ambiguous.*A::T.*B::T/);
  });
});
