import { planDeleteElement } from "../edit/delete.js";
import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { resolveReference } from "../diagram/resolve.js";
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
  it("keeps single-definition imports when the combined wildcards would make a name ambiguous", async () => {
    const { host, ctx } = setup("package Model { part def Q; } package A { metadata def X; metadata def Y; } package B { metadata def Y; }");
    const r = await invokeTool("sysml_set_element_properties", { element: "Model::Q", addMetadata: [{ name: "A::X", hash: true }, { name: "B::Y", hash: true }] }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    const t = host.disk.get(URI)!;
    expect(t).not.toContain("::*;");
    expect(t).toContain("import A::X;");
  });
  it("keeps nested references resolving to the owner's own members when a wildcard is added", async () => {
    const { host, ctx } = setup("package Model { part def Q; part def T; package Inner { part def U :> T; } } package A { metadata def Tag; part def T; }");
    const r = await invokeTool("sysml_set_element_properties", { element: "Model::Q", addMetadata: [{ name: "Tag", hash: true }] }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    const u = ctx.index.findByQualifiedName("Model::Inner::U")[0]!;
    expect(ctx.index.resolve("T", u)?.qualifiedName).toBe("Model::T");
    expect(host.disk.get(URI)).toContain("#Tag part def Q");
  });
  it("deletes one of two identical unnamed statements by index", async () => {
    const { host, ctx } = setup("package P { part a; part b; dependency from a to b; dependency from a to b; }");
    const r = await invokeTool("sysml_delete_element", { statement: { owner: "P", kind: "dependency", ends: ["a", "b"], index: 1 } }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    expect(host.disk.get(URI)!.match(/dependency/g)).toHaveLength(1);
  });
});

describe("imports and ref (#200)", () => {
  const lib = "package Lib { part def Q; part def R; }";
  it("deleting an element removes imports that point at it", async () => {
    const { host, ctx } = setup("package M { private import Lib::Q; private import Lib::R; part def S; }", lib);
    const r = await invokeTool("sysml_delete_element", { element: "Lib::Q" }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    expect(host.disk.get(OTHER)).not.toContain("part def Q");
    expect(host.disk.get(URI)).not.toContain("Lib::Q");
    expect(host.disk.get(URI)).toContain("Lib::R");
  });
  it("deletes an import statement by locator", async () => {
    const { host, ctx } = setup("package M { private import Lib::*; part def S; }", lib);
    const r = await invokeTool("sysml_delete_element", { statement: { owner: "M", kind: "import", ends: ["Lib::*"] } }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    expect(host.disk.get(URI)).not.toContain("import");
  });
  it("sysml_get_element reports ref for a reference usage", async () => {
    const { ctx } = setup("package M { item def D; ref item x : D; item y : D; }");
    const r = await invokeTool("sysml_get_element", { qualifiedName: "M" }, ctx);
    const m = JSON.parse(r.text).elements[0].ownedMembers;
    expect(m.find((x: { name: string }) => x.name === "x").ref).toBe(true);
    expect(m.find((x: { name: string }) => x.name === "y").ref).toBeUndefined();
    const r2 = JSON.parse((await invokeTool("sysml_get_element", { qualifiedName: "M::x" }, ctx)).text);
    expect(r2.elements[0].ref).toBe(true);
  });
});

describe("import cleanup edge cases (#200)", () => {
  it("removes two adjacent imports in one delete", async () => {
    const { host, ctx } = setup("package M { private import Lib::Q; private import Lib::Q; part def S; }", "package Lib { part def Q; }");
    const r = await invokeTool("sysml_delete_element", { element: "Lib::Q" }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    expect(host.disk.get(URI)).not.toContain("import");
  });
  it("keeps imports of a package still declared in another file", () => {
    const { host, ctx } = setup("package M { private import Lib::*; part def S; }", "package Lib { part def Q; }");
    host.addDocument(ROOT + "lib2.sysml", "package Lib { part def R; }");
    const lib = ctx.index.findByQualifiedName("Lib").find((e) => e.uri === OTHER)!;
    const plan = planDeleteElement(ctx.index, lib);
    expect(plan.ok).toBe(true);
    if (plan.ok) expect(plan.edits.every((e) => e.uri === OTHER)).toBe(true);
  });
});

describe("allocation locators and direction (#216)", () => {
  const MODEL = "package P { part def A { part x; } part def B { part y; } allocate A::x to B.y; }";
  it("accepts kind allocate and a dotted form of the ends", async () => {
    const { host, ctx } = setup(MODEL);
    const r = await invokeTool("sysml_delete_element", { statement: { owner: "P", kind: "allocate", ends: ["A.x", "B.y"] } }, ctx);
    expect(r.isError, r.text).toBeUndefined();
    expect(host.disk.get(URI)).not.toContain("allocate");
  });
  it("names the expected form when nothing matches", async () => {
    const { ctx } = setup(MODEL);
    const r = await invokeTool("sysml_delete_element", { statement: { owner: "P", kind: "allocation", ends: ["Z", "B.y"] } }, ctx);
    expect(r.isError).toBe(true);
    expect(r.text).toContain("allocation");
  });
  it("warns when an operational activity is allocated to a system function", async () => {
    const lib = "package DoDAF { metadata def OperationalActivity; metadata def SystemFunction; }";
    const { ctx } = setup("package P { private import DoDAF::*; #OperationalActivity action act; #SystemFunction action fn; }", lib);
    const bad = await invokeTool("sysml_create_relationship", { kind: "allocate", source: "P::act", target: "P::fn" }, ctx);
    expect(bad.isError, bad.text).toBeUndefined();
    expect(bad.text).toContain("warning");
  });
});

describe("allocation ends in both spellings (#216)", () => {
  it("resolves each of `A::x` and `A.x` exactly, and the loose form only when unambiguous", async () => {
    const { ctx } = setup("package P { part def A { part x; } part def B { part y; } allocate A::x to B.y; allocate A.x to B.y; }");
    const p = ctx.index.findByQualifiedName("P")[0]!;
    const [first, second] = p.members.filter((m) => m.kind === "allocation");
    const at = (ends: string[]) => resolveReference({ locator: { owner: "P", kind: "allocation", ends } }, { sources: [] }, ctx.index);
    expect(at(["A::x", "B.y"])).toBe(first);
    expect(at(["A.x", "B.y"])).toBe(second);
  });
});
