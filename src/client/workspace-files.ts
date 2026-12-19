/**
 * Thin VS Code adapter over the workspace's `.sysml` files: the one predicate that says which files belong to the model
 * (`sysml.exclude`, `search.exclude`) and the events for folders created or deleted. The model itself is the language
 * server's (`ServerIndex`); this class holds no model.
 */
import * as vscode from "vscode";
import { makeIndexFilter } from "../util/exclude.js";
import { uriKey } from "../uri-key.js";
import type { FolderChange } from "../shared/folder-change.js";

export function isSysmlUri(uri: vscode.Uri): boolean {
  return uri.scheme === "file" && uri.path.toLowerCase().endsWith(".sysml");
}

export class WorkspaceFiles implements vscode.Disposable {
  private readonly subs: vscode.Disposable[] = [];
  private readonly folderEmitter = new vscode.EventEmitter<FolderChange>();
  /** A folder (or other non-`.sysml` path) was created or deleted; carries the key of its parent folder. */
  readonly onDidChangeFolders = this.folderEmitter.event;
  private filterKey = "";
  private filter: (rel: string) => boolean = () => false;

  constructor() {
    const all = vscode.workspace.createFileSystemWatcher("**/*", false, true, false);
    this.subs.push(all, this.folderEmitter, all.onDidCreate((u) => this.pathChanged(u, false)), all.onDidDelete((u) => this.pathChanged(u, true)));
  }

  private pathChanged(uri: vscode.Uri, deleted: boolean): void {
    if (isSysmlUri(uri) || uri.scheme !== "file") return;
    const key = uriKey(uri);
    this.folderEmitter.fire({ parent: key.slice(0, key.lastIndexOf("/")), path: key, deleted, uri });
  }

  private currentFilter(): (rel: string) => boolean {
    const sysml = vscode.workspace.getConfiguration("sysml").get<string[]>("exclude", ["**/node_modules/**"]);
    const search = vscode.workspace.getConfiguration("search").get<Record<string, unknown>>("exclude");
    const key = JSON.stringify([sysml, search]);
    if (key !== this.filterKey) {
      this.filterKey = key;
      this.filter = makeIndexFilter(sysml, search);
    }
    return this.filter;
  }

  /** The one predicate for scan results, watcher events and opened documents. */
  indexable(uri: vscode.Uri): boolean {
    return isSysmlUri(uri) && !this.currentFilter()(vscode.workspace.asRelativePath(uri, false));
  }

  dispose(): void {
    for (const s of this.subs) s.dispose();
  }
}
