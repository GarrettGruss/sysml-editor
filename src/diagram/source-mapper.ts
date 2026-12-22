import * as vscode from "vscode";
import { makeSourceMapper, type SourceMapper } from "./resolve.js";

/** The mapper for a diagram or file: paths inside its own workspace folder are relative; a file of another folder is `<folder name>/<path>`. */
export function workspaceSourceMapper(uri: vscode.Uri, diagramUri?: string): SourceMapper {
  const own = vscode.workspace.getWorkspaceFolder(uri);
  const others = (vscode.workspace.workspaceFolders ?? []).filter((f) => f.uri.toString() !== own?.uri.toString()).map((f) => ({ uri: f.uri.toString(), name: f.name }));
  return makeSourceMapper(own?.uri.toString(), diagramUri, others);
}
