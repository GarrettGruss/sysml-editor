/**
 * Vitest setup: every successful tool result produced by any test is checked against the tool's `outputSchema`,
 * so the schemas are validated across the fixtures of all the existing tool tests. A mismatch fails the call.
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
