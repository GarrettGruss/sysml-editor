/**
 * The notice for a `.sysml` file that has unsaved edits in the editor and was changed on disk by another program (#983).
 *
 * Shown once per change and file, without a dialog that blocks; nothing when both hold the same content, for a file the editor
 * saves automatically, or for a change the editor or its own server made (those are saved through the editor, so the file
 * and the editor match again, or the editor's baseline moves, before the notice is due). Free of `vscode`: the editor facts are injected.
 */
import type { OpenText } from "./sync-open-documents.js";

export type DiskChoice = "compare" | "keep-mine" | "use-disk";

export interface DiskNoticeHost {
  /** The open document of a file, if any. */
  document(uri: string): OpenText | undefined;
  /** Unsaved editor text and a file that also changed on disk (`OpenDocumentSync.inConflict`). */
  inConflict(doc: OpenText): Promise<boolean>;
  diskSignature(path: string): Promise<string | undefined>;
  /** The editor saves this file by itself (files.autoSave). */
  autoSaves(uri: string): boolean;
  /** Show the notice (not modal); resolves with the button chosen, or undefined when it is dismissed. Also reported to agents. */
  show(text: string, doc: OpenText): Promise<DiskChoice | undefined>;
  compare(doc: OpenText): Promise<void>;
  /** The editor's text stays; the file's content becomes the base, so the editor no longer sees a conflict. */
  keepMine(doc: OpenText): Promise<void>;
  useDisk(doc: OpenText): Promise<void>;
  sleep(ms: number): Promise<void>;
}

/** A save under way looks like an outside change for a moment; the check waits this long, then looks again. */
export const SETTLE_MS = 700;

export const noticeText = (name: string): string => `${name} was changed on disk and has unsaved edits here.`;

const baseName = (p: string): string => p.replace(/\\/g, "/").split("/").pop() ?? p;

export class DiskChangeNotice {
  private readonly told = new Map<string, string>();
  private readonly running = new Set<string>();
  constructor(private readonly host: DiskNoticeHost) {}

  /** A file changed on disk (watcher event). Resolves when the check, and the notice if one was due, is done. */
  async changed(uri: string): Promise<void> {
    if (this.running.has(uri) || this.host.autoSaves(uri)) return;
    this.running.add(uri);
    try {
      if (!this.host.document(uri)?.isDirty) return;
      await this.host.sleep(SETTLE_MS);
      const doc = this.host.document(uri);
      if (!doc?.isDirty || this.host.autoSaves(uri) || !(await this.host.inConflict(doc))) return;
      const sig = await this.host.diskSignature(doc.path);
      if (sig === undefined || this.told.get(uri) === sig) return;
      this.told.set(uri, sig);
      const choice = await this.host.show(noticeText(baseName(doc.path)), doc);
      if (choice === "compare") await this.host.compare(doc);
      else if (choice === "keep-mine") await this.host.keepMine(doc);
      else if (choice === "use-disk") await this.host.useDisk(doc);
    } finally {
      this.running.delete(uri);
    }
  }

  /** The file was saved or closed: the next outside change is a new one. */
  forget(uri: string): void {
    this.told.delete(uri);
  }
}
