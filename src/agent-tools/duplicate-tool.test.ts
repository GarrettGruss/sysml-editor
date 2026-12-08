import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  part def Engine;
  part def Car { part engine : Engine; }
  part car : Car;
  port def Pd;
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
const call = async (ctx: ToolContext, input: unknown) => {
  const r = await invokeTool("sysml_duplicate_element", input, ctx);
  return { ...r, json: r.isError ? undefined : JSON.parse(r.text) };
};

describe("sysml_duplicate_element", () => {
  it("copies an element with its contents and reports the new name", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, { element: "P::Car" });
    expect(r.isError).toBeUndefined();
    expect(r.json.created).toEqual(["P::Car_copy"]);
    expect(host.disk.get(URI)).toContain("part def Car_copy {");
    expect(host.applied).toHaveLength(1);
  });

  it("several elements make one edit", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, { elements: ["P::Car", "P::Engine"], withContents: false });
    expect(r.json.created).toEqual(["P::Car_copy", "P::Engine_copy"]);
    expect(host.applied).toHaveLength(1);
    expect(host.disk.get(URI)).toContain("part def Car_copy;");
  });

  it("refuses a forbidden owner and a clashing name without changing anything", async () => {
    const { host, ctx } = setup();
    const a = await call(ctx, { element: "P::Car", owner: "P::Pd" });
    expect(a.isError).toBe(true);
    expect(a.text).toMatch(/cannot own/);
    const b = await call(ctx, { element: "P::Car", name: "Engine" });
    expect(b.isError).toBe(true);
    expect(host.applied).toHaveLength(0);
    expect(host.disk.get(URI)).toBe(MODEL);
  });

  it("is refused in an untrusted workspace and without names", async () => {
    expect((await call(setup(false).ctx, { element: "P::Car" })).isError).toBe(true);
    expect((await call(setup().ctx, {})).isError).toBe(true);
  });
});
