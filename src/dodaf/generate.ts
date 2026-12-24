/** The DoDAF generator: creates or reuses diagrams, requests images, writes tables and the document (D80, D82, D83). No `vscode` import. */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { swimlanesAnswer } from "../diagram/lanes.js";
import { buildable, candidateBuilds, makeDiagram, missingRootAdvice, noteDiagram } from "./diagram-builds.js";
import { posix } from "node:path";
import { ToolError, type DiagramService, type DodafFiles } from "../agent-tools/types.js";
import { dropDanglingImages, encodeLink, mergeDocument, writeDocument, type DocumentSection } from "./document.js";
import { annotationNames, DODAF_PACKAGE, resolveTag, selectByMetadata } from "./library.js";
import { functionHomes } from "./allocation.js";
import { structureDiagrams, structureHasRelations } from "./structure.js";
import { VIEWS, VIEW_IDS } from "./mapping.js";
import { planViews, type ViewPlan } from "./plan.js";
import { escapeMd, renderMarkdown, type Gap, type Table } from "./render.js";
import { declaredEmpty, exchangeGaps, measurableGap, standardGap, weakFlowGap } from "./checks.js";
import { annotated, attributeValue, descendants, doc, metadataMember } from "./tables/common.js";
import { buildAv1, buildAv2, buildCv1, buildDiv2, buildOv4, buildOv5a, buildStdV1, buildSv5a, buildSv4Functions, buildRequirementTrace } from "./tables/index.js";
import type { ViewId } from "./mapping.js";

export const DEFAULT_FOLDER = "docs/dodaf";
export const IMAGE_EXTENSIONS = ["png", "svg", "jpg", "jpeg", "gif"];

const BUILDERS: Partial<Record<ViewId, (ix: ModelReader, root: Element) => Table>> = {
  "AV-1": buildAv1, "AV-2": buildAv2, "CV-1": buildCv1, "OV-4": buildOv4, "OV-5a": buildOv5a, "SV-5a": buildSv5a, "StdV-1": buildStdV1, "DIV-2": buildDiv2,
};

export interface GenerateRequest {
  index: ModelReader;
  root: Element;
  /** Workspace-relative folder, already validated. */
  folder: string;
  views?: readonly string[];
  imageFormat: "svg" | "png";
  /** Plan only: nothing is created or written. */
  plan: boolean;
  /** Replace a document or images this generator did not write. */
  overwrite?: boolean;
  /** Document title (the top heading). Default: the root name plus "DoDAF Architecture Description". */
  title?: string;
  /** How the document links a diagram view: its live `.sysmld` (drawn read-only by VS Code's Markdown preview), the static image, or both (default; #686). */
  diagramLinks?: "sysmld" | "svg" | "both";
  /** @internal image path relative to the document to the workspace-relative `.sysmld` it was drawn from. */
  diagramOfImage?: Map<string, string>;
  /** Recreate the diagrams the plan names even when their files exist (not those open in an editor); layout of a saved diagram is lost. */
  refresh?: boolean;
  /** Workspace-relative path of a document URI; undefined outside the workspace. */
  uriToPath(uri: string): string | undefined;
  files: DodafFiles;
  /** Absent when diagrams are not available (diagram sections are skipped). */
  diagrams?: DiagramService;
}

export interface ViewReport {
  id: ViewId | "SV-1-Structure";
  form: string;
  status: "written" | "empty" | "skipped" | "planned";
  diagram?: string;
  diagramCreated?: boolean;
  /** An open diagram was recreated from the model and reloaded in its editor (refresh). */
  reloaded?: boolean;
  /** A diagram with unsaved changes was kept as it was (refresh); see the gap. */
  kept?: boolean;
  image?: string;
  note?: string;
  /** The author's reason when the view is marked intentionally empty (a comment saying so). */
  reason?: string;
  /** Set on the SV-1 structure diagrams: they belong to the SV-1 view and are not counted as a view of their own (#709). */
  partOf?: "SV-1";
}

export interface GenerateReport {
  document: string;
  planOnly: boolean;
  views: ViewReport[];
  /** The number of views (the 17 core views at most): SV-1 and its structure diagrams count once (#709). */
  viewCount: number;
  gaps: Gap[];
  /** Metadata definitions no element uses, per view (D79). */
  missing: Record<string, string[]>;
  /** Problems with the model markup itself, about the model markup. */
  notes?: string[];
  /** Existing files this generator did not write; only replaced with `overwrite: true`. */
  overwriteRefused?: string[];
}

const VIEW_PURPOSE = {
  "OV-5b": "Each diagram shows one operational activity: the activities it contains, the successions and item flows between them.",
  "SV-4": "The functions the systems perform, drawn inside the system that performs each one, with the functional flows between them.",
} as const;
const SV4_UNGROUPED = "The system functions and the functional flows between them. No system is recorded as performing them, so they are not drawn inside systems.";

/** The caption under one OV-5b or SV-4 diagram: what that diagram shows. */
function viewCaption(p: ViewPlan, index: ModelReader, grouped?: boolean): string {
  const name = index.findByQualifiedName(p.root)[0]?.name ?? p.root;
  if (p.variant === "overview") return "SV-4 overview: the systems and the functional flows between them (functions hidden; an arrow stands for one or more flows); see the detail diagrams for their functions.";
  if (p.variant === "group") return `SV-4 detail: other systems (${(p.systems ?? []).map((q) => q.split("::").pop()).join(", ")}), each with its one function.`;
  if (p.variant === "collapsed") return `OV-5b: the operational activity ${name} with its sub-activities collapsed; each sub-activity has its own diagram.`;
  if (p.id === "OV-5b") return `OV-5b: flow of the operational activity ${name}, its activities and the flows between them.`;
  if (p.variant === "detail") return `SV-4 detail of ${name}: its functions and the functional flows between them.`;
  return grouped === false ? "SV-4: the system functions and the functional flows between them (not grouped by system: no function is allocated to a system)." : "SV-4: the system functions, grouped by the system that performs them, and the functional flows between them.";
}

/** Start of the error raised when the DoDAF library package is not in the model. */
export const MISSING_LIBRARY_MESSAGE = `The DoDAF library package (${DODAF_PACKAGE}) is not in the model, so no metadata tag can resolve and every view would be empty. Nothing was written. Run "SysML: Add DoDAF Library" (command sysml.dodaf.addLibrary) first, or call this tool with addLibrary: true, then generate again.`;

export const GENERATED_MARKER = "<!-- generated by sysml_dodaf_generate -->";

const dirname = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
const join = (...parts: string[]) => parts.filter((p) => p !== "").join("/");

/** Why `folder` is not an acceptable workspace-relative path, or undefined. */
export function validateFolder(folder: string): string | undefined {
  if (!folder.trim()) return "path is empty";
  if (folder.includes("\0")) return "path contains a NUL character";
  if (folder.includes("\\")) return "path must use forward slashes";
  if (folder.startsWith("/") || /^[A-Za-z]:/.test(folder)) return "path must be relative to the workspace root";
  if (folder.split("/").some((s) => s === ".." || s === "." || s === "")) return "path must not contain empty, . or .. segments";
  return undefined;
}

/** The author's OV-1 picture (`@OV1Graphic { path }`) under `root`, when it names an image file. */
function ov1Graphic(index: ModelReader, root: Element): { path?: string; problem?: string } {
  for (const el of annotated(index, root, "OV1Graphic")) {
    const p = attributeValue(index, el, "path");
    if (!p) continue;
    const bad = validateFolder(p);
    if (bad) return { problem: `@OV1Graphic path "${p.slice(0, 80)}": ${bad}` };
    if (!IMAGE_EXTENSIONS.includes((p.split(".").pop() ?? "").toLowerCase())) return { problem: `@OV1Graphic path "${p.slice(0, 80)}" is not a png, svg, jpg or gif file` };
    return { path: p };
  }
  return {};
}

/** Whether any of the capabilities (qualified names) specialises another of them. */
function capabilitiesSpecialise(index: ModelReader, refs: readonly string[]): boolean {
  const els = refs.flatMap((r) => index.findByQualifiedName(r).slice(0, 1));
  return els.some((e) => e.specializes.some((n) => { const t = index.resolve(n, e); return t !== undefined && t !== e && els.includes(t); }));
}

interface Refresh { on: boolean; /** Open with unsaved changes: kept. */ openPaths: Set<string>; /** Open and clean: recreated, then reloaded in its editor. */ cleanOpen: Set<string>; done: Set<string>; reloaded: Set<string>; kept: Set<string>; backups: Map<string, Uint8Array> }

/** With `refresh`, removes an existing diagram file (once per run) so it is created again from the model. The bytes are kept so `restoreRefresh` can put the file back if no new diagram is made. A diagram open in an editor with unsaved changes is kept, with a gap saying so; an open one without is recreated and `reloadRefreshed` reloads its editor. */
async function dropForRefresh(req: GenerateRequest, rs: Refresh, path: string, existing: Set<string>, gaps: Gap[], view: string): Promise<void> {
  if (!rs.on || rs.done.has(path) || !existing.has(path)) return;
  rs.done.add(path);
  if (rs.openPaths.has(path)) {
    rs.kept.add(path);
    gaps.push({ view, message: `refresh kept ${path}: it is open in an editor with unsaved changes; save or close it, then refresh again to recreate it from the model` });
    return;
  }
  const bytes = await req.files.readBytes(path).catch(() => undefined);
  if (!bytes) return;
  rs.backups.set(path, bytes);
  await req.files.remove!(path).catch(() => undefined);
  if (!(await req.files.exists(path).catch(() => true))) existing.delete(path);
}

/** After a refreshed diagram was created again, shows the new content in its open editor. */
async function reloadRefreshed(req: GenerateRequest, rs: Refresh, path: string, gaps: Gap[], view: string): Promise<void> {
  if (!rs.cleanOpen.has(path)) return;
  rs.cleanOpen.delete(path);
  const ok = await req.diagrams?.reload?.(path).catch(() => false);
  if (ok) rs.reloaded.add(path);
  else gaps.push({ view, message: `refresh recreated ${path} but its open editor could not be reloaded; close and reopen it` });
}

/** Puts back a diagram `dropForRefresh` removed when no replacement was created. */
async function restoreRefresh(req: GenerateRequest, rs: Refresh, path: string, existing: Set<string>): Promise<void> {
  const bytes = rs.backups.get(path);
  if (!bytes || existing.has(path)) return;
  rs.backups.delete(path);
  await req.files.writeBytes(path, bytes).catch(() => undefined);
  existing.add(path);
}

/** A plan note naming systems that have flows but appear in no message: SV-10c shows only systems that exchange messages. */
function sv10cNote(index: ModelReader, root: Element): string | undefined {
  const systems = annotated(index, root, "System");
  const of = (from: Element, n: string): Element | undefined => {
    const t = index.resolve(n, from);
    if (!t) return undefined;
    return systems.find((s) => s === t || s.typeNames.some((ty) => index.resolve(ty, s) === t) || t.typeNames.some((ty) => index.resolve(ty, t) === s));
  };
  const ends = (kind: string): Set<Element> => new Set(descendants(root).filter((m) => m.kind === kind).flatMap((m) => m.ends.map((n) => of(m, n)).filter((s): s is Element => s !== undefined)));
  const withMsg = ends("message");
  const lonely = [...ends("flow")].filter((s) => !withMsg.has(s)).map((s) => s.name ?? "");
  if (lonely.length === 0 || withMsg.size === 0) return undefined;
  return `SV-10c shows only systems that exchange messages; ${lonely.slice(0, 12).join(", ")} ${lonely.length === 1 ? "has" : "have"} flows but no message`;
}

/** A plan note (not a gap) for SV-2 flows between systems whose functions have no SV-4 flow between them (either direction). */
export function sv2Note(index: ModelReader, root: Element): string | undefined {
  const fns = annotated(index, root, "SystemFunction").filter((f) => f.kind.startsWith("action"));
  const homes = functionHomes(index, root, fns);
  // A usage stands for its definition on both sides of the comparison.
  const norm = (e: Element): Element => (e.isUsage ? e.typeNames.map((t) => index.resolve(t, e)).find((d) => d?.isDefinition) ?? e : e);
  const systems = new Set(annotated(index, root, "System").map(norm));
  const key = (a: Element, b: Element): string => [a.qualifiedName ?? a.name ?? "", b.qualifiedName ?? b.name ?? ""].sort().join("|");
  const fnPairs = new Set<string>();
  for (const m of descendants(root)) {
    if ((m.kind !== "flow" && m.kind !== "succession") || m.ends.length < 2) continue;
    const e = m.ends.map((n) => index.resolve(n, m));
    const a = e[0] && homes.get(e[0]);
    const b = e[1] && homes.get(e[1]);
    if (a && b) fnPairs.add(key(norm(a), norm(b)));
  }
  const missing = new Set<string>();
  for (const m of descendants(root)) {
    if (m.kind !== "flow" || m.ends.length < 2) continue;
    const [a, b] = m.ends.slice(0, 2).map((n) => { const t = index.resolve(n, m); return t ? norm(t) : undefined; });
    if (a && b && a !== b && systems.has(a) && systems.has(b) && !fnPairs.has(key(a, b))) missing.add(`${a.name} to ${b.name}`);
  }
  if (missing.size === 0) return undefined;
  return `SV-2 flows with no matching SV-4 function flow: ${[...missing].slice(0, 12).join(", ")}`;
}

/** Whether the diagram file at `path` draws only a comment: the note diagram made for an intentionally empty view. */
async function isNoteOnly(req: GenerateRequest, path: string): Promise<boolean> {
  try {
    const info = (await req.diagrams?.list())?.find((f) => f.path === path);
    const doc = info?.doc as { nodes?: { ref?: string; locator?: { kind?: string } }[]; edges?: unknown[] } | undefined;
    if (!doc?.nodes || doc.nodes.length !== 1 || (doc.edges?.length ?? 0) > 0) return false;
    const n = doc.nodes[0]!;
    return n.locator ? n.locator.kind === "comment" : n.ref !== undefined && req.index.findByQualifiedName(n.ref)[0]?.kind === "comment";
  } catch { return false; }
}

async function diagramFor(req: GenerateRequest, p: ViewPlan, existing: Set<string>, rs: Refresh, gaps: Gap[], note?: Element): Promise<{ path: string; created: boolean; grouped?: boolean; flat?: string; readerFlat?: string; lanes?: string; edges?: number } | { skip: string; reader?: string }> {
  const svc = req.diagrams;
  if (!svc) return { skip: "the diagram view is not available" };
  const rootEl = req.index.findByQualifiedName(p.root)[0];
  const srcPath = rootEl ? req.uriToPath(rootEl.uri) : undefined;
  if (!rootEl || srcPath === undefined || !p.fileName || !p.diagramKind) return { skip: "the root has no source file in the workspace" };
  const path = join(dirname(srcPath), p.fileName);
  await dropForRefresh(req, rs, path, existing, gaps, p.id);
  if (existing.has(path) && !note && !rs.openPaths.has(path) && (await isNoteOnly(req, path))) {
    // The view now has content but its diagram still shows only the empty-view comment: draw it again.
    if (!req.plan) {
      const bytes = await req.files.readBytes(path).catch(() => undefined);
      if (bytes) rs.backups.set(path, bytes);
      await req.files.remove?.(path).catch(() => undefined);
      if (!(await req.files.exists(path).catch(() => true))) existing.delete(path);
    } else existing.delete(path);
  }
  if (existing.has(path)) return { path, created: false };
  if (note) {
    try {
      const make = (sourceOf: ReturnType<typeof makeSourceMapper>) => noteDiagram(req.index, rootEl, note, sourceOf);
      const r = req.plan ? { path, doc: make(makeSourceMapper()) } : await svc.create({ path, root: rootEl, make });
      if (!req.plan) await reloadRefreshed(req, rs, r.path, gaps, p.id);
      return { path: r.path, created: !req.plan };
    } catch (e) {
      await restoreRefresh(req, rs, path, existing);
      return { skip: `diagram not created: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
  // A package root cannot head an interconnection, action or sequence view: pick the tagged element that can.
  const candidates = candidateBuilds(req.index, p.id, p.diagramKind, rootEl, p.variant, p.systems, req.root).filter(buildable);
  if (candidates.length === 0) {
    const advice = missingRootAdvice(p.id);
    const why = advice ?? `no element under '${p.root}' can head a ${p.diagramKind} view`;
    gaps.push({ view: p.id, message: `${p.id} not drawn: ${why}` });
    await restoreRefresh(req, rs, path, existing);
    return { skip: `diagram not created: ${why}`, ...(READER_SKIP[p.id] ? { reader: READER_SKIP[p.id] } : {}) };
  }
  // An OV-5b diagram of one lone action (no child actions, no successions) says nothing: report it instead of drawing a box.
  if (p.id === "OV-5b") {
    try {
      const docs = candidates.map((c) => makeDiagram(req.index, c, makeSourceMapper()));
      if (docs.every((d) => d.nodes.length <= 1 && d.edges.length === 0)) {
        const name = rootEl.name ?? p.root.split("::").pop();
        const def = rootEl.typeNames.map((t) => req.index.resolve(t, rootEl)).find((d) => d !== undefined && d.members.some((m) => m.kind.startsWith("action")));
        const fix = def ? `its definition ${def.name} has steps: draw the definition instead, or move the steps into this activity` : "add a parent activity with steps (child actions joined by `first a then b;`, see the sysml-dodaf guide)";
        const why = `OV-5b for ${name} has no child actions or successions: ${fix}; the diagram is not drawn`;
        gaps.push({ view: "OV-5b", message: why });
        await restoreRefresh(req, rs, path, existing);
        return { skip: why, reader: "No operational activity with steps is modelled, so no activity diagram is shown." };
      }
    } catch { /* the normal build below reports its own error */ }
  }
  let last = "";
  for (const c of candidates.slice(0, 20)) {
    try {
      // A plan builds the diagram in memory only, so it predicts the same skips and gaps as a real run.
      const r = req.plan ? { path, doc: makeDiagram(req.index, c, makeSourceMapper()) } : await svc.create({ path, root: c.root, make: (sourceOf) => makeDiagram(req.index, c, sourceOf) });
      if (!req.plan) await reloadRefreshed(req, rs, r.path, gaps, p.id);
      if (p.id === "SV-4") {
        const ends = new Set(r.doc.edges.flatMap((e) => [e.source, e.target]));
        const fns = new Set([c.root, ...c.extra, ...(c.deep ?? [])].filter((f) => f.kind.startsWith("action")).map((f) => f.qualifiedName));
        const loose = r.doc.nodes.filter((n) => n.ref !== undefined && fns.has(n.ref) && !ends.has(n.id)).map((n) => n.ref!.split("::").pop()!);
        if (loose.length > 0) gaps.push({ view: "SV-4", message: `SV-4 shows ${loose.length === 1 ? "a system function" : "system functions"} without flows to the others (${loose.slice(0, 12).join(", ")}${loose.length > 12 ? ", ..." : ""}): add \`succession\` or \`flow\` statements between the @SystemFunction actions` });
      }
      let flat: string | undefined;
      let readerFlat: string | undefined;
      if (p.id === "CV-2" && r.doc.nodes.length >= 3 && !capabilitiesSpecialise(req.index, r.doc.nodes.flatMap((n) => (n.ref ? [n.ref] : [])))) { readerFlat = "No capability specialises another; the taxonomy is flat."; flat = "No capability specialises another, so the taxonomy is flat; relate capabilities with `:>` (e.g. `part def Detailed :> Broad`) to show a hierarchy."; }
      if (p.id === "SV-1" && r.doc.edges.length === 0) {
        flat = "SV-1 shows no interfaces: add `connect` statements (or interfaces) between the systems so it differs from SV-2.";
        readerFlat = "No interfaces between systems are modelled.";
        gaps.push({ view: "SV-1", message: flat });
      }
      if (p.id === "OV-1") flat = "OV-1 is drawn from the model (the performers and their connections, without the operational exchanges shown in OV-2) because there is no @OV1Graphic picture; add `@OV1Graphic { path = \"concept.png\"; }` to replace it.";
      // An activity view with more performers than lanes are on for (add-action-swimlanes D226).
      const swim = swimlanesAnswer(r.doc, req.index);
      const lanes = swim && !swim.on ? swim.note : undefined;
      let grouped: boolean | undefined;
      if (p.id === "SV-4") {
        const fnRefs = new Set([c.root, ...c.extra, ...(c.deep ?? [])].filter((f) => f.kind.startsWith("action")).map((f) => f.qualifiedName));
        grouped = p.variant === "overview" || p.variant === "detail" || p.variant === "group" || r.doc.nodes.some((n) => n.ref !== undefined && fnRefs.has(n.ref) && n.parent !== undefined);
      }
      return { path: r.path, created: !req.plan, ...(flat ? { flat } : {}), ...(readerFlat ? { readerFlat } : {}), ...(lanes ? { lanes } : {}), edges: r.doc.edges.length, ...(grouped !== undefined ? { grouped } : {}) };
    } catch (e) {
      if (last === "") last = e instanceof Error ? e.message : String(e);
    }
  }
  await restoreRefresh(req, rs, path, existing);
  return { skip: `diagram not created: ${last}` };
}

const SKIP_NO_MESSAGES = (who: string) => `No ${who} exchange messages in this architecture, so no event trace is shown.`;
const READER_SKIP: Partial<Record<string, string>> = { "SV-10c": SKIP_NO_MESSAGES("systems"), "OV-6c": SKIP_NO_MESSAGES("operational performers") };
const STRUCTURE_CAPTION_NONE = "_No specialisation or composition between systems is modelled._";
const STRUCTURE_CAPTION = "_SV-1 structure: the system definitions and how they specialise, compose and type one another._";

/** The SV-1 structure diagram(s) (#187): general views of the #System definitions, linked below the SV-1 interconnection view. Skips are reported as gaps; the SV-1 section stays. */
async function addStructure(req: GenerateRequest, p: ViewPlan, baseName: string, existing: Set<string>, rs: Refresh, section: DocumentSection, report: ViewReport, gaps: Gap[], pending: PendingImage[]): Promise<ViewReport[]> {
  const svc = req.diagrams;
  const extra: ViewReport[] = [];
  const rootEl = req.index.findByQualifiedName(p.root)[0];
  const srcPath = rootEl ? req.uriToPath(rootEl.uri) : undefined;
  if (!svc || srcPath === undefined) return extra;
  const made: string[] = [];
  const notes: string[] = [];
  const diagrams = structureDiagrams(req.index, req.root, baseName, notes);
  for (const n of notes) gaps.push({ view: "SV-1-Structure", message: n });
  for (const sd of diagrams) {
    const path = join(dirname(srcPath), sd.fileName);
    // Decided from the model: derived specialisation and composition lines are not stored in the diagram (#341).
    const related = structureHasRelations(req.index, sd.build.deep ?? []);
    try {
      await dropForRefresh(req, rs, path, existing, gaps, "SV-1-Structure");
      const had = existing.has(path);
      if (!had) {
        if (!req.plan) {
          await svc.create({ path, root: sd.build.root, make: (sourceOf) => makeDiagram(req.index, sd.build, sourceOf) });
          await reloadRefreshed(req, rs, path, gaps, "SV-1-Structure");
        }
        existing.add(path);
      }
      made.push(path);
      const stem = sd.fileName.replace(/\.sysmld$/, "").replace(`${baseName}-`, "");
      const target = `images/${stem}.${req.imageFormat}`;
      const entry: ViewReport = { id: "SV-1-Structure", partOf: "SV-1", form: "diagram", status: "written", diagram: path, diagramCreated: !req.plan && !had, ...(rs.reloaded.has(path) ? { reloaded: true } : {}), ...(rs.kept.has(path) ? { kept: true } : {}), note: `SV-1 structure: ${stem.replace(/^SV-1-Structure-?/, "") || baseName}` };
      extra.push(entry);
      if (req.plan) { entry.status = "planned"; entry.image = join(req.folder, target); continue; }
      const img = await svc.renderImage(path, req.imageFormat);
      if (!img.ok) {
        gaps.push({ view: "SV-1-Structure", message: `SV-1 structure image not exported: ${img.reason}` });
        entry.note = `${stem}; image not exported: ${img.reason}`;
        entry.status = "skipped";
        if ((req.diagramLinks ?? "both") !== "svg") section.markdown = [section.markdown, `### ${escapeMd(stem.replace(/^SV-1-Structure-?/, "SV-1 structure: ").replace(/: $/, ""))}`, `![${stem}](${encodeLink(posix.relative(req.folder, path))})`].filter(Boolean).join("\n\n");
        continue;
      }
      const out = join(req.folder, target);
      entry.image = out;
      req.diagramOfImage?.set(target, path);
      pending.push(img.svg !== undefined ? { path: out, text: img.svg, section } : { path: out, bytes: img.png, section });
      section.markdown = [section.markdown, `### ${escapeMd(stem.replace(/^SV-1-Structure-?/, "SV-1 structure: ").replace(/: $/, ""))}`, `![${stem}](${encodeLink(target)})`, ...(section.markdown?.includes(STRUCTURE_CAPTION) || section.markdown?.includes(STRUCTURE_CAPTION_NONE) ? [] : [!related ? STRUCTURE_CAPTION_NONE : STRUCTURE_CAPTION])].filter(Boolean).join("\n\n");
    } catch (e) {
      await restoreRefresh(req, rs, path, existing);
      gaps.push({ view: "SV-1-Structure", message: `SV-1 structure diagram not created: ${e instanceof Error ? e.message : String(e)}` });
    }
  }
  if (made.length) report.note = [report.note, `structure: ${made.join(", ")}`].filter(Boolean).join("; ");
  return extra;
}

interface PendingImage {
  path: string;
  text?: string;
  bytes?: Uint8Array;
  /** Workspace-relative source of an author-supplied graphic. */
  from?: string;
  section: DocumentSection;
}

/** Removes the per-sub-action OV-5b diagrams and images an earlier run of this generator made (named in its own document) that the plan no longer has. Never touches other files. */
async function removeStaleOv5b(req: GenerateRequest, docPath: string, plans: ViewPlan[], baseName: string): Promise<void> {
  if (!req.files.remove || !req.diagrams) return;
  const old = new TextDecoder().decode(await req.files.readBytes(docPath).catch(() => new Uint8Array()));
  const keep = new Set(plans.filter((p) => p.id === "OV-5b").map((p) => p.fileName));
  const rootEl = req.index.findByQualifiedName(plans[0]?.root ?? "")[0];
  const src = rootEl ? req.uriToPath(rootEl.uri) : undefined;
  if (src === undefined) return;
  for (const m of old.matchAll(/\[(?:OV-5b|static image)\]\(images\/OV-5b-([^)/]+)\.(png|svg)\)/g)) {
    let stem: string;
    try { stem = decodeURIComponent(m[1]!); } catch { continue; }
    const file = `${baseName}-OV-5b-${stem}.sysmld`;
    if (keep.has(file)) continue;
    await req.files.remove(join(req.folder, `images/OV-5b-${stem}.${m[2]}`)).catch(() => undefined);
    const dia = join(dirname(src), file);
    if (/^[\w.-]+$/.test(stem) && (await req.files.exists(dia))) await req.files.remove(dia).catch(() => undefined);
  }
}

const viewOfImage = (target: string, views: readonly ViewReport[]): string => (views.find((v) => target.includes(`/${v.id}`))?.id ?? views[0]?.id ?? "AV-1");

/** Runs the plan. Existing `.sysmld` files are never rewritten; Markdown and images may be overwritten. */
const OV1_CAPTION = "_This concept graphic is drawn from the model: the operational performers and the connections between them. The operational exchanges are shown in OV-2._";

const TAG_NOUNS: Record<string, string> = { ArchitectureDescription: "architecture descriptions", Capability: "capabilities", Vision: "vision statements", OperationalPerformer: "operational performers", OperationalExchange: "operational exchanges", Organization: "organizations", OperationalActivity: "operational activities", System: "systems", SystemFunction: "system functions", Standard: "standards" };

/** Reader-facing reason an empty view is empty; tag names stay in the tool result. */
function emptyReasonFor(missing: readonly string[]): string {
  const nouns = [...new Set(missing.map((m) => TAG_NOUNS[m]))];
  if (nouns.length === 0 || nouns.some((n) => n === undefined)) return "No elements of this kind are modelled.";
  return `No ${nouns.join(" or ")} are modelled.`;
}

/** A one-line heading: line breaks fold to single spaces (writeDocument escapes a leading `#`), so a title cannot add Markdown headings. */
export function cleanTitle(t: string): string {
  return t.replace(/[\r\n]+/g, " ").trim();
}

export async function generateDocument(request: GenerateRequest): Promise<GenerateReport> {
  const req: GenerateRequest = { ...request, diagramOfImage: new Map() };
  if (!req.index.findByQualifiedName(DODAF_PACKAGE).some((e) => e.kind === "package")) throw new ToolError(MISSING_LIBRARY_MESSAGE);
  const plans = planViews(req.index, req.root, req.views);
  const baseName = (req.root.name ?? "Architecture").replace(/[^\w.-]+/g, "_");
  const docPath = join(req.folder, `${baseName}.md`);
  // The diagram index can lag behind the file system (a file deleted a moment ago): keep only paths still on disk (#214).
  const listed = req.diagrams ? await req.diagrams.list() : [];
  const existing = new Set<string>();
  // Unsaved changes keep a diagram; a clean open one is recreated and reloaded. Without the flag an open diagram is treated as unsaved.
  const openPaths = new Set(listed.filter((d) => d.open && d.unsaved !== false).map((d) => d.path));
  const cleanOpen = new Set(listed.filter((d) => d.open && d.unsaved === false && !!req.diagrams?.reload).map((d) => d.path));
  // An open diagram counts even when it is not saved yet.
  for (const d of listed) if (d.open || (await req.files.exists(d.path).catch(() => false))) existing.add(d.path);
  const rs: Refresh = { on: req.refresh === true && !req.plan && !!req.files.remove, openPaths, cleanOpen, done: new Set(), reloaded: new Set(), kept: new Set(), backups: new Map() };
  const sections: DocumentSection[] = [];
  const views: ViewReport[] = [];
  const gaps: Gap[] = [];
  const missing: Record<string, string[]> = {};
  const pending: PendingImage[] = [];

  // Tags under the root that resolve to nothing (a typo, or a missing import) feed no view.
  const visitTags = (el: Element): void => {
    if (el.kind !== "metadata" && el.kind !== "doc" && el.kind !== "import" && (el.isUsage || el.isDefinition || el.kind === "package"))
      for (const name of annotationNames(req.index, el))
        if (!resolveTag(req.index, name, el)) gaps.push({ view: "AV-2", ...(el.qualifiedName ? { element: el.qualifiedName } : {}), message: `Unresolved metadata tag "${name}": it names no definition, so this element is left out of every view. Check the spelling and that the file imports DoDAF::*.` });
    for (const m of el.members) visitTags(m);
  };
  visitTags(req.root);
  const { reasons: declared, comments: declaredNotes } = declaredEmpty(req.index, req.root);
  const notes: string[] = [];
  const emptied = new Set<string>();

  for (const p of plans) {
    const intended = p.empty ? declared.get(p.id) : undefined;
    if (p.missing.length && intended === undefined) missing[p.id] = [...new Set([...(missing[p.id] ?? []), ...p.missing])];
    const report: ViewReport = { id: p.id, form: p.form, status: p.empty ? "empty" : "written" };
    const prior = p.id === "OV-5b" || p.id === "SV-4" ? sections.find((s) => s.id === p.id) : undefined;
    const section: DocumentSection = prior ?? { id: p.id };
    if (intended !== undefined) emptied.add(p.id);
    if (intended !== undefined) { section.emptyReason = `Intentionally empty: ${intended}`; report.reason = intended; }
    else if (p.empty && p.missing.length) section.emptyReason = emptyReasonFor(p.missing);
    const builder = BUILDERS[p.id];
    if (builder) {
      const t = builder(req.index, req.root);
      gaps.push(...t.gaps);
      if (!p.empty) section.markdown = renderMarkdown(t);
      else if (p.id === "DIV-2" && t.gaps.length) section.markdown = t.gaps.map((g) => `_${g.message}._`).join("\n\n");
    }
    if (p.id === "SV-5a" && !p.empty) {
      const t = buildRequirementTrace(req.index, req.root);
      if (t.rows.length) {
        gaps.push(...t.gaps);
        section.markdown = [section.markdown, "**Requirements traceability**", renderMarkdown(t)].filter(Boolean).join("\n\n");
      } else {
        section.markdown = [section.markdown?.trim(), "The model has no requirements to trace."].filter(Boolean).join("\n\n");
      }
    }
    if (p.id === "SV-4" && !prior && !p.empty) {
      const t = buildSv4Functions(req.index, req.root);
      gaps.push(...t.gaps);
      if (t.rows.length) section.markdown = [section.markdown, "**Functions per system**", renderMarkdown(t)].filter(Boolean).join("\n\n");
    }
    const noteEl = intended !== undefined ? declaredNotes.get(p.id) : undefined;
    if (p.id === "OV-1" && !noteEl) {
      const md = metadataMember(req.index, req.root, "ArchitectureDescription");
      const n = (md ? attributeValue(req.index, md, "purpose") : undefined) || doc(req.root);
      if (n) section.narrative = escapeMd(n);
    }
    if (p.form === "diagram" && (!p.empty || noteEl)) {
      const prefix = `${baseName}-${p.id}`;
      const stem = (p.fileName ?? prefix).replace(/\.sysmld$/, "");
      const rel = `images/${p.id}${stem.slice(prefix.length)}`;
      let sv4Grouped: boolean | undefined;
      const link = (r: string) => (p.id === "OV-5b" || p.id === "SV-4" ? (section.markdown = [section.markdown, `![${p.id}](${encodeLink(r)})`, `_${escapeMd(viewCaption(p, req.index, sv4Grouped))}_`].filter(Boolean).join("\n\n")) : (section.image = r));
      if (p.id === "OV-5b" && !noteEl) section.narrative = VIEW_PURPOSE[p.id];
      const g = p.id === "OV-1" && !noteEl ? ov1Graphic(req.index, req.root) : {};
      if ("problem" in g && g.problem) gaps.push({ view: "OV-1", message: g.problem });
      if ("path" in g && g.path) {
        const target = `${rel}.${g.path.split(".").pop()!.toLowerCase()}`;
        report.image = join(req.folder, target);
        report.note = "author-supplied graphic copied";
        if (!req.plan) pending.push({ path: report.image, from: g.path, section });
        link(target);
      } else {
        const d = await diagramFor(req, p, existing, rs, gaps, noteEl);
        if ("skip" in d) {
          if (p.id === "SV-4") section.narrative = VIEW_PURPOSE["SV-4"];
          section.skipped = d.reader ?? "No diagram is shown for this view.";
          report.status = "skipped";
          report.note = d.skip;
        } else {
          report.diagram = d.path;
          report.diagramCreated = d.created;
          if (noteEl) section.narrative = `_${escapeMd(section.emptyReason ?? "")}_`;
          if (rs.reloaded.has(d.path)) report.reloaded = true;
          if (rs.kept.has(d.path)) report.kept = true;
          if (!noteEl && p.id === "SV-2" && d.edges === 0) section.narrative = [section.narrative, "_No resource flows between systems are modelled._"].filter(Boolean).join("\n\n");
          if (!noteEl && p.id === "SV-2") {
            const note = sv2Note(req.index, req.root);
            if (note) gaps.push({ view: "SV-2", message: note });
          }
          if (!noteEl && p.id === "SV-10c") {
            const note = sv10cNote(req.index, req.root);
            if (note) report.note = [report.note, note].filter(Boolean).join("; ");
          }
          if (d.lanes) report.note = [report.note, d.lanes].filter(Boolean).join("; ");
          if (d.flat) {
            report.note = [report.note, d.flat].filter(Boolean).join("; ");
            if (p.id !== "OV-1") section.narrative = [section.narrative, `_${d.readerFlat ?? d.flat}_`].filter(Boolean).join("\n\n");
          }
          if (p.id === "OV-1" && d.flat) section.narrative = [section.narrative, OV1_CAPTION].filter(Boolean).join("\n\n");
          if (!noteEl && p.id === "SV-4") {
            sv4Grouped = d.grouped;
            section.narrative = d.grouped === false ? SV4_UNGROUPED : VIEW_PURPOSE["SV-4"];
          }
          existing.add(d.path);
          if (!req.plan) {
            const img = await req.diagrams!.renderImage(d.path, req.imageFormat);
            if (!img.ok) {
              // The tables are still written; the diagram view could not draw (D83).
              report.note = `image not exported: ${img.reason}`;
              gaps.push({ view: p.id, message: `${p.id} image not exported: ${img.reason}` });
              const text = `_The image for this view could not be produced._`;
              section.narrative = [section.narrative, text].filter(Boolean).join("\n\n");
              // The live diagram still links when its image failed (#817).
              if ((req.diagramLinks ?? "both") !== "svg") {
                const rel = posix.relative(req.folder, d.path);
                link(rel);
              }
            } else {
              const target = `${rel}.${req.imageFormat}`;
              report.image = join(req.folder, target);
              req.diagramOfImage?.set(target, d.path);
              pending.push(img.svg !== undefined ? { path: report.image, text: img.svg, section } : { path: report.image, bytes: img.png, section });
              link(target);
            }
          } else report.image = join(req.folder, `${rel}.${req.imageFormat}`);
        }
      }
    }
    let structure: ViewReport[] = [];
    if (p.id === "SV-1" && report.status === "written" && p.fileName) structure = await addStructure(req, p, baseName, existing, rs, section, report, gaps, pending);
    if (!p.empty && declared.has(p.id)) report.note = [report.note, "has an intentionally-empty comment but also has content"].filter(Boolean).join("; ");
    if (req.plan && report.status === "written") report.status = "planned";
    views.push(report, ...structure.map((r) => (req.plan && r.status === "written" ? { ...r, status: "planned" as const } : r)));
    if (!prior) sections.push(section);
  }

  // Checks across the model; a view the author marked intentionally empty is reported with its reason instead of a gap.
  const planned = (id: string): boolean => plans.some((p) => p.id === id);
  const checks = [
    planned("SV-5a") ? measurableGap(req.index, req.root) : undefined,
    planned("StdV-1") ? standardGap(req.index, req.root) : undefined,
    planned("SV-4") ? weakFlowGap(req.index, req.root) : undefined,
  ];
  for (const g of checks) if (g) gaps.push(g);
  if (planned("OV-2") || planned("SV-2")) gaps.push(...exchangeGaps(req.index, req.root, planned("SV-2")));
  gaps.splice(0, gaps.length, ...gaps.filter((g) => !emptied.has(g.view)));

  // Files the generator did not write are never replaced unless asked (the marker identifies its own document).
  const refused: string[] = [];
  const docExists = await req.files.exists(docPath);
  const ours = docExists && new TextDecoder().decode((await req.files.readBytes(docPath).catch(() => new Uint8Array())).slice(0, 200)).includes(GENERATED_MARKER);
  if (docExists && !ours) refused.push(docPath);
  const targets = req.plan ? views.flatMap((v) => (v.image ? [v.image] : [])) : pending.map((i) => i.path);
  for (const t of targets) if (!ours && (await req.files.exists(t))) refused.push(t);
  if (refused.length && !req.overwrite) {
    if (req.plan) return { document: docPath, planOnly: true, views, viewCount: views.filter((v) => v.partOf === undefined).length, gaps, missing, overwriteRefused: refused, ...(notes.length ? { notes } : {}) };
    throw new ToolError(`Not generated: ${refused.slice(0, 5).join(", ")} already exist and were not written by sysml_dodaf_generate. Choose another folder, or pass overwrite: true to replace them.`);
  }

  if (!req.plan) {
    const partial = req.views !== undefined;
    if (ours && (!partial || plans.some((p) => p.id === "OV-5b"))) await removeStaleOv5b(req, docPath, plans, baseName);
    for (const im of pending) {
      if (im.from) {
        const bytes = await req.files.readBytes(im.from).catch(() => undefined);
        if (!bytes) {
          // No link to a file that was not written.
          delete im.section.image;
          im.section.skipped = "The supplied graphic could not be read.";
          continue;
        }
        await req.files.writeBytes(im.path, bytes);
      } else {
        try {
          if (im.text !== undefined) await req.files.writeText(im.path, im.text);
          else await req.files.writeBytes(im.path, im.bytes!);
        } catch (e) {
          gaps.push({ view: im.section.id, message: `${im.section.id} image not written: ${e instanceof Error ? e.message : String(e)}` });
        }
      }
    }
    const title = req.title?.trim() ? cleanTitle(req.title) : `${req.root.name ?? "Architecture"} DoDAF Architecture Description`;
    // A partial run updates only its own sections and keeps the rest of the generated document.
    const previous = partial && ours ? new TextDecoder().decode(await req.files.readBytes(docPath).catch(() => new Uint8Array())) : "";
    // Never link an image that is not on disk (a failed export, or a link kept from an earlier run): say so in the document and report a gap.
    const merged = previous ? mergeDocument(previous, title, sections) : writeDocument(title, sections);
    const body = linkDiagrams(merged, req.diagramOfImage ?? new Map(), req.folder, req.diagramLinks ?? "both");
    const checked = await dropDanglingImages(body, (t) => req.files.exists(posix.normalize(join(req.folder, t))));
    for (const m of checked.missing) gaps.push({ view: viewOfImage(m, views), message: `image ${m} is not in the workspace; the document says so instead of linking it` });
    await req.files.writeText(docPath, GENERATED_MARKER + "\n" + checked.text);
  }
  const noImages = !req.plan && pending.length === 0 && gaps.some((g) => g.message.includes("image not exported"));
  return { document: docPath, planOnly: req.plan, views, viewCount: views.filter((v) => v.partOf === undefined).length, gaps, missing, ...(notes.length ? { notes } : {}), ...(noImages ? { notice: "Some diagram images could not be drawn, so the document links none of them. Only the diagram view in VS Code draws images: generate through MCP in VS Code (sysml_dodaf_generate) to get them." } : {}) };
}

/** #686: every image link of a diagram view also (or only) links the live `.sysmld` it was drawn from, relative to the document. */
export function linkDiagrams(md: string, diagramOfImage: ReadonlyMap<string, string>, folder: string, mode: "sysmld" | "svg" | "both"): string {
  if (mode === "svg" || diagramOfImage.size === 0) return md;
  return md.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (all, alt: string, raw: string) => {
    let target = raw;
    try { target = decodeURIComponent(raw); } catch { /* keep raw */ }
    const d = diagramOfImage.get(target);
    if (!d) return all;
    const live = `![${alt}](${encodeLink(posix.relative(folder, d))})`;
    return mode === "sysmld" ? live : `${live}\n\n[static image](${raw})`;
  });
}
