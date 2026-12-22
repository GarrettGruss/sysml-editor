/** A basic diagram linter: warnings about diagrams that are too big or have idle lifelines (#175). No `vscode` import. */
import type { ModelReader } from "../shared/model/reader.js";
import type { CrossingMeasure } from "./crossing-store.js";
import type { IntentFailureReport } from "./protocol.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { resolveGroups, type GroupProblemCode } from "../shared/diagram-groups.js";
import { resolveDiagram, shadowedNames, type SourceMapper } from "./resolve.js";

/** Default of the `sysml.diagram.maxElements` setting: more elements than this make a diagram hard to read. */
export const DEFAULT_MAX_ELEMENTS = 20;
/** A diagram whose stored positions span more than this many pixels, in width or height, is too large to read. */
export const MAX_DIAGRAM_EXTENT = 2400;
/** At most this many routing-intent warnings are listed for one diagram; the rest are summed in one more. */
export const MAX_INTENT_WARNINGS = 10;

export type DiagramWarningCode = "too-many-elements" | "too-large" | "lifeline-without-messages" | "edge-crossings" | "routing-intent" | "other-project" | "shadowed-element" | GroupProblemCode;

export interface DiagramWarning {
  code: DiagramWarningCode;
  message: string;
  /** Absent: a warning. */
  severity?: "info" | "warning";
}

export type CrossingSeverity = "off" | "info" | "warning";

export interface LintOptions {
  maxElements?: number;
  /** The line crossings the webview measured (D148); the diagram is `open` when they are current. Routing happens only in the webview. */
  crossings?: CrossingMeasure & { open: boolean };
  /** `sysml.diagram.lint.crossings` (default warning) and `sysml.diagram.lint.crossingsMin` (default 1). */
  crossingsSeverity?: CrossingSeverity;
  crossingsMin?: number;
}

/** The text of the crossings warning: how many, which lines, and what to do. */
export function crossingsMessage(c: CrossingMeasure & { open: boolean }): string {
  const shown = c.pairs.slice(0, 5).map((p) => `${p.a} x ${p.b}`).join(", ");
  const more = c.count > 5 ? `, and ${c.count - 5} more` : "";
  return `${c.count} line crossing${c.count === 1 ? "" : "s"}: ${shown}${more}; rearrange nodes or run auto layout.${c.open ? "" : " Measured when the diagram was last open."}`;
}

/** The text of a routing-intent warning: the line and what it falls short of. */
export function intentMessage(f: IntentFailureReport): string {
  const what = f.failed.map((x) => (x.intent === "end-setback" ? `end-setback (${x.shortfall} px short)` : x.shortfall > 1 ? `${x.intent} (${x.shortfall})` : x.intent)).join(", ");
  return `Line ${f.name} misses routing intents: ${what}; move a node or run auto layout.`;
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
export function lintDiagram(doc: DiagramDocument, index: ModelReader, sourceOf: SourceMapper, options: LintOptions = {}): DiagramWarning[] {
  const out: DiagramWarning[] = [];
  const max = options.maxElements ?? DEFAULT_MAX_ELEMENTS;
  const resolution = resolveDiagram(doc, index, { sourceOf });
  // An element of a project that is no dependency (D243): said once for each, with what to do about it.
  const other = new Set([...doc.nodes, ...doc.edges].flatMap((i) => (i.ref !== undefined && !resolution.get(i.id) ? (index.explainMissing?.(i.ref) ?? []) : [])));
  for (const message of other) out.push({ code: "other-project", message });
  for (const s of shadowedNames(doc, index, sourceOf)) out.push({ code: "shadowed-element", message: `${s.name} is declared in ${s.shown} and in ${s.other}; this diagram shows the one of ${s.shown}. If you meant the other one, rename one of the two.` });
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
  // One information-level warning per automatically routed line that misses a routing intent (#682); a line the user routed is not reported.
  // Lines with one message (same name, same failures) give one warning, and at most MAX_INTENT_WARNINGS are listed so a big diagram does not flood the Problems panel.
  const intentMsgs = new Map<string, number>();
  for (const f of options.crossings?.intents ?? []) { const m = intentMessage(f); intentMsgs.set(m, (intentMsgs.get(m) ?? 0) + 1); }
  let listed = 0;
  for (const [m, n] of intentMsgs) {
    if (listed++ >= MAX_INTENT_WARNINGS) { out.push({ code: "routing-intent", message: `${intentMsgs.size - MAX_INTENT_WARNINGS} more lines miss routing intents; run auto layout.`, severity: "info" }); break; }
    out.push({ code: "routing-intent", message: n > 1 ? m.replace(/^Line /, `${n} lines `).replace(" misses ", " miss ") : m, severity: "info" });
  }
  // Groups the layout cannot use (D212).
  for (const p of resolveGroups(doc.groups, doc.nodes, doc.style).problems) out.push({ code: p.code, message: p.message });
  const sev = options.crossingsSeverity ?? "warning";
  if (sev !== "off" && options.crossings && options.crossings.count >= Math.max(1, options.crossingsMin ?? 1))
    out.push({ code: "edge-crossings", message: crossingsMessage(options.crossings), severity: sev });
  return out;
}
