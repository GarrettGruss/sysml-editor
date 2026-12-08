import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  part def Person;
  part owner : Person;
  requirement def Mass;
  requirement mass : Mass;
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
  const r = await invokeTool("sysml_requirement_part", input, ctx);
  return { ...r, json: r.isError ? undefined : JSON.parse(r.text) };
};

describe("sysml_requirement_part", () => {
  it("adds require, assume, stakeholder and concern parts and removes them again", async () => {
    const { host, ctx } = setup();
    const a = await call(ctx, { op: "add", requirement: "P::mass", part: "require", expression: "true" });
    expect(a.json.created.qualifiedName).toBe("P::mass::required");
    await call(ctx, { op: "add", requirement: "P::mass", part: "assume" });
    const s = await call(ctx, { op: "add", requirement: "P::mass", part: "stakeholder", partUsage: "P::owner" });
    expect(s.json.created.qualifiedName).toBe("P::mass::ownerRole");
    await call(ctx, { op: "add", requirement: "P::mass", part: "concern" });
    const text = host.disk.get(URI)!;
    for (const t of ["require constraint required { true }", "assume constraint assumed { }", "stakeholder ownerRole ::> owner;", "frame concern framed;"]) expect(text).toContain(t);
    expect(host.index.getDocument(URI)!.errors).toEqual([]);
    const before = host.applied.length;
    const r = await call(ctx, { op: "remove", element: "P::mass::ownerRole" });
    expect(r.isError).toBeUndefined();
    expect(host.applied.length).toBe(before + 1);
    expect(host.disk.get(URI)).not.toContain("ownerRole");
  });

  it("refuses a stakeholder that is not a part usage, a missing partUsage, an owner that is not a requirement, a clash, a non part removal and an untrusted workspace", async () => {
    const { host, ctx } = setup();
    expect((await call(ctx, { op: "add", requirement: "P::mass", part: "stakeholder", partUsage: "P::Person" })).isError).toBe(true);
    expect((await call(ctx, { op: "add", requirement: "P::mass", part: "stakeholder" })).isError).toBe(true);
    expect((await call(ctx, { op: "add", requirement: "P::owner", part: "require" })).isError).toBe(true);
    await call(ctx, { op: "add", requirement: "P::mass", part: "require", name: "r1" });
    const text = host.disk.get(URI);
    expect((await call(ctx, { op: "add", requirement: "P::mass", part: "require", name: "r1" })).isError).toBe(true);
    expect((await call(ctx, { op: "remove", element: "P::owner" })).isError).toBe(true);
    expect((await call(setup(false).ctx, { op: "add", requirement: "P::mass", part: "require" })).isError).toBe(true);
    expect(host.disk.get(URI)).toBe(text);
  });
});
