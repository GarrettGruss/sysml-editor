import { describe, expect, it, vi } from "vitest";
import { isLocalTool, routeTool, type ServerToolReply, type ToolRouter } from "./tool-routing.js";

function fake(reply: Partial<ServerToolReply> = {}, over: Partial<ToolRouter> = {}) {
  const request = vi.fn(async () => ({ text: "{}", isError: false, ...reply }));
  const applyPlan = vi.fn(async () => ({ ok: true }) as { ok: true; unsaved?: string[] });
  const local = vi.fn(async (n: string) => ({ text: `local ${n}` }));
  const router: ToolRouter = { request, applyPlan, local, trusted: () => true, ...over };
  return { router, request, applyPlan, local };
}

describe("tool routing (sysml.core rust)", () => {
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
    expect(r.text).toBe("renamed\nApplied, but not saved: a.sysml.");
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
    const f = fake({ text: "sysml_read_diagram needs the diagram editor: VS Code must be open on the workspace.", isError: true });
    expect((await routeTool("sysml_read_diagram", { path: "a.sysmld" }, f.router)).text).toBe("local sysml_read_diagram");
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
});
