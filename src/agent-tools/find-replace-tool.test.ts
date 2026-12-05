import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = `package P {
  doc /* The Engine drives */
  part def Engine;
  part def Car { part engine : Engine; }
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
  const r = await invokeTool("sysml_find_replace", input, ctx);
  return { ...r, json: r.isError ? undefined : JSON.parse(r.text) };
};

describe("sysml_find_replace", () => {
  it("previews by default and changes nothing", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, { find: "Engine", replace: "Motor", matchCase: true });
    expect(r.isError).toBeUndefined();
    expect(r.json.applied).toBe(false);
    expect(r.json.count).toBe(1);
    expect(r.json.items[0]).toMatchObject({ kind: "name", element: "P::Engine", file: "m.sysml", line: 3, old: "Engine", new: "Motor" });
    expect(host.applied).toHaveLength(0);
  });

  it("names only by default, documentation opt-in", async () => {
    const { ctx } = setup();
    const names = await call(ctx, { find: "Engine", replace: "Motor", matchCase: true });
    expect(names.json.items.map((i: { kind: string }) => i.kind)).toEqual(["name"]);
    const both = await call(ctx, { find: "Engine", replace: "Motor", matchCase: true, scope: "both" });
    expect(both.json.items.map((i: { kind: string }) => i.kind).sort()).toEqual(["documentation", "name"]);
  });

  it("applies as one edit with apply: true", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, { find: "Engine", replace: "Motor", matchCase: true, apply: true });
    expect(r.isError).toBeUndefined();
    expect(r.json.replaced).toBe(1);
    expect(r.json.filesChanged).toEqual(["m.sysml"]);
    expect(host.applied).toHaveLength(1);
    expect(host.disk.get(URI)).toContain("part def Motor;");
    expect(host.disk.get(URI)).toContain("part engine : Motor;");
    expect(host.disk.get(URI)).toContain("The Engine drives");
  });

  it("refuses a clash, listing it, and changes nothing", async () => {
    const { host, ctx } = setup();
    host.addDocument(URI, MODEL.replace("part def Car", "part def Motor;\n  part def Car"));
    const r = await call(ctx, { find: "Engine", replace: "Motor", matchCase: true, apply: true });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/clash/i);
    expect(r.text).toMatch(/Motor/);
    expect(host.applied).toHaveLength(0);
  });

  it("apply is refused in an untrusted workspace but the preview works", async () => {
    const { host, ctx } = setup(false);
    expect((await call(ctx, { find: "Engine", replace: "Motor", apply: true })).isError).toBe(true);
    expect((await call(ctx, { find: "Engine", replace: "Motor", matchCase: true })).json.count).toBe(1);
    expect(host.applied).toHaveLength(0);
  });

  it("rejects an empty find", async () => {
    const { ctx } = setup();
    expect((await call(ctx, { find: "", replace: "x" })).isError).toBe(true);
  });
});
