import { describe, expect, test } from "vitest";
import { sourceOf } from "../shared/edit/hash.js";
import type { PlanOk } from "../shared/edit/types.js";
import { FakeHost } from "./fake-host.js";
import { insertedElement, ModelService } from "./service.js";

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
    await host.addDocument(U, TEXT);
    const r = await new ModelService(host).applyExternalPlan(rename());
    expect(r.ok).toBe(true);
    expect(host.disk.get(U)).toContain("part def B;");
  });

  test("a delete plan's diagram items are dropped from the open diagram, not from a closed one", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.diagramMemory.set(D2, JSON.parse(diagram("P::A")));
    const at = TEXT.indexOf("  part def A;\n");
    const plan: PlanOk = { ok: true, description: "Delete P::A", edits: [{ uri: U, range: { start: at, end: at + 14 }, newText: "" }], sources: [sourceOf(U, TEXT)], diagramItems: [{ uri: D2, nodes: ["n1"], edges: [] }, { uri: D1, nodes: ["n1"], edges: [] }] };
    expect((await new ModelService(host).applyExternalPlan(plan)).ok).toBe(true);
    expect(host.followedItems).toEqual([{ uri: D2, nodes: ["n1"], edges: [] }]);
  });

  test("an open diagram is checked against its memory when the plan was made from it, else against its file", async () => {
    const memory = JSON.parse(diagram("P::A"));
    memory.nodes[0].x = 333; // unsaved layout: memory and file differ
    const setup = async () => {
      const host = new FakeHost();
      await host.addDocument(U, TEXT);
      host.diagramDisk.set(D2, diagram("P::A"));
      host.diagramMemory.set(D2, structuredClone(memory));
      return host;
    };
    const planFrom = (text: string) => rename(TEXT, { sources: [sourceOf(U, TEXT), sourceOf(D2, text)], diagramUpdates: [{ uri: D2, text: diagram("P::B") }] });
    const fromMemory = await setup();
    const mem = fromMemory.openDiagramText(D2)!;
    expect((await new ModelService(fromMemory).applyExternalPlan(planFrom(mem), { memoryDiagrams: true })).ok).toBe(true);
    expect((await new ModelService(await setup()).applyExternalPlan(planFrom(diagram("P::A")))).ok).toBe(true);
    expect((await new ModelService(await setup()).applyExternalPlan(planFrom(mem))).ok).toBe(false);
  });

  test("a stale plan changes nothing and is not re-planned", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    const r = await new ModelService(host).applyExternalPlan(rename("package P {\n  part def A; // old\n}\n"));
    expect(r.ok).toBe(false);
    expect(host.disk.get(U)).toBe(TEXT);
  });

  test("files the model may not edit are refused before anything is written", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.blocked.set("file:///etc/x.sysml", "x.sysml lies outside every workspace folder, so it is not edited.");
    const r = await new ModelService(host).applyExternalPlan(rename(TEXT, { newFiles: [{ uri: "file:///etc/x.sysml", text: "x", createOnly: true }] }));
    expect(r.ok).toBe(false);
    expect(host.disk.get(U)).toBe(TEXT);
    expect(host.disk.has("file:///etc/x.sysml")).toBe(false);
  });

  test("the disk containment check runs only when an edit is written, never when a view asks whether a file is editable", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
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
    await host.addDocument(U, TEXT);
    const N = "file:///w/new.sysmld";
    const plan: PlanOk = { ok: true, description: "Create Diagram", edits: [], newFiles: [{ uri: N, text: "{}", createOnly: true }], sources: [sourceOf(N, "")] };
    const r = await new ModelService(host).applyExternalPlan(plan);
    expect(r.ok).toBe(true);
    expect(host.disk.get(N)).toBe("{}");
  });

  test("createOnly is honoured, and a created file is removed when the edit then fails", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    await host.addDocument("file:///w/keep.sysml", "keep");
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
    await host.addDocument(U, TEXT);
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

  test("create-and-place on an open diagram: the node is placed in the same edit, with one undo entry on the diagram", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.addDiagram(D2, diagram("P::A"), true);
    const at = TEXT.indexOf("}\n");
    const plan: PlanOk = { ok: true, description: "Add part x", edits: [{ uri: U, range: { start: at, end: at }, newText: "  part x;\n" }], sources: [sourceOf(U, TEXT)] };
    const r = await new ModelService(host).applyExternalPlan(plan, { place: { diagram: D2, created: "P::x" } });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.diagramChange).toBeDefined();
    expect(host.diagramMemory.get(D2)!.nodes.map((n) => n.ref)).toContain("P::x");
    expect(host.entries.map((e) => e.origin)).toEqual([D2]);
  });

  test("an agent's delete (the server's plan, as the tool route applies it) drops the node from a closed diagram file and an open diagram's memory (#853)", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.addDiagram(D1, diagram("P::A"));
    host.addDiagram(D2, diagram("P::A"), true);
    const memory = host.openDiagramText(D2)!;
    // The server plans against the closed diagram files on disk and the open diagrams' content sent with the call.
    const plan = await host.serverPlan({ op: "delete", id: "P::A" }, [{ uri: D1, text: diagram("P::A") }, { uri: D2, text: memory }]);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    const r = await new ModelService(host).applyExternalPlan(plan, { memoryDiagrams: true });
    expect(r.ok).toBe(true);
    expect(host.disk.get(U)).not.toContain("part def A");
    expect(JSON.parse(host.diagramDisk.get(D1)!).nodes).toEqual([]);
    // The open diagram drops the node in memory; its file (and any unsaved layout) is not written.
    expect(host.diagramMemory.get(D2)!.nodes).toEqual([]);
    expect(host.diagramDisk.get(D2)).toBe(diagram("P::A"));
  });

  test("a server plan that changes only diagram files (placing on a closed diagram) is applied", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.addDiagram(D1, diagram("P::A"));
    const plan: PlanOk = { ok: true, description: "Add to Diagram", edits: [], diagramUpdates: [{ uri: D1, text: diagram("P::B") }], sources: [sourceOf(D1, diagram("P::A"))] };
    expect((await new ModelService(host).applyExternalPlan(plan)).ok).toBe(true);
    expect(host.diagramDisk.get(D1)).toContain("P::B");
  });
});

describe("undo and redo of a server plan restore the closed diagram files it wrote (#862)", () => {
  const setup = async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.addDiagram(D1, diagram("P::A"));
    host.addDiagram(D2, diagram("P::A"), true);
    const plan = rename(TEXT, { diagramUpdates: [{ uri: D1, text: diagram("P::B") }], sources: [sourceOf(U, TEXT), sourceOf(D1, diagram("P::A"))] });
    const svc = new ModelService(host);
    const r = await svc.applyExternalPlan(plan);
    if (!r.ok) throw new Error(r.reason);
    return { host, svc, r };
  };
  test("one undo restores the text and the closed file; redo writes it again", async () => {
    const { host, svc, r } = await setup();
    expect(r.closedWrites).toEqual([{ uri: D1, before: diagram("P::A"), after: diagram("P::B") }]);
    expect((await svc.undo(r)).textReverted).toBe(true);
    expect(host.disk.get(U)).toBe(TEXT);
    expect(host.diagramDisk.get(D1)).toBe(diagram("P::A"));
    expect((await svc.redo(r)).textApplied).toBe(true);
    expect(host.diagramDisk.get(D1)).toBe(diagram("P::B"));
  });
  test("a file that changed on disk after the edit is kept, and undo says so", async () => {
    const { host, svc, r } = await setup();
    host.diagramDisk.set(D1, diagram("P::B").replace('"x":1', '"x":9'));
    const u = await svc.undo(r);
    expect(u.warning).toContain("closed.sysmld");
    expect(host.diagramDisk.get(D1)).toContain('"x":9');
  });
});

describe("undo of a server plan reverts what open diagrams took", () => {
  test("delete with the diagram open, undo: the node is back", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.addDiagram(D2, diagram("P::A"), true);
    const svc = new ModelService(host);
    const at = TEXT.indexOf("  part def A;\n");
    const plan: PlanOk = { ok: true, description: "Delete P::A", edits: [{ uri: U, range: { start: at, end: at + 14 }, newText: "" }], sources: [sourceOf(U, TEXT)], diagramItems: [{ uri: D2, nodes: ["n1"], edges: [] }] };
    const r = await svc.applyExternalPlan(plan);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(host.diagramMemory.get(D2)!.nodes).toEqual([]);
    expect(host.entries.map((e) => e.origin)).toEqual([D2]);
    expect((await svc.undo(await host.entries[0]!.result)).textReverted).toBe(true);
    expect(host.disk.get(U)).toBe(TEXT);
    expect(host.diagramMemory.get(D2)!.nodes.map((n) => n.ref)).toEqual(["P::A"]);
  });

  test("rename with the diagram open, undo: the reference is back", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TEXT);
    host.addDiagram(D2, diagram("P::A"), true);
    const svc = new ModelService(host);
    const r = await svc.applyExternalPlan(rename(TEXT, { diagramUpdates: [{ uri: D2, text: diagram("P::B") }], sources: [sourceOf(U, TEXT), sourceOf(D2, diagram("P::A"))] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(host.diagramMemory.get(D2)!.nodes[0]!.ref).toBe("P::B");
    expect(host.diagramDisk.get(D2)).toContain("P::A");
    await svc.undo(r);
    expect(host.disk.get(U)).toBe(TEXT);
    expect(host.diagramMemory.get(D2)!.nodes[0]!.ref).toBe("P::A");
  });
});

describe("insertedElement", () => {
  test("finds an unnamed relationship by the text the plan inserted", async () => {
    const host = new FakeHost();
    const text = "package P {\n  part a;\n  part b;\n  connect a to b;\n}\n";
    await host.addDocument(U, text);
    const at = text.indexOf("  connect");
    const el = insertedElement(host.index, [{ uri: U, range: { start: at, end: at }, newText: "  connect a to b;\n" }]);
    expect(el?.kind).toBe("connect");
    expect(el?.qualifiedName).toBeUndefined();
    expect(insertedElement(host.index, [], "P::b")?.name).toBe("b");
  });
});
