/**
 * Which project a tool call that runs in the extension acts on (add-project-servers, D244). The tools the server answers resolve
 * the project there; these run here (diagram writes, DoDAF generation, the editor context and the UI driver), so the same rules and
 * the same refusal apply. Pure: no `vscode` import.
 */
import * as path from "node:path";
import { fsPathToToolPath, toolPathToFsPath, type FolderInfo } from "../agent-paths.js";
import type { ProjectModelInfo } from "./model-readers.js";

export interface GateEnv {
  /** The projects of a divided workspace (empty with one: nothing is gated). */
  projects: readonly ProjectModelInfo[];
  folders: readonly FolderInfo[];
  exists(fsPath: string): boolean;
  /** The root of the project the file at a file system path belongs to. */
  projectOfFile(fsPath: string): string | undefined;
  /** The roots of the projects that have an element of this qualified name as their own. */
  projectsOfElement(qualifiedName: string): readonly string[];
}

export type Gate =
  | { ok: true; input: object; project?: ProjectModelInfo; /** The input as the server reads it: paths relative to the project's root. */ forServer?: object }
  | { ok: false; text: string; structured: Record<string, unknown> };

const norm = (p: string): string => path.resolve(p).replace(/[\\/]+$/, "");

export const labelOf = (p: ProjectModelInfo): string => `${p.name ?? "?"} (${p.root ?? "?"})`;

/** The refusal of a call that could mean several projects, as the server words it. */
export function ambiguous(why: string, projects: readonly ProjectModelInfo[]): Gate & { ok: false } {
  return {
    ok: false,
    text: `project-ambiguous: ${why} Pass \`project\`: the root, or the name when only one has it. Open: ${projects.map(labelOf).join(", ")}.`,
    structured: { code: "project-ambiguous", projects: projects.map((p) => ({ name: p.name, root: p.root })) },
  };
}

/** The project a `project` argument names: a root, a folder inside one, or a name only one project has. */
export function projectNamed(arg: string, projects: readonly ProjectModelInfo[]): ProjectModelInfo | undefined {
  const a = norm(arg);
  const byRoot = projects.find((p) => p.root !== null && (norm(p.root) === a || a.startsWith(norm(p.root) + path.sep)));
  if (byRoot) return byRoot;
  const named = projects.filter((p) => p.name === arg);
  return named.length === 1 ? named[0] : undefined;
}

/** A file a call names: where it is, or that it could be a file of several projects, or (a new file) that nothing says where it goes. */
type Named = { fs: string; root: string | undefined } | "several" | "nowhere";

/**
 * The file of a path argument. Tools that run here show paths below the workspace folder (`lib/d.sysmld`), the server's show paths
 * below the project's root (`d.sysmld` in `lib`), so both are understood: in the `project` given first, else where one such file exists.
 */
function fileOf(p: string, env: GateEnv, chosen: ProjectModelInfo | undefined): Named {
  const at = (root: string): string | undefined => toolPathToFsPath([{ name: "", fsPath: root }], p);
  const make = (fs: string): Named => ({ fs, root: env.projectOfFile(fs) });
  const ofProject = (n: Named): boolean => typeof n === "object" && n.root !== undefined && chosen?.root != null && norm(n.root) === norm(chosen.root);
  const here = toolPathToFsPath(env.folders, p);
  const ws = here === undefined ? undefined : (make(here) as { fs: string; root: string | undefined });
  // A path that leads into a project below the first folder, or starts with the name of another folder, says which project it is in.
  const says = ws?.root !== undefined && env.folders[0] !== undefined && norm(ws.root) !== norm(env.folders[0].fsPath);
  if (chosen) {
    const own = chosen.root === null ? undefined : at(chosen.root);
    if (own !== undefined && env.exists(own)) return make(own);
    if (ws && (says || ofProject(ws))) return ws;
    return own === undefined ? "nowhere" : { fs: own, root: chosen.root ?? undefined };
  }
  const all = [here, ...env.projects.flatMap((x) => (x.root === null ? [] : [at(x.root)]))].filter((f): f is string => f !== undefined && env.exists(f));
  const found = [...new Set(all.map(norm))];
  if (found.length > 1) return "several";
  if (found.length === 1) return make(found[0]!);
  return ws && says ? ws : "nowhere";
}

/**
 * With several projects, a tool that acts on the model needs to know which one: the `project` argument, else the files it names
 * (all must agree), else the elements it names when one project has them. Otherwise it is refused as `project-ambiguous`. A call that
 * names its project gets the project root as `project`, and its paths as workspace-relative ones.
 */
export function gateProject(input: object, env: GateEnv, name = ""): Gate {
  const projects = env.projects;
  if (projects.length < 2) return { ok: true, input };
  const args = input as Record<string, unknown>;
  const given = typeof args.project === "string" && args.project !== "" ? args.project : undefined;
  let chosen = given === undefined ? undefined : projectNamed(given, projects);
  if (given !== undefined && !chosen) return ambiguous(`"${given}" does not name exactly one open project.`, projects);
  const byRoot = (root: string | undefined): ProjectModelInfo | undefined => projects.find((p) => p.root !== null && root !== undefined && norm(p.root) === norm(root));
  const files = new Map<string, { fs: string; root: string | undefined }>();
  let several: string | undefined;
  const roots = new Set<string>();
  const take = (p: unknown): void => {
    if (typeof p !== "string" || p === "" || path.isAbsolute(p) || p.startsWith("file:")) return;
    const f = fileOf(p, env, chosen);
    if (f === "several") several ??= p;
    else if (f !== "nowhere") {
      files.set(p, f);
      if (f.root !== undefined) roots.add(norm(f.root));
    }
  };
  // The `paths` of a build are patterns of the project's own list, not files.
  const lists = name === "sysml_build_diagrams" ? [] : Array.isArray(args.paths) ? args.paths : [];
  for (const p of [args.path, args.diagram, args.file, ...lists]) take(p);
  if (roots.size > 1) return ambiguous("The call names files of several projects.", projects);
  const [root] = roots;
  if (chosen) {
    if (root !== undefined && chosen.root !== null && norm(chosen.root) !== root) return ambiguous("`project` and the file it is given with belong to different projects.", projects);
  } else if (root !== undefined) chosen = byRoot(root);
  else {
    const named = [args.root, ...(Array.isArray(args.elements) ? args.elements : [])].filter((x): x is string => typeof x === "string" && x !== "");
    const owners = named.map((q) => env.projectsOfElement(q)).filter((o) => o.length > 0);
    const common = (owners[0] ?? []).filter((r) => owners.every((o) => o.includes(r)));
    if (common.length === 1) chosen = byRoot(common[0]);
  }
  if (!chosen) return ambiguous(several !== undefined ? `Several projects have a file ${several}.` : "The call does not say which project it is about.", projects);
  if (several !== undefined || files.size === 0) for (const p of [args.path, args.diagram, args.file, ...lists]) take(p);
  const rewrite = (to: (fs: string) => string | undefined): object => {
    const one = (v: unknown): unknown => (typeof v === "string" && files.has(v) ? (to(files.get(v)!.fs) ?? v) : v);
    const out: Record<string, unknown> = { ...args, ...(chosen!.root !== null ? { project: chosen!.root } : {}) };
    for (const k of ["path", "diagram", "file"]) if (k in out) out[k] = one(out[k]);
    if (lists.length) out.paths = lists.map(one);
    return out;
  };
  const base = chosen.root;
  return {
    ok: true,
    project: chosen,
    input: rewrite((fs) => fsPathToToolPath(env.folders, fs)),
    forServer: rewrite((fs) => (base === null ? undefined : fsPathToToolPath([{ name: "", fsPath: base }], fs))),
  };
}

/** Names the project a result is about (for the editor context: of the active editor; other selections carry their own): a `project` field in a JSON answer, else a closing line. */
export function tagResult<T extends { text: string; structured?: Record<string, unknown> }>(r: T, project: ProjectModelInfo | undefined): T {
  if (!project) return r;
  const tag = { name: project.name, root: project.root };
  try {
    const v = JSON.parse(r.text) as unknown;
    if (v && typeof v === "object" && !Array.isArray(v)) return { ...r, text: JSON.stringify({ ...(v as object), project: tag }, null, 2), structured: { ...(r.structured ?? {}), project: tag } };
  } catch {
    /* plain text */
  }
  return { ...r, text: `${r.text}\nProject: ${labelOf(project)}`, structured: { ...(r.structured ?? {}), project: tag } };
}
