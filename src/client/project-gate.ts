/**
 * Which project a tool call that runs in the extension acts on (add-project-servers, D244). The tools the server answers resolve
 * the project there; these run here (diagram writes, DoDAF generation, the editor context and the UI driver), so the same rules and
 * the same refusal apply. Pure: no `vscode` import.
 */
import * as path from "node:path";
import type { ProjectModelInfo } from "./model-readers.js";

export interface GateEnv {
  /** The projects of a divided workspace (empty with one: nothing is gated). */
  projects: readonly ProjectModelInfo[];
  /** The root of the project the file at a workspace-relative tool path belongs to. */
  projectOfPath(toolPath: string): string | undefined;
}

export type Gate = { ok: true; input: object; project?: ProjectModelInfo } | { ok: false; text: string; structured: Record<string, unknown> };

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

const pathsOf = (input: Record<string, unknown>): string[] => {
  const out: string[] = [];
  for (const k of ["path", "diagram"]) if (typeof input[k] === "string" && input[k]) out.push(input[k] as string);
  if (Array.isArray(input.paths)) out.push(...input.paths.filter((x): x is string => typeof x === "string" && x !== ""));
  return out;
};

/**
 * With several projects, a tool that acts on the model needs to know which one: the `project` argument, else the files it names
 * (all must agree). Otherwise it is refused as `project-ambiguous`. A call that names its project gets the project root as `project`.
 */
export function gateProject(input: object, env: GateEnv): Gate {
  const projects = env.projects;
  if (projects.length < 2) return { ok: true, input };
  const args = input as Record<string, unknown>;
  const fileRoots = [...new Set(pathsOf(args).flatMap((p) => { const r = env.projectOfPath(p); return r === undefined ? [] : [norm(r)]; }))];
  if (fileRoots.length > 1) return ambiguous("The call names files of several projects.", projects);
  const given = typeof args.project === "string" && args.project !== "" ? args.project : undefined;
  let chosen: ProjectModelInfo | undefined;
  if (given !== undefined) {
    chosen = projectNamed(given, projects);
    if (!chosen) return ambiguous(`"${given}" does not name exactly one open project.`, projects);
    if (fileRoots[0] !== undefined && chosen.root !== null && norm(chosen.root) !== fileRoots[0]) return ambiguous("`project` and the file it is given with belong to different projects.", projects);
  } else if (fileRoots[0] !== undefined) {
    chosen = projects.find((p) => p.root !== null && norm(p.root) === fileRoots[0]);
  }
  if (!chosen) return ambiguous("The call does not say which project it is about.", projects);
  return { ok: true, project: chosen, input: chosen.root !== null && given === undefined ? { ...args, project: chosen.root } : input };
}

/** Names the project a result is about: a `project` field in a JSON answer, else a closing line. */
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
