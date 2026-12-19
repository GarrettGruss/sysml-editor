import { validateSchema } from "./schema.js";
import { toolDefinitions } from "./tools.js";
import { ToolError, type ToolContext, type ToolResult } from "./types.js";

export * from "./types.js";
export { toolDefinitions, DEFAULT_DEPTH, MAX_DEPTH, NODE_CAP, PROBLEM_CAP, FILE_CAP, MEMBER_CAP, DECLARATION_CAP } from "./tools.js";
export { validateSchema } from "./schema.js";
export { validateDiagramPath, DIAGRAM_FILE_CAP, DIAGRAM_ELEMENT_CAP, DIAGRAM_ID_CAP } from "../diagram/agent/diagram-tools.js";
export { editToolDefinitions } from "./edit-tools.js";
export { findUnresolvedNames } from "./unresolved.js";

const err = (message: string): ToolResult => ({ isError: true, text: message });

const failure = (name: string, e: unknown): ToolResult =>
  e instanceof ToolError ? err(e.message) : err(`Tool ${name} failed unexpectedly: ${e instanceof Error ? e.message : String(e)}`);

/** Adds `structured` to a successful result: the JSON text parsed when it is an object, else `{ text }`. */
export function withStructured(r: ToolResult): ToolResult {
  if (r.isError) return r;
  try {
    const v: unknown = JSON.parse(r.text);
    if (typeof v === "object" && v !== null && !Array.isArray(v)) return { ...r, structured: v as Record<string, unknown> };
  } catch {
    // not JSON: a markdown or CSV text result
  }
  return { ...r, structured: { text: r.text } };
}

/**
 * `qualifiedName` is accepted as an alias of the target element parameter (`element` or `root`) of tools
 * that name it differently; the canonical names are unchanged. Mirrored in the Rust core.
 */
function withQualifiedNameAlias(input: unknown, schema: { properties?: Record<string, unknown> }): unknown {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return input;
  const rec = input as Record<string, unknown>;
  const props = schema.properties ?? {};
  if (rec.qualifiedName === undefined || "qualifiedName" in props) return input;
  const target = ["element", "root"].find((k) => k in props && rec[k] === undefined);
  if (!target) return input;
  const { qualifiedName, ...rest } = rec;
  return { ...rest, [target]: qualifiedName };
}

/**
 * Validate `input` against the tool's schema and run its handler; the result is synchronous for tools
 * that do not need the editor. Never throws. Most callers want {@link callTool}.
 */
export function invokeTool(name: string, input: unknown, ctx: ToolContext): ToolResult | Promise<ToolResult> {
  const tool = toolDefinitions.find((t) => t.name === name);
  if (!tool) return err(`Unknown tool "${name}". Available tools: ${toolDefinitions.map((t) => t.name).join(", ")}.`);
  const args = withQualifiedNameAlias(input ?? {}, tool.inputSchema as { properties?: Record<string, unknown> });
  const problems = validateSchema(args, tool.inputSchema);
  if (problems.length) return err(`Invalid input for ${name}: ${problems.join("; ")}.`);
  try {
    const r = tool.handler(args as Record<string, unknown>, ctx);
    return r instanceof Promise ? r.then(withStructured).catch((e: unknown) => failure(name, e)) : withStructured(r);
  } catch (e) {
    return failure(name, e);
  }
}

/** Validate `input` against the tool's schema and run its handler. Never rejects. */
export async function callTool(name: string, input: unknown, ctx: ToolContext): Promise<ToolResult> {
  return invokeTool(name, input, ctx);
}
export { uiToolDefinitions } from "./ui-tools.js";
export * from "./ui-driver.js";
export { PromptBroker, MessageLog, UserEventQueue, gateFor, truncateCallout, waitMs, CHROME_TARGETS, isAllowedCommand, validateCommandArgs, resolveInWorkspace, formatAuditLine } from "./ui-support.js";
