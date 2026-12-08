import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  part def Engine;
  part def Vehicle { part engine : Engine; }
  variation part def Choices :> Engine { variant part four; variant part six; }
  abstract part family : Vehicle { variation part :>> engine : Choices; }
  part config :> family;
  part plain;
}
`;

function setup(trusted = true) {
  const host = new FakeHost();
  host.addDocument(URI, MODEL);
  const service = new ModelService(host);
  const ctx: ToolContext = {
    index: host.index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: () => undefined,
    edits: { service, isTrusted: () => trusted, diagramUri: async (p) => ROOT + p },
  };
  return { host, ctx };
}
const call = async (name: string, ctx: ToolContext, input: unknown) => {
  const r = await invokeTool(name, input, ctx);
  return { ...r, json: r.isError ? undefined : JSON.parse(r.text) };
};

describe("sysml_create_variation", () => {
  it("creates a variation definition with variants as one edit", async () => {
    const { host, ctx } = setup();
    const r = await call("sysml_create_variation", ctx, { owner: "P", name: "Colors", definition: true, variants: ["red", { name: "blue" }] });
    expect(r.isError).toBeUndefined();
    expect(r.json.created.qualifiedName).toBe("P::Colors");
    expect(host.disk.get(URI)).toContain("variation part def Colors {");
    expect(host.disk.get(URI)).toContain("variant part blue;");
    expect(host.applied).toHaveLength(1);
  });

  it("adds variants to a variation, and turns an element into a variation", async () => {
    const { host, ctx } = setup();
    const a = await call("sysml_create_variation", ctx, { variation: "P::Choices", variants: ["eight"] });
    expect(a.json.added).toEqual(["eight"]);
    expect(host.disk.get(URI)).toContain("variant part eight;");
    const b = await call("sysml_create_variation", ctx, { element: "P::plain", asVariation: true });
    expect(b.isError).toBeUndefined();
    expect(host.disk.get(URI)).toContain("variation part plain;");
  });

  it("refuses without changing anything", async () => {
    const { host, ctx } = setup();
    for (const input of [
      { variation: "P::plain", variants: ["x"] },
      { owner: "P", name: "Engine", definition: true },
      { element: "P::Choices", asVariation: false },
      { owner: "P" },
    ]) expect((await call("sysml_create_variation", ctx, input)).isError, JSON.stringify(input)).toBe(true);
    expect((await call("sysml_create_variation", setup(false).ctx, { owner: "P", name: "Z" })).isError).toBe(true);
    expect(host.applied).toHaveLength(0);
    expect(host.disk.get(URI)).toBe(MODEL);
  });
});

describe("sysml_set_variant", () => {
  it("chooses, changes and clears a variant in a usage", async () => {
    const { host, ctx } = setup();
    expect((await call("sysml_set_variant", ctx, { usage: "P::config", point: "engine", variant: "four" })).isError).toBeUndefined();
    expect(host.disk.get(URI)).toContain(":>> engine = engine::four");
    const six = await call("sysml_set_variant", ctx, { usage: "P::config", point: "engine", variant: "six" });
    expect(six.isError).toBeUndefined();
    expect(host.disk.get(URI)).toContain("engine::six");
    expect(host.disk.get(URI)).not.toContain("engine::four");
    await call("sysml_set_variant", ctx, { usage: "P::config", point: "engine" });
    expect(host.disk.get(URI)).not.toMatch(/config[^}]*engine::/);
    expect(host.disk.get(URI)).toContain("variation part :>> engine : Choices;");
  });

  it("refuses a definition, a foreign variant and a feature that is not a variation point", async () => {
    const { host, ctx } = setup();
    expect((await call("sysml_set_variant", ctx, { usage: "P::Vehicle", point: "engine", variant: "four" })).isError).toBe(true);
    const bad = await call("sysml_set_variant", ctx, { usage: "P::config", point: "engine", variant: "nine" });
    expect(bad.isError).toBe(true);
    expect(bad.text).toMatch(/four, six/);
    expect(host.applied).toHaveLength(0);
  });
});

describe("timeslice and snapshot through sysml_create_element", () => {
  it("creates a timeslice and a snapshot in a part, typed or not, and refuses them in a port definition", async () => {
    const { host, ctx } = setup();
    expect((await call("sysml_create_element", ctx, { owner: "P::Vehicle", kind: "timeslice", name: "t1" })).isError).toBeUndefined();
    expect((await call("sysml_create_element", ctx, { owner: "P::plain", kind: "snapshot", name: "s1", type: "Vehicle" })).isError).toBeUndefined();
    expect(host.disk.get(URI)).toContain("timeslice t1;");
    expect(host.disk.get(URI)).toContain("snapshot s1 : Vehicle;");
    expect(host.applied).toHaveLength(2);
    host.addDocument(ROOT + "n.sysml", "package Q { port def Pd; }");
    const bad = await call("sysml_create_element", ctx, { owner: "Q::Pd", kind: "timeslice", name: "t" });
    expect(bad.isError).toBe(true);
    expect(host.applied).toHaveLength(2);
  });
});
