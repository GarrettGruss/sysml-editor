import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  part def Driver;
  part def Car;
  part car : Car;
  use case def Park;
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

describe("use case construction by agent tools", () => {
  it("builds a use case model: use case def, subject, actor, a use case and an include", async () => {
    const { host, ctx } = setup();
    expect((await call("sysml_create_element", ctx, { owner: "P", kind: "use case def", name: "Drive" })).isError).toBeUndefined();
    const sub = await call("sysml_add_case_member", ctx, { owner: "P::Drive", kind: "subject", name: "vehicle", type: "Car" });
    expect(sub.isError ? sub.text : "").toBe("");
    const actor = await call("sysml_add_case_member", ctx, { owner: "P::Drive", kind: "actor", name: "driver", type: "Driver" });
    expect(actor.json.created.qualifiedName).toBe("P::Drive::driver");
    expect((await call("sysml_create_element", ctx, { owner: "P", kind: "use case", name: "go", type: "Drive" })).isError).toBeUndefined();
    const rel = await call("sysml_create_relationship", ctx, { kind: "include", source: "P::Drive", target: "P::Park" });
    expect(rel.isError).toBeUndefined();
    const text = host.disk.get(URI)!;
    expect(text).toContain("use case def Drive {");
    expect(text).toContain("subject vehicle : Car;");
    expect(text).toContain("actor driver : Driver;");
    expect(text).toContain("use case go : Drive;");
    expect(text).toContain("include use case park : Park;");
    expect(host.index.getDocument(URI)!.errors).toEqual([]);
  });

  it("sysml_relationship_kinds reports include where the target is a use case", async () => {
    const { ctx } = setup();
    await call("sysml_create_element", ctx, { owner: "P", kind: "use case def", name: "Drive" });
    const ok = await call("sysml_relationship_kinds", ctx, { source: "P::Drive", target: "P::Park" });
    expect(ok.json.valid).toContain("include");
    const no = await call("sysml_relationship_kinds", ctx, { source: "P::Drive", target: "P::Car" });
    expect(no.json.valid).not.toContain("include");
  });

  it("refuses a second subject, a non use case owner, a non definition type, a bad include and an untrusted workspace", async () => {
    const { host, ctx } = setup();
    expect((await call("sysml_add_case_member", ctx, { owner: "P::Park", kind: "subject", name: "a" })).isError).toBeUndefined();
    const before = host.disk.get(URI);
    const second = await call("sysml_add_case_member", ctx, { owner: "P::Park", kind: "subject", name: "b" });
    expect(second.isError).toBe(true);
    expect(second.text).toMatch(/already has a subject/);
    expect((await call("sysml_add_case_member", ctx, { owner: "P::Car", kind: "actor", name: "x" })).isError).toBe(true);
    expect((await call("sysml_add_case_member", ctx, { owner: "P::Park", kind: "actor", name: "x", type: "P::car" })).isError).toBe(true);
    expect((await call("sysml_create_relationship", ctx, { kind: "include", source: "P::Car", target: "P::Park" })).isError).toBe(true);
    expect((await call("sysml_add_case_member", setup(false).ctx, { owner: "P::Park", kind: "actor", name: "x" })).isError).toBe(true);
    expect(host.disk.get(URI)).toBe(before);
  });
});
