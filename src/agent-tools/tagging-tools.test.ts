import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, ToolError, type ToolContext } from "./index.js";
import { FakeDiagrams } from "./test-support.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";

function setup(model: string) {
  const host = new FakeHost();
  host.addDocument(URI, model);
  const service = new ModelService(host);
  const ctx: ToolContext = {
    index: host.index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: () => undefined,
    diagrams: new FakeDiagrams(),
    edits: { service, isTrusted: () => true, diagramUri: async (p) => { throw new ToolError(`No diagram file "${p}".`); } },
  };
  return { host, ctx };
}

describe("agent tools for tagging, allocation, flows and ref usages", () => {
  it("tags, allocates, flows and cites with tools only", async () => {
    const { host, ctx } = setup("package P { metadata def Vision { attribute text : ScalarValues::String; } metadata def Cap; item def D; item def Std; part def Q; part def R; part def Sys { part a : Q; part b : Q; } }");
    const call = (name: string, input: unknown) => invokeTool(name, input, ctx);
    const ok = async (name: string, input: unknown) => {
      const r = await call(name, input);
      expect(r.isError, r.text).toBeUndefined();
    };
    await ok("sysml_create_element", { owner: "P", kind: "part def", name: "Cap1", metadata: [{ name: "Cap", hash: true }, { name: "Vision", values: { text: "see it" } }], documentation: "A capability." });
    await ok("sysml_set_element_properties", { element: "P::Q", addMetadata: [{ name: "Cap", hash: true }, { name: "Vision", values: { text: "q" } }] });
    await ok("sysml_create_relationship", { kind: "allocate", source: "P::Q", target: "P::R" });
    await ok("sysml_create_relationship", { kind: "flow", owner: "P::Sys", name: "ab", from: "a", to: "b", itemType: "P::D", documentation: "Moves D." });
    await ok("sysml_create_element", { owner: "P::Sys", kind: "item", name: "std", type: "P::Std", ref: true });
    let t = host.disk.get(URI)!;
    expect(t).toContain("#Cap part def Cap1");
    expect(t).toContain('@Vision { text = "see it"; }');
    expect(t).toContain("#Cap part def Q");
    expect(t).toContain("allocate Q to R;");
    expect(t).toMatch(/flow ab of D from a to b \{\s*doc \/\* Moves D\. \*\/\s*\}/);
    expect(t).toContain("ref item std : Std;");
    await ok("sysml_set_element_properties", { element: "P::Q", removeMetadata: ["Vision", "#Cap"] });
    t = host.disk.get(URI)!;
    expect(t).not.toContain('text = "q"');
    expect(t).not.toContain("#Cap part def Q");
    expect((await call("sysml_set_element_properties", { element: "P::Q", removeMetadata: ["Vision"] })).isError).toBe(true);
  });
});

describe("allocate owner", () => {
  it("refuses an inherited feature as owner and accepts a normal one", async () => {
    const { host, ctx } = setup("package M { part def Q; part def R; part def Vehicle { part engine { part cyl; } } part vehicle1 : Vehicle; }");
    const bad = await invokeTool("sysml_create_relationship", { kind: "allocate", source: "M::Q", target: "M::R", owner: "M::vehicle1::engine" }, ctx);
    expect(bad.isError).toBe(true);
    expect(bad.text).toMatch(/inherited/);
    expect(host.disk.get(URI)).not.toContain("allocate");
    const good = await invokeTool("sysml_create_relationship", { kind: "allocate", source: "M::Q", target: "M::R", owner: "M" }, ctx);
    expect(good.isError, good.text).toBeUndefined();
    expect(host.disk.get(URI)).toContain("allocate Q to R;");
  });

  it("explains how to set a standard's id when value is given to a non-attribute", async () => {
    const { ctx } = setup("package P { item def Std; }");
    const r = await invokeTool("sysml_create_element", { owner: "P", kind: "item def", name: "S2", value: "X" }, ctx);
    expect(r.isError).toBe(true);
    expect(r.text).toContain('kind "attribute", name "id", owner the standard\'s item def');
  });
});
