import { describe, expect, test } from "vitest";
import { sourceOf } from "../edit/hash.js";
import type { PlanOk } from "../edit/index.js";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";

const U = "file:///w/m.sysml";
const D1 = "file:///w/closed.sysmld";
const D2 = "file:///w/open.sysmld";
const TEXT = "package P {\n  part def A;\n}\n";
const diagram = (ref: string) => JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref, x: 1, y: 2 }], edges: [] });

/** A server plan as `sysml/applyPlan` carries it: rename P::A to B. */
function rename(text = TEXT, extra: Partial<PlanOk> = {}): PlanOk {
  const at = text.indexOf("A;");
  return { ok: true, description: "Rename P::A to B", edits: [{ uri: U, range: { start: at, end: at + 1 }, newText: "B" }], sources: [sourceOf(U, text)], ...extra };
}

describe("applyExternalPlan (sysml/applyPlan shares the model edit path)", () => {
  test("applies and saves", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    const r = await new ModelService(host).applyExternalPlan(rename());
    expect(r.ok).toBe(true);
    expect(host.disk.get(U)).toContain("part def B;");
  });

  test("a delete plan's diagram items are dropped from the open diagram, not from a closed one", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    host.diagramMemory.set(D2, JSON.parse(diagram("P::A")));
    const at = TEXT.indexOf("  part def A;\n");
    const plan: PlanOk = { ok: true, description: "Delete P::A", edits: [{ uri: U, range: { start: at, end: at + 14 }, newText: "" }], sources: [sourceOf(U, TEXT)], diagramItems: [{ uri: D2, nodes: ["n1"], edges: [] }, { uri: D1, nodes: ["n1"], edges: [] }] };
    expect((await new ModelService(host).applyExternalPlan(plan)).ok).toBe(true);
    expect(host.followedItems).toEqual([{ uri: D2, nodes: ["n1"], edges: [] }]);
  });

  test("a stale plan changes nothing and is not re-planned", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    const r = await new ModelService(host).applyExternalPlan(rename("package P {\n  part def A; // old\n}\n"));
    expect(r.ok).toBe(false);
    expect(host.disk.get(U)).toBe(TEXT);
  });

  test("files the model may not edit are refused before anything is written", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    host.blocked.set("file:///etc/x.sysml", "x.sysml lies outside every workspace folder, so it is not edited.");
    const r = await new ModelService(host).applyExternalPlan(rename(TEXT, { newFiles: [{ uri: "file:///etc/x.sysml", text: "x", createOnly: true }] }));
    expect(r.ok).toBe(false);
    expect(host.disk.get(U)).toBe(TEXT);
    expect(host.disk.has("file:///etc/x.sysml")).toBe(false);
  });

  test("the disk containment check runs only when an edit is written, never when a view asks whether a file is editable", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    const svc = new ModelService(host);
    for (let i = 0; i < 50; i++) expect(svc.blockedReason(U)).toBeUndefined();
    expect(host.writeChecks).toBe(0);
    host.writeBlocked.set(U, "m.sysml lies outside every workspace folder, so it is not edited.");
    const r = await svc.applyExternalPlan(rename());
    expect(r.ok).toBe(false);
    expect(host.writeChecks).toBeGreaterThan(0);
    expect(host.disk.get(U)).toBe(TEXT);
  });

  test("a plan that only creates a new file is applied (its source is the empty text)", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    const N = "file:///w/new.sysmld";
    const plan: PlanOk = { ok: true, description: "Create Diagram", edits: [], newFiles: [{ uri: N, text: "{}", createOnly: true }], sources: [sourceOf(N, "")] };
    const r = await new ModelService(host).applyExternalPlan(plan);
    expect(r.ok).toBe(true);
    expect(host.disk.get(N)).toBe("{}");
  });

  test("createOnly is honoured, and a created file is removed when the edit then fails", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    host.addDocument("file:///w/keep.sysml", "keep");
    const svc = new ModelService(host);
    expect((await svc.applyExternalPlan(rename(TEXT, { newFiles: [{ uri: "file:///w/keep.sysml", text: "new", createOnly: true }] }))).ok).toBe(false);
    expect(host.disk.get("file:///w/keep.sysml")).toBe("keep");
    host.beforeApply = () => host.buffers.set(U, TEXT + "// changed\n");
    const r = await svc.applyExternalPlan(rename(TEXT, { newFiles: [{ uri: "file:///w/n.sysml", text: "n", createOnly: true }] }));
    expect(r.ok).toBe(false);
    expect(host.disk.has("file:///w/n.sysml")).toBe(false);
  });

  test("closed diagrams are written, open ones follow in memory and keep their file", async () => {
    const host = new FakeHost();
    host.addDocument(U, TEXT);
    host.addDiagram(D1, diagram("P::A"));
    host.addDiagram(D2, diagram("P::A"), true);
    const plan = rename(TEXT, {
      diagramUpdates: [{ uri: D1, text: diagram("P::B") }, { uri: D2, text: diagram("P::B") }],
      sources: [sourceOf(U, TEXT), sourceOf(D1, diagram("P::A")), sourceOf(D2, diagram("P::A"))],
    });
    expect((await new ModelService(host).applyExternalPlan(plan)).ok).toBe(true);
    expect(host.diagramDisk.get(D1)).toContain("P::B");
    expect(host.diagramDisk.get(D2)).toContain("P::A");
    expect(host.followed.map((f) => f.uri)).toEqual([D2]);
  });
});
