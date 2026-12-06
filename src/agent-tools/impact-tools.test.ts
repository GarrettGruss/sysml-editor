import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  requirement def R;
  part def Engine;
  part def Car { part engine : Engine; }
  part car : Car;
  requirement r : R;
  satisfy r by car;
  private part hidden;
  part shown;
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
const call = async (ctx: ToolContext, name: string, input: unknown) => {
  const r = await invokeTool(name, input, ctx);
  return { ...r, json: r.isError ? undefined : JSON.parse(r.text) };
};

describe("sysml_delete_impact", () => {
  it("reports direct and indirect effects and changes nothing", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, "sysml_delete_impact", { element: "P::car" });
    expect(r.isError).toBeUndefined();
    expect(r.json.indirect.satisfied).toEqual(["r by car"]);
    expect(r.json.text).toContain("no longer satisfied");
    const e = await call(ctx, "sysml_delete_impact", { element: "P::Engine" });
    expect(e.json.direct.danglingReferences).toBeGreaterThanOrEqual(1);
    expect(host.applied).toHaveLength(0);
    expect(host.disk.get(URI)).toBe(MODEL);
  });

  it("works without edit access and refuses an unknown element", async () => {
    const { ctx } = setup();
    const noEdits: ToolContext = { ...ctx };
    delete (noEdits as { edits?: unknown }).edits;
    expect((await call(noEdits, "sysml_delete_impact", { element: "P::car" })).json.target).toContain("car");
    expect((await call(ctx, "sysml_delete_impact", { element: "P::nope" })).isError).toBe(true);
  });
});

describe("sysml_set_visibility", () => {
  it("adds, changes and removes the keyword in one edit each", async () => {
    const { host, ctx } = setup();
    expect((await call(ctx, "sysml_set_visibility", { element: "P::shown", visibility: "protected" })).isError).toBeUndefined();
    expect(host.disk.get(URI)).toContain("protected part shown;");
    await call(ctx, "sysml_set_visibility", { element: "P::hidden", visibility: "public" });
    expect(host.disk.get(URI)).toContain("public part hidden;");
    await call(ctx, "sysml_set_visibility", { element: "P::hidden", visibility: "none" });
    expect(host.disk.get(URI)).toMatch(/\n  part hidden;/);
    expect(host.applied).toHaveLength(3);
  });

  it("refuses a bad value, a top-level element, an inherited feature and an untrusted workspace", async () => {
    const { host, ctx } = setup();
    expect((await call(ctx, "sysml_set_visibility", { element: "P::shown", visibility: "secret" })).isError).toBe(true);
    expect((await call(ctx, "sysml_set_visibility", { element: "P", visibility: "private" })).isError).toBe(true);
    expect((await call(ctx, "sysml_set_visibility", { element: "P::hidden", visibility: "private" })).isError).toBe(true);
    expect((await call(setup(false).ctx, "sysml_set_visibility", { element: "P::shown", visibility: "private" })).isError).toBe(true);
    expect(host.applied).toHaveLength(0);
  });
});
