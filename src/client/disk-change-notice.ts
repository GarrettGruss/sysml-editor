/**
 * The notice for `.sysml` files that have unsaved edits in the editor and were changed on disk by another program (#983).
 *
 * One notice per change, without a dialog that blocks; files changed together (a git checkout) share one. Nothing when both hold
 * the same content, for a file the editor saves automatically, or for a change the editor or its own server made: a save under
 * way looks like an outside change for a moment, so the check is made twice, with the queued edits finished in between.
 * Free of `vscode`: the editor facts are injected.
 */
import type { OpenText } from "./sync-open-documents.js";

export type DiskChoice = "compare" | "keep-mine" | "use-disk";
export type DiskGroupChoice = "review" | "keep-mine";

export interface DiskNoticeHost {
  /** The open document of a file, if any. */
  document(uri: string): OpenText | undefined;
  /** Unsaved editor text and a file that also changed on disk (`OpenDocumentSync.inConflict`). */
  inConflict(doc: OpenText): Promise<boolean>;
  diskSignature(path: string): Promise<string | undefined>;
  /** The editor saves this file by itself (files.autoSave). */
  autoSaves(uri: string): boolean;
  /** Waits, for a bounded time, until the edits queued before are applied and saved. */
  idle(): Promise<void>;
  /**
   * Show the notice (not modal); resolves with the button chosen, or undefined when it is dismissed. `again`: the same notice
   * once more after Compare, so it is not reported to agents as a new one.
   */
  show(text: string, again: boolean): Promise<DiskChoice | undefined>;
  /** The notice for several files. */
  showGroup(text: string): Promise<DiskGroupChoice | undefined>;
  compare(doc: OpenText): Promise<void>;
  useDisk(doc: OpenText): Promise<void>;
  sleep(ms: number): Promise<void>;
  now(): number;
}

/** Changes that arrive within this time are checked, and told, together. */
export const SETTLE_MS = 700;
/** A conflict must last this long: see above. */
const CONFIRM_MS = 500;
/** While a notice of a file is open, the next change of that file is told no sooner than this after it. */
export const REPEAT_MS = 30_000;

const NAMED = 3;

export const noticeText = (name: string): string => `${name} was changed on disk and has unsaved edits here.`;
export const groupText = (names: readonly string[]): string => {
  const rest = names.length - NAMED;
  const list = rest > 0 ? `${names.slice(0, NAMED).join(", ")} and ${rest} more` : names.join(", ");
  return `${names.length} files were changed on disk and have unsaved edits here: ${list}.`;
};

const baseName = (p: string): string => p.replace(/\\/g, "/").split("/").pop() ?? p;

export class DiskChangeNotice {
  /** The disk content each file's last notice was about. */
  private readonly told = new Map<string, string>();
  /** Files whose notice is still open, with the time it was shown. */
  private readonly open = new Map<string, number>();
  private readonly pending = new Set<string>();
  private running: Promise<void> | undefined;
  constructor(private readonly host: DiskNoticeHost) {}

  /** A file changed on disk (watcher event). Resolves when it has been checked and its notice, if one was due, is shown. */
  changed(uri: string): Promise<void> {
    if (this.host.document(uri)?.isDirty) this.pending.add(uri);
    else if (!this.running) return Promise.resolve();
    return (this.running ??= this.run().finally(() => { this.running = undefined; }));
  }

  /** The file was saved or closed: the next outside change is a new one. */
  forget(uri: string): void {
    this.told.delete(uri);
  }

  private async run(): Promise<void> {
    while (this.pending.size) {
      await this.host.sleep(SETTLE_MS);
      const uris = [...this.pending];
      this.pending.clear();
      let found = await this.conflicting(uris);
      if (!found.length) continue;
      await this.host.idle();
      await this.host.sleep(CONFIRM_MS);
      found = await this.conflicting(found);
      const due: string[] = [];
      for (const uri of found) {
        const doc = this.host.document(uri);
        const sig = doc && (await this.host.diskSignature(doc.path));
        if (sig === undefined || this.told.get(uri) === sig) continue;
        const shown = this.open.get(uri);
        const wait = shown === undefined ? 0 : shown + REPEAT_MS - this.host.now();
        if (wait > 0) {
          // The open notice says the same; a file written again and again is not told each time.
          void this.host.sleep(wait).then(() => this.changed(uri)).catch(() => undefined);
          continue;
        }
        this.told.set(uri, sig);
        due.push(uri);
      }
      // Not awaited: a notice can stay open for hours, and other files change meanwhile.
      if (due.length) void this.tell(due).catch(() => undefined);
    }
  }

  private async conflicting(uris: readonly string[]): Promise<string[]> {
    const out: string[] = [];
    for (const uri of uris) {
      const doc = this.host.document(uri);
      if (!doc?.isDirty || this.host.autoSaves(uri)) continue;
      if (await this.host.inConflict(doc)) out.push(uri);
      else this.told.delete(uri); // the file is back at what the editor started from
    }
    return out;
  }

  private async tell(uris: readonly string[]): Promise<void> {
    if (uris.length === 1) return this.tellOne(uris[0]!, false);
    const names = uris.map((u) => baseName(this.host.document(u)?.path ?? decodeURIComponent(u)));
    const choice = await this.whileOpen(uris, () => this.host.showGroup(groupText(names)));
    if (choice !== "review") return;
    for (const uri of uris) await this.tellOne(uri, true);
  }

  /** Keep Mine changes nothing: the text stays unsaved, and tools refuse to edit the file until the user saves it over the one on disk. */
  private async tellOne(uri: string, again: boolean): Promise<void> {
    for (;;) {
      // Asked anew each time: the file may have been saved, reverted or closed while a notice was open.
      const before = this.host.document(uri);
      if (!before?.isDirty) return;
      const choice = await this.whileOpen([uri], () => this.host.show(noticeText(baseName(before.path)), again));
      const doc = this.host.document(uri);
      if (!doc?.isDirty) return;
      if (choice === "use-disk") return this.host.useDisk(doc);
      if (choice !== "compare") return;
      await this.host.compare(doc);
      again = true;
    }
  }

  private async whileOpen<T>(uris: readonly string[], show: () => Promise<T>): Promise<T> {
    const at = this.host.now();
    uris.forEach((u) => this.open.set(u, at));
    try {
      return await show();
    } finally {
      // A newer notice of the same file may have replaced this one.
      for (const u of uris) if (this.open.get(u) === at) this.open.delete(u);
    }
  }
}
