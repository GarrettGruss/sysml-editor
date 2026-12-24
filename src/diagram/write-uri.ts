import * as vscode from "vscode";
import { createFileExclusive, writeFileAtomic } from "./write-file.js";

/** Writes diagram content: atomically for `file:` URIs, through the workspace file system otherwise. */
export async function writeDiagramFile(uri: vscode.Uri, bytes: Uint8Array): Promise<void> {
  if (uri.scheme === "file") await writeFileAtomic(uri.fsPath, bytes);
  else await vscode.workspace.fs.writeFile(uri, bytes);
}

/** Creates a diagram file that must not exist yet; an existing file is never replaced. */
export async function createDiagramFile(uri: vscode.Uri, bytes: Uint8Array): Promise<void> {
  if (uri.scheme === "file") await createFileExclusive(uri.fsPath, bytes);
  else await vscode.workspace.fs.writeFile(uri, bytes);
}

/** Writes the diagram file of a model edit: a file that is gone is not created again (#1040). False when nothing was written. */
export async function writeExistingDiagramFile(uri: vscode.Uri, bytes: Uint8Array): Promise<boolean> {
  if (uri.scheme === "file") return writeFileAtomic(uri.fsPath, bytes, { mustExist: true });
  if (!(await vscode.workspace.fs.stat(uri).then(() => true, () => false))) return false;
  await vscode.workspace.fs.writeFile(uri, bytes);
  return true;
}
