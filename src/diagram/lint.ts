/** A basic diagram linter: warnings about diagrams that are too big or have idle lifelines (#175). No `vscode` import. */
import type { ModelIndex } from "../model/index.js";
import type { DiagramDocument } from "./format.js";
import { resolveDiagram, type SourceMapper } from "./resolve.js";

/** Default of the `sysml.diagram.maxElements` setting: more elements than this make a diagram hard to read. */
export const DEFAULT_MAX_ELEMENTS = 20;
/** A diagram whose stored positions span more than this many pixels, in width or height, is too large to read. */
export const MAX_DIAGRAM_EXTENT = 2400;

export type DiagramWarningCode = "too-many-elements" | "too-large" | "lifeline-without-messages";

export interface DiagramWarning {
  code: DiagramWarningCode;
  message: string;
}

export interface LintOptions {
  maxElements?: number;
}

/** Ids of the nodes that a message ends on, or that contain such a node (a message from `a.b` uses `a` too). */
export function nodesWithMessages(doc: DiagramDocument): Set<string> {
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const used = new Set<string>();
  for (const e of doc.edges) {
    for (let id: string | undefined = e.source; id !== undefined && !used.has(id); id = byId.get(id)?.parent) used.add(id);
    for (let id: string | undefined = e.target; id !== undefined && !used.has(id); id = byId.get(id)?.parent) used.add(id);
  }
  return used;
}

/**
 * Warnings for one diagram. Size uses only stored node positions and sizes (layout happens in
 * the webview): nodes without all of x, y, w, h are ignored, and with none the check is skipped.
 */
export function lintDiagram(doc: DiagramDocument, index: ModelIndex, sourceOf: SourceMapper, options: LintOptions = {}): DiagramWarning[] {
  const out: DiagramWarning[] = [];
  const max = options.maxElements ?? DEFAULT_MAX_ELEMENTS;
  const resolution = resolveDiagram(doc, index, { sourceOf });
  // The root of a sequence diagram is a hidden frame, not a lifeline or a shown element.
  const shown = doc.nodes.filter((n) => !(doc.kind === "sequence" && n.ref === doc.root));
  if (shown.length > max) out.push({ code: "too-many-elements", message: `Diagram shows ${shown.length} elements; more than ${max} is hard to read. Split it into several diagrams or hide some elements.` });

  const placed = doc.nodes.filter((n) => [n.x, n.y, n.w, n.h].every((v) => typeof v === "number" && Number.isFinite(v)));
  if (placed.length) {
    const width = Math.max(...placed.map((n) => n.x! + n.w!)) - Math.min(...placed.map((n) => n.x!));
    const height = Math.max(...placed.map((n) => n.y! + n.h!)) - Math.min(...placed.map((n) => n.y!));
    if (width > MAX_DIAGRAM_EXTENT || height > MAX_DIAGRAM_EXTENT)
      out.push({ code: "too-large", message: `Diagram is ${Math.round(width)} x ${Math.round(height)} px; more than ${MAX_DIAGRAM_EXTENT} px in either direction is hard to read. Split it or hide some elements.` });
  }

  if (doc.kind === "sequence") {
    const touched = nodesWithMessages(doc);
    for (const n of shown) {
      const el = resolution.get(n.id);
      if (!el || !el.isUsage || el.kind === "message" || touched.has(n.id)) continue;
      out.push({ code: "lifeline-without-messages", message: `Lifeline "${el.name ?? n.id}" has no messages to or from it; remove it from the diagram or add a message.` });
    }
  }
  return out;
}
