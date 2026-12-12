/**
 * Whether text read for a model file may enter the model. Unsaved editor text always may (it outlives its file); anything
 * else (a disk read, a clean editor that VS Code keeps open after its file was deleted) only while the file is still on
 * disk. A read that finishes after its folder was deleted must not bring the file back: no later event would remove it.
 */
export function mayIndex(file: { scheme: string; dirtyOpen: boolean; exists: () => boolean }): boolean {
  if (file.dirtyOpen || file.scheme !== "file") return true;
  return file.exists();
}

/** The read entries whose file may still enter the model, checked right before they are committed. */
export function stillPresent<T extends readonly [key: string, text: string]>(entries: readonly T[], ok: (key: string) => boolean): T[] {
  return entries.filter(([key]) => ok(key));
}
