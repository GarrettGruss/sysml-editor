import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { invokeTool, type ToolContext } from "./index.js";

const ROOT = "file:///w/";
const URI = ROOT + "m.sysml";
const MODEL = "package Top {\n  package Sub { part def Car; }\n  part c : Sub::Car;\n}\n";

function setup(trusted = true) {
  const host = new FakeHost();
  host.addDocument(URI, MODEL);
  const ctx: ToolContext = {
    index: host.index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: () => undefined,
    edits: { service: new ModelService(host), isTrusted: () => trusted, diagramUri: async (p) => ROOT + p },
  };
  return { host, ctx };
}
const call = async (ctx: ToolContext, input: unknown) => {
  const r = await invokeTool("sysml_export_package", input, ctx);
  return { ...r, json: r.isError ? undefined : JSON.parse(r.text) };
};

describe("sysml_export_package", () => {
  it("moves a package to a new file beside the source and reports both files", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, { package: "Top::Sub", file: "sub.sysml" });
    expect(r.isError).toBeUndefined();
    expect(r.json.filesChanged).toEqual(["m.sysml", "sub.sysml"]);
    expect(host.disk.get(ROOT + "sub.sysml")).toContain("package Sub { part def Car; }");
    expect(host.disk.get(URI)).not.toContain("package Sub");
  });

  it("takes a workspace-relative path and copies", async () => {
    const { host, ctx } = setup();
    const r = await call(ctx, { package: "Top::Sub", file: "lib/sub.sysml", mode: "copy" });
    expect(r.isError).toBeUndefined();
    expect(host.disk.get(ROOT + "lib/sub.sysml")).toContain("part def Car");
    expect(host.disk.get(URI)).toBe(MODEL);
  });

  it("rejects an absolute path or one with .. segments", async () => {
    const { host, ctx } = setup();
    for (const file of ["../x.sysml", "a/../../x.sysml", "/etc/x.sysml", "C:/x.sysml", "a\\b.sysml"]) {
      const r = await call(ctx, { package: "Top::Sub", file });
      expect(r.isError, file).toBe(true);
      expect(r.text).toMatch(/inside the workspace/);
    }
    expect(host.disk.size).toBe(1);
  });

  it("refuses without changing anything: a non-package, a bad extension, a top-level copy, an untrusted workspace", async () => {
    const { host, ctx } = setup();
    expect((await call(ctx, { package: "Top::c", file: "x.sysml" })).isError).toBe(true);
    expect((await call(ctx, { package: "Top::Sub", file: "x.txt" })).isError).toBe(true);
    expect((await call(ctx, { package: "Top", file: "x.sysml", mode: "copy" })).text).toMatch(/twice/);
    expect((await call(setup(false).ctx, { package: "Top::Sub", file: "x.sysml" })).isError).toBe(true);
    expect(host.disk.get(URI)).toBe(MODEL);
    expect(host.disk.size).toBe(1);
  });
});
