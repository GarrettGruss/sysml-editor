import { describe, expect, it } from "vitest";
import contract from "../../schemas/mcp-tools.schema.json";
import { LOCAL_TOOL_NAMES } from "../agent-tools/tools.js";
import { isLocalTool } from "./tool-routing.js";

/** The tools the Rust server serves (`sysml_core::tools::CORE_TOOLS` plus the physical-architecture tools in `sysml-ls`). */
async function serverTools(): Promise<Set<string>> {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL("../../crates/sysml-core/src/tools/mod.rs", import.meta.url), "utf8");
  const block = /pub const CORE_TOOLS: &\[&str\] = &\[([\s\S]*?)\];/.exec(src)?.[1] ?? "";
  const names = [...block.matchAll(/"(sysml_[a-z_]+)"/g)].map((m) => m[1]!);
  const phys = await readFile(new URL("../../crates/sysml-physical/src/tools.rs", import.meta.url), "utf8");
  return new Set([...names, ...[...phys.matchAll(/"(sysml_physical_[a-z_]+)"/g)].map((m) => m[1]!)]);
}

describe("every contract tool has a route", () => {
  const names = Object.keys((contract as { tools: Record<string, unknown> }).tools);

  it("a tool routed to the extension has a TypeScript handler", () => {
    const missing = names.filter((n) => (isLocalTool(n, {}) || isLocalTool(n, { includeImage: true })) && !LOCAL_TOOL_NAMES.has(n));
    expect(missing).toEqual([]);
  });

  it("a tool routed to the server is served by the server", async () => {
    const served = await serverTools();
    const missing = names.filter((n) => !isLocalTool(n, {}) && !served.has(n));
    expect(missing).toEqual([]);
  });

  it("an open-diagram read (sysml_read_diagram) and the needs-editor fallback have a local handler", () => {
    for (const n of ["sysml_read_diagram", "sysml_get_editor_context", ...names.filter((x) => x.startsWith("sysml_ui_"))]) expect(LOCAL_TOOL_NAMES.has(n), n).toBe(true);
  });
});
