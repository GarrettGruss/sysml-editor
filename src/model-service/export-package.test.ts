import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService, type OpOk } from "./service.js";

const URI = "file:///w/m.sysml";
const NEW = "file:///w/engines.sysml";
const MODEL = "package Model {\n  package Engines { part def Engine; }\n  part e : Engines::Engine;\n}\n";

async function setup() {
  const host = new FakeHost();
  await host.addDocument(URI, MODEL);
  return { host, svc: new ModelService(host), q: (qn: string) => host.index.findByQualifiedName(qn)[0]! };
}

describe("ModelService.exportPackage", () => {
  test("creates and saves the new file, edits the source, and one undo removes the file again", async () => {
    const { host, svc, q } = await setup();
    const r = await svc.exportPackage(q("Model::Engines"), { targetUri: NEW });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    const ok = r as OpOk;
    expect(host.disk.get(NEW)).toContain("package Engines { part def Engine; }");
    expect(host.disk.get(URI)).not.toContain("package Engines");
    expect(host.disk.get(URI)).toContain("part e : Engines::Engine;");
    expect(ok.files).toContain(NEW);
    expect((await svc.undo(ok)).textReverted).toBe(true);
    expect(host.buffers.get(URI)).toBe(MODEL);
    expect(host.disk.has(NEW)).toBe(false);
    expect((await svc.redo(ok)).textApplied).toBe(true);
    expect(host.disk.get(NEW)).toContain("part def Engine");
  });

  test("a copy only creates the file; a refusal changes nothing", async () => {
    const { host, svc, q } = await setup();
    const r = await svc.exportPackage(q("Model::Engines"), { targetUri: NEW, mode: "copy" });
    expect(r.ok).toBe(true);
    expect(host.disk.get(URI)).toBe(MODEL);
    expect(host.disk.has(NEW)).toBe(true);
    const again = await svc.exportPackage(q("Model::Engines"), { targetUri: NEW });
    expect(again.ok).toBe(false);
  });

  test("undo is refused as a whole when the new file was edited", async () => {
    const { host, svc, q } = await setup();
    const ok = (await svc.exportPackage(q("Model::Engines"), { targetUri: NEW })) as OpOk;
    const edited = host.disk.get(NEW)! + "// mine\n";
    host.disk.set(NEW, edited);
    host.buffers.set(NEW, edited);
    const u = await svc.undo(ok);
    expect(u.textReverted).toBe(false);
    expect(host.disk.get(NEW)).toBe(edited);
    expect(host.disk.get(URI)).not.toContain("package Engines");
  });

  test("a redo refused because the source changed leaves no file behind", async () => {
    const { host, svc, q } = await setup();
    const ok = (await svc.exportPackage(q("Model::Engines"), { targetUri: NEW })) as OpOk;
    expect((await svc.undo(ok)).textReverted).toBe(true);
    expect(host.disk.has(NEW)).toBe(false);
    const changed = MODEL + "// changed\n";
    host.disk.set(URI, changed);
    host.buffers.set(URI, changed);
    host.buffers.set(URI, changed); await host.reload();
    const r = await svc.redo(ok);
    expect(r.textApplied).toBe(false);
    expect(host.disk.has(NEW)).toBe(false);
    expect(host.buffers.has(NEW)).toBe(false);
  });
});
