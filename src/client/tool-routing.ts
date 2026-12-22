/**
 * Agent tool routing: every model tool call goes to the Rust server's `sysml/tool` request; the UI and
 * live-session tools (`sysml_ui_*`, editor context, diagram images) stay in the extension, as does any tool the server answers with
 * "VS Code must be open" (it needs the diagram editor). A write tool's plan is applied through the editor's own apply path
 * (`ModelService.applyExternalPlan`). Free of `vscode`.
 */
import contract from "../../schemas/mcp-tools.schema.json";
import type { ToolResult } from "../agent-tools/index.js";
import { fsPathToToolPath, toolPathToFsPath } from "../agent-paths.js";
import { gateProject, projectNamed, tagResult, type Gate, type GateEnv } from "./project-gate.js";
import type { ProjectModelInfo } from "./model-readers.js";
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

export interface SyncReport {
  refused?: string;
  conflicts?: { uri: string; name: string }[];
  notComparable?: string[];
}

export interface ToolRouter {
  /** The `sysml/tool` request. */
  request(params: { name: string; arguments: unknown; trusted: boolean; diagrams?: { uri: string; text: string }[] }): Promise<ServerToolReply>;
  /**
   * Applies a plan the server made (the editor's apply path). With `place` (the workspace-relative path of a diagram open in an
   * editor) the element the plan inserts is placed there in the same edit: one undo step for text and node (`placed` says whether).
   */
  applyPlan(plan: ServerPlan, opts?: { place?: string; created?: string }): Promise<ApplyPlanResult & { placed?: boolean; stale?: boolean }>;
  /** The handlers that run in the extension host. */
  local(name: string, input: object): Promise<ToolResult>;
  trusted(): boolean;
  /**
   * Waits until the edits queued before are finished and the server holds the editors' current text: a model write is planned
   * only then, so two calls in a row (either channel) plan against the text and open diagrams the first one left.
   */
  settled?(): Promise<void>;
  /**
   * Brings open clean documents up to date with the disk before a tool reads or plans (#874). `refused` means the call is refused
   * and nothing is changed (VS Code did not reload a file). `conflicts` are open documents with unsaved edits that were also changed
   * on disk: a read carries a warning, an edit that touches one is refused (#892). `notComparable`: unsaved files that are not UTF-8
   * and cannot be compared with the disk.
   */
  syncDocuments?(): Promise<SyncReport | undefined>;
  /** Workspace-relative paths of the diagrams open in an editor (their state in memory is the extension's, not the server's). */
  openDiagrams?(): readonly string[];
  /** The diagrams open in editors with the content they hold now (unsaved layout included), sent with every model tool call. */
  openContents?(): { uri: string; text: string }[];
  /** `openContents` without the diagrams whose file was deleted: a tool that only reads says nothing of them. `saved`: also without those never saved. */
  openFiles?(saved?: boolean): Promise<{ uri: string; text: string }[]>;
  /** The projects of a divided workspace, its files and elements (D244); absent or without projects when there is one. */
  projects?(): GateEnv;
  /** The project the editor the user works in belongs to, to say which one a UI answer is about; only with several projects. */
  activeProject?(): ProjectModelInfo | undefined;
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
 * True when the call reads an open diagram: the server reads diagram files from disk, so a read of an open diagram runs here
 * (its state in memory). Model writes go to the server even with diagrams open: it plans against the content sent with the
 * request and returns `diagramUpdates` for the open diagrams, which the editor applies to their state in memory.
 */
export function needsOpenEditor(name: string, input: object, open: readonly string[]): boolean {
  return name === "sysml_read_diagram" && open.includes(String((input as { path?: unknown }).path ?? ""));
}

const fileKey = (uri: string): string => decodeURIComponent(uri).replace(/^file:\/\/\/([a-z]):/i, (_m, d: string) => `file:///${d.toLowerCase()}:`);

function names(list: readonly string[]): string {
  return `${list.join(", ")} ${list.length === 1 ? "has" : "have"}`;
}

/** The warning a read carries when unsaved editor text and the disk disagree. */
function conflictWarning(report: SyncReport | undefined): string | undefined {
  const parts: string[] = [];
  const c = report?.conflicts ?? [];
  if (c.length) parts.push(`${names(c.map((x) => x.name))} unsaved changes in the editor and also changed on disk. This answer reflects the editor's text. An edit that touches ${c.length === 1 ? "it" : "them"} is refused until it is resolved (save and choose Overwrite, or File > Revert File).`);
  const n = report?.notComparable ?? [];
  if (n.length) parts.push(`${names(n)} unsaved changes and ${n.length === 1 ? "is" : "are"} not UTF-8 text, so ${n.length === 1 ? "it" : "they"} could not be compared with the disk.`);
  return parts.length ? parts.join(" ") : undefined;
}

function withWarning(r: ToolResult, warning: string | undefined): ToolResult {
  if (!warning || r.isError) return r;
  return { ...r, text: `${r.text}\nWarning: ${warning}`, structured: { ...(r.structured ?? {}), warning } };
}

/** The files of an edit are known only from its plan: one with unsaved editor text that also changed on disk is not written. */
function conflictRefusal(name: string, plan: ServerPlan, conflicts: readonly { uri: string; name: string }[]): string | undefined {
  const touched = new Set([...(plan.edits ?? []), ...(plan.newFiles ?? [])].map((e) => fileKey(e.uri)));
  const hit = conflicts.filter((c) => touched.has(fileKey(c.uri)));
  if (!hit.length) return undefined;
  return `${name} was not applied: ${names(hit.map((c) => c.name))} unsaved changes in the editor and also changed on disk, so nothing was changed. Resolve it first: keep the editor's text (save it and choose Overwrite) or take the file's (File > Revert File, or close the editor and discard the changes), then repeat the call.`;
}

/**
 * Why a plan made for another client (`sysml mcp` or the CLI, over the server's socket) must not be applied: the open documents are
 * brought up to date with the disk first, and a conflicting file is not edited, as for the editor's own tool calls.
 */
export async function refusePlan(name: string, plan: ServerPlan, sync: NonNullable<ToolRouter["syncDocuments"]>): Promise<string | undefined> {
  try {
    const report = await sync();
    return report?.refused ?? conflictRefusal(name, plan, report?.conflicts ?? []);
  } catch (e) {
    return `${name} failed while checking the open files against the disk: ${e instanceof Error ? e.message : String(e)}`;
  }
}

export async function routeTool(name: string, input: object, r: ToolRouter): Promise<ToolResult> {
  let report: SyncReport | undefined;
  // Files written from outside are picked up before any model tool reads or plans; the UI tools act on the editor as it is.
  if (!name.startsWith("sysml_ui_") && r.syncDocuments) {
    try {
      report = await r.syncDocuments();
    } catch (e) {
      report = { refused: `${name} failed while checking the open files against the disk: ${e instanceof Error ? e.message : String(e)}` };
    }
    if (report?.refused) return { isError: true, text: report.refused };
  }
  const warning = conflictWarning(report);
  if (isLocalTool(name, input) || needsOpenEditor(name, input, r.openDiagrams?.() ?? [])) {
    return withWarning(await runHere(name, input, r), warning);
  }
  const at = serverInput(name, input, r);
  // A plan that went stale before it was applied (an edit or a diagram follow-up landed meanwhile) is made once more.
  for (let attempt = 0; ; attempt++) {
    const out = await planAndApply(name, at.server, r, attempt === 0, report?.conflicts ?? [], at.here);
    if (out !== "stale") return withWarning(out, warning);
  }
}

/** A tool that runs in the extension, also when the server hands it over (`sysml/uiTool`), in the project it means (D244). */
export async function runHere(name: string, input: object, r: Pick<ToolRouter, "local" | "projects" | "activeProject">): Promise<ToolResult> {
  const env = r.projects?.();
  // UI tools and the editor context act on the editor as it is: they name its project. The others need to know it.
  if (name.startsWith("sysml_ui_") || name === "sysml_get_editor_context") {
    const res = await r.local(name, input);
    return env && env.projects.length > 1 && !res.isError ? tagResult(res, r.activeProject?.()) : res;
  }
  const gate: Gate = env ? gateProject(input, env, name) : { ok: true, input };
  if (!gate.ok) return { isError: true, text: gate.text, structured: gate.structured };
  const res = await r.local(name, gate.input);
  return res.isError ? res : tagResult(res, gate.project);
}

/**
 * With several projects the server reads paths below the root of the project, and tools that run here show them below the workspace
 * folder: a call that names a file is sent with that file's project and its path there. A call the files do not settle goes as it is.
 */
function serverInput(name: string, input: object, r: ToolRouter): { server: object; here: object } {
  const env = r.projects?.();
  const names = ["path", "paths", "file", "diagram"].some((k) => k in input);
  if (!env || env.projects.length < 2 || !names || name.startsWith("sysml_physical_")) return { server: input, here: input };
  const gate = gateProject(input, env, name);
  return gate.ok ? { server: gate.forServer ?? gate.input, here: gate.input } : { server: input, here: input };
}

async function planAndApply(name: string, input: object, r: ToolRouter, retry: boolean, conflicts: readonly { uri: string; name: string }[], here: object = input): Promise<ToolResult | "stale"> {
  let reply: ServerToolReply;
  try {
    await r.settled?.();
    // An edit follows into every open diagram, also one whose file is gone.
    const diagrams = (tools[name]?.readOnly === true ? await r.openFiles?.() : undefined) ?? r.openContents?.() ?? [];
    reply = await r.request({ name, arguments: input, trusted: r.trusted(), ...(diagrams.length ? { diagrams } : {}) });
  } catch (e) {
    return { isError: true, text: `${name} failed: the SysML server did not answer (${e instanceof Error ? e.message : String(e)}).` };
  }
  // Tools the core leaves to the open editor (diagram state in memory) run here.
  if (reply.isError && reply.needsEditor === true) return runHere(name, here, r);
  if (reply.isError) return { isError: true, text: reply.text };
  let text = reply.text;
  let structured: Record<string, unknown> | undefined = reply.structured ?? undefined;
  // The server reads diagram files, so it cannot tell which are open: mark them from the editors' state (#766).
  if (name === "sysml_list_diagrams") {
    const open = r.openDiagrams?.() ?? [];
    const env = r.projects?.();
    const one = env && env.projects.length > 1 && !(structured && "projects" in structured) ? projectNamed((input as { project?: string }).project ?? "", env.projects)?.root : null;
    // An entry of a project's own list has its path below the project's root.
    const isOpen = (path: string, root?: string | null): boolean => {
      if (root == null || !env) return open.includes(path);
      const fs = toolPathToFsPath([{ name: "", fsPath: root }], path);
      const tool = fs === undefined ? undefined : fsPathToToolPath(env.folders, fs);
      return tool !== undefined && open.includes(tool);
    };
    const mark = (v: unknown, root?: string | null): unknown => {
      // With several projects: a list for each.
      const per = (v as { projects?: { project?: { root?: string | null }; result?: unknown }[] } | undefined)?.projects;
      if (Array.isArray(per)) return { ...(v as object), projects: per.map((p) => ({ ...p, result: mark(p.result, p.project?.root) })) };
      const list = (v as { diagrams?: { path?: string; open?: boolean }[] } | undefined)?.diagrams;
      if (!Array.isArray(list)) return v;
      return { ...(v as object), diagrams: list.map((d) => (typeof d.path === "string" && isOpen(d.path, root) ? { ...d, open: true } : d)) };
    };
    try {
      text = JSON.stringify(mark(JSON.parse(text), one), null, 2);
    } catch {
      /* not JSON */
    }
    if (structured) structured = mark(structured, one) as Record<string, unknown>;
  }
  // A new element or line named for a `diagram` is placed there afterwards (the server plans no placement). On a diagram open in
  // an editor it is placed by the editor's placement path in the same edit as the text (one undo step); on a closed one by the
  // server's `sysml_add_to_diagram`, as a direct call of that tool would be.
  const target = (here as { diagram?: unknown }).diagram;
  const place = (name === "sysml_create_element" || name === "sysml_create_relationship") && typeof target === "string" && target ? target : undefined;
  const openTarget = place !== undefined && (r.openDiagrams?.() ?? []).includes(place);
  const createdQn = (structured?.created as { qualifiedName?: unknown } | undefined)?.qualifiedName;
  let placed = false;
  if (reply.tsPlan) {
    const refused = conflictRefusal(name, reply.tsPlan, conflicts);
    if (refused) return { isError: true, text: refused };
    const applied = openTarget ? await r.applyPlan(reply.tsPlan, { place: place!, ...(typeof createdQn === "string" ? { created: createdQn } : {}) }) : await r.applyPlan(reply.tsPlan);
    if (!applied.ok && applied.stale && retry) return "stale";
    if (!applied.ok) return { isError: true, text: `The edit was not applied: ${applied.reason}` };
    placed = applied.placed === true;
    if (applied.unsaved?.length) {
      const files = applied.unsaved.map((u) => decodeURIComponent(u.split("/").pop() ?? u)).join(", ");
      const note = `Applied, but not saved: ${applied.unsaved.join(", ")}. The edit is in the editor of ${files} as an unsaved change; the save did not complete (VS Code refused it, usually because the file also changed on disk, or it is read-only). Save the file from the editor or revert it, then check it with sysml check.`;
      text += `\n${note}`;
      structured = { ...(structured ?? {}), filesNotSaved: applied.unsaved, note };
    }
  }
  if (place !== undefined) {
    if (!openTarget && typeof createdQn === "string") placed = await placeOnClosed(input as { diagram: string; project?: string }, createdQn, r);
    const diagram = { path: place, placed, ...(placed || typeof createdQn === "string" ? {} : { note: "The new relationship has no name, so it was not placed on the closed diagram; open the diagram and repeat, or add a name." }) };
    structured = { ...(structured ?? {}), diagram };
    try {
      text = JSON.stringify({ ...(JSON.parse(text) as object), diagram }, null, 2);
    } catch {
      /* not JSON: the structured result carries it */
    }
  }
  return { text, ...(structured ? { structured } : {}) };
}

/** Places `qn` on the closed diagram a call named through the server's `sysml_add_to_diagram` and applies its plan; true when it was placed. */
async function placeOnClosed(at: { diagram: string; project?: string }, qn: string, r: ToolRouter): Promise<boolean> {
  try {
    await r.settled?.();
    const p = await r.request({ name: "sysml_add_to_diagram", arguments: { path: at.diagram, elements: [qn], ...(at.project !== undefined ? { project: at.project } : {}) }, trusted: r.trusted() });
    if (p.isError || !p.tsPlan) return false;
    return (await r.applyPlan(p.tsPlan)).ok;
  } catch {
    return false;
  }
}
