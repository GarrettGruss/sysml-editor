/**
 * Saves the files a text rename (F2) changed, like every other model edit (#746).
 * A file that had unsaved edits before the rename keeps them: it is left dirty for the user to save.
 * Vscode-free: the caller passes the editor facts in.
 */
export interface RenameSaveHost {
  /** Whether the document of `uri` is open with unsaved edits right now. */
  isDirty(uri: string): boolean;
  /** Saves the document of `uri` (opening it if it is closed). */
  save(uri: string): Promise<void>;
}

/** The URIs a WorkspaceEdit touches, in the shape of the LSP `changes` and `documentChanges` fields. */
export function editedUris(edit: { changes?: Record<string, unknown>; documentChanges?: { textDocument?: { uri: string } }[] } | null | undefined): string[] {
  if (!edit) return [];
  const out = new Set<string>(Object.keys(edit.changes ?? {}));
  for (const d of edit.documentChanges ?? []) if (d.textDocument?.uri) out.add(d.textDocument.uri);
  return [...out];
}

/** The files of a rename that are clean before it is applied (the ones that may be saved afterwards). */
export function cleanBefore(uris: string[], host: Pick<RenameSaveHost, "isDirty">): string[] {
  return uris.filter((u) => !host.isDirty(u));
}

/** Saves `uris` once the rename has been applied. Returns the files saved. */
export async function saveRenamed(uris: string[], host: RenameSaveHost): Promise<string[]> {
  const saved: string[] = [];
  for (const u of uris) {
    if (!host.isDirty(u)) continue; // not changed (or already saved)
    await host.save(u);
    saved.push(u);
  }
  return saved;
}
