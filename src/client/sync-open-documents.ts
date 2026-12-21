/**
 * Brings the open SysML text documents up to date with the files on disk before a tool reads or plans (#874).
 *
 * An agent writes a file from outside (`sed -i`, a file write) and calls a tool at once; VS Code may not have reloaded the
 * clean buffer yet, so the tool would edit the old text and the save would fail ("newer file"). Here, before each call:
 * - a clean document whose file changed is reloaded, and the call waits until the model holds the new text;
 * - a dirty document whose file changed since it was last saved is a real conflict: the call is refused, nothing is changed;
 * - a dirty document whose file did not change (the user is typing) is left alone.
 * Cheap: the file is stat'ed first and read only when its mtime or size changed. Free of `vscode`: the editor facts are injected.
 */
export interface OpenText {
  uri: string;
  /** Absolute file path; undefined for a document that is not a file (untitled, virtual). */
  path?: string;
  isDirty: boolean;
  /** The text the editor holds now. */
  text(): string;
}

export interface SyncHost {
  /** The open .sysml and .kerml documents (diagrams are never synced: their unsaved layout must not be lost). */
  documents(): OpenText[];
  /** mtime and size of a file; undefined when it is missing. */
  stat(path: string): Promise<{ mtimeMs: number; size: number } | undefined>;
  readFile(path: string): Promise<string | undefined>;
  /** Makes VS Code reload the clean document from disk; resolves when it has asked (the text may arrive later). */
  reload(uri: string): Promise<void>;
  /** Waits until the server and the index hold the editors' current text. */
  settle(): Promise<void>;
  sleep?(ms: number): Promise<void>;
}

export type SyncResult = { ok: true; reloaded: string[] } | { ok: false; reason: string };

const norm = (t: string): string => (t.charCodeAt(0) === 0xfeff ? t.slice(1) : t).replace(/\r\n?/g, "\n");
const base = (p: string): string => p.replace(/\\/g, "/").split("/").pop() ?? p;

/** How long VS Code gets to reload a clean document by itself before it is asked to (its file watcher usually answers at once). */
const OWN_RELOAD_MS = 1500;
const RELOAD_TOTAL_MS = 10_000;

export class OpenDocumentSync {
  /** The disk state each document last matched (after a save or a sync): a dirty buffer is in conflict only when the file moved from it. */
  private readonly known = new Map<string, { mtimeMs: number; size: number }>();
  constructor(private readonly host: SyncHost) {}

  /** To be called when a document was saved or opened, with its disk state at that moment (see `noteSaved`). */
  async noteSaved(uri: string, path: string): Promise<void> {
    const s = await this.host.stat(path);
    if (s) this.known.set(uri, s);
  }

  async sync(only?: readonly string[]): Promise<SyncResult> {
    const sleep = this.host.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
    const reload: { doc: OpenText; disk: string }[] = [];
    for (const doc of this.host.documents()) {
      if (!doc.path || (only && !only.includes(doc.uri))) continue;
      const st = await this.host.stat(doc.path);
      if (!st) continue; // missing: the buffer is all there is
      const was = this.known.get(doc.uri);
      const moved = !was || was.mtimeMs !== st.mtimeMs || was.size !== st.size;
      if (!moved) continue; // file unchanged since the buffer last matched it (a dirty buffer is the user's typing: allowed)
      const disk = await this.host.readFile(doc.path);
      if (disk === undefined) continue;
      if (norm(disk) === norm(doc.text())) {
        this.known.set(doc.uri, st);
        continue;
      }
      if (doc.isDirty) {
        // Without a recorded state the file cannot be shown to have moved: keep today's behaviour (the editor's text wins).
        if (!was) { this.known.set(doc.uri, st); continue; }
        return { ok: false, reason: `${base(doc.path)} has unsaved changes in the editor and was also changed on disk, so nothing was changed. Resolve it first: keep the editor's text (save it and choose Overwrite) or take the file's (File > Revert File, or close the editor and discard the changes), then repeat the call.` };
      }
      reload.push({ doc, disk });
      this.known.set(doc.uri, st);
    }
    if (!reload.length) return { ok: true, reloaded: [] };
    // A clean document is reloaded by VS Code's own file watcher, normally within a moment: wait for that first. Writing the
    // disk text into the buffer and saving is not an option, since that save is the one VS Code refuses as "newer file".
    // Only if the watcher has not delivered it (a replaced file, a watcher gap) is the editor asked to revert the document.
    const pending = (): { doc: OpenText; disk: string }[] => reload.filter((r) => norm(r.doc.text()) !== norm(r.disk));
    let waited = 0;
    while (pending().length && waited < OWN_RELOAD_MS) { await sleep(50); waited += 50; }
    for (const r of pending()) await this.host.reload(r.doc.uri);
    while (pending().length && waited < RELOAD_TOTAL_MS) { await sleep(50); waited += 50; }
    const late = pending();
    if (late.length) return { ok: false, reason: `${late.map((r) => base(r.doc.path!)).join(", ")} changed on disk but VS Code did not reload it, so nothing was changed. Close and reopen the file, or run File > Revert File, then repeat the call.` };
    await this.host.settle();
    return { ok: true, reloaded: reload.map((r) => r.doc.uri) };
  }
}
