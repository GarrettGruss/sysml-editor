/**
 * Tree filter toggles and the Libraries category (D118). Pure: the settings are read in tree-provider.ts.
 * Standard libraries are the `sysml-library:` documents; a user library is a folder listed in
 * `sysml.libraries.folders` (a workspace folder name, or a path inside one) and is read-only.
 */
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { ModelNode } from "./tree-model.js";

export interface TreeFilters {
  /** Show import and expose statements (memberships) as tree items. */
  memberships: boolean;
  /** List the standard library under the Libraries category. */
  standardLibraries: boolean;
  /** List user library folders under the Libraries category (and hide them from the folder tree). */
  userLibraries: boolean;
  /** Show root namespaces (anonymous top-level namespaces) in a file. */
  rootNamespaces: boolean;
}

export const DEFAULT_TREE_FILTERS: TreeFilters = { memberships: false, standardLibraries: false, userLibraries: true, rootNamespaces: true };

/** Setting keys below the `sysml.` section. */
export const TREE_FILTER_KEYS = ["tree.showMemberships", "tree.showStandardLibraries", "tree.showUserLibraries", "tree.showRootNamespaces", "libraries.folders"] as const;

export function readTreeFilters(get: <T>(key: string, fallback: T) => T): TreeFilters {
  const d = DEFAULT_TREE_FILTERS;
  return {
    memberships: get<boolean>("tree.showMemberships", d.memberships) === true,
    standardLibraries: get<boolean>("tree.showStandardLibraries", d.standardLibraries) === true,
    userLibraries: get<boolean>("tree.showUserLibraries", d.userLibraries) === true,
    rootNamespaces: get<boolean>("tree.showRootNamespaces", d.rootNamespaces) === true,
  };
}

/** Encodes like VS Code's `Uri.toString()`: `encodeURIComponent` also escapes `!`, `\'`, `(`, `)` and `*`, which it leaves alone. */
const encSegment = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const enc = (path: string) => path.split("/").map(encSegment).join("/");

/**
 * The folder URIs the `sysml.libraries.folders` entries stand for. An entry is the name of a workspace folder or a path
 * (`/` separated) below one, written `<workspace folder name>/<sub path>` or just `<sub path>` of the first folder.
 */
export function libraryFolderUris(entries: readonly string[], roots: readonly { name: string; uri: string }[]): string[] {
  const out = new Set<string>();
  for (const raw of entries) {
    const e = raw.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    if (!e) continue;
    const whole = roots.find((r) => r.name === e);
    if (whole) { out.add(whole.uri); continue; }
    const head = roots.find((r) => e.startsWith(r.name + "/"));
    if (head) out.add(head.uri + "/" + enc(e.slice(head.name.length + 1)));
    else if (roots[0]) out.add(roots[0].uri + "/" + enc(e));
  }
  return [...out];
}

/** The `sysml.libraries.folders` entry for a folder URI: the workspace folder name, or `<name>/<sub path>`; undefined outside every workspace folder. */
export function libraryEntryFor(folderUri: string, roots: readonly { name: string; uri: string }[]): string | undefined {
  const root = roots.find((r) => folderUri === r.uri || folderUri.startsWith(r.uri + "/"));
  if (!root) return undefined;
  return folderUri === root.uri ? root.name : `${root.name}/${decodeURIComponent(folderUri.slice(root.uri.length + 1))}`;
}

/** True when `uri` is the library folder or a file below it. */
export function inLibraryFolder(uri: string, folders: readonly string[]): boolean {
  return folders.some((f) => uri === f || uri.startsWith(f + "/"));
}

export type LibraryKind = "standard" | "user";

export function libraryKind(uri: string, folders: readonly string[]): LibraryKind | undefined {
  if (isLibraryUri(uri)) return "standard";
  return inLibraryFolder(uri, folders) ? "user" : undefined;
}

/** The refusal for an edit in a user library, or undefined. Standard libraries are refused by the service already. */
export function libraryRefusal(uri: string, folders: readonly string[], name: string): string | undefined {
  if (libraryKind(uri, folders) !== "user") return undefined;
  return `${name} is in a library folder, which is read-only. Remove the folder from sysml.libraries.folders to edit it.`;
}

/** The files listed under each group of the Libraries category, sorted. */
export function librariesContent(uris: readonly string[], folders: readonly string[], filters: TreeFilters): { standard: string[]; user: string[] } {
  const standard: string[] = [];
  const user: string[] = [];
  for (const u of uris) {
    const k = libraryKind(u, folders);
    if (k === "standard" && filters.standardLibraries) standard.push(u);
    else if (k === "user" && filters.userLibraries) user.push(u);
  }
  return { standard: standard.sort(), user: user.sort() };
}

export const LIBRARIES_ID = "!libraries";
export const LIBRARIES_STANDARD_ID = "!libraries/standard";
export const LIBRARIES_USER_ID = "!libraries/user";

export function isLibrariesNode(n: ModelNode): boolean {
  return n.kind === "libraries";
}

/** The Libraries category and its groups: the category is shown only when a group has content. */
export function librariesRoot(content: { standard: readonly string[]; user: readonly string[] }): ModelNode | undefined {
  return content.standard.length || content.user.length ? { id: LIBRARIES_ID, uri: "", kind: "libraries" } : undefined;
}

export function librariesChildren(node: ModelNode, content: { standard: readonly string[]; user: readonly string[] }): ModelNode[] {
  if (node.id === LIBRARIES_ID) {
    const out: ModelNode[] = [];
    if (content.standard.length) out.push({ id: LIBRARIES_STANDARD_ID, uri: "", kind: "libraries" });
    if (content.user.length) out.push({ id: LIBRARIES_USER_ID, uri: "", kind: "libraries" });
    return out;
  }
  const list = node.id === LIBRARIES_STANDARD_ID ? content.standard : node.id === LIBRARIES_USER_ID ? content.user : [];
  return list.map((uri) => ({ id: uri, uri, kind: "file" as const }));
}

/** The group a library file is listed under. */
export function librariesParent(uri: string, folders: readonly string[]): ModelNode | undefined {
  const k = libraryKind(uri, folders);
  return k ? { id: k === "standard" ? LIBRARIES_STANDARD_ID : LIBRARIES_USER_ID, uri: "", kind: "libraries" } : undefined;
}

export function librariesLabel(node: ModelNode): string {
  return node.id === LIBRARIES_STANDARD_ID ? "Standard" : node.id === LIBRARIES_USER_ID ? "User" : "Libraries";
}

/** Folder, file and diagram nodes that lie in a library folder: they appear under Libraries, not in the folder tree. */
export function hideLibraryNodes(nodes: ModelNode[], folders: readonly string[]): ModelNode[] {
  if (!folders.length) return nodes;
  return nodes.filter((n) => !((n.kind === "folder" || n.kind === "file" || n.kind === "diagram") && inLibraryFolder(n.uri, folders)));
}
