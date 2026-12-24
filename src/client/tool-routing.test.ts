import { describe, expect, it, vi } from "vitest";
import { diagramToolDefinitions } from "../diagram/agent/diagram-tools.js";
import { isLocalTool, refusePlan, routeTool, type ServerToolReply, type ToolRouter } from "./tool-routing.js";

function fake(reply: Partial<ServerToolReply> = {}, over: Partial<ToolRouter> = {}) {
  const request = vi.fn(async () => ({ text: "{}", isError: false, ...reply }));
  const applyPlan = vi.fn(async () => ({ ok: true }) as { ok: true; unsaved?: string[] });
  const local = vi.fn(async (n: string) => ({ text: `local ${n}` }));
  const router: ToolRouter = { request, applyPlan, local, trusted: () => true, ...over };
  return { router, request, applyPlan, local };
}

describe("tool routing", () => {
  it("classifies the local tools", () => {
    expect(isLocalTool("sysml_ui_state", {})).toBe(true);
    expect(isLocalTool("sysml_get_editor_context", {})).toBe(true);
    expect(isLocalTool("sysml_read_diagram", { path: "a.sysmld", includeImage: true })).toBe(true);
    expect(isLocalTool("sysml_read_diagram", { path: "a.sysmld" })).toBe(false);
    expect(isLocalTool("sysml_get_element", {})).toBe(false);
  });

  it("sends a model tool to the server with the trust state and keeps the TypeScript handlers out", async () => {
    const f = fake({ text: '{"a":1}', structured: { a: 1 } }, { trusted: () => false });
    const r = await routeTool("sysml_get_element", { qualifiedName: "P::Car" }, f.router);
    expect(f.request).toHaveBeenCalledWith({ name: "sysml_get_element", arguments: { qualifiedName: "P::Car" }, trusted: false });
    expect(f.local).not.toHaveBeenCalled();
    expect(r).toEqual({ text: '{"a":1}', structured: { a: 1 } });
  });

  it("sends model writes to the server with the open diagrams' content, whichever tool", async () => {
    const diagrams = [{ uri: "file:///d.sysmld", text: "{}" }];
    for (const name of ["sysml_rename_element", "sysml_delete_element", "sysml_set_element_properties", "sysml_create_element", "sysml_create_relationship", "sysml_create_requirement"]) {
      const f = fake({}, { openDiagrams: () => ["d.sysmld"], openContents: () => diagrams });
      await routeTool(name, { a: 1 }, f.router);
      expect(f.local).not.toHaveBeenCalled();
      expect(f.request).toHaveBeenCalledWith({ name, arguments: { a: 1 }, trusted: true, diagrams });
    }
  });

  it("a tool that only reads is not told of open diagrams whose file is gone; an edit is (#1020)", async () => {
    const all = [{ uri: "file:///d.sysmld", text: "{}" }, { uri: "file:///gone.sysmld", text: "{}" }];
    const f = fake({}, { openContents: () => all, openFiles: async () => all.slice(0, 1) });
    await routeTool("sysml_list_diagrams", {}, f.router);
    expect(f.request).toHaveBeenLastCalledWith(expect.objectContaining({ diagrams: all.slice(0, 1) }));
    await routeTool("sysml_rename_element", {}, f.router);
    expect(f.request).toHaveBeenLastCalledWith(expect.objectContaining({ diagrams: all }));
  });

  it("marks the diagrams open in an editor in the diagram list (#766)", async () => {
    const text = JSON.stringify({ diagrams: [{ path: "a.sysmld", open: false }, { path: "b.sysmld", open: false }] });
    const f = fake({ text, structured: JSON.parse(text) }, { openDiagrams: () => ["b.sysmld"] });
    const r = await routeTool("sysml_list_diagrams", {}, f.router);
    expect((JSON.parse(r.text) as { diagrams: { path: string; open: boolean }[] }).diagrams.map((d) => d.open)).toEqual([false, true]);
    expect((r.structured as { diagrams: { open: boolean }[] }).diagrams.map((d) => d.open)).toEqual([false, true]);
  });

  it("creates in the server and places on an open diagram in the same apply (one undo step)", async () => {
    const plan = { edits: [], description: "Add x" } as never;
    const f = fake({ text: '{"created":{"qualifiedName":"P::x"}}', structured: { created: { qualifiedName: "P::x" } }, tsPlan: plan }, { openDiagrams: () => ["d.sysmld"] });
    f.applyPlan.mockResolvedValue({ ok: true, placed: true } as never);
    const r = await routeTool("sysml_create_element", { owner: "P", kind: "part", name: "x", diagram: "d.sysmld" }, f.router);
    expect(f.applyPlan).toHaveBeenCalledWith(plan, { place: "d.sysmld", created: "P::x" });
    expect(f.local).not.toHaveBeenCalled();
    expect(f.request).toHaveBeenCalledTimes(1);
    expect(JSON.parse(r.text).diagram).toEqual({ path: "d.sysmld", placed: true });
  });

  it("places an unnamed relationship on an open diagram without a qualified name", async () => {
    const plan = { edits: [], description: "Connect" } as never;
    const f = fake({ text: '{"created":{"kind":"connection"}}', structured: { created: { kind: "connection" } }, tsPlan: plan }, { openDiagrams: () => ["d.sysmld"] });
    f.applyPlan.mockResolvedValue({ ok: true, placed: true } as never);
    const r = await routeTool("sysml_create_relationship", { kind: "connection", source: "P::a", target: "P::b", diagram: "d.sysmld" }, f.router);
    expect(f.applyPlan).toHaveBeenCalledWith(plan, { place: "d.sysmld" });
    expect(r.structured).toMatchObject({ diagram: { path: "d.sysmld", placed: true } });
  });

  it("places on a closed diagram through the server's sysml_add_to_diagram, as a direct call would", async () => {
    const plan = { edits: [], description: "Add x" } as never;
    const f = fake({ text: '{"created":{"qualifiedName":"P::x"}}', structured: { created: { qualifiedName: "P::x" } }, tsPlan: plan }, { openDiagrams: () => [] });
    const r = await routeTool("sysml_create_element", { owner: "P", kind: "part", name: "x", diagram: "d.sysmld" }, f.router);
    expect(f.applyPlan).toHaveBeenNthCalledWith(1, plan);
    expect(f.request).toHaveBeenLastCalledWith({ name: "sysml_add_to_diagram", arguments: { path: "d.sysmld", elements: ["P::x"] }, trusted: true });
    expect(f.applyPlan).toHaveBeenCalledTimes(2);
    expect(f.local).not.toHaveBeenCalled();
    expect(JSON.parse(r.text).diagram).toEqual({ path: "d.sysmld", placed: true });
    const u = fake({ text: '{"created":{"kind":"connection"}}', structured: { created: { kind: "connection" } }, tsPlan: plan });
    const ru = await routeTool("sysml_create_relationship", { kind: "connection", diagram: "d.sysmld" }, u.router);
    expect(u.request).toHaveBeenCalledTimes(1);
    expect(ru.structured).toMatchObject({ diagram: { path: "d.sysmld", placed: false } });
    const g = fake({ text: "{}", structured: { created: { qualifiedName: "P::x" } } });
    await routeTool("sysml_create_element", { owner: "P", kind: "part", name: "x" }, g.router);
    expect(g.local).not.toHaveBeenCalled();
    expect(g.request).toHaveBeenCalledTimes(1);
  });

  it("keeps reading an open diagram, diagram writes and DoDAF generation local", async () => {
    for (const [name, input] of [["sysml_read_diagram", { path: "d.sysmld" }], ["sysml_add_to_diagram", {}], ["sysml_dodaf_generate", {}]] as const) {
      const f = fake({}, { openDiagrams: () => ["d.sysmld"], openContents: () => [] });
      await routeTool(name, input, f.router);
      expect(f.local).toHaveBeenCalled();
      expect(f.request).not.toHaveBeenCalled();
    }
    const f = fake({}, { openDiagrams: () => ["other.sysmld"] });
    await routeTool("sysml_read_diagram", { path: "d.sysmld" }, f.router);
    expect(f.request).toHaveBeenCalled();
  });

  it("refuses a model tool when VS Code did not reload a file, and changes nothing", async () => {
    const f = fake({ text: "x", tsPlan: {} as never }, { syncDocuments: async () => ({ refused: "m.sysml changed on disk but VS Code did not reload it" }) });
    expect(await routeTool("sysml_rename_element", {}, f.router)).toEqual({ isError: true, text: "m.sysml changed on disk but VS Code did not reload it" });
    expect(f.request).not.toHaveBeenCalled();
    expect(f.applyPlan).not.toHaveBeenCalled();
  });

  it("a conflict only adds a warning to a read, naming the files (#892)", async () => {
    const f = fake({ text: '{"a":1}', structured: { a: 1 } }, { syncDocuments: async () => ({ conflicts: [{ uri: "file:///w/m.sysml", name: "m.sysml" }], notComparable: ["x.kerml"] }) });
    const r = await routeTool("sysml_get_element", {}, f.router);
    expect(f.request).toHaveBeenCalled();
    expect(r.isError).toBeUndefined();
    expect(r.text).toMatch(/Warning: m\.sysml has unsaved changes.*x\.kerml has unsaved changes and is not UTF-8/s);
    expect(r.structured?.a).toBe(1);
    expect(r.structured?.warning).toContain("m.sysml");
  });

  it("an edit is refused only when its plan touches a conflicting file", async () => {
    const sync = async () => ({ conflicts: [{ uri: "file:///w/m.sysml", name: "m.sysml" }] });
    const touching = fake({ text: "x", tsPlan: { description: "Rename", edits: [{ uri: "file:///w/m.sysml", range: { start: 0, end: 1 }, newText: "b" }] } as never }, { syncDocuments: sync });
    const r = await routeTool("sysml_rename_element", {}, touching.router);
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/m\.sysml has unsaved changes.*nothing was changed/s);
    expect(touching.applyPlan).not.toHaveBeenCalled();
    const other = fake({ text: "x", tsPlan: { description: "Rename", edits: [{ uri: "file:///w/other.sysml", range: { start: 0, end: 1 }, newText: "b" }] } as never }, { syncDocuments: sync });
    const ok = await routeTool("sysml_rename_element", {}, other.router);
    expect(ok.isError).toBeUndefined();
    expect(other.applyPlan).toHaveBeenCalled();
    expect(ok.text).toContain("Warning: m.sysml");
  });

  it("does not sync before UI tools", async () => {
    const sync = vi.fn(async () => ({ refused: "refused" }));
    const f = fake({}, { syncDocuments: sync });
    expect((await routeTool("sysml_ui_tree", {}, f.router)).text).toBe("local sysml_ui_tree");
    expect(sync).not.toHaveBeenCalled();
  });

  it("keeps UI tools local without asking the server", async () => {
    const f = fake();
    expect((await routeTool("sysml_ui_tree", {}, f.router)).text).toBe("local sysml_ui_tree");
    expect(f.request).not.toHaveBeenCalled();
  });

  it("applies a write tool's plan and reports an unsaved file", async () => {
    const plan = { edits: [], description: "Rename" } as never;
    const f = fake({ text: "renamed", tsPlan: plan });
    f.applyPlan.mockResolvedValue({ ok: true, unsaved: ["a.sysml"] });
    const r = await routeTool("sysml_rename_element", {}, f.router);
    expect(f.applyPlan).toHaveBeenCalledWith(plan);
    expect(r.text).toMatch(/^renamed\nApplied, but not saved: a\.sysml\. The edit is in the editor of a\.sysml as an unsaved change/);
    expect(r.structured).toMatchObject({ filesNotSaved: ["a.sysml"], note: expect.stringContaining("Applied, but not saved: a.sysml.") });
  });

  it("returns an error when the editor refuses the plan", async () => {
    const f = fake({ text: "x", tsPlan: {} as never });
    f.applyPlan.mockResolvedValue({ ok: false, reason: "stale" } as never);
    expect(await routeTool("sysml_rename_element", {}, f.router)).toEqual({ isError: true, text: "The edit was not applied: stale" });
  });

  it("passes a server error through without applying", async () => {
    const f = fake({ text: "not trusted", isError: true, tsPlan: {} as never });
    expect(await routeTool("sysml_rename_element", {}, f.router)).toEqual({ isError: true, text: "not trusted" });
    expect(f.applyPlan).not.toHaveBeenCalled();
  });

  it("falls back to the editor when the core says VS Code must be open", async () => {
    const f = fake({ text: "needs the editor", isError: true, needsEditor: true });
    expect((await routeTool("sysml_read_diagram", { path: "a.sysmld" }, f.router)).text).toBe("local sysml_read_diagram");
  });

  it("does not fall back for an error that merely echoes the phrase", async () => {
    const f = fake({ text: 'No element "VS Code must be open" found.', isError: true });
    const r = await routeTool("sysml_get_element", { qualifiedName: "VS Code must be open" }, f.router);
    expect(r.isError).toBe(true);
    expect(f.local).not.toHaveBeenCalled();
  });

  it("keeps every diagram write tool local (their plans carry only diagram updates)", () => {
    const writes = diagramToolDefinitions.filter((t) => !t.readOnly).map((t) => t.name);
    expect(writes).toEqual(expect.arrayContaining(["sysml_add_to_diagram", "sysml_layout_diagram", "sysml_apply_diagram_aspect", "sysml_show_hide_diagram_members", "sysml_remove_from_diagram", "sysml_diagram_view", "sysml_create_diagram"]));
    for (const n of writes) expect(isLocalTool(n, {}), n).toBe(true);
    expect(isLocalTool("sysml_dodaf_generate", {})).toBe(true);
    expect(isLocalTool("sysml_list_diagrams", {})).toBe(false);
  });

  it("turns a failed request into a tool error", async () => {
    const f = fake({}, { request: async () => { throw new Error("gone"); } });
    const r = await routeTool("sysml_validate", {}, f.router);
    expect(r.isError).toBe(true);
    expect(r.text).toContain("gone");
  });

  it("waits for the server to settle first", async () => {
    const order: string[] = [];
    const f = fake({}, { settled: async () => { order.push("settled"); }, request: async () => { order.push("request"); return { text: "{}", isError: false }; } });
    await routeTool("sysml_validate", {}, f.router);
    expect(order).toEqual(["settled", "request"]);
  });

  it("plans again, with the open diagrams as they are now, when the plan went stale before it was applied", async () => {
    let n = 0;
    const f = fake({ text: "renamed", tsPlan: {} as never }, { openContents: () => [{ uri: "d.sysmld", text: `v${++n}` }], settled: vi.fn(async () => {}) });
    f.applyPlan.mockResolvedValueOnce({ ok: false, reason: "changed", stale: true } as never);
    const r = await routeTool("sysml_rename_element", {}, f.router);
    expect(r).toEqual({ text: "renamed" });
    expect(f.request).toHaveBeenCalledTimes(2);
    expect((f.request.mock.calls[1] as unknown as [{ diagrams: unknown }])[0].diagrams).toEqual([{ uri: "d.sysmld", text: "v2" }]);
    expect(f.router.settled).toHaveBeenCalledTimes(2);
  });

  it("reports a plan that is stale a second time", async () => {
    const f = fake({ text: "x", tsPlan: {} as never });
    f.applyPlan.mockResolvedValue({ ok: false, reason: "changed", stale: true } as never);
    expect(await routeTool("sysml_rename_element", {}, f.router)).toEqual({ isError: true, text: "The edit was not applied: changed" });
    expect(f.request).toHaveBeenCalledTimes(2);
  });
});

describe("refusePlan (a plan for a socket client, #892)", () => {
  const plan = { description: "x", edits: [{ uri: "file:///w/a.sysml", range: { start: 0, end: 0 }, newText: "x" }] } as never;
  it("refuses a plan that touches a conflicting file, and only that", async () => {
    const sync = (uri: string) => async () => ({ conflicts: [{ uri, name: "a.sysml" }] });
    expect(await refusePlan("t", plan, sync("file:///w/a.sysml"))).toContain("a.sysml has unsaved changes");
    expect(await refusePlan("t", plan, sync("file:///w/other.sysml"))).toBeUndefined();
  });
  it("refuses when the open files could not be brought up to date", async () => {
    expect(await refusePlan("t", plan, async () => ({ refused: "not reloaded" }))).toBe("not reloaded");
    expect(await refusePlan("t", plan, async () => { throw new Error("boom"); })).toContain("boom");
  });
});
