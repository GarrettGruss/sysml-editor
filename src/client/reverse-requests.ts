/**
 * Reverse requests from the Rust server to this extension (design D127, D128). Free of `vscode`.
 *
 * `sysml mcp` reaches the server over its local socket. The server cannot write documents the editor owns, so a write plan
 * from a socket client comes here as `sysml/applyPlan` and is applied by `ModelService.applyExternalPlan`, the same path as
 * the editor's own `model/plan` edits. Tools only the editor serves (`sysml_ui_*`, editor context, live-webview images) come
 * as `sysml/uiTool` and run through the extension's tool handlers. `isInside` is the workspace containment check of every
 * write.
 */
import { realpathSync } from "node:fs";
import * as path from "node:path";
import type { PlanOk } from "../shared/edit/types.js";
import type { ToolResult } from "../agent-tools/index.js";

/** A plan as `sysml/applyPlan` carries it: the shape of `model/plan`'s plan (UTF-16 offset edits). */
export type ServerPlan = Omit<PlanOk, "ok">;

export type ApplyPlanResult = { ok: true; unsaved?: string[] } | { ok: false; reason: string };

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
