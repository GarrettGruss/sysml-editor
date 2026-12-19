import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService, type OpOk } from "./service.js";

const A = "file:///w/a.sysml";
const B = "file:///w/b.sysml";
const TA = "package P {\n  doc /* The Engine */\n  part def Engine;\n  part def Car { part engine : Engine; }\n}\n";
const TB = "package Q { part e : P::Engine; }\n";
const DIAGRAM = JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["a.sysml"], nodes: [{ id: "n1", ref: "P::Engine", x: 0, y: 0 }], edges: [] });

async function setup() {
  const host = new FakeHost();
  await host.addDocument(A, TA);
  await host.addDocument(B, TB);
  host.addDiagram("file:///w/d.sysmld", DIAGRAM);
  return { host, svc: new ModelService(host) };
}
const ok = (r: { ok: boolean }): OpOk => {
  expect(r.ok, JSON.stringify(r)).toBe(true);
  return r as OpOk;
};
const O = { find: "Engine", replace: "Motor", matchCase: true };

describe("ModelService find and replace", () => {
  test("preview lists the changes and changes nothing", async () => {
    const { host, svc } = await setup();
    const r = await svc.previewFindReplace(O);
    expect(r.ok && r.items.map((i) => i.id)).toEqual(["name:P::Engine"]);
    expect(host.applied).toHaveLength(0);
  });

  test("applies names across files and diagrams as one edit, saved at once, undone in one step", async () => {
    const { host, svc } = await setup();
    const r = ok(await svc.findReplace(O));
    expect(host.applied).toHaveLength(1);
    expect(host.disk.get(A)).toContain("part def Motor;");
    expect(host.disk.get(A)).toContain("The Engine");
    expect(host.disk.get(B)).toContain("P::Motor");
    expect(host.diagramOnDisk("file:///w/d.sysmld").nodes[0]!.ref).toBe("P::Motor");
    expect([...r.files].sort()).toEqual([A, B]);
    const u = await svc.undo(r);
    expect(u.textReverted).toBe(true);
    expect(host.disk.get(A)).toBe(TA);
    expect(host.disk.get(B)).toBe(TB);
  });

  test("documentation opt-in", async () => {
    const { host, svc } = await setup();
    const pre = await svc.previewFindReplace({ ...O, scope: "both" });
    if (!pre.ok) throw new Error(pre.reason);
    expect(pre.items.map((i) => i.kind).sort()).toEqual(["documentation", "name"]);
    ok(await svc.findReplace({ ...O, scope: "documentation" }));
    expect(host.disk.get(A)).toContain("doc /* The Motor */");
    expect(host.disk.get(A)).toContain("part def Engine;");
  });

  test("a clash is refused and nothing is changed", async () => {
    const { host, svc } = await setup();
    await host.addDocument(A, TA.replace("part def Car", "part def Motor;\n  part def Car"));
    const r = await svc.findReplace(O);
    expect(r.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
  });

  test("a file that changed meanwhile is re-planned", async () => {
    const { host, svc } = await setup();
    host.beforeApply = () => { host.buffers.set(B, TB + "// x\n"); host.disk.set(B, TB + "// x\n"); };
    ok(await svc.findReplace(O));
    expect(host.disk.get(B)).toContain("P::Motor");
  });
});
