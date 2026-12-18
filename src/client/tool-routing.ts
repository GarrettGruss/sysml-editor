/**
 * Agent tool routing for `sysml.core` rust: every model tool call goes to the Rust server's `sysml/tool` request; the UI and
 * live-session tools (`sysml_ui_*`, editor context, diagram images) stay in the extension, as does any tool the server answers with
 * "VS Code must be open" (it needs the diagram editor). A write tool's plan is applied through the editor's own apply path
 * (`ModelService.applyExternalPlan`). Free of `vscode`.
 */
import contract from "../../schemas/mcp-tools.schema.json";
import type { ToolResult } from "../agent-tools/index.js";
import type { ApplyPlanResult, ServerPlan } from "./reverse-requests.js";

/** The answer of `sysml/tool` (the plan with UTF-16 offsets is `tsPlan`). */
export interface ServerToolReply {
  text: string;
  isError: boolean;
  structured?: Record<string, unknown> | null;
  tsPlan?: ServerPlan | null;
  /** The core refused only because the tool needs the open editor. */
  needsEditor?: boolean;
}

export interface ToolRouter {
  /** The `sysml/tool` request. */
  request(params: { name: string; arguments: unknown; trusted: boolean }): Promise<ServerToolReply>;
  /** Applies a plan the server made (the editor's apply path). */
  applyPlan(plan: ServerPlan): Promise<ApplyPlanResult>;
  /** The in-extension handlers (the TypeScript core). */
  local(name: string, input: object): Promise<ToolResult>;
  trusted(): boolean;
  /** Waits until the server holds the editor's current text. */
  settled?(): Promise<void>;
  /** Workspace-relative paths of the diagrams open in an editor (their state in memory is the extension's, not the server's). */
  openDiagrams?(): readonly string[];
}

const tools = (contract as { tools: Record<string, { readOnly?: boolean }> }).tools;

/**
 * Diagram write tools (any non-read-only contract tool with "diagram" in its name) and DoDAF generation change diagram files
 * through plans that carry only `diagramUpdates`, which the editor's apply path refuses, and an open diagram's unsaved layout
 * must not be overwritten. They stay with the editor.
 */
export function isDiagramWriteTool(name: string): boolean {
  return name === "sysml_dodaf_generate" || (/diagram/.test(name) && tools[name]?.readOnly === false);
}

/** True for the tools only the extension can serve: the UI driver, the editor context, diagram images and diagram writes. */
export function isLocalTool(name: string, input: object): boolean {
  if (name.startsWith("sysml_ui_") || name === "sysml_get_editor_context" || isDiagramWriteTool(name)) return true;
  return name === "sysml_read_diagram" && (input as { includeImage?: unknown }).includeImage === true;
}

/**
 * True when an open diagram editor is involved: the server reads diagram files from disk and plans no change to an open
 * diagram's state in memory, so a read of an open diagram, and a model write while any diagram is open (placing the new
 * node, dropping a deleted element's nodes), run here. Model edits made here are still planned by the server (`model/plan`).
 */
export function needsOpenEditor(name: string, input: object, open: readonly string[]): boolean {
  if (open.length === 0 || name.startsWith("sysml_physical_")) return false;
  if (name === "sysml_read_diagram") return open.includes(String((input as { path?: unknown }).path ?? ""));
  return tools[name]?.readOnly === false;
}

export async function routeTool(name: string, input: object, r: ToolRouter): Promise<ToolResult> {
  if (isLocalTool(name, input) || needsOpenEditor(name, input, r.openDiagrams?.() ?? [])) return r.local(name, input);
  let reply: ServerToolReply;
  try {
    await r.settled?.();
    reply = await r.request({ name, arguments: input, trusted: r.trusted() });
  } catch (e) {
    return { isError: true, text: `${name} failed: the SysML server did not answer (${e instanceof Error ? e.message : String(e)}).` };
  }
  // Tools the core leaves to the open editor (diagram state in memory) run here.
  if (reply.isError && reply.needsEditor === true) return r.local(name, input);
  if (reply.isError) return { isError: true, text: reply.text };
  let text = reply.text;
  let structured: Record<string, unknown> | undefined = reply.structured ?? undefined;
  if (reply.tsPlan) {
    const applied = await r.applyPlan(reply.tsPlan);
    if (!applied.ok) return { isError: true, text: `The edit was not applied: ${applied.reason}` };
    if (applied.unsaved?.length) {
      const note = `Applied, but not saved: ${applied.unsaved.join(", ")}.`;
      text += `\n${note}`;
      structured = { ...(structured ?? {}), filesNotSaved: applied.unsaved, note };
    }
  }
  return { text, ...(structured ? { structured } : {}) };
}
