/** Initialization options and helpers of the `sysml.toml` project support (D161, D163). Pure, no `vscode` import. */
import * as path from "node:path";

export interface ProjectSettings {
  exclude: string[];
  libraryPaths: string[];
  ignoreManifest: boolean;
  /** Ask the server for one model per project (D250); see `severalProjects`. */
  projects?: boolean;
  /** `sysml.inlayHints.*`: which hint kinds the server computes (all on when absent). */
  inlayHints?: { inheritedTypes: boolean; implicitSpecializations: boolean; defaultMultiplicities: boolean; resolvedReferences: boolean };
}

/** Bundled projects the extension ships: name (as in the core's built-in table, D170) to folder, relative to the extension. */
export const BUNDLED_FOLDERS: Readonly<Record<string, string>> = { dodaf: "resources/dodaf", "nasa-se": "resources/nasa-se" };

/** The folders the bundled projects' text is loaded from: `dist/resources` in a built extension, `resources` in a development host. */
export function bundledLibraries(extensionPath: string, exists: (p: string) => boolean): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, rel] of Object.entries(BUNDLED_FOLDERS)) {
    const built = path.join(extensionPath, "dist", rel);
    const dev = path.join(extensionPath, rel);
    const dir = exists(built) ? built : exists(dev) ? dev : undefined;
    if (dir) out[name] = dir;
  }
  return out;
}

/** Library folders (`sysml.libraryPaths`): absolute as written, relative ones against the first workspace folder. */
export function resolveLibraryPaths(entries: readonly string[], firstRoot: string | undefined): string[] {
  const out: string[] = [];
  for (const raw of entries) {
    const e = raw.trim();
    if (!e) continue;
    out.push(path.isAbsolute(e) ? e : firstRoot ? path.join(firstRoot, e) : e);
  }
  return out;
}

export function initializationOptions(s: ProjectSettings, base: { reverseRequests: boolean; trusted: boolean }, extensionPath: string, firstRoot: string | undefined, exists: (p: string) => boolean): Record<string, unknown> {
  return {
    ...base,
    ...(s.inlayHints ? { inlayHints: s.inlayHints } : {}),
    exclude: s.exclude,
    libraryPaths: resolveLibraryPaths(s.libraryPaths, firstRoot),
    bundledLibraries: bundledLibraries(extensionPath, exists),
    ...(s.ignoreManifest ? { noProject: true } : {}),
    ...(s.projects ? { projects: true } : {}),
  };
}

/**
 * Whether the extension asks the server for one model per project (add-project-servers, D250): when the setting
 * `sysml.project.separateModels` is on (the default) and at least two projects are open (workspace folders with a `sysml.toml`, or nested ones below a folder without). With one project,
 * or none, nothing changes. The setting replaces the environment variable `SYSML_PROJECTS` of the development builds.
 */
export function severalProjects(enabled: boolean, folders: readonly string[], hasManifest: (folder: string) => boolean, subfolders: (folder: string) => string[] = () => []): boolean {
  if (!enabled) return false;
  let found = 0;
  // A folder with a manifest is a project root; below one without, nested projects count down to three levels (D243).
  const walk = (dir: string, depth: number): void => {
    if (found >= 2) return;
    if (hasManifest(dir)) {
      found++;
      return;
    }
    if (depth < 3) for (const d of subfolders(dir)) walk(d, depth + 1);
  };
  for (const f of folders) walk(f, 0);
  return found >= 2;
}

/**
 * Tells the user when the window should be reloaded because it went from one project to several or back (the readers are built once).
 * `check` is called on every change of a folder, a manifest or the setting; `ask` runs once for a change, not again while it lasts, and not
 * when the window is back at what it started with.
 */
export function layoutNotice(started: boolean, several: () => boolean, ask: () => void): () => void {
  let known = started;
  return () => {
    const now = several();
    if (now === known) return;
    known = now;
    if (now !== started) ask();
  };
}

/** Whether a settings change needs the server restarted (these are read once, at initialization). */
export function affectsServerOptions(affects: (key: string) => boolean): boolean {
  return ["sysml.exclude", "sysml.libraryPaths", "sysml.project.ignoreManifest", "sysml.inlayHints"].some(affects);
}

/** Folders the dependencies of the open projects live in, as `sysml/projects` reports them. */
export interface ProjectsReply {
  projects: { root: string; name?: string | null; dependencies: { name: string; version: string; source: string; root?: string | null }[] }[];
  /** With several projects: the models that count as projects (the shared model of folders without a manifest included). */
  models?: { name: string | null; root: string | null; shared?: boolean }[];
}

const sameFolder = (a: string, b: string): boolean => {
  const n = (x: string) => path.resolve(x).replace(/[\\/]+$/, "");
  return process.platform === "win32" || process.platform === "darwin" ? n(a).toLowerCase() === n(b).toLowerCase() : n(a) === n(b);
};

/**
 * The folders read-only like library content: the dependencies of the projects, except those that are projects of the workspace
 * themselves when the server divides it (an open dependency is edited through its own project, D246).
 */
export function dependencyFolders(r: ProjectsReply | undefined): string[] {
  const open = r?.models ? [...(r.projects ?? []).map((p) => p.root), ...r.models.flatMap((m) => (m.root ? [m.root] : []))] : [];
  const out = new Set<string>();
  for (const p of r?.projects ?? []) for (const d of p.dependencies) if (d.root && !open.some((o) => sameFolder(o, d.root!))) out.add(d.root);
  return [...out];
}

/** The projects and every dependency with a folder, by manifest name: what a file of another project is named by (`sources` of a diagram). */
export function namedProjects(r: ProjectsReply | undefined): { root: string; name: string }[] {
  const out: { root: string; name: string }[] = [];
  const add = (root: string | null | undefined, name: string | null | undefined): void => {
    if (root && !out.some((o) => sameFolder(o.root, root))) out.push({ root, name: name || path.basename(root) });
  };
  for (const p of r?.projects ?? []) add(p.root, p.name);
  for (const p of r?.projects ?? []) for (const d of p.dependencies) add(d.root, d.name);
  return out;
}

/** Arguments of `sysml init` for the "Initialise SysML Project" command (D159, D161). */
export function initArgs(dir: string, name: string, fromFolder: boolean): string[] {
  return ["init", dir, ...(name ? ["--name", name] : []), ...(fromFolder ? ["--from-folder"] : []), "--format", "json"];
}

/** Why `sysml init --format json` failed: the `error` of its answer, which a JSON run prints there and not on stderr; else what the process said. */
export function initFailure(stdout: string, stderr: string, message: string): string {
  try {
    const error = (JSON.parse(stdout) as { error?: unknown } | null)?.error;
    if (typeof error === "string" && error.trim()) return error.trim();
  } catch {
    // Not the answer (the binary is missing or crashed): the other texts say why.
  }
  return stderr.trim() || message.trim();
}

/** What the extensions added to the project, from the JSON answer of `sysml init` (D275): one line for each step that changed something. */
export function initExtensionLines(stdout: string): string[] {
  const words: Record<string, string> = { create: "wrote", replace: "replaced", update: "added", differs: "kept" };
  try {
    const exts = (JSON.parse(stdout) as { data?: { extensions?: { name: string; steps: { kind: string; target: string; action: string }[] }[] } } | null)?.data?.extensions ?? [];
    return exts.flatMap((e) =>
      e.steps.flatMap((s) => {
        if (s.kind === "note") return [`${e.name}: ${s.target}`];
        const word = words[s.action];
        if (!word) return [];
        const target = s.kind === "table" ? `[${s.target}] ${s.action === "update" ? "to" : "in"} sysml.toml` : s.target;
        return [`${e.name}: ${word} ${target}${s.action === "differs" ? " (it differs from what init writes)" : ""}`];
      }),
    );
  } catch {
    return [];
  }
}

/**
 * Whether a document the server reports is a manifest dependency (bundled `sysml-dependency:` text, or a model file outside
 * every workspace folder such as the shipped `dodaf` folder or a path dependency). The extension's index keeps these, read-only,
 * so name lookup and DoDAF tags resolve; the workspace filters (`sysml.exclude`, hidden folders) do not apply to them.
 */
export function isDependencyUri(uri: string, inWorkspace: boolean): boolean {
  if (uri.startsWith("sysml-dependency:")) return true;
  return uri.startsWith("file:") && !inWorkspace && /\.(sysml|kerml)$/i.test(uri);
}

/** A valid `[project].name` (`[a-z0-9][a-z0-9._-]*`) from a folder name: lower case, other characters become `-` (#702). */
export function defaultProjectName(folder: string): string {
  const n = folder.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[^a-z0-9]+/, "").replace(/-+$/, "");
  return n || "project";
}
