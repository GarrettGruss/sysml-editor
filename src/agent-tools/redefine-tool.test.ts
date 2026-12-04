import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  attribute def Mass;
  part def Vehicle {
    attribute mass : Mass;
    part engine;
  }
  part v : Vehicle;
  part def Car :> Vehicle;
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
    edits: { service, isTrusted: () => trusted, diagramUri: async (p) => ROOT + p },
  };
  return { host, ctx };
}

describe("sysml_get_element inherited features", () => {
  it("lists what a usage inherits and hides what it redefines", async () => {
    const { ctx } = setup();
    const r = await invokeTool("sysml_get_element", { qualifiedName: "P::v" }, ctx);
    const el = JSON.parse(r.text).elements[0];
    expect(el.inheritedFeatures.map((f: { name: string }) => f.name)).toEqual(["mass", "engine"]);
    expect(el.inheritedFeatures[0]).toMatchObject({ kind: "attribute", declaredIn: "P::Vehicle" });
    await invokeTool("sysml_redefine_feature", { usage: "P::v", feature: "mass" }, ctx);
    const after = JSON.parse((await invokeTool("sysml_get_element", { qualifiedName: "P::v" }, ctx)).text).elements[0];
    expect(after.inheritedFeatures.map((f: { name: string }) => f.name)).toEqual(["engine"]);
  });
});

describe("sysml_redefine_feature", () => {
  it("inserts the redefinition and leaves the definition unchanged", async () => {
    const { host, ctx } = setup();
    const r = await invokeTool("sysml_redefine_feature", { usage: "P::v", feature: "mass", multiplicity: "0..1", value: "5" }, ctx);
    expect(r.isError, r.text).toBeFalsy();
    const t = host.disk.get(URI)!;
    expect(t).toContain("part v : Vehicle {");
    expect(t).toContain("attribute :>> mass[0..1] = 5;");
    expect(t.slice(t.indexOf("part def Vehicle"), t.indexOf("part v "))).toBe(MODEL.slice(MODEL.indexOf("part def Vehicle"), MODEL.indexOf("part v ")));
  });

  it("accepts a qualified feature name", async () => {
    const { host, ctx } = setup();
    const r = await invokeTool("sysml_redefine_feature", { usage: "P::v", feature: "P::Vehicle::engine" }, ctx);
    expect(r.isError, r.text).toBeFalsy();
    expect(host.disk.get(URI)).toContain("part :>> engine;");
  });

  it("refuses a definition, a repeat and a name that is not inherited, changing nothing", async () => {
    const { host, ctx } = setup();
    const def = await invokeTool("sysml_redefine_feature", { usage: "P::Car", feature: "mass" }, ctx);
    expect(def.isError).toBe(true);
    expect(def.text).toContain("usage");
    expect((await invokeTool("sysml_redefine_feature", { usage: "P::v", feature: "nope" }, ctx)).isError).toBe(true);
    await invokeTool("sysml_redefine_feature", { usage: "P::v", feature: "mass" }, ctx);
    const again = await invokeTool("sysml_redefine_feature", { usage: "P::v", feature: "P::Vehicle::mass" }, ctx);
    expect(again.isError).toBe(true);
    expect(again.text).toContain("already redefines");
    expect(host.disk.get(URI)!.match(/:>> mass/g)).toHaveLength(1);
  });

  it("is refused in an untrusted workspace", async () => {
    const { host, ctx } = setup(false);
    const r = await invokeTool("sysml_redefine_feature", { usage: "P::v", feature: "mass" }, ctx);
    expect(r.isError).toBe(true);
    expect(host.disk.get(URI)).toBe(MODEL);
  });
});
