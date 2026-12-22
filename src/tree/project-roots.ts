/**
 * The roots of the Model view when the workspace has several projects (D249): one node per project, named by its manifest
 * name or folder name, with the folder added when two names are equal. With one project the workspace folders stay the roots.
 * Pure: no `vscode` import.
 */
import type { ProjectModelInfo } from "../client/model-readers.js";

export interface TreeRoot {
  name: string;
  uri: string;
}

const base = (p: string): string => p.replace(/[\\/]+$/, "").split(/[\\/]/).pop() ?? p;
const parentBase = (p: string): string => base(p.replace(/[\\/]+$/, "").replace(/[\\/][^\\/]*$/, ""));

/** The project's display names: the manifest name or the folder name, the folder (and its parent) added where names are equal. */
export function projectNames(projects: readonly ProjectModelInfo[]): string[] {
  const names = projects.map((p) => p.name ?? (p.root ? base(p.root) : "Project"));
  return projects.map((p, i) => (names.filter((n) => n === names[i]).length > 1 && p.root ? `${names[i]} (${parentBase(p.root)}/${base(p.root)})` : names[i]!));
}

/**
 * Roots for the tree. `folders` are the workspace folders; `projects` those of the server (empty or one: the folders).
 * A workspace folder at or below no project root keeps its node when `holds` says it has a model or diagram file outside the projects.
 */
export function treeRoots(folders: readonly TreeRoot[], projects: readonly ProjectModelInfo[], rootKey: (root: string) => string, holds: (folder: string, projects: readonly string[]) => boolean = () => true): TreeRoot[] {
  if (projects.length < 2) return [...folders];
  const names = projectNames(projects);
  const roots: TreeRoot[] = [];
  projects.forEach((p, i) => {
    if (p.root) roots.push({ name: names[i]!, uri: rootKey(p.root).replace(/\/+$/, "") });
  });
  const keys = roots.map((r) => r.uri);
  for (const f of folders) if (!keys.some((r) => f.uri === r || f.uri.startsWith(r + "/")) && holds(f.uri, keys)) roots.push(f);
  return roots;
}
