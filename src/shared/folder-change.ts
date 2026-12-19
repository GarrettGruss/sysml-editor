/** A path created or deleted in the workspace: `parent` is the folder URI key above `path`. */
export interface FolderChange {
  parent: string;
  path: string;
  deleted: boolean;
  /** The URI the file system event carried (a `vscode.Uri`, opaque here), so it need not be rebuilt from `path`. */
  uri?: unknown;
}
