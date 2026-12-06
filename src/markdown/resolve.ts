/**
 * Resolves a diagram linked from a Markdown file for the preview (D120, #402): reads the file, resolves it against the
 * workspace model like the diagram editor, and returns the view model or a short message. Read-only: nothing is written,
 * and nothing is drawn here (the preview script draws). No `vscode` import.
 */
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type { ModelIndex } from "../model/index.js";
import { DiagramState, refresh } from "../diagram/session.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { diagramPath, type LinkedDiagram } from "./plugin.js";

export interface LinkContext {
  /** The Markdown file's path on disk. */
  markdownPath: string;
  index: ModelIndex;
  /** The model has finished its first load. */
  modelReady: boolean;
  /** Root folder of the workspace folder holding the Markdown file, as a URI string. */
  rootUri?: string;
  /** The text of a file, or undefined when it cannot be read. */
  readFile(file: string): string | undefined;
  /** URI string of a file path. */
  toUri(file: string): string;
}

/** The absolute path a link points to, relative links resolved from the Markdown file's folder. */
export function linkTarget(markdownPath: string, href: string): string | undefined {
  const p = diagramPath(href);
  if (p === undefined) return undefined;
  let decoded: string;
  try { decoded = /^file:/i.test(p) ? fileURLToPath(p) : decodeURIComponent(p); } catch { return undefined; }
  return path.isAbsolute(decoded) ? decoded : path.resolve(path.dirname(markdownPath), decoded);
}

export function resolveLinkedDiagram(href: string, ctx: LinkContext): LinkedDiagram {
  const target = linkTarget(ctx.markdownPath, href);
  if (target === undefined) return { ok: false, message: `Cannot show ${href}: not a diagram file link.` };
  const name = path.basename(target);
  const text = ctx.readFile(target);
  if (text === undefined) return { ok: false, message: `Diagram not shown: ${name} was not found.` };
  const state = new DiagramState(text);
  if (!state.doc) return { ok: false, message: `Diagram not shown: ${name} could not be read (${state.problems?.[0]?.message ?? "invalid diagram file"}).` };
  if (!ctx.modelReady) return { ok: false, message: `Diagram not shown yet: the model is still loading.` };
  const r = refresh(state, ctx.index, { sourceOf: makeSourceMapper(ctx.rootUri), diagramUri: ctx.toUri(target) });
  if (!r) return { ok: false, message: `Diagram not shown: ${name} could not be read.` };
  // The files the diagram names count too: a file that fails to parse may leave nothing resolved.
  const named = ctx.index.uris().filter((u) => state.doc!.sources.some((src) => u.endsWith("/" + src.replace(/^\.?\//, ""))));
  const broken = [...new Set([...(r.sourceUris?.() ?? []), ...named])].filter((u) => (ctx.index.getDocument(u)?.errors.length ?? 0) > 0);
  if (broken.length) return { ok: false, message: `Diagram not shown: the model has errors in ${[...new Set(broken.map((u) => decodeURIComponent(u.split("/").pop() ?? u)))].join(", ")}.` };
  return { ok: true, viewModel: r.viewModel };
}
