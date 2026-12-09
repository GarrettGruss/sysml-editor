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
import { realpathSync } from "node:fs";
import * as path from "node:path";
import { sourceMatches } from "../edit/hash.js";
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
  /** True when `uri` lies inside a workspace folder (symlinks and `..` resolved); nothing else is written. */
  contained(uri: string): boolean;
  currentText(uri: string): Promise<string | undefined>;
  applyAndSave(edits: readonly TextEdit[], sources: readonly PlanSource[]): Promise<ApplyOutcome>;
  createFiles(files: readonly { uri: string; text: string; createOnly?: boolean }[]): Promise<void>;
  removeFiles(uris: readonly string[]): Promise<void>;
  /** True when the diagram is open in the diagram editor. */
  diagramOpen(uri: string): boolean;
  /** Applies the reference changes of a planned update to the open diagram's in-memory document (its unsaved layout is kept). */
  followOpenDiagram(uri: string, text: string): Promise<void>;
  writeDiagramFiles(updates: readonly { uri: string; text: string }[]): Promise<void>;
  /** Puts back a model document's text and saves it (rollback). */
  restoreText(uri: string, text: string): Promise<void>;
}

export type ApplyPlanResult = { ok: true; unsaved?: string[]; diagramsChanged?: string[] } | { ok: false; stale?: boolean; reason?: string };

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

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Applies a server plan all or nothing: containment and staleness of every touched document are checked before anything
 * is written; new files, then the text edits (saved), then closed version 1 diagrams. A failure after a write undoes what
 * was written. An open diagram is never rewritten on disk: its reference changes go through the diagram editor's
 * rename-follow path, so its unsaved layout is kept.
 */
export async function applyRustPlan(plan: RustPlan, host: ApplyPlanHost): Promise<ApplyPlanResult> {
  const all = [...plan.edits.map((e) => e.uri), ...(plan.newFiles ?? []).map((f) => f.uri), ...(plan.diagramUpdates ?? []).map((d) => d.uri)];
  const outside = all.find((u) => !host.contained(u));
  if (outside) return { ok: false, reason: `${outside} is outside the workspace and is not written.` };
  const sources = plan.sources ?? [];
  const texts = new Map<string, string>();
  for (const uri of new Set(plan.edits.map((e) => e.uri))) {
    const text = await host.currentText(uri);
    if (text === undefined) return { ok: false, reason: `${uri} could not be read.` };
    const src = sources.find((s) => s.uri === uri);
    if (!src || !sourceMatches(src, text)) return { ok: false, stale: true };
    texts.set(uri, text);
  }
  const edits: TextEdit[] = plan.edits.map((e) => {
    const text = texts.get(e.uri)!;
    return { uri: e.uri, range: { start: byteToUtf16(text, e.start), end: byteToUtf16(text, e.end) }, newText: e.newText };
  });
  // Closed diagrams whose file still has the text the update was computed from; open ones follow the model in the editor.
  const diagrams: { uri: string; text: string; before: string }[] = [];
  const openDiagrams: { uri: string; text: string }[] = [];
  const diagramsChanged: string[] = [];
  for (const d of plan.diagramUpdates ?? []) {
    if (host.diagramOpen(d.uri)) {
      openDiagrams.push(d);
      continue;
    }
    const before = await host.currentText(d.uri);
    const src = sources.find((s) => s.uri === d.uri);
    if (before === undefined || (src && !sourceMatches(src, before))) diagramsChanged.push(d.uri);
    else diagrams.push({ uri: d.uri, text: d.text, before });
  }

  const created: string[] = [];
  let editsApplied = false;
  const rollback = async (): Promise<void> => {
    if (editsApplied) for (const [uri, text] of texts) await host.restoreText(uri, text).catch(() => undefined);
    if (created.length) await host.removeFiles(created).catch(() => undefined);
  };
  for (const f of plan.newFiles ?? []) {
    try {
      await host.createFiles([f]);
      created.push(f.uri);
    } catch (e) {
      await rollback();
      return { ok: false, reason: msg(e) };
    }
  }
  let unsaved: string[] | undefined;
  if (edits.length) {
    const o = await host.applyAndSave(edits, sources);
    if (!o.ok) {
      await rollback();
      return o.stale ? { ok: false, stale: true } : { ok: false, reason: o.reason };
    }
    editsApplied = true;
    unsaved = o.unsaved;
  }
  const written: typeof diagrams = [];
  for (const d of diagrams) {
    try {
      await host.writeDiagramFiles([d]);
      written.push(d);
    } catch (e) {
      await host.writeDiagramFiles(written.map((w) => ({ uri: w.uri, text: w.before }))).catch(() => undefined);
      await rollback();
      return { ok: false, reason: `${d.uri} could not be written: ${msg(e)}` };
    }
  }
  // In memory only (written at once only when the diagram had no unsaved changes); never a reason to undo the model edit.
  for (const d of openDiagrams) await host.followOpenDiagram(d.uri, d.text).catch(() => undefined);
  return { ok: true, ...(unsaved?.length ? { unsaved } : {}), ...(diagramsChanged.length ? { diagramsChanged } : {}) };
}

/** True when `fsPath` lies inside one of `roots`: the nearest existing ancestor is resolved (symlinks), and the part that does not exist yet must not contain `..`. */
export function isInside(fsPath: string, roots: readonly string[]): boolean {
  let probe = path.resolve(fsPath);
  const rest: string[] = [];
  let base: string | undefined;
  for (;;) {
    try {
      base = realpathSync(probe);
      break;
    } catch {
      const parent = path.dirname(probe);
      if (parent === probe) return false;
      rest.unshift(path.basename(probe));
      probe = parent;
    }
  }
  const full = path.join(base, ...rest);
  return roots.some((r) => {
    let root: string;
    try {
      root = realpathSync(r);
    } catch {
      return false;
    }
    const rel = path.relative(root, full);
    return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  });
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
