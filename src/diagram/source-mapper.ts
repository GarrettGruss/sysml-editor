import * as vscode from "vscode";
import { uriKey } from "../uri-key.js";
import { makeSourceMapper, type NamedRoot, type SourceMapper } from "./resolve.js";

let known: () => readonly { root: string; name: string }[] = () => [];

/** Where the projects and their dependencies are (name of the manifest and root folder), as the server lists them. Set once at activation. */
export function setNamedProjects(list: () => readonly { root: string; name: string }[]): void {
  known = list;
}

/**
 * The mapper for a diagram (or another file) `uri`: paths inside its own workspace folder are relative; a file of another project is
 * `<manifest name>/<path in it>`, as the server writes it. A folder without a manifest goes by its folder name.
 */
export function workspaceSourceMapper(uri: vscode.Uri | string, diagramUri?: string): SourceMapper {
  const at = typeof uri === "string" ? vscode.Uri.parse(uri) : uri;
  const own = vscode.workspace.getWorkspaceFolder(at);
  const projects: NamedRoot[] = known().map((p) => ({ uri: uriKey(vscode.Uri.file(p.root)), name: p.name }));
  for (const f of vscode.workspace.workspaceFolders ?? []) {
    const root = uriKey(f.uri);
    if (f !== own && !projects.some((p) => p.uri.replace(/\/+$/, "") === root)) projects.push({ uri: root, name: f.name });
  }
  return makeSourceMapper(own?.uri.toString(), diagramUri, projects, uriKey(at));
}
