/**
 * Reverse requests from the Rust server to this extension (design D127, D128). Free of `vscode`.
 *
 * `sysml mcp` reaches the server over its local socket. The server cannot write documents the
 * editor owns, so a write plan from a socket client comes here as `sysml/applyPlan` and is applied
 * through the editor's own apply path (`applyAndSave`: the plan's sources must match the open
 * text, the edit is saved at once; new files honour `createOnly`). Tools only the editor serves
 * (`sysml_ui_*`, editor context, live-webview images) come as `sysml/uiTool` and run through the
 * extension's tool handlers.
 */
import type { ApplyOutcome } from "../model-service/service.js";
import type { PlanSource, TextEdit } from "../edit/index.js";
import type { ToolResult } from "../agent-tools/index.js";

/** A plan as the Rust core serialises it: edit offsets are UTF-8 byte offsets. */
export interface RustPlan {
  edits: { uri: string; start: number; end: number; newText: string }[];
  sources?: PlanSource[];
  newFiles?: { uri: string; text: string; createOnly: boolean }[];
  diagramUpdates?: { uri: string; text: string }[];
}

export interface ApplyPlanHost {
  currentText(uri: string): Promise<string | undefined>;
  applyAndSave(edits: readonly TextEdit[], sources: readonly PlanSource[]): Promise<ApplyOutcome>;
  createFiles?(files: readonly { uri: string; text: string; createOnly?: boolean }[]): Promise<void>;
  writeFile?(uri: string, text: string): Promise<void>;
}

export type ApplyPlanResult = { ok: true; unsaved?: string[] } | { ok: false; stale?: boolean; reason?: string };

/** The UTF-16 offset of UTF-8 byte offset `byte` in `text`. */
export function byteToUtf16(text: string, byte: number): number {
  let bytes = 0;
  let i = 0;
  while (i < text.length && bytes < byte) {
    const c = text.codePointAt(i)!;
    bytes += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
    i += c >= 0x10000 ? 2 : 1;
  }
  return i;
}

export async function applyRustPlan(plan: RustPlan, host: ApplyPlanHost): Promise<ApplyPlanResult> {
  const edits: TextEdit[] = [];
  const texts = new Map<string, string>();
  for (const e of plan.edits) {
    let text = texts.get(e.uri);
    if (text === undefined) {
      text = await host.currentText(e.uri);
      if (text === undefined) return { ok: false, reason: `${e.uri} could not be read.` };
      texts.set(e.uri, text);
    }
    edits.push({ uri: e.uri, range: { start: byteToUtf16(text, e.start), end: byteToUtf16(text, e.end) }, newText: e.newText });
  }
  if (plan.newFiles?.length) {
    if (!host.createFiles) return { ok: false, reason: "This editor cannot create files." };
    try {
      await host.createFiles(plan.newFiles);
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : String(e) };
    }
  }
  let unsaved: string[] | undefined;
  if (edits.length) {
    const o = await host.applyAndSave(edits, plan.sources ?? []);
    if (!o.ok) return o.stale ? { ok: false, stale: true } : { ok: false, reason: o.reason };
    unsaved = o.unsaved;
  }
  for (const d of plan.diagramUpdates ?? []) await host.writeFile?.(d.uri, d.text);
  return unsaved?.length ? { ok: true, unsaved } : { ok: true };
}

export interface UiToolReply {
  text: string;
  isError: boolean;
  structured?: Record<string, unknown>;
  image?: { data: string; mimeType: string };
}

export async function runUiTool(params: { name: string; arguments?: unknown }, call: (name: string, input: object) => Promise<ToolResult>): Promise<UiToolReply> {
  let r: ToolResult;
  try {
    r = await call(params.name, (params.arguments ?? {}) as object);
  } catch (e) {
    return { text: `${params.name} failed: ${e instanceof Error ? e.message : String(e)}`, isError: true };
  }
  return {
    text: r.text,
    isError: r.isError === true,
    ...(r.structured ? { structured: r.structured } : {}),
    ...(r.image ? { image: { data: Buffer.from(r.image.data).toString("base64"), mimeType: r.image.mimeType } } : {}),
  };
}
