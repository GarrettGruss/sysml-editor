/**
 * Vitest setup: every successful result of a tool that still runs in TypeScript (UI tools, diagram writes, DoDAF generation
 * and open-editor fallbacks) is checked against the tool's `outputSchema` across the fixtures of all tool tests.
 * The Rust results are checked in `crates/sysml-core/tests/tools_parity.rs`. Remove with the TypeScript handlers.
 */
import { withStructured } from "./index.js";
import { validateSchema } from "./schema.js";
import { toolDefinitions } from "./tools.js";
import type { ToolResult } from "./types.js";

for (const tool of toolDefinitions) {
  const handler = tool.handler;
  const check = (r: ToolResult): ToolResult => {
    if (r.isError) return r;
    const problems = validateSchema(withStructured(r).structured, tool.outputSchema, "result");
    if (problems.length) throw new Error(`${tool.name} result does not match its outputSchema: ${problems.join("; ")}`);
    return r;
  };
  tool.handler = (input, ctx) => {
    const r = handler(input, ctx);
    return r instanceof Promise ? r.then(check) : check(r);
  };
}
