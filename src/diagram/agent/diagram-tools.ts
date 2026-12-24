import { projectNameOf, projectOf, readerFor, readerOfProject, type ModelReader } from "../../shared/model/reader.js";
/** The diagram tools: list, read (JSON and PNG), create, add, remove and lay out. Transport-free; the editor is reached through `ctx.diagrams`. */
import { isLibraryUri } from "../../shared/model/library-uri.js";
import { type Element } from "../../shared/model/types.js";
import { addElements, createDiagram, leftOutAnswer, notPlaced, sharedLines } from "../create.js";
import { describeDiagram, describedElement } from "../describe.js";
import { elementOfRowAddress, isUnnamedRow } from "../row-address.js";
import { applyDiagramStyle, removeItems } from "../edits.js";
import { swimlanesAnswer } from "../lanes.js";
import { DIAGRAM_KINDS, type DiagramDocument, type DiagramKind } from "../../shared/diagram-format.js";
import { GROUPS_WIN, isLayoutStrategy, joinGroup, readGroupsArgument, unknownStrategy } from "../../shared/diagram-groups.js";
import { resolveDiagram, type SourceMapper } from "../resolve.js";
import { buildViewModel } from "../view-model.js";
import { buildDiagrams } from "../build-diagrams.js";
import { findCrossings } from "../../webview/diagram/crossings.js";
import type { BarSummary } from "../protocol.js";
import type { IdResolver } from "../allocation-lines.js";
import { activeAspect, applyAspect, applyBanner, applyFrame, applyNodeStyle, aspectsOf, isColor, type NodeStylePatch } from "../style.js";
import { applyViewOptions, clearExpose, exposePackage, setNodeFlag, showAllHidden, type NodeFlag } from "../visibility.js";
import { FREE_KINDS, memberChoices, setMembers } from "../related.js";
import { ToolError, type DiagramService, type DiagramWriteResult, type JsonSchema, type ToolContext, type ToolDefinition } from "../../agent-tools/types.js";

export const DIAGRAM_FILE_CAP = 500;
export const DIAGRAM_ELEMENT_CAP = 200;
export const DIAGRAM_ID_CAP = 200;
const EXTENSION = ".sysmld";
const KINDS: DiagramKind[] = [...DIAGRAM_KINDS];

const json = (v: unknown) => ({ text: JSON.stringify(v, null, 2) });

/** Why a diagram path is not acceptable (before the workspace is consulted), or undefined when it is. */
export function validateDiagramPath(path: string): string | undefined {
  if (!path.trim()) return "path is empty";
  if (path.includes("\0")) return "path contains a NUL character";
  if (!path.endsWith(EXTENSION) || path.length === EXTENSION.length) return `path must name a ${EXTENSION} file`;
  if (path.includes("\\")) return "path must use forward slashes";
  if (path.startsWith("/") || /^[A-Za-z]:/.test(path)) return "path must be relative to the workspace root";
  if (path.split("/").some((s) => s === ".." || s === "." || s === "")) return "path must not contain empty, . or .. segments";
  return undefined;
}

/** The model of the project of the diagram being worked on (its source mapper knows the file): copies of a project never mix (D243). */
function scoped(ctx: ToolContext, sourceOf?: { diagramUri?: string }): ModelReader {
  return sourceOf?.diagramUri !== undefined ? readerFor(ctx.index, sourceOf.diagramUri) : ctx.index;
}

function service(ctx: ToolContext): DiagramService {
  if (!ctx.diagrams) throw new ToolError("Diagrams are not available in this session.");
  return ctx.diagrams;
}

function checkedPath(input: Record<string, unknown>): string {
  const path = input.path as string;
  const problem = validateDiagramPath(path);
  if (problem) throw new ToolError(`Invalid diagram path "${path}": ${problem}. Use sysml_list_diagrams for the available paths.`);
  return path;
}

/** The service for a tool that changes a diagram; refuses in an untrusted workspace. */
function writable(ctx: ToolContext): DiagramService {
  const svc = service(ctx);
  if (!svc.isTrusted())
    throw new ToolError("This workspace is not trusted, so diagram edits are disabled. Ask the user to trust the workspace (Workspace Trust) to allow them. Reading diagrams with sysml_list_diagrams and sysml_read_diagram still works.");
  return svc;
}

function elementNamed(index: ModelReader, qn: string): Element | undefined {
  return index.findByQualifiedName(qn)[0];
}

/** An element for a diagram; `index` is the model of the diagram's project, which says why it lacks an element of another one. */
function workspaceElement(index: ModelReader, qn: string): Element {
  const el = elementNamed(index, qn);
  if (!el) throw new ToolError(index.explainMissing?.(qn) ?? `No element with qualified name "${qn}". Use sysml_get_element_tree to find qualified names.`);
  if (isLibraryUri(el.uri)) throw new ToolError(`"${qn}" is standard library content, which cannot be a diagram root or be added to a diagram.`);
  return el;
}

/** What every write tool answers: how it was applied and the diagram as it is now. */
function wrote(ctx: ToolContext, r: DiagramWriteResult, extra: Record<string, unknown> = {}, full = false) {
  const note =
    r.applied === "editor"
      ? "Applied to the open diagram editor as an unsaved change; the user can undo it (Ctrl+Z) or save it."
      : r.applied === "file"
        ? "Written to the diagram file (it is not open in an editor)."
        : "Nothing changed: the diagram already matched the request (for a layout of a diagram that is not open, it stores no positions to clear; they are computed when it is opened).";
  const d = describeDiagram(r.doc, scoped(ctx, r.sourceOf), { sourceOf: r.sourceOf });
  // By default a summary, so an agent's context is not filled with every node and edge; `full: true` returns them (sysml_read_diagram always does).
  const diagram = full ? d : { kind: d.kind, root: d.root, nodeCount: r.doc.nodes.length, edgeCount: r.doc.edges.length, ...(d.lanes ? { lanes: d.lanes } : {}), ...(d.unresolved.length ? { unresolved: d.unresolved } : {}), ...(d.note ? { note: d.note } : {}), summary: "Pass `full: true` or call sysml_read_diagram for every node and edge." };
  return json({ path: r.path, applied: r.applied, note, ...extra, diagram });
}

const fullProp = { type: "boolean" as const, description: "Return the full node and edge list in `diagram` instead of the default summary (counts)." };
const pathProp = { type: "string" as const, minLength: 1, description: "Workspace-relative path of the .sysmld file, as listed by sysml_list_diagrams." };

// ------------------------------------------------------------------ sysml_list_diagrams

const listDiagrams: ToolDefinition = {
  name: "sysml_list_diagrams",
  description:
    "List the diagram files (.sysmld) of the workspace. A diagram is a view of the SysML model (general, interconnection, requirements, action flow, state transition or sequence view) " +
    "that stores which elements are shown and where, never the model itself. Returns JSON: { diagrams: [{ path, kind, root, nodeCount, parses, open, unresolved? }] } with paths relative to the workspace root; " +
    "`unresolved` (only when above 0) counts the diagram's items whose element no longer exists in the model (a stale reference: fix it with sysml_remove_from_diagram and sysml_add_to_diagram, or rename the element back); `parses: false` marks a file that is not a valid diagram (it then has `problems` instead of kind, root and nodeCount). `open` is true when the diagram is open in an editor, " +
    "in which case its in-memory content is listed. Use sysml_read_diagram to see one diagram's content.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  readOnly: true,
  async handler(_input, ctx) {
    const infos = (await service(ctx).list()).sort((a, b) => a.path.localeCompare(b.path));
    const diagrams = infos.slice(0, DIAGRAM_FILE_CAP).map((i) => {
      if (!i.doc) return { path: i.path, parses: false, open: i.open, problems: (i.problems ?? []).slice(0, 5).map((p) => `${p.path} ${p.message}`.trim()) };
      // Items whose element is gone from the model (a stale reference after a move, rename or delete outside the editor).
      let unresolved = 0;
      try {
        unresolved = describeDiagram(i.doc, i.uri !== undefined ? readerFor(ctx.index, i.uri) : ctx.index).unresolved.length;
      } catch {
        /* a hint */
      }
      return { path: i.path, kind: i.doc.kind, root: i.doc.root, nodeCount: i.doc.nodes.length, parses: true, open: i.open, ...(i.doc.style?.swimlanes === true ? { swimlanes: true } : {}), ...(unresolved ? { unresolved } : {}) };
    });
    return infos.length > DIAGRAM_FILE_CAP
      ? json({ diagrams, note: `Showing the first ${DIAGRAM_FILE_CAP} of ${infos.length} diagrams (sorted by path).` })
      : json({ diagrams });
  },
};

/** Edges the renderer derives from the model (specialization, composition, typing, ...; not stored in the file), flagged `derived`. */
function derivedEdges(ctx: ToolContext, doc: DiagramDocument, sourceOf: SourceMapper, known: Set<string>, elementOfId?: IdResolver): Record<string, unknown>[] {
  try {
    // `elementOfId` lets the view derive the `@Allocation` record lines, as the open editor draws them (#755).
    const vm = buildViewModel(doc, resolveDiagram(doc, scoped(ctx, sourceOf), { sourceOf }), scoped(ctx, sourceOf), undefined, elementOfId);
    return vm.edges.filter((e) => e.derived && !known.has(e.id)).map((e) => ({ id: e.id, derived: true, ...(e.style !== undefined ? { relationship: e.style } : {}), source: e.source, target: e.target, resolved: true }));
  } catch {
    return [];
  }
}

/** The crossings of the saved routes, for a diagram the editor has not measured (closed, or not drawn yet). Always a count (#759). */
export function savedCrossings(doc: DiagramDocument, lineIds?: readonly string[]): { count: number; /** The turns of the saved routes (issue 1037). */ turns: number; lines: { a: string; b: string; aId: string; bId: string }[]; measuredWhileOpen: false; source: "saved routes" } {
  const routes = new Map<string, { x: number; y: number }[]>();
  for (const e of doc.edges) if (e.points && e.points.length >= 2) routes.set(e.id, e.points.map((p) => ({ x: p.x, y: p.y })));
  // A saved route of a line the model no longer derives is not drawn, so it crosses nothing.
  const live = lineIds && new Set(lineIds);
  for (const [id, l] of Object.entries(doc.derivedEdges ?? {})) if ((!live || live.has(id)) && l.points && l.points.length >= 2) routes.set(id, l.points.map((p) => ({ x: p.x, y: p.y })));
  const found = findCrossings(routes);
  const turns = [...routes.values()].reduce((n, r) => n + Math.max(0, r.length - 2), 0);
  return { count: found.length, turns, lines: found.slice(0, 200).map((c) => ({ a: c.under, b: c.over, aId: c.under, bId: c.over })), measuredWhileOpen: false, source: "saved routes" };
}

/**
 * What a read reports for a diagram the editor has not measured, as the Rust core does (#896). `lineIds`: every line drawn, stored
 * or derived. Without lines the count is 0; lines without any stored route are not measured; with routes for only some, the note says so.
 */
function reportedCrossings(doc: DiagramDocument, lineIds: readonly string[]): Record<string, unknown> {
  const stored = new Set(doc.edges.filter((e) => (e.points?.length ?? 0) >= 2).map((e) => e.id));
  const routed = lineIds.filter((id) => stored.has(id) || (doc.derivedEdges?.[id]?.points?.length ?? 0) >= 2).length;
  if (routed === 0 && lineIds.length)
    return { count: null, measured: false, lines: [], measuredWhileOpen: false, source: "saved routes", note: "not measured: the diagram stores no route for its lines. Open it in the editor to measure its crossings." };
  return {
    ...savedCrossings(doc, lineIds),
    ...(routed < lineIds.length ? { note: `partly measured: only ${routed} of ${lineIds.length} lines have a stored route, and the count covers those alone. Open the diagram in the editor to measure all its crossings.` } : {}),
  };
}

/**
 * Whether an agent layout of an open diagram keeps the previous layout (#769): both layouts are counted the same way (crossings of
 * their routes); the new one is refused when it has more crossings, unless `force`. A diagram without stored positions has no
 * previous layout to keep.
 */
export function layoutVerdict(before: DiagramDocument, next: DiagramDocument, force: boolean, bars?: { before?: BarSummary; after?: BarSummary }): { crossingsBefore: number; crossingsAfter: number; kept: boolean } {
  const placed = before.nodes.some((n) => n.x !== undefined && n.y !== undefined);
  // Both layouts as drawn (D214, D216): when the editor measured both, the better one by the order of `compareBars` wins.
  if (bars?.before && bars.after) return { crossingsBefore: bars.before.crossings, crossingsAfter: bars.after.crossings, kept: !force && placed && compareBars(bars.after, bars.before) > 0 };
  const crossingsBefore = savedCrossings(before).count;
  const crossingsAfter = savedCrossings(next).count;
  return { crossingsBefore, crossingsAfter, kept: !force && placed && crossingsAfter > crossingsBefore };
}

const otherProblems = (b: BarSummary): number => b.problems.filter((p) => p.code !== "crossings").reduce((s, p) => s + p.count, 0);

const LINE_ITEMS = 3;
/** One short line for an agent: "ok", or each problem with its number and the first elements concerned (`problems` names up to 10). */
export function barLine(b: Pick<BarSummary, "meetsBar" | "problems">): string {
  return b.meetsBar ? "ok" : b.problems.map((p) => `${p.code} (${p.count}): ${p.items.slice(0, LINE_ITEMS).join(", ")}${p.count > LINE_ITEMS ? `, and ${p.count - LINE_ITEMS} more` : ""}`).join("; ");
}

/** Why a layout was kept or replaced, for the note: the two measured by the order of `compareBars`. */
export function barWords(b: BarSummary): string {
  const other = otherProblems(b);
  return `${b.crossings} crossings, ${other} other problem${other === 1 ? "" : "s"}, ${b.width} x ${b.height} px`;
}

/** The bar with the crossing limit of the diagram list (`max-crossings`); the webview judges with the default of 10. */
export function judgeBar(b: BarSummary, maxCrossings = 10): BarSummary {
  const problems = b.problems.filter((p) => p.code !== "crossings");
  if (b.crossings > maxCrossings) problems.unshift({ code: "crossings", count: b.crossings, items: b.crossingItems ?? b.problems.find((p) => p.code === "crossings")?.items ?? [], message: `${b.crossings} line crossings, at most ${maxCrossings} allowed` });
  return { ...b, problems, meetsBar: problems.length === 0 };
}

/** D216 step 4: negative when `a` is the better layout: fewest problems other than crossings, then fewest crossings, then smallest area; two layouts that meet the bar and differ by 2 crossings or less (TBR) go by area. */
export function compareBars(a: BarSummary, b: BarSummary): number {
  const other = otherProblems(a) - otherProblems(b);
  if (other !== 0) return other;
  const crossings = a.crossings - b.crossings, area = a.width * a.height - b.width * b.height;
  if (a.meetsBar && b.meetsBar && Math.abs(crossings) <= 2) return area;
  return crossings !== 0 ? crossings : area;
}

/** `size` of the layout answer (D219): the elements shown against the limit, and the containers with at least 5 elements (TBR) that could become a detail diagram. */
export function layoutSize(doc: DiagramDocument, max: number): { elements: number; max: number; over: boolean; split: string[] } {
  const shown = doc.nodes.filter((n) => !(doc.kind === "sequence" && n.ref === doc.root));
  const kids = new Map<string, number>();
  for (const n of doc.nodes) if (n.parent) kids.set(n.parent, (kids.get(n.parent) ?? 0) + 1);
  const split = doc.nodes.filter((n) => (kids.get(n.id) ?? 0) >= 5).sort((a, b) => kids.get(b.id)! - kids.get(a.id)!).slice(0, 5).map((n) => n.ref ?? n.id);
  return { elements: shown.length, max, over: shown.length > max, split };
}

/** The refusal of a layout where no layout engine exists (the Rust core alone, #741); the same sentence as the Rust core. */
export const layoutNeedsOpen = (path: string): string =>
  `sysml_layout_diagram needs ${path} open in the diagram editor: the automatic layout is computed by the editor's diagram view. Nothing was changed. Open the diagram (for example with sysml_ui_diagram and gesture {"kind":"flush"}), then call the tool again.`;

/** Parameter pins the view draws (D36): `pin` is set on every pin node; a pin the diagram does not store has `derived: true`. */
function pinItems(ctx: ToolContext, doc: DiagramDocument, sourceOf: SourceMapper): Map<string, Record<string, unknown>> {
  const out = new Map<string, Record<string, unknown>>();
  if (doc.kind !== "actionFlow") return out;
  try {
    const stored = new Set(doc.nodes.map((n) => n.id));
    const vm = buildViewModel(doc, resolveDiagram(doc, scoped(ctx, sourceOf), { sourceOf }), scoped(ctx, sourceOf));
    for (const n of vm.nodes) {
      if (!n.pin || n.attachedTo === undefined) continue;
      const qn = n.pin.qualifiedName;
      const el = qn !== undefined ? scoped(ctx, sourceOf).findByQualifiedName(qn)[0] : undefined;
      out.set(n.id, {
        id: n.id, type: "node", pin: true, ...(stored.has(n.id) ? {} : { derived: true }), attachedTo: n.attachedTo,
        element: { kind: el?.kind ?? "reference usage", name: n.label, ...(qn !== undefined ? { qualifiedName: qn } : {}), direction: n.pin.direction, ...(n.pin.type ? { type: n.pin.type } : {}) },
        resolved: true,
      });
    }
  } catch { /* the stored items alone are reported */ }
  return out;
}

// ------------------------------------------------------------------ sysml_read_diagram

const readDiagram: ToolDefinition = {
  name: "sysml_read_diagram",
  description:
    "Read one diagram: its kind, root element, and every node and edge with the element it shows (name, qualified name, kind, types, relationship ends), " +
    "containment (`parent`), stored positions (x, y, w, h, relative to the parent node, when known), edge routes (`points`; `routeStale: true` when the route no longer joins its end boxes, so the renderer does not draw it as stored) and unresolved references (items whose element no longer exists). " +
    "If the diagram is open in an editor, its in-memory content is described, including unsaved changes. Returns JSON { path, open, unsaved, kind, root, sources, nodes, edges, unresolved, crossings } where `crossings` ({ count, turns, lines: [{ a, b, aId, bId }], measuredWhileOpen }), `turns` being the turns of the saved routes, lists the places where drawn lines cross, as the open diagram view last measured them (for a diagram the editor has not measured, the crossings of its saved routes, `measuredWhileOpen: false`; when it has lines but stores no route for them `count` is null with `measured: false` and a \"not measured\" note; when only some have one, the count covers those and `note` says how many); fix them by moving nodes or running sysml_layout_diagram. `nodes` also lists the parameter pins an Action Flow view draws from the model (`pin: true`, `derived: true` when the diagram does not store them, `attachedTo` the action, and an `element` with kind, name, qualifiedName, direction and type). `edges` also lists the lines the view derives from the model (specialization, composition, typing; not stored in the file) with `derived: true`, a `relationship` and the source and target node ids. " +
    "With `includeImage: true` the result also carries a PNG of the diagram (light theme, at most 1600 px wide) rendered by the diagram view as a second content item; with `format: \"svg\"` it carries the SVG text instead, in the JSON as `image.svg`. " +
    "If the diagram is not open, it is rendered in a short-lived editor tab beside the current one that is closed again at once (focus and the active editor stay as they are); " +
    "if rendering fails or times out, the JSON is returned with an `image` note saying the image is unavailable and why. Large diagrams are truncated with a note.",
  inputSchema: {
    type: "object",
    properties: {
      path: pathProp,
      includeImage: { type: "boolean", default: false, description: "Also return an image of the diagram. Default false." },
      format: { type: "string", enum: ["png", "svg"], default: "png", description: "Image format with includeImage: png (default, a second content item) or svg (the SVG text in the JSON)." },
    },
    required: ["path"],
    additionalProperties: false,
  },
  readOnly: true,
  async handler(input, ctx) {
    const svc = service(ctx);
    const path = checkedPath(input);
    const c = await svc.read(path);
    const described = describeDiagram(c.doc, scoped(ctx, c.sourceOf), { sourceOf: c.sourceOf });
    const pins = pinItems(ctx, c.doc, c.sourceOf);
    const nodes = [...described.nodes.map((n) => { const p = pins.get(n.id); return p ? { ...n, pin: true, attachedTo: p.attachedTo } : n; }), ...[...pins.values()].filter((p) => p.derived)];
    const storedIds = new Set(c.doc.edges.map((e) => e.id));
    const derived = derivedEdges(ctx, c.doc, c.sourceOf, storedIds, c.elementOfId);
    const crossings = c.crossings
      ? { count: c.crossings.count, turns: savedCrossings(c.doc, [...storedIds, ...derived.map((e) => e.id as string)]).turns, lines: c.crossings.pairs.map((p) => ({ a: p.a, b: p.b, aId: p.aId, bId: p.bId })), measuredWhileOpen: c.crossings.open }
      : reportedCrossings(c.doc, [...storedIds, ...derived.map((e) => e.id as string)]);
    const out: Record<string, unknown> = { path: c.path, open: c.open, unsaved: c.unsaved, ...described, nodes, edges: [...described.edges, ...derived], crossings };
    if (input.includeImage !== true) return json(out);
    const format = input.format === "svg" ? "svg" : "png";
    const img = await svc.renderImage(path, format);
    if (!img.ok) return json({ ...out, image: { available: false, reason: img.reason } });
    if (img.svg !== undefined) return json({ ...out, image: { format: "svg", mimeType: "image/svg+xml", svg: img.svg } });
    return { ...json(out), image: { data: img.png!, mimeType: "image/png" } };
  },
};

// ------------------------------------------------------------------ sysml_create_diagram

const createDiagramTool: ToolDefinition = {
  name: "sysml_create_diagram",
  description:
    "Create a new diagram file for a model element and return its path and description. For more than two diagrams use sysml_build_diagrams. `root` is the qualified name of the element shown as the diagram's root " +
    "(for example Vehicle::Car); the diagram is pre-populated with the root and its direct members (for a requirements view, the requirements and what the relationships tie them to). " +
    "`kind` is general (definitions and usages with specialization, composition and typing; use cases with their actors and includes), interconnection (parts nested in a part, with ports and connections), requirements, " +
    "actionFlow (root: an action, an action def, or a part or part def that performs actions; its actions, start/done, fork/join/decide/merge nodes, successions with guards and flows), stateTransition (root: a state or state def; its states, entry/do/exit actions and transitions with trigger, guard and effect) " +
    "or sequence (root: an occurrence, part or interaction that owns `message` usages; lifelines and the messages between them in time order). A root that does not fit the kind is refused with the reason. " +
    "`elements` optionally restricts the members shown to those qualified names. `path` is workspace-relative and must end in .sysmld; by default the file is created beside the root's source file under the element's name, " +
    "and an existing file is never overwritten (a numbered name is used, or an explicit existing path is rejected). The new diagram has no stored positions; the editor lays it out when it is opened. " +
    "Changes the diagram file only, never the model. When everything is on it, one call of sysml_layout_diagram without options places the nodes, measures the result and tells whether it is done. Not available in an untrusted workspace. The answer names in `notPlaced` each given element it could not place, with the reason, and in `linesNotDrawn` a line it did not draw because its end is a chain (`host1.open`) to an element that another part has too (once per definition).",
  inputSchema: {
    type: "object",
    properties: {
      full: fullProp,
      root: { type: "string", minLength: 1, description: "Qualified name of the root element, e.g. Vehicle::Car." },
      kind: { type: "string", enum: KINDS, description: "general, interconnection, requirements, actionFlow, stateTransition or sequence." },
      elements: { type: "array", items: { type: "string", minLength: 1 }, description: `Qualified names of the members to show (at most ${DIAGRAM_ELEMENT_CAP}). Default: all visible direct members.` },
      path: { type: "string", description: "Workspace-relative path of the new .sysmld file. Default: beside the root's source file." },
    },
    required: ["root", "kind"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    // The project of the call (the gate passes its root) tells apart the elements of one name.
    const given = typeof input.project === "string" ? input.project : undefined;
    const known = given !== undefined && projectNameOf(ctx.index, given) !== undefined;
    const named = workspaceElement(known ? readerOfProject(ctx.index, given) : ctx.index, input.root as string);
    const kind = input.kind as DiagramKind;
    const elements = (input.elements as string[] | undefined) ?? undefined;
    if (elements && elements.length > DIAGRAM_ELEMENT_CAP) throw new ToolError(`At most ${DIAGRAM_ELEMENT_CAP} elements can be given; use fewer, or add more later with sysml_add_to_diagram.`);
    const path = typeof input.path === "string" ? checkedPath(input) : undefined;
    // Without a path the file goes beside the root's, so a root that several projects have needs one (D244).
    const owners = [...new Set(ctx.index.findByQualifiedName(named.qualifiedName!).map((e) => projectOf(ctx.index, e)))];
    if (path === undefined && !known && owners.length > 1) throw new ToolError(`"${input.root as string}" exists in more than one project (${owners.join(", ")}): give \`path\`, in the project the diagram is for.`);
    let notFound: string[] = [];
    let left: { element: string; reason: string }[] = [];
    let shared: { line: string; end: string; reason: string }[] = [];
    const r = await svc.create({
      ...(path !== undefined ? { path } : {}),
      root: named,
      make: (sourceOf) => {
        // The project of the file decides (D243): an element it does not have is refused, not drawn as unresolved.
        const index = scoped(ctx, sourceOf);
        const root = workspaceElement(index, input.root as string);
        notFound = (elements ?? []).filter((q) => !elementNamed(index, q));
        const why = notFound.map((q) => index.explainMissing?.(q)).find((w) => w !== undefined);
        if (why !== undefined) throw new ToolError(why);
        try {
          const doc = createDiagram(index, root.qualifiedName!, kind, { ...(elements ? { elements } : {}), sourceOf });
          left = notPlaced(doc, index, elements ?? [], sourceOf);
          shared = sharedLines(doc, index, sourceOf);
          return doc;
        } catch (e) {
          throw new ToolError(e instanceof Error ? e.message : String(e));
        }
      },
    });
    const lanes = swimlanesAnswer(r.doc, scoped(ctx, r.sourceOf), { sourceOf: r.sourceOf });
    return wrote(ctx, r, { created: true, ...(notFound.length ? { notFound } : {}), ...(left.length ? { notPlaced: left } : {}), ...(shared.length ? { linesNotDrawn: shared } : {}), ...(lanes ? { swimlanes: lanes } : {}) }, input.full === true);
  },
};

// ------------------------------------------------------------------ sysml_add_to_diagram

/** The refusal for names that match nothing; a name that is the end of longer names lists a few of those (#889). As the Rust core words it. */
function missingElements(index: ModelReader, names: readonly string[]): string {
  const msg = `None of the elements exist: ${names.join(", ")}. Use sysml_get_element_tree to find qualified names.`;
  // A path written with dots (`unit.radio`) is the same name; a dot inside quotes stays.
  const tails = names.map((n) => `::${n.replace(/'(?:[^'\\]|\\.)*'|\./g, (m) => (m === "." ? "::" : m))}`);
  const found = tails.map(() => new Set<string>());
  const walk = (e: Element): void => {
    const q = e.qualifiedName;
    if (q !== undefined) tails.forEach((t, i) => { if (q.endsWith(t)) found[i]!.add(q); });
    for (const m of e.members) walk(m);
  };
  for (const uri of index.uris()) if (!isLibraryUri(uri)) for (const r of index.getDocument(uri)?.model.roots ?? []) walk(r);
  const shortest = (a: string, b: string): number => a.length - b.length || (a < b ? -1 : 1);
  const hints = [...new Set(found.flatMap((s) => [...s].sort(shortest).slice(0, 3)))].slice(0, 10);
  return hints.length ? `${msg} Names start at the root package. Did you mean: ${hints.join(", ")}?` : msg;
}

const addToDiagram: ToolDefinition = {
  name: "sysml_add_to_diagram",
  description:
    "Add model elements to an existing diagram as nodes (relationship statements such as satisfy or connect become edges when both ends are on the diagram). " +
    "`elements` are qualified names. Elements already on the diagram are left alone. Adding a node draws the lines between that node and the nodes shown, of a kind the diagram shows already or draws as its main lines (Action Flow View: succession and flow; State Transition View: transition; Sequence View: message; Requirements View: satisfy, verify, derivation; Interconnection View: connection, interface, binding, flow; General View: allocation, connection, interface, binding, flow, succession, transition, message, satisfy, verify, derivation), and never a line between two nodes that were both on the diagram before; `lines` names more kinds (for example dependency) to draw among all shown nodes, also when the elements are on the diagram already. The answer lists the lines drawn in `linesDrawn` and, in `linesLeftOut`, how many it did not draw by kind and how to add them. Changes the diagram only, never the model, as one edit: if the diagram is open in an editor the change is applied " +
    "to the open document as an undoable, unsaved edit (the tab shows it as modified); if it is not open the file is written. Returns JSON with `applied` (editor, file or none), what was added and the diagram as it is now. " +
    "When everything is on it, one call of sysml_layout_diagram without options places the nodes, measures the result and tells whether it is done. " +
    "Not available in an untrusted workspace. `notPlaced` and `linesNotDrawn` name what it could not place or draw, with the reason.",
  inputSchema: {
    type: "object",
    properties: {
      full: fullProp,
      path: pathProp,
      elements: { type: "array", minItems: 1, items: { type: "string", minLength: 1 }, description: `Qualified names of the elements to add (at most ${DIAGRAM_ELEMENT_CAP}).` },
      lines: { type: "array", items: { type: "string", minLength: 1 }, description: "Kinds of line to draw as well, among all the nodes shown (default: only the lines around the added nodes, of the kinds the diagram shows or draws as its main lines)." },
      group: { type: "string", minLength: 1, description: "Id of a layout group of the diagram that the new nodes join (refused when there is no such group). Default: the group that holds all the line partners of a new node, if there is one; else none." },
    },
    required: ["path", "elements"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    const path = checkedPath(input);
    const names = input.elements as string[];
    if (names.length > DIAGRAM_ELEMENT_CAP) throw new ToolError(`At most ${DIAGRAM_ELEMENT_CAP} elements per call; split the request.`);
    let notFound: string[] = [];
    let added = 0;
    let lanesDecided = false;
    let drawn: string[] = [];
    let leftOut: Record<string, number> = {};
    let left: { element: string; reason: string }[] = [];
    let shared: { line: string; end: string; reason: string }[] = [];
    const extra = Array.isArray(input.lines) ? (input.lines as unknown[]).filter((x): x is string => typeof x === "string") : [];
    const joinTo = typeof input.group === "string" && input.group !== "" ? input.group : undefined;
    const r = await svc.edit(path, "Add to Diagram", (doc, sourceOf) => {
      const index = scoped(ctx, sourceOf);
      notFound = names.filter((q) => !elementNamed(index, q));
      const why = notFound.map((q) => index.explainMissing?.(q)).find((w) => w !== undefined);
      if (why !== undefined) throw new ToolError(why);
      const els = names.flatMap((q) => (elementNamed(index, q) ? [workspaceElement(index, q)] : []));
      if (!els.length) throw new ToolError(missingElements(index, names));
      const res = addElements(doc, index, els, { sourceOf, nest: true, lines: { extra } });
      added = res.added.length;
      drawn = res.drawn ?? [];
      leftOut = res.leftOut ?? {};
      left = notPlaced(res.doc, index, names, sourceOf);
      shared = sharedLines(res.doc, index, sourceOf);
      lanesDecided = res.doc.style?.swimlanes !== doc.style?.swimlanes;
      if (!res.added.length) return undefined;
      // A new node joins the group named in `group`, else the group that holds all its line partners (D211).
      const fresh = res.added.filter((id) => res.doc.nodes.some((n) => n.id === id));
      try { return joinGroup(res.doc, fresh, joinTo); } catch (e) { throw new ToolError((e as Error).message); }
    });
    const lanes = lanesDecided ? swimlanesAnswer(r.doc, scoped(ctx, r.sourceOf), { sourceOf: r.sourceOf }) : undefined;
    return wrote(ctx, r, { added, ...(drawn.length ? { linesDrawn: drawn } : {}), ...(Object.keys(leftOut).length ? { linesLeftOut: leftOutAnswer(leftOut) } : {}), ...(added === 0 ? { alreadyShownOrNotPlaceable: true } : {}), ...(notFound.length ? { notFound } : {}), ...(left.length ? { notPlaced: left } : {}), ...(shared.length ? { linesNotDrawn: shared } : {}), ...(lanes ? { swimlanes: lanes } : {}) }, input.full === true);
  },
};

// ------------------------------------------------------------------ sysml_remove_from_diagram

const removeFromDiagram: ToolDefinition = {
  name: "sysml_remove_from_diagram",
  description:
    "Remove nodes or edges from a diagram by their ids (from sysml_read_diagram) or by the qualified names of the elements they show (like sysml_add_to_diagram). Removing a node also removes its child nodes and every edge attached to any of them, unless `keepMembers` is true: then only that node (for example a package frame) is removed and the nodes drawn inside it stay, moved up one level. " +
    "Only the diagram changes: the model and the .sysml files are never touched. One edit: applied as an undoable, unsaved edit when the diagram is open in an editor, written to the file otherwise. " +
    "Returns JSON with `applied` (editor, file or none), `removed` and the diagram as it is now. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      full: fullProp,
      path: pathProp,
      ids: { type: "array", minItems: 1, items: { type: "string", minLength: 1 }, description: `Node or edge ids, or qualified names of elements shown on the diagram, to remove (at most ${DIAGRAM_ID_CAP}).` },
      keepMembers: { type: "boolean", description: "Remove only the named nodes and keep the nodes drawn inside them (default false: they are removed too)." },
    },
    required: ["path", "ids"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    const path = checkedPath(input);
    const ids = input.ids as string[];
    if (ids.length > DIAGRAM_ID_CAP) throw new ToolError(`At most ${DIAGRAM_ID_CAP} ids per call; split the request.`);
    let unknown: string[] = [];
    let removed = 0;
    const r = await svc.edit(path, "Remove from Diagram", (doc, sourceOf) => {
      const known = new Set([...doc.nodes, ...doc.edges].map((i) => i.id));
      const vm = buildViewModel(doc, resolveDiagram(doc, scoped(ctx, sourceOf), { sourceOf }), scoped(ctx, sourceOf));
      const byName = new Map<string, string>();
      for (const n of vm.nodes) if (n.props?.qualifiedName && known.has(n.id) && !byName.has(n.props.qualifiedName)) byName.set(n.props.qualifiedName, n.id);
      unknown = ids.filter((i) => !known.has(i) && !byName.has(i));
      if (unknown.length === ids.length) throw new ToolError(`No node or edge with id or qualified name ${unknown.slice(0, 10).join(", ")} in ${path}. Use sysml_read_diagram to see the ids.`);
      const resolved = ids.map((i) => (known.has(i) ? i : byName.get(i))).filter((i): i is string => i !== undefined);
      const next = removeItems(doc, resolved, vm, input.keepMembers === true);
      removed = doc.nodes.length - next.nodes.length + (doc.edges.length - next.edges.length);
      return next === doc ? undefined : next;
    });
    return wrote(ctx, r, { removed, ...(unknown.length ? { unknownIds: unknown } : {}) }, input.full === true);
  },
};

// ------------------------------------------------------------------ sysml_layout_diagram

const GROUPS_SCHEMA: JsonSchema = {"type": "array", "items": {"type": "object", "properties": {"id": {"type": "string", "minLength": 1}, "title": {"type": "string"}, "members": {"type": "array", "items": {"type": "string", "minLength": 1}}, "layout": {"type": "object", "properties": {"algorithm": {"type": "string", "enum": ["layered", "row", "column", "columns", "tree", "radial", "stress", "grid"]}, "direction": {"type": "string", "enum": ["down", "right", "left", "up"]}, "order": {"type": "string", "enum": ["given", "auto"]}}, "additionalProperties": false}, "hull": {"type": "string", "enum": ["none", "dashed"]}}, "required": ["id", "members"], "additionalProperties": false}, description: "Replaces the layout groups of the diagram (stored in the file; `[]` removes them) and always takes the new layout: each `{ id, members, title?, layout?: { algorithm?, direction?, order? }, hull?: \"none\" | \"dashed\" }`. `members` are node ids (from sysml_read_diagram) and group ids (nesting); a node is in at most one group. A group is laid out as its own level; `order: given` keeps the members in the listed order, `hull: dashed` draws a dashed border with the title."};

const layoutDiagram: ToolDefinition = {
  name: "sysml_layout_diagram",
  description:
    "Arrange the nodes and edges of a diagram again (automatic layout). For more than two diagrams use sysml_build_diagrams. Without options it chooses the arrangement and, when nothing else meets the bar, the direction itself; one call is enough when `line` is `ok`. `strategy` and `groups` are only for a diagram that still misses the bar. Pinned nodes and nodes the user placed by hand keep their position and size unless `replacePlaced` is true. " +
    "If the diagram is open in an editor this runs the editor's Auto-layout command: the new layout is shown at once as an undoable, unsaved edit. If it is not open, no editor tab is opened: a temporary panel lays it out by the same rules and the file is saved with the positions, sizes and routes; the editor cannot undo that write, so commit the file first if you may want it back. Without VS Code (the `sysml` CLI or `sysml mcp` alone) there is no layout engine and the call is refused, changing nothing. " +
    "Returns JSON with `applied` (editor, file or none), the diagram as it is now and `layout` { crossingsBefore, crossingsAfter, kept, note, meetsBar, problems, line, turns, size, placedKept, keptRoutes, redrawnRoutes, strategy, candidates }: `keptRoutes` and `redrawnRoutes` count the lines that the user routed by hand: kept, taken along with their nodes in the shape the user gave them, or drawn again where that shape no longer fits, which takes their mark away; `routesCrossings` and `routesProblems` say what the kept ones cost (only when they do); `line` is `ok` or exactly what is wrong with the elements concerned (codes crossings, line-through-node, line-overlap, node-overlap, label-over-node, outside, unresolved), counted on the lines as drawn; `problems` lists them with the items concerned; `turns` is the number of turns of all lines as drawn; " +
    "`size` is { elements, max, over, split }; `strategy` names the arrangement that was kept (`layered` is the layout without one; it is told, not stored, unless you passed `strategy`) and `candidates` every arrangement that was tried with its crossings, other problems and size. When the new layout is worse than the current one (fewest problems other than crossings, then fewest crossings, then smallest area) it is not applied (`kept: true`) unless `force` is true; a new `direction` always takes the new layout. Only the diagram changes. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      full: fullProp,
      path: pathProp,
      direction: { type: "string", enum: ["down", "right", "left", "up"], description: "Optional layout direction, stored in the diagram's style like the toolbar Direction button: down (top to bottom), right (left to right), left (right to left) or up (bottom to top). Omit to keep the current direction, unless only the other one meets the bar (the note says so)." },
      swimlanes: { type: "boolean", description: "Action Flow views: draw the flow with one lane for each performer (true) or without lanes (false), stored in the diagram's style, and lay it out that way. Omit to keep the setting. The answer lists `swimlanes.lanes`; above 6 performers a new view has no lanes and the answer suggests splitting the flow." },
      force: { type: "boolean", description: "Apply the new layout even when it is worse than the current one (default false: the previous layout is kept then)." },
      replacePlaced: { type: "boolean", description: "Also lay out the nodes the user placed by hand (default false: they keep their position and size, as pinned nodes do; the answer's `placedKept` counts them)." },
      strategy: { type: "string", minLength: 1, description: "Rarely needed. The arrangement to use and store: `tree`, `two-sided` (two facing columns), `hub` (one node with its partners around it), `layered`, `row`, `column`, `columns`, `radial`, `stress` or `grid`; its layout is always taken. `auto` clears a stored one: the layout then tries those that fit and keeps the best, as it does by default. Refused when the diagram has groups." },
      groups: GROUPS_SCHEMA,
    },
    required: ["path"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    const d = (input as { direction?: unknown }).direction;
    if (d !== undefined && d !== "down" && d !== "right" && d !== "left" && d !== "up") throw new ToolError('direction must be "down", "right", "left" or "up".');
    if (input.swimlanes !== undefined && typeof input.swimlanes !== "boolean") throw new ToolError("swimlanes must be true or false.");
    const path = checkedPath(input);
    // A strategy and groups are view data of the file (D210): stored first, then the layout runs with them; a named strategy takes the new layout.
    const strategy = input.strategy;
    if (strategy !== undefined && (typeof strategy !== "string" || (strategy !== "auto" && !isLayoutStrategy(strategy)))) throw new ToolError(unknownStrategy(String(strategy)));
    let groups: ReturnType<typeof readGroupsArgument> | undefined;
    try { groups = input.groups === undefined ? undefined : readGroupsArgument(input.groups); } catch (e) { throw new ToolError((e as Error).message); }
    const named = strategy !== undefined && strategy !== "auto";
    if (strategy !== undefined || groups !== undefined) {
      await svc.edit(path, "Layout Strategy", (doc) => {
        let next: DiagramDocument = doc;
        if (named && (groups ?? doc.groups)?.length) throw new ToolError(GROUPS_WIN);
        // New groups replace a stored strategy, which they would win over.
        if (strategy !== undefined || groups?.length) {
          const { style: old, ...rest } = next;
          const style: Record<string, unknown> = { ...old };
          if (!named) delete style.layoutStrategy; else style.layoutStrategy = strategy;
          next = Object.keys(style).length ? { ...rest, style } : (rest as DiagramDocument);
        }
        if (groups !== undefined) {
          const { groups: _g, ...rest } = next;
          next = groups.length ? { ...rest, groups } : (rest as DiagramDocument);
        }
        return JSON.stringify(next) === JSON.stringify(doc) ? undefined : next;
      });
    }
    const r = await svc.layout(path, d, input.force === true || named || groups !== undefined, input.replacePlaced === true, ctx.diagramMaxElements?.() ?? 20, input.swimlanes === undefined ? {} : { swimlanes: input.swimlanes as boolean });
    const lanes = swimlanesAnswer(r.doc, scoped(ctx, r.sourceOf), { sourceOf: r.sourceOf });
    return wrote(ctx, r, { ...(r.layout ? { layout: r.layout } : {}), ...(lanes && (input.swimlanes !== undefined || lanes.on) ? { swimlanes: lanes } : {}) }, input.full === true);
  },
};

// ------------------------------------------------------------------ sysml_build_diagrams

const buildDiagramsTool: ToolDefinition = {
  name: "sysml_build_diagrams",
  description:
    "Create, update, lay out, check and save many diagrams in one call. Use it instead of sysml_create_diagram, sysml_add_to_diagram and sysml_layout_diagram for more than two diagrams, and after model edits to bring the diagrams up to date. It works from the list `diagrams.toml` in the project folder, one entry for each diagram: `[[diagram]]`, `path = \"diagrams/a.sysmld\"`, `kind = \"general\"`, `root = \"Pkg\"`, and optional `elements = [\"Pkg::A\", \"Pkg::*Tool\"]`, `exclude`, `lines = [\"satisfy\", \"dependency Pkg::A -> Pkg::B\"]` (kinds or single lines; default: every line), `exclude-lines`, `direction`, `max-elements`, `max-crossings`. `sysml diagrams init` writes the list from the existing diagrams; `sysml diagrams init --from FILE` takes it from a JSON list with the same fields, so FILE need not be read or converted by hand. Each diagram that needs it is laid out and saved; one whose file and layout are fine stays byte for byte as it is; one open with unsaved changes is skipped and named. A failure in one does not stop the others. Returns JSON { ok, summary, lines, needsLayout? }. `lines` has one line for each diagram that is not ok (`FAIL path nodes=N crossings=N what-was-done - exactly what is wrong`) or from which something was kept or removed, then `summary` (`30 diagrams: 28 ok (2 created, 6 laid out, 20 unchanged), 2 FAIL`). ok means measured on the lines as drawn: all elements and lines of the entry, every node placed, at most `max-crossings` (default 10) crossings, no line through a node, no overlap, no label over a node, nothing outside. A diagram that is ok needs no other call: do not open, read or check it. Without VS Code only the files are written and `needsLayout` names the diagrams that still need a layout. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      paths: { type: "array", items: { type: "string", minLength: 1 }, description: "Only the diagrams of the list whose path matches one of these (`*` within a folder, `**` across folders). Default: every diagram of the list." },
      force: { type: "boolean", description: "Lay out every selected diagram again, not only those that miss the bar." },
      replacePlaced: { type: "boolean", description: "Also lay out the nodes the user placed by hand (default false: they keep their position and size, as pinned nodes do)." },
      removeSurplus: { type: "boolean", description: "Remove the nodes and lines that the list does not name (default false: they are kept and named as kept-node and kept-line). Use it when the diagrams must show exactly the list." },
      all: { type: "boolean", description: "Answer with a line for every diagram (nodes, crossings, what was done), not only for those that need attention. Use it when you must report on each diagram." },
      unsaved: { type: "array", items: { type: "string", minLength: 1 }, description: "Set by the editor: the diagrams it holds with unsaved changes, which are left alone. Leave out." },
      project: { type: "string", description: "Project root or name, if several are open." },
    },
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    if (!ctx.diagramBuild) throw new ToolError("Building diagrams is not available in this session.");
    const list = (v: unknown): string[] | undefined => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined);
    const paths = list(input.paths);
    const unsaved = list(input.unsaved);
    const a = await buildDiagrams(ctx.diagramBuild, svc, { ...(paths ? { paths } : {}), ...(unsaved ? { unsaved } : {}), ...(typeof input.project === "string" && input.project ? { project: input.project } : {}), force: input.force === true, replacePlaced: input.replacePlaced === true, removeSurplus: input.removeSurplus === true, all: input.all === true }, ctx.diagramMaxElements?.() ?? 20);
    return json(a);
  },
};

// ------------------------------------------------------------------ sysml_apply_diagram_aspect

const LAYOUT_NOTE = "This is a layout edit: only the diagram changed (unsaved until the diagram is saved); the model text did not change.";

const applyDiagramAspect: ToolDefinition = {
  name: "sysml_apply_diagram_aspect",
  description:
    "Apply a saved aspect of a diagram (a named subset of its nodes: only those nodes and the lines among them are drawn), or clear the applied aspect so every node is drawn again. " +
    "`action` is apply (with `name`) or clear. Aspects are listed by sysml_read_diagram in the diagram's style and are saved by the user in the editor. A layout edit: only the diagram changes, never the model; " +
    "applied as an undoable, unsaved edit when the diagram is open in an editor, written to the file otherwise. Returns JSON with `applied`, `edit: \"layout\"`, the aspects and the diagram as it is now. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      full: fullProp,
      path: pathProp,
      action: { type: "string", enum: ["apply", "clear"], description: "apply a named aspect, or clear the applied one." },
      name: { type: "string", minLength: 1, maxLength: 200, description: "apply: the name of the aspect." },
    },
    required: ["path", "action"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    const path = checkedPath(input);
    const action = input.action;
    if (action !== "apply" && action !== "clear") throw new ToolError("action must be apply or clear.");
    const name = input.name;
    if (action === "apply" && (typeof name !== "string" || !name.trim())) throw new ToolError("apply needs the `name` of an aspect.");
    let aspects: string[] = [];
    const r = await svc.edit(path, action === "apply" ? "Apply Aspect" : "Clear Aspect", (doc) => {
      aspects = Object.keys(aspectsOf(doc));
      if (action === "apply" && !aspects.includes(name as string)) throw new ToolError(`No aspect named "${String(name)}" in ${path}.${aspects.length ? ` Aspects: ${aspects.slice(0, 20).join(", ")}.` : " The diagram has no aspects."}`);
      return applyAspect(doc, action === "apply" ? (name as string) : undefined);
    });
    return wrote(ctx, r, { edit: "layout", layoutNote: LAYOUT_NOTE, aspects, activeAspect: activeAspect(r.doc) ?? null }, input.full === true);
  },
};

// ------------------------------------------------------------------ sysml_show_hide_diagram_members

const showHideMembers: ToolDefinition = {
  name: "sysml_show_hide_diagram_members",
  description:
    "Show or hide the direct parts and ports of one node of a general, interconnection or requirements diagram. `node` is a node id from sysml_read_diagram; `show` and `hide` are the names of its parts and ports (own or inherited). " +
    "Showing adds the member as a node (a port on the border) with the lines between drawn elements; hiding removes only that node and its lines from the diagram. A layout edit: the model is never changed, " +
    "and inherited members are listed but never edited. Applied as an undoable, unsaved edit when the diagram is open in an editor, written to the file otherwise. " +
    "Returns JSON with `applied`, `edit: \"layout\"`, `added`, `removed`, the `members` available (name, kind, drawn) and the diagram. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      full: fullProp,
      path: pathProp,
      node: { type: "string", minLength: 1, maxLength: 200, description: "Id of the node, from sysml_read_diagram." },
      show: { type: "array", items: { type: "string", minLength: 1, maxLength: 200 }, description: "Names of parts and ports to draw." },
      hide: { type: "array", items: { type: "string", minLength: 1, maxLength: 200 }, description: "Names of parts and ports to remove from the diagram." },
    },
    required: ["path", "node"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    const path = checkedPath(input);
    const node = input.node as string;
    const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
    const show = list(input.show);
    const hide = list(input.hide);
    if (show.length > DIAGRAM_ELEMENT_CAP || hide.length > DIAGRAM_ELEMENT_CAP) throw new ToolError(`At most ${DIAGRAM_ELEMENT_CAP} names per list.`);
    if (!show.length && !hide.length) throw new ToolError("Give at least one name in `show` or `hide`.");
    let counts = { added: 0, removed: 0 };
    let members: { name: string; kind: string; drawn: boolean; inheritedFrom?: string }[] = [];
    const r = await svc.edit(path, "Show/Hide Parts and Ports", (doc, sourceOf) => {
      if (!doc.nodes.some((n) => n.id === node)) throw new ToolError(`No node with id ${node} in ${path}. Use sysml_read_diagram to see the ids.`);
      if (!FREE_KINDS.includes(doc.kind)) throw new ToolError(`A ${doc.kind} diagram draws what its root owns; parts and ports can be shown only in general, interconnection and requirements diagrams.`);
      const opts = { sourceOf };
      const choices = memberChoices(doc, scoped(ctx, opts.sourceOf), node, opts);
      const byName = (n: string) => choices.filter((c) => c.label === n);
      const unknown = [...show, ...hide].filter((n) => !byName(n).length);
      if (unknown.length) throw new ToolError(`${unknown.slice(0, 10).join(", ")} ${unknown.length === 1 ? "is" : "are"} not a part or port of that node. Available: ${choices.map((c) => c.label).slice(0, 30).join(", ") || "none"}.`);
      const wanted = new Set(choices.filter((c) => c.drawn).map((c) => c.key));
      for (const n of show) for (const c of byName(n)) wanted.add(c.key);
      for (const n of hide) for (const c of byName(n)) wanted.delete(c.key);
      const vm = buildViewModel(doc, resolveDiagram(doc, scoped(ctx, opts.sourceOf), opts), scoped(ctx, opts.sourceOf));
      const res = setMembers(doc, scoped(ctx, opts.sourceOf), node, wanted, opts, vm);
      counts = { added: res.added, removed: res.removed };
      members = memberChoices(res.doc, scoped(ctx, opts.sourceOf), node, opts).map((c) => ({ name: c.label, kind: c.kind, drawn: c.drawn, ...(c.inheritedFrom ? { inheritedFrom: c.inheritedFrom } : {}) }));
      return res.added || res.removed ? res.doc : undefined;
    });
    return wrote(ctx, r, { edit: "layout", layoutNote: LAYOUT_NOTE, ...counts, members }, input.full === true);
  },
};

// ------------------------------------------------------------------ sysml_diagram_view

const idsProp = (description: string): JsonSchema => ({ type: "array", items: { type: "string", minLength: 1, maxLength: 200 }, description });

const diagramView: ToolDefinition = {
  name: "sysml_diagram_view",
  description:
    "Change what a diagram shows and how prominently, without touching the model: hide or show nodes, fade or unfade them, pin or unpin them (a pinned node keeps its place on auto layout), turn the node icons and the inherited members on or off, " +
    "set a frame, a banner and node style (fill, line, font colour, bold), and expose a package (the diagram then draws the package's members, those of nested packages too with `recursive`). Node ids come from sysml_read_diagram; every edit is stored in the diagram's view state. " +
    "A layout edit: the model is never changed, and the diagram stays unsaved until the user saves it; applied as an undoable edit when the diagram is open in an editor, written to the file otherwise. " +
    "Returns JSON with `applied`, `edit: \"layout\"`, `added` (nodes drawn by expose) and the diagram. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      full: fullProp,
      path: pathProp,
      hide: idsProp("Node ids to hide (they and what they contain are not drawn)."),
      show: idsProp("Node ids to show again."),
      fade: idsProp("Node ids to draw faded."),
      unfade: idsProp("Node ids to draw normally again."),
      pin: idsProp("Node ids to pin."),
      unpin: idsProp("Node ids to unpin."),
      showAllHidden: { type: "boolean", description: "Show every hidden node." },
      icons: { type: "boolean", description: "Draw (true) or do not draw (false) a SysML icon on each node." },
      inheritedMembers: { type: "boolean", description: "Show (true) or hide (false) inherited members, including those of standard libraries." },
      expose: { type: "string", minLength: 1, maxLength: 500, description: "Qualified name of a package to expose; its members are drawn." },
      recursive: { type: "boolean", description: "With `expose`: also draw the members of nested packages." },
      stopExposing: { type: "boolean", description: "Stop exposing the package (the nodes drawn stay)." },
      frame: { type: "object", description: "Draw a frame round the diagram with this `title` and optional `kind` (such as bdd or ibd); an empty title removes the frame.", properties: { title: { type: "string", maxLength: 2000 }, kind: { type: "string", maxLength: 50 }, legend: { type: "string", maxLength: 20000, description: "Text drawn once inside the frame, below the diagram; no 200-character limit." } }, additionalProperties: false },
      banner: { type: "string", maxLength: 2000, description: "Text drawn above and below the diagram, such as a classification marking; an empty string removes it." },
      swimlanes: { type: "boolean", description: "Action Flow views: draw (true) or do not draw (false) one lane for each part that performs an action. The lanes come from the model; only this setting is stored. Run sysml_layout_diagram afterwards to place the nodes in lanes (or pass `swimlanes` to it). The answer lists `swimlanes.lanes` ({ performer, actions })." },
      style: { type: "object", description: "Style nodes: `nodes` (ids) and any of `fill`, `line`, `fontColor` (a colour: #rgb, #rrggbb or a CSS colour name; an empty string clears it) and `bold`; `reset: true` clears the style of those nodes.", properties: { nodes: { type: "array", items: { type: "string", minLength: 1, maxLength: 200 } }, fill: { type: "string", maxLength: 20 }, line: { type: "string", maxLength: 20 }, fontColor: { type: "string", maxLength: 20 }, bold: { type: "boolean" }, reset: { type: "boolean" } }, required: ["nodes"], additionalProperties: false },
    },
    required: ["path"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const svc = writable(ctx);
    const path = checkedPath(input);
    const ids = (k: string): string[] => {
      const v = input[k];
      if (v === undefined) return [];
      if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) throw new ToolError(`${k} must be an array of node ids.`);
      if (v.length > DIAGRAM_ELEMENT_CAP) throw new ToolError(`At most ${DIAGRAM_ELEMENT_CAP} ids in ${k}.`);
      return v as string[];
    };
    const steps: [string, NodeFlag, boolean][] = [["hide", "hidden", true], ["show", "hidden", false], ["fade", "faded", true], ["unfade", "faded", false], ["pin", "pinned", true], ["unpin", "pinned", false]];
    const lists = steps.map(([k, flag, on]) => ({ ids: ids(k), flag, on }));
    const icons = typeof input.icons === "boolean" ? input.icons : undefined;
    const inherited = typeof input.inheritedMembers === "boolean" ? input.inheritedMembers : undefined;
    const expose = typeof input.expose === "string" ? input.expose : undefined;
    const frame = input.frame as { title?: unknown; kind?: unknown; legend?: unknown } | undefined;
    const banner = typeof input.banner === "string" ? input.banner : undefined;
    const swimlanes = typeof input.swimlanes === "boolean" ? input.swimlanes : undefined;
    const styleIn = input.style as { nodes?: unknown; fill?: unknown; line?: unknown; fontColor?: unknown; bold?: unknown; reset?: unknown } | undefined;
    if (frame !== undefined && (typeof frame !== "object" || frame === null || (frame.title !== undefined && typeof frame.title !== "string") || (frame.kind !== undefined && typeof frame.kind !== "string") || (frame.legend !== undefined && typeof frame.legend !== "string"))) throw new ToolError("frame must be { title, kind, legend } with strings.");
    if (styleIn !== undefined && (typeof styleIn !== "object" || styleIn === null || !Array.isArray(styleIn.nodes) || styleIn.nodes.some((x) => typeof x !== "string") || styleIn.nodes.length > DIAGRAM_ELEMENT_CAP)) throw new ToolError("style needs `nodes`, an array of node ids.");
    if (expose === undefined && frame === undefined && banner === undefined && styleIn === undefined && swimlanes === undefined && !lists.some((l) => l.ids.length) && icons === undefined && inherited === undefined && input.showAllHidden !== true && input.stopExposing !== true) throw new ToolError("Give at least one change: hide, show, fade, unfade, pin, unpin, showAllHidden, icons, inheritedMembers, expose, stopExposing, frame, banner, swimlanes or style.");
    let added = 0;
    const r = await svc.edit(path, "Diagram View", (doc, sourceOf) => {
      const known = new Set(doc.nodes.map((n) => n.id));
      const unknown = lists.flatMap((l) => l.ids).filter((i) => !known.has(i));
      if (unknown.length) throw new ToolError(`No node with id ${unknown.slice(0, 10).join(", ")} in ${path}. Use sysml_read_diagram to see the ids.`);
      let cur: typeof doc = doc;
      for (const l of lists) cur = setNodeFlag(cur, l.ids, l.flag, l.on) ?? cur;
      if (input.showAllHidden === true) cur = showAllHidden(cur) ?? cur;
      cur = applyViewOptions(cur, { ...(icons !== undefined ? { icons } : {}), ...(inherited !== undefined ? { inherited } : {}) }) ?? cur;
      if (swimlanes !== undefined) {
        if (doc.kind !== "actionFlow") throw new ToolError("swimlanes is for Action Flow views.");
        cur = applyDiagramStyle(cur, { swimlanes }) ?? cur;
      }
      if (input.stopExposing === true) cur = clearExpose(cur) ?? cur;
      if (frame !== undefined) cur = applyFrame(cur, typeof frame.title === "string" && frame.title.trim() ? { title: frame.title, ...(typeof frame.kind === "string" && frame.kind.trim() ? { kind: frame.kind } : {}), ...(typeof frame.legend === "string" && frame.legend.trim() ? { legend: frame.legend } : {}) } : null) ?? cur;
      if (banner !== undefined) cur = applyBanner(cur, banner) ?? cur;
      if (styleIn !== undefined) {
        const nodes = styleIn.nodes as string[];
        const missing = nodes.filter((i) => !known.has(i));
        if (missing.length) throw new ToolError(`No node with id ${missing.slice(0, 10).join(", ")} in ${path}. Use sysml_read_diagram to see the ids.`);
        const colour = (k: "fill" | "line" | "fontColor") => {
          const v = styleIn[k];
          if (v === undefined) return {};
          if (v === "") return { [k]: null };
          if (typeof v !== "string" || !isColor(v)) throw new ToolError(`${k} must be a colour: #rgb, #rrggbb or a CSS colour name.`);
          return { [k]: v };
        };
        const patch: NodeStylePatch = styleIn.reset === true ? { fill: null, line: null, fontColor: null, bold: null } : { ...colour("fill"), ...colour("line"), ...colour("fontColor"), ...(typeof styleIn.bold === "boolean" ? { bold: styleIn.bold } : {}) };
        cur = applyNodeStyle(cur, nodes, patch) ?? cur;
      }
      if (expose !== undefined) {
        const e = exposePackage(cur, scoped(ctx, sourceOf), expose, input.recursive === true, { sourceOf });
        if (e.problem) throw new ToolError(e.problem);
        cur = e.doc;
        added = e.added;
      }
      return cur === doc ? undefined : cur;
    });
    const lanes = swimlanes !== undefined ? swimlanesAnswer(r.doc, scoped(ctx, r.sourceOf), { sourceOf: r.sourceOf }) : undefined;
    return wrote(ctx, r, { edit: "layout", layoutNote: LAYOUT_NOTE, added, ...(lanes ? { swimlanes: lanes } : {}) }, input.full === true);
  },
};

// ------------------------------------------------------------------ sysml_get_editor_context

/** The additive fields of sysml_get_editor_context (D122): the selections outside the diagram editor and the surface used last. */
function surfaceFields(ctx: ToolContext, svc: DiagramService): Record<string, unknown> {
  const s = svc.surfaces?.();
  // With several projects the name alone may stand for one element in each: every project that has it is named (D244).
  const named = (qn: string, uri?: string) => {
    const all = (uri === undefined ? ctx.index : readerFor(ctx.index, uri)).findByQualifiedName(qn);
    const projects = [...new Set((uri === undefined ? all : all.slice(0, 1)).flatMap((e) => projectOf(ctx.index, e) ?? []))];
    return { qualifiedName: qn, ...(all[0] ? { kind: all[0].kind } : {}), ...(projects.length === 1 ? { project: projects[0] } : projects.length ? { projects } : {}) };
  };
  return {
    tree: (s?.tree ?? []).map((q) => named(q)),
    requirements: (s?.requirements ?? []).map((q) => named(q)),
    text: s?.text ? { file: ctx.uriToPath(s.text.uri) ?? s.text.uri, cursor: s.text.cursor !== undefined ? named(s.text.cursor, s.text.uri) : null, selection: s.text.selection.map((q) => named(q, s.text!.uri)) } : null,
    lastSurface: s?.lastSurface ?? null,
  };
}

/** The element of a selected row: its qualified name, or for a state action or transition without a name what addresses it in the other tools (#1041). */
function selectedRow(node: string, row: string, index: ModelReader): Record<string, unknown> {
  if (!isUnnamedRow(row)) return { node, element: { qualifiedName: row } };
  const el = elementOfRowAddress(index, row);
  return el ? { node, element: describedElement(el, index) } : { node, resolved: false };
}

const getEditorContext: ToolDefinition = {
  name: "sysml_get_editor_context",
  description:
    "Read what the user is looking at in the diagram editor right now: the active diagram, the node or line under the pointer, the selected elements and the other open diagrams. " +
    "`focused` says whether that diagram is in the active tab; when the user is elsewhere (for example in the chat) it is the diagram they last used that is still visible. Use it to resolve \"this\", \"here\" or \"the selected part\" in the user's request. Returns JSON { activeDiagram: { path, kind, root, focused } | null, hovered: item | null, selected: item[], selectedPart?: { node, element?: { qualifiedName } | { kind, locator, fingerprint } | description: true }, openDiagrams: string[] }. " +
    "`activeDiagram` is null when no diagram is visible (then `hovered` is null and `selected` is empty). Each item is { id, type: node | edge, element?, resolved } as in sysml_read_diagram (a line the view derives from the model, such as typing or composition, has `derived: true` with its relationship and end node ids instead of an element; a parameter pin drawn from the model has `pin: true`, `derived: true`, `attachedTo` and the parameter's element): " +
    "`id` is the diagram node or edge id; `element` has the qualified name (or, for an unnamed statement such as a succession, a locator) to use with the other tools. " +
    "`selectedPart` is set when the user selected one row of a compartment (its element) or the description of the node, which then is the only `selected` item. `hovered` is cleared when the pointer leaves the diagram or the diagram is hidden. `openDiagrams` lists the other diagrams open in editors. " +
    "It also reports the other places the user selects: `tree` (the elements selected in the Model tree, { qualifiedName, kind }), `requirements` (the requirement or section selected in the requirements editor), `text` ({ file, cursor, selection } for a .sysml text editor: the element at the cursor and the elements of the selected text; null when none) and `lastSurface` (diagram, tree, requirements or text: where the user selected last, so when the places disagree \"the selected X\" means the one named there; null when nothing was selected yet). Read-only.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  readOnly: true,
  async handler(_input, ctx) {
    const svc = service(ctx);
    const st = svc.editorState();
    const openDiagrams = [...st.open].sort();
    const more = surfaceFields(ctx, svc);
    if (!st.active) return json({ activeDiagram: null, hovered: null, selected: [], openDiagrams, ...more });
    const c = await svc.read(st.active.path);
    const d = describeDiagram(c.doc, scoped(ctx, c.sourceOf), { sourceOf: c.sourceOf });
    const items = new Map<string, Record<string, unknown>>();
    for (const n of d.nodes) items.set(n.id, { id: n.id, type: "node", element: n.element, resolved: n.resolved });
    for (const e of d.edges) items.set(e.id, { id: e.id, type: "edge", element: e.element, resolved: e.resolved });
    // Lines the view derives from the model (typing, composition, ...) are not stored in the diagram; only ids of the current view count.
    const derived = new Map<string, Record<string, unknown>>();
    try {
      const vm = buildViewModel(c.doc, resolveDiagram(c.doc, scoped(ctx, c.sourceOf), { sourceOf: c.sourceOf }), scoped(ctx, c.sourceOf));
      for (const e of vm.edges) if (e.derived && !items.has(e.id)) derived.set(e.id, { id: e.id, type: "edge", derived: true, ...(e.style !== undefined ? { relationship: e.style } : {}), source: e.source, target: e.target, resolved: true });
    } catch { /* the stored items alone are reported */ }
    for (const [id, p] of pinItems(ctx, c.doc, c.sourceOf)) if (p.derived) derived.set(id, p);
    const item = (id: string) => items.get(id) ?? derived.get(id) ?? { id, resolved: false };
    return json({
      activeDiagram: { path: c.path, kind: c.doc.kind, root: c.doc.root, focused: st.active.focused },
      hovered: st.active.hover !== undefined ? item(st.active.hover) : null,
      selected: st.active.selection.map(item),
      ...(st.active.row && st.active.selection.length === 1 ? { selectedPart: st.active.row.row !== undefined ? selectedRow(st.active.selection[0]!, st.active.row.row, scoped(ctx, c.sourceOf)) : { node: st.active.selection[0], description: true } } : {}),
      openDiagrams,
      ...more,
    });
  },
};

// ------------------------------------------------------------------ sysml_diagram_check

const diagramCheck: ToolDefinition = {
  name: "sysml_diagram_check",
  description:
    "Check diagram files (.sysmld) against the model, as `sysml diagram check` does. Errors: diagram-unreadable (not valid JSON, an unsupported version, or a version 2 file written by `sysml diagram migrate`, which the editor cannot open yet: the message says how to get back to version 1), unknown-element (a node or edge refers to an element that no longer exists), edge-missing-end. " +
    "Warnings: stale-route (a saved route no longer joins its end boxes), edge-crossings (for a diagram listed in `diagrams.toml` only above its `max-crossings`) and node-overlap (measured from the saved positions and routes, so they can differ slightly from the editor's drawing), unresolved-pin, unresolved-derived-edge. " +
    "`paths` are workspace-relative .sysmld files (default: every diagram). Returns JSON: files, summary { errors, warnings }, ok (false on errors, or on warnings with `strict`) and diagnostics [{ file, range, severity, code, message }]. Read-only.",
  inputSchema: {
    type: "object",
    properties: {
      paths: { type: "array", items: pathProp, description: "Workspace-relative .sysmld files to check, as listed by sysml_list_diagrams. Default: every diagram." },
      strict: { type: "boolean", description: "Set ok to false on warnings too (as `--strict`)." },
    },
    additionalProperties: false,
  },
  readOnly: true,
  handler: () => {
    throw new ToolError("sysml_diagram_check runs in the SysML server (Rust core). It is not available without the server.");
  },
};

export const diagramToolDefinitions: readonly ToolDefinition[] = [listDiagrams, readDiagram, diagramCheck, createDiagramTool, addToDiagram, removeFromDiagram, layoutDiagram, buildDiagramsTool, applyDiagramAspect, showHideMembers, diagramView, getEditorContext];
