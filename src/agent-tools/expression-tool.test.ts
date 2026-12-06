import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  part def Car {
    attribute mass = 1000;
    attribute speed;
    constraint c { speed < 100 }
  }
  action def A {
    attribute mass;
    action a1;
    action a2;
    first a1 if mass > 1 then a2;
  }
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

describe("sysml_set_expression", () => {
  it("sysml_get_element returns the expression text", async () => {
    const { ctx } = setup();
    expect((await call(ctx, "sysml_get_element", { qualifiedName: "P::Car::mass" })).json.elements[0].expression).toBe("1000");
    expect((await call(ctx, "sysml_get_element", { qualifiedName: "P::Car::c" })).json.elements[0].expression).toBe("speed < 100");
    expect((await call(ctx, "sysml_get_element", { qualifiedName: "P::Car::speed" })).json.elements[0].expression).toBeUndefined();
  });

  it("replaces a value, saved at once as one edit", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, "sysml_set_expression", { element: "P::Car::mass", text: "2 * 500" });
    expect(r.isError).toBeUndefined();
    expect(host.disk.get(URI)).toContain("attribute mass = 2 * 500;");
    expect(host.applied).toHaveLength(1);
  });

  it("creates a value and a constraint body", async () => {
    const { host, ctx } = setup();
    await call(ctx, "sysml_set_expression", { element: "P::Car::speed", text: "5" });
    expect(host.disk.get(URI)).toContain("attribute speed = 5;");
    await call(ctx, "sysml_set_expression", { element: "P::Car::c", text: "speed < 50" });
    expect(host.disk.get(URI)).toContain("constraint c { speed < 50 }");
  });

  it("sets a succession guard through its locator", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, "sysml_set_expression", { statement: { owner: "P::A", kind: "succession", ends: ["a1", "a2"] }, text: "mass > 7" });
    expect(r.isError, r.text).toBeUndefined();
    expect(host.disk.get(URI)).toContain("first a1 if mass > 7 then a2;");
  });

  it("invalid text is refused with the reason and nothing is written", async () => {
    const { host, ctx } = setup();
    for (const text of ["1 +", "a; b", "nothing_here + 1"]) {
      const r = await call(ctx, "sysml_set_expression", { element: "P::Car::mass", text });
      expect(r.isError, text).toBe(true);
      expect(r.text.length).toBeGreaterThan(10);
    }
    expect(host.disk.get(URI)).toBe(MODEL);
    expect(host.applied).toHaveLength(0);
  });

  it("is refused in an untrusted workspace and for an element without expression", async () => {
    const a = setup(false);
    expect((await call(a.ctx, "sysml_set_expression", { element: "P::Car::mass", text: "1" })).isError).toBe(true);
    const b = setup();
    expect((await call(b.ctx, "sysml_set_expression", { element: "P::Car", text: "1" })).isError).toBe(true);
    expect(b.host.disk.get(URI)).toBe(MODEL);
  });
});
