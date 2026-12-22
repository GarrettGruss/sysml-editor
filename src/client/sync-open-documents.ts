/**
 * Brings the open SysML text documents up to date with the files on disk before a tool reads or plans (#874).
 *
 * An agent writes a file from outside (`sed -i`, a file write) and calls a tool at once; VS Code may not have reloaded the
 * clean buffer yet, so the tool would edit the old text and the save would fail ("newer file"). Here, before each call:
 * - a clean document whose file changed: the call waits until VS Code's own file watcher has reloaded it and the model holds it;
 * - a dirty document whose file changed since the editor last matched it is a real conflict: reported in `conflicts`, so a read can
 *   warn and an edit that touches the file is refused (#892); the unsaved text is never discarded or overwritten;
 * - a dirty document whose file did not change (the user is typing) is left alone.
 *
 * This class never changes a document. The only command that reloads one, `workbench.action.files.revert`, acts on whatever
 * editor is active when it arrives and discards its text, so it could hit another file or text typed meanwhile. When the
 * watcher does not deliver the file in time the call is refused instead.
 *
 * Conflicts are decided by content, not by mtime. A file is stat'ed first and read again only when the stat changed or is too
 * recent to be trusted (two writes within one clock tick). Free of `vscode`: the editor facts are injected.
 */
import { createHash } from "node:crypto";

export interface OpenText {
  uri: string;
  /** Absolute file path. */
  path: string;
  /** Read live, not a snapshot. */
  readonly isDirty: boolean;
  /** The text the editor holds now. */
  text(): string;
}

export interface FileStat {
  mtimeMs: number;
  /** Catches a write that keeps the mtime (`cp -p`, `touch -r`). */
  ctimeMs: number;
  size: number;
}

export interface SyncHost {
  /** The open .sysml and .kerml documents (diagrams are never synced: their unsaved layout must not be lost). */
  documents(): OpenText[];
  /** undefined when the file is missing. */
  stat(path: string): Promise<FileStat | undefined>;
  /** undefined when the file is missing or not UTF-8 text (`hashFile` compares it by its bytes then). */
  readFile(path: string): Promise<string | undefined>;
  /** A digest of the file's bytes, for a file `readFile` cannot decode; undefined when missing or not offered. */
  hashFile?(path: string): Promise<string | undefined>;
  /** Waits until the edits queued before are applied and saved: their half-written files are not outside changes. Asked, for a bounded time, only when a conflict is seen. */
  idle?(): Promise<void>;
  /** Waits until the server and the index hold the editors' current text. */
  settle(): Promise<void>;
  sleep?(ms: number): Promise<void>;
  now?(): number;
}

/** A document in conflict: unsaved editor text and a file that also changed on disk. */
export interface Conflict {
  uri: string;
  path: string;
}

export type SyncResult =
  | { ok: true; reloaded: string[]; conflicts?: Conflict[]; notComparable?: string[] }
  | { ok: false; reason: string };

const norm = (t: string): string => (t.charCodeAt(0) === 0xfeff ? t.slice(1) : t).replace(/\r\n?/g, "\n");
const base = (p: string): string => p.replace(/\\/g, "/").split("/").pop() ?? p;
const sameStat = (a: FileStat, b: FileStat): boolean => a.mtimeMs === b.mtimeMs && a.ctimeMs === b.ctimeMs && a.size === b.size;

const POLL_MS = 50;
/** How long VS Code gets to reload a clean document. */
const RELOAD_MS = 10_000;
/** A dirty document must stay in conflict this long: a save under way looks like one for a moment. */
const CONFLICT_MS = 500;
/** An edit waiting on a prompt never becomes idle, so a conflict does not wait longer than this for the queue. */
const IDLE_MS = 2_000;
/** A stat taken this soon after the file's mtime may miss a second write in the same tick (coarse file systems: up to 2 s). */
const RACY_MS = 2_500;

interface Baseline {
  /** The disk text the editor's document is based on. */
  text: string;
  /** Set for a file that is not UTF-8: the digest of its bytes (`text` is empty). */
  bytes?: string;
  /** The stat of a disk state known to hold `text`; undefined when the file has to be read again. */
  stat?: FileStat;
}

export class OpenDocumentSync {
  private readonly known = new Map<string, Baseline>();
  /** Baselines still being read; a sync waits for them. */
  private readonly noting = new Set<Promise<void>>();
  constructor(private readonly host: SyncHost) {}

  /** A document was opened, or was open when the extension started. */
  noteOpened(doc: OpenText): Promise<void> {
    const held = norm(doc.text());
    const restored = doc.isDirty;
    // A clean document was loaded from the file, even if the file has changed again since; a restored dirty one was not.
    if (!restored) this.known.set(doc.uri, { text: held });
    return this.note(async () => {
      const disk = await this.read(doc.path);
      if (disk && (restored ? !this.known.has(doc.uri) : disk.text === held || disk.bytes !== undefined)) this.known.set(doc.uri, disk);
    });
  }

  /** A document was saved: the file is the new base, also when the user has typed on since. */
  noteSaved(doc: OpenText): Promise<void> {
    return this.note(async () => {
      const disk = await this.read(doc.path);
      if (disk) this.known.set(doc.uri, disk);
    });
  }

  /** A document changed without becoming dirty: VS Code reloaded it. Checked against the file, since the dirty flag can lag behind typing. */
  noteChanged(doc: OpenText): Promise<void> {
    if (doc.isDirty) return Promise.resolve();
    const held = norm(doc.text());
    return this.note(async () => {
      const disk = await this.read(doc.path);
      if (disk?.text === held) this.known.set(doc.uri, disk);
    });
  }

  /** Whether the document has unsaved editor text and a file that also changed on disk since the editor matched it (#983). Never changes a document. */
  async inConflict(doc: OpenText): Promise<boolean> {
    await Promise.all(this.noting);
    return (await this.check(doc)) === "conflict";
  }

  /** A signature of the file's content as it is now, to tell one outside change from the next (a write of the same content is not a new change). */
  async diskSignature(path: string): Promise<string | undefined> {
    const text = await this.host.readFile(path);
    return text !== undefined ? createHash("sha256").update(norm(text)).digest("hex") : this.host.hashFile?.(path);
  }

  noteClosed(uri: string): void {
    this.known.delete(uri);
  }

  async sync(): Promise<SyncResult> {
    const sleep = this.host.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
    await Promise.all(this.noting);
    const reloaded = new Set<string>();
    let conflictFor = 0;
    let conflicts: Conflict[] = [];
    let notComparable: string[] = [];
    for (let waited = 0; ; waited += POLL_MS) {
      // The documents are listed anew each round: one may be closed, saved, reloaded or typed in while this waits.
      const states = await Promise.all(this.host.documents().map(async (doc) => ({ doc, state: await this.check(doc) })));
      const stale = states.filter((s) => s.state === "stale").map((s) => s.doc);
      const conflict = states.filter((s) => s.state === "conflict").map((s) => s.doc);
      notComparable = states.filter((s) => s.state === "unknown").map((s) => base(s.doc.path));
      stale.forEach((d) => reloaded.add(d.uri));
      conflictFor = conflict.length ? conflictFor + POLL_MS : 0;
      if (conflictFor === POLL_MS && this.host.idle) await Promise.race([this.host.idle(), sleep(IDLE_MS)]);
      // A conflict must last a moment (a save under way looks like one); other documents are still waited for meanwhile.
      const confirmed = conflict.length > 0 && (conflictFor > CONFLICT_MS || waited >= RELOAD_MS);
      if (!stale.length && (!conflict.length || confirmed)) {
        conflicts = confirmed ? conflict.map((d) => ({ uri: d.uri, path: d.path })) : [];
        break;
      }
      if (waited >= RELOAD_MS) {
        return { ok: false, reason: `${stale.map((d) => base(d.path)).join(", ")} changed on disk but VS Code did not reload it, so nothing was changed. Run File > Revert File on it, or close and reopen it, then repeat the call.` };
      }
      await sleep(POLL_MS);
    }
    if (reloaded.size) await this.host.settle();
    return { ok: true, reloaded: [...reloaded], ...(conflicts.length ? { conflicts } : {}), ...(notComparable.length ? { notComparable } : {}) };
  }

  private note(work: () => Promise<void>): Promise<void> {
    const p = work().catch(() => undefined).finally(() => this.noting.delete(p));
    this.noting.add(p);
    return p;
  }

  /** The file's text with a stat that is known to belong to it. */
  private async read(path: string): Promise<Baseline | undefined> {
    const before = await this.host.stat(path);
    if (!before) return undefined;
    const text = await this.host.readFile(path);
    // Not UTF-8: compared by its bytes, if the host can digest them.
    const bytes = text === undefined ? await this.host.hashFile?.(path) : undefined;
    if (text === undefined && bytes === undefined) return undefined;
    const after = await this.host.stat(path);
    const now = (this.host.now ?? Date.now)();
    const trusted = after !== undefined && sameStat(before, after) && now - Math.max(after.mtimeMs, after.ctimeMs) > RACY_MS;
    return { text: text === undefined ? "" : norm(text), ...(bytes !== undefined ? { bytes } : {}), ...(trusted ? { stat: after } : {}) };
  }

  /** "unknown": a file that is not UTF-8 and cannot be compared (no digest, or no baseline to compare with). */
  private async check(doc: OpenText): Promise<"ok" | "stale" | "conflict" | "unknown"> {
    const was = this.known.get(doc.uri);
    const st = await this.host.stat(doc.path);
    if (!st) return "ok"; // missing: the buffer is all there is
    let disk: Baseline | undefined = was?.stat && sameStat(was.stat, st) ? was : undefined;
    if (!disk) disk = await this.read(doc.path);
    if (!disk) return doc.isDirty ? "unknown" : "ok";
    if (disk.bytes !== undefined) {
      // A clean document is VS Code's to reload; a dirty one is in conflict when the bytes changed since the editor last matched them.
      const wasNow = this.known.get(doc.uri);
      if (!doc.isDirty || !wasNow || wasNow.bytes === undefined) {
        if (!doc.isDirty || !wasNow) this.known.set(doc.uri, disk);
        return doc.isDirty ? "unknown" : "ok";
      }
      return wasNow.bytes === disk.bytes ? "ok" : "conflict";
    }
    // From here on nothing is awaited: the text and the dirty flag belong together.
    if (disk.text === norm(doc.text())) {
      this.known.set(doc.uri, disk);
      return "ok";
    }
    if (!doc.isDirty) return "stale";
    // Without a base the file cannot be shown to have changed; VS Code itself still refuses to save over a newer file.
    const now = this.known.get(doc.uri);
    if (!now || now.text === disk.text) {
      this.known.set(doc.uri, disk);
      return "ok";
    }
    return "conflict";
  }
}
