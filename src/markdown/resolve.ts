/**
 * Resolves a diagram linked from a Markdown file for the preview (D120, #402): reads the file, resolves it against the
 * workspace model like the diagram editor, and returns the view model or a short message. Read-only: nothing is written,
 * and nothing is drawn here (the preview script draws). No `vscode` import.
 */
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { readerFor, type ModelReader } from "../shared/model/reader.js";
import { DiagramState, refresh } from "../diagram/session.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { VERSION_2_MESSAGE } from "../shared/diagram-format.js";
import { diagramPath, type LinkedDiagram } from "./plugin.js";
import type { IdResolver } from "../diagram/allocation-lines.js";

export interface LinkContext {
  /** The Markdown file's path on disk. */
  markdownPath: string;
  index: ModelReader;
  /** The model has finished its first load. */
  modelReady: boolean;
  /** Root folder of the workspace folder holding the Markdown file, as a URI string (a leading `/` in a link means this folder). */
  rootUri?: string;
  /** Paths of all workspace folders: a link must point inside one of them. */
  roots: string[];
  /** The text of a file, or undefined when it cannot be read. */
  readFile(file: string): string | undefined;
  /** URI string of a file path. */
  toUri(file: string): string;
  /** Resolves an `e_` ID of `.sysml/ids.json`, so `@Allocation` lines are drawn (the gallery viewer data script). */
  elementOfId?: IdResolver;
}

/** The absolute path a link points to: relative links resolve from the Markdown file's folder, a leading `/` from the workspace folder (VS Code convention). */
export function linkTarget(markdownPath: string, href: string, rootUri?: string): string | undefined {
  const p = diagramPath(href);
  if (p === undefined) return undefined;
  try {
    if (/^file:/i.test(p)) return fileURLToPath(p);
    const decoded = decodeURIComponent(p);
    if (decoded.startsWith("/")) return rootUri === undefined ? decoded : path.join(fileURLToPath(rootUri), decoded);
    return path.resolve(path.dirname(markdownPath), decoded);
  } catch { return undefined; }
}

const inside = (file: string, root: string): boolean => { const r = path.relative(root, file); return r !== "" && !r.startsWith("..") && !path.isAbsolute(r); };

export function resolveLinkedDiagram(href: string, ctx: LinkContext): LinkedDiagram {
  const target = linkTarget(ctx.markdownPath, href, ctx.rootUri);
  if (target === undefined) return { ok: false, message: `Cannot show ${href}: not a diagram file link.` };
  if (!ctx.roots.some((r) => inside(target, r))) return { ok: false, message: `Diagram not shown: ${href} is outside the workspace folders.` };
  const name = path.basename(target);
  const text = ctx.readFile(target);
  if (text === undefined) return { ok: false, message: `Diagram not shown: ${name} was not found.` };
  const state = new DiagramState(text);
  if (!state.doc) {
    const v2 = state.problems?.some((p) => p.message === VERSION_2_MESSAGE);
    return { ok: false, message: v2 ? `Diagram not shown: ${name}: ${VERSION_2_MESSAGE}` : `Diagram not shown: ${name} is not a valid diagram file.` };
  }
  if (!ctx.modelReady) return { ok: false, message: `Diagram not shown yet: the model is still loading.` };
  // The diagram resolves in the project of its folder (D243).
  const index = readerFor(ctx.index, ctx.toUri(target));
  const r = refresh(state, index, { sourceOf: makeSourceMapper(ctx.rootUri), diagramUri: ctx.toUri(target) }, undefined, ctx.elementOfId);
  if (!r) return { ok: false, message: `Diagram not shown: ${name} could not be read.` };
  // The files the diagram names count too: a file that fails to parse may leave nothing resolved.
  const named = index.uris().filter((u) => state.doc!.sources.some((src) => u.endsWith("/" + src.replace(/^\.?\//, ""))));
  const broken = [...new Set([...(r.sourceUris?.() ?? []), ...named])].filter((u) => (index.getDocument(u)?.errors.length ?? 0) > 0);
  if (broken.length) return { ok: false, message: `Diagram not shown: the model has errors in ${[...new Set(broken.map((u) => decodeURIComponent(u.split("/").pop() ?? u)))].join(", ")}.` };
  return { ok: true, viewModel: r.viewModel };
}

/** Resolved diagrams kept per file until the file or the model changes. */
export class DiagramCache {
  private readonly entries = new Map<string, { mtime: number; revision: number; result: LinkedDiagram }>();
  get(file: string, mtime: number, revision: number, make: () => LinkedDiagram): LinkedDiagram {
    const hit = this.entries.get(file);
    if (hit && hit.mtime === mtime && hit.revision === revision) return hit.result;
    const result = make();
    this.entries.set(file, { mtime, revision, result });
    return result;
  }
}
