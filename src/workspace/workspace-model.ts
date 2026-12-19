/**
 * Thin VS Code adapter that keeps one shared ModelIndex in sync with the workspace: the bundled
 * standard library, `.sysml` files on disk, open editors (unsaved text wins) and file watching.
 * Loading happens in the background in small chunks; `ready` resolves when it is done.
 */
import * as path from "node:path";
import { existsSync } from "node:fs";
import * as vscode from "vscode";
import { ModelIndex } from "../model/index.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type ModelChangeEvent } from "../shared/model/reader.js";
import { loadLibraryCached } from "../model/library-cache.js";
import { inBatches, yieldToEventLoop } from "../util/chunked.js";
import { ParseWorkerClient } from "./parse-worker-client.js";
import { HIDDEN_FOLDERS_GLOB, makeIndexFilter } from "../util/exclude.js";
import { ScanTracker } from "./scan-tracker.js";
import { uriKey } from "../util/uri-key.js";
import { mayIndex, stillPresent } from "../util/gone-file.js";
import type { FolderChange } from "../shared/folder-change.js";
import { noopLogger, startTimer, type Logger } from "../logger.js";

const DEBOUNCE_MS = 200;
const GLOB = "**/*.sysml";
/** Files read per batch during the workspace scan; each batch is indexed in one chunk. */
export const SCAN_BATCH = 16;
export const LIBRARY_CHUNK = 25;

export function isSysmlUri(uri: vscode.Uri): boolean {
  return uri.scheme === "file" && uri.path.toLowerCase().endsWith(".sysml");
}

/** Delay after activation before the parse worker starts (and warms itself). */
const WORKER_START_MS = 2000;

export class WorkspaceModel implements vscode.Disposable {
  private built?: { index: ModelIndex; ready: Promise<void> };
  /** Computes precise syntax errors off the main thread; undefined if the worker script is missing. */
  private worker: ParseWorkerClient | undefined;
  private readonly subs: vscode.Disposable[] = [];
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly tracker = new ScanTracker();
  private readonly folderEmitter = new vscode.EventEmitter<FolderChange>();
  /** A folder (or other non-`.sysml` path) was created or deleted; carries the key of its parent folder. */
  readonly onDidChangeFolders = this.folderEmitter.event;
  private filterKey = "";
  private filter: (rel: string) => boolean = () => false;
  private disposed = false;
  /** Listeners of `index.onDidChange` registered before a lazy index was built. */
  private readonly early = new Set<(e: ModelChangeEvent) => void>();
  private lazyIndex: ModelIndex | undefined;
  private readonly lazy: boolean;
  /** TypeScript `ModelIndex` builds while lazy (`sysml.core: rust`): the seam keeps it at 0 for migrated consumers. */
  lazyBuilds = 0;

  /**
   * With `lazy` (`sysml.core: rust`, #536) the TypeScript index is not built until something reads it: the Model view,
   * the Properties view and the element details read the server's model (`ServerIndex`) instead. Until then `index` is a
   * stand-in that only records `onDidChange` subscriptions; any other use builds the index and loads the workspace.
   */
  constructor(private readonly extensionPath: string, private readonly log: (msg: string) => void = () => {}, private readonly logger: Logger = noopLogger, private readonly libraryCache?: { dir: string; version: string }, lazy = false) {
    const all = vscode.workspace.createFileSystemWatcher("**/*", false, true, false);
    this.subs.push(
      all,
      this.folderEmitter,
      all.onDidCreate((u) => this.pathChanged(u, false)),
      all.onDidDelete((u) => this.pathChanged(u, true)),
    );
    this.lazy = lazy;
    if (!lazy) this.build();
  }

  /** Whether the TypeScript index has been built (always, unless the model is lazy and nothing has read it). */
  get indexBuilt(): boolean {
    return this.built !== undefined;
  }

  get index(): ModelIndex {
    if (this.built) return this.built.index;
    this.lazyIndex ??= new Proxy({} as ModelIndex, {
      get: (_t, p) => {
        if (!this.built && p === "onDidChange") {
          return (l: (e: ModelChangeEvent) => void) => {
            this.early.add(l);
            return { dispose: () => void this.early.delete(l) };
          };
        }
        const real = this.build().index as unknown as Record<string | symbol, unknown>;
        const v = real[p];
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(real) : v;
      },
    });
    return this.lazyIndex;
  }

  /** Resolves when the library and the initial workspace scan are loaded; rejects if loading fails. Builds a lazy index. */
  get ready(): Promise<void> {
    return this.build().ready;
  }

  private readonly onBuild: (() => void)[] = [];

  /** Run `cb` once the TypeScript index exists (at once when it does): consumers that would otherwise build a lazy index. */
  whenBuilt(cb: () => void): void {
    if (this.built) cb();
    else this.onBuild.push(cb);
  }

  private build(): { index: ModelIndex; ready: Promise<void> } {
    if (this.built) return this.built;
    if (this.lazy) {
      this.lazyBuilds++;
      this.logger.info(`rust core: the TypeScript model.index was built (#${this.lazyBuilds}): ${new Error().stack?.split("\n").slice(2, 8).map((l) => l.trim()).join(" < ")}`);
    }
    if (this.onBuild.length || this.lazyIndex) this.logger.debug(`model.index built on first use: ${new Error().stack?.split("\n").slice(2, 6).map((l) => l.trim()).join(" < ")}`);
    // dist/parse-worker.js sits next to the bundled extension (dist/extension.js).
    const workerPath = path.join(__dirname, "parse-worker.js");
    if (existsSync(workerPath)) {
      this.worker = new ParseWorkerClient({ workerPath, libraryDir: path.join(this.extensionPath, "dist", "sysml.library"), log: this.log, info: (m) => this.logger.info(m) });
      const t = setTimeout(() => this.worker?.start(), WORKER_START_MS);
      this.subs.push({ dispose: () => clearTimeout(t) }, { dispose: () => this.worker?.dispose() });
    } else {
      this.log(`parse worker not found at ${workerPath}; syntax errors are computed on the main thread`);
    }
    const index = new ModelIndex(undefined, { details: this.worker });
    const built = { index, ready: Promise.resolve() };
    this.built = built;
    this.subs.push(index.onDidChange(() => (this.sortedUris = undefined)));
    for (const l of this.early) this.subs.push(index.onDidChange(l));
    this.early.clear();
    this.subs.push(
      vscode.workspace.onDidOpenTextDocument((d) => this.openDoc(d)),
      vscode.workspace.onDidChangeTextDocument((e) => this.schedule(e.document)),
      vscode.workspace.onDidCloseTextDocument((d) => void this.closed(d)),
    );
    const watcher = vscode.workspace.createFileSystemWatcher(GLOB);
    this.subs.push(
      watcher,
      watcher.onDidCreate((u) => void this.fromDisk(u)),
      watcher.onDidChange((u) => void this.fromDisk(u)),
      watcher.onDidDelete((u) => this.remove(u)),
    );
    built.ready = this.start(this.extensionPath);
    for (const cb of this.onBuild.splice(0)) cb();
    return built;
  }

  /** Folder events: a deleted folder takes its indexed files with it (the `.sysml` watcher may not report them one by one). */
  private pathChanged(uri: vscode.Uri, deleted: boolean): void {
    if (isSysmlUri(uri) || uri.scheme !== "file") return;
    const key = uriKey(uri);
    if (deleted) {
      const prefix = key + "/";
      if (this.built && this.hasUriWithPrefix(prefix)) {
        // A late delete event may belong to a folder created again since (its files re-indexed): drop only what is still gone.
        void (async () => {
          try {
            await vscode.workspace.fs.stat(uri);
            return; // the folder exists again; the create event re-reads it
          } catch { /* still gone */ }
          if (this.disposed) return;
          // Only unsaved edits are protected: a clean editor of a deleted file stays open in VS Code but its model must go.
          const open = new Set(vscode.workspace.textDocuments.filter((d) => !d.isClosed && d.isDirty).map((d) => uriKey(d.uri)));
          for (const u of this.index.uris()) if (u.startsWith(prefix) && !open.has(u)) this.index.removeDocument(u);
        })();
      }
      if (this.built) {
        // Files under the folder that entered the model after the check above (a read still in flight, a scan) are
        // swept once more shortly after, while the folder is still gone (#635).
        this.later(1000, () => {
          if (this.disposed || existsSync(uri.fsPath)) return;
          for (const u of this.index.uris()) if (u.startsWith(prefix) && !this.mayIndex(vscode.Uri.parse(u))) this.index.removeDocument(u);
        });
      }
    } else if (this.built) {
      void this.loadCreatedFolder(uri);
    }
    this.folderEmitter.fire({ parent: key.slice(0, key.lastIndexOf("/")), path: key, deleted, uri });
  }

  private sortedUris: string[] | undefined;

  /** True when some indexed URI starts with `prefix`; binary search over a sorted list rebuilt after model changes. */
  private hasUriWithPrefix(prefix: string): boolean {
    const list = (this.sortedUris ??= this.index.uris().sort());
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (list[mid]! < prefix) lo = mid + 1;
      else hi = mid;
    }
    return lo < list.length && list[lo]!.startsWith(prefix);
  }

  /**
   * A moved, renamed or just created folder may be reported as one created directory only, and the watcher can
   * miss files written into it moments later: read it (directory listing, not the search index) now and again
   * a few times over the next seconds.
   */
  private async loadCreatedFolder(uri: vscode.Uri): Promise<void> {
    for (const delay of [0, 1000, 2000, 5000]) {
      if (delay) await new Promise<void>((r) => this.later(delay, r));
      if (this.disposed) return;
      try {
        if (!((await vscode.workspace.fs.stat(uri)).type & vscode.FileType.Directory)) return; // a created file, not a folder
        await this.loadFolderFiles(uri, 0);
      } catch {
        return; // vanished again, or not readable
      }
    }
  }

  private async loadFolderFiles(uri: vscode.Uri, depth: number): Promise<void> {
    if (depth > 20 || this.disposed) return;
    for (const [name, type] of await vscode.workspace.fs.readDirectory(uri)) {
      const child = vscode.Uri.joinPath(uri, name);
      if (type & vscode.FileType.Directory) await this.loadFolderFiles(child, depth + 1);
      else if (isSysmlUri(child)) await this.fromDisk(child);
    }
  }

  private async start(extensionPath: string): Promise<void> {
    await yieldToEventLoop(); // activation returns before any loading work
    try {
      // Open editors first: their text wins and the scan skips them.
      // A clean editor whose file is gone (deleted before a lazy index was built) is not part of the model.
      for (const d of vscode.workspace.textDocuments) if (d.isDirty || d.uri.scheme !== "file" || existsSync(d.uri.fsPath)) this.openDoc(d);
      const total = startTimer(this.logger, "info", "model.index startup");
      await Promise.all([this.loadLibrary(extensionPath), this.scanWorkspace(true)]);
      total.end({ docs: this.index.uris().length });
    } finally {
      this.tracker.end();
    }
  }

  private async loadLibrary(extensionPath: string): Promise<void> {
    await yieldToEventLoop();
    const lib = path.join(extensionPath, "dist", "sysml.library");
    if (!existsSync(lib)) {
      this.log(`standard library not found at ${lib}`);
      return;
    }
    const timer = startTimer(this.logger, "info", "model.index library");
    const r = await loadLibraryCached(this.index, lib, { chunk: LIBRARY_CHUNK, cancelled: () => this.disposed, cacheDir: this.libraryCache?.dir, version: this.libraryCache?.version ?? "0" });
    timer.end({ cache: r.cache, files: this.index.uris().filter((u) => isLibraryUri(u)).length, failed: r.failed.length });
    for (const f of r.failed) this.log(`library file failed: ${f.path}: ${f.error}`);
  }

  /** Read the workspace's `.sysml` files again (the Refresh button): files the watchers missed are added or updated. */
  async rescan(): Promise<void> {
    await this.ready;
    const found = await this.scanWorkspace();
    if (this.disposed) return;
    // Files gone from disk behind the watchers' backs leave the index (open editors keep theirs).
    const present = new Set(found.map((u) => uriKey(u)));
    const folders = (vscode.workspace.workspaceFolders ?? []).map((f) => uriKey(f.uri));
    const open = new Set(vscode.workspace.textDocuments.map((d) => uriKey(d.uri)));
    for (const key of this.index.uris()) {
      if (isLibraryUri(key) || present.has(key) || open.has(key)) continue;
      if (folders.some((f) => key.startsWith(f + "/"))) this.index.removeDocument(key);
    }
  }

  private async scanWorkspace(startup = false): Promise<vscode.Uri[]> {
    const timer = startTimer(this.logger, startup ? "info" : "debug", startup ? "model.index workspace" : "model.index rescan");
    // Passing no exclude keeps the user's `files.exclude`; sysml.exclude and search.exclude are applied below.
    const found = await vscode.workspace.findFiles(GLOB, HIDDEN_FOLDERS_GLOB);
    const files = found.filter((u) => this.indexable(u));
    await inBatches(
      files,
      SCAN_BATCH,
      async (batch) => {
        const entries: [string, string][] = [];
        await Promise.all(
          batch.map(async (u) => {
            const key = uriKey(u);
            if (this.tracker.isTouched(key)) return;
            const text = await this.read(u);
            // Re-check: an event may have landed while the file was being read.
            const t = this.tracker.resolve(key, text);
            if (t !== undefined) entries.push([key, t]);
          }),
        );
        // A folder deleted while the batch was read must not have its files committed after its delete event (#635).
        if (!this.disposed) this.index.setDocuments(stillPresent(entries, (key) => this.mayIndex(vscode.Uri.parse(key))));
      },
      { cancelled: () => this.disposed },
    );
    timer.end({ files: files.length });
    return files;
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

  /** Text of the document: open editor text unless `diskOnly`, else the file on disk. */
  private async read(uri: vscode.Uri, diskOnly = false): Promise<string | undefined> {
    if (!diskOnly) {
      const key = uriKey(uri);
      const doc = vscode.workspace.textDocuments.find((d) => uriKey(d.uri) === key);
      // A clean editor of a deleted file stays open in VS Code: its text is not the file's any more.
      if (doc && (doc.isDirty || this.mayIndex(uri))) return doc.getText();
    }
    try {
      return new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
    } catch {
      return undefined;
    }
  }

  private openDoc(d: vscode.TextDocument): void {
    if (!this.indexable(d.uri) || !this.mayIndex(d.uri)) return;
    const key = uriKey(d.uri);
    this.tracker.touch(key);
    this.index.setDocument(key, d.getText());
  }

  private schedule(d: vscode.TextDocument): void {
    if (!this.indexable(d.uri)) return;
    const key = uriKey(d.uri);
    this.tracker.touch(key);
    clearTimeout(this.timers.get(key));
    this.timers.set(
      key,
      setTimeout(() => {
        this.timers.delete(key);
        if (this.disposed) return;
        const timer = startTimer(this.logger, "debug", "model.index reindex");
        this.index.setDocument(key, d.getText());
        timer.end({ file: vscode.workspace.asRelativePath(d.uri, false), cause: "editor change" });
      }, DEBOUNCE_MS),
    );
  }

  private async closed(d: vscode.TextDocument): Promise<void> {
    if (!isSysmlUri(d.uri)) return;
    const key = uriKey(d.uri);
    clearTimeout(this.timers.get(key));
    this.timers.delete(key);
    this.tracker.touch(key);
    // Unsaved edits are discarded on close: always go back to what is on disk.
    const text = this.indexable(d.uri) ? await this.read(d.uri, true) : undefined;
    if (this.disposed) return;
    if (text !== undefined) this.index.setDocument(key, text);
    else this.index.removeDocument(key);
  }

  /** Index a file just created by the extension itself, without waiting for a watcher event (watchers can miss files in new folders). */
  async indexFile(uri: vscode.Uri): Promise<void> {
    if (!this.built) return;
    await this.fromDisk(uri);
  }

  private async fromDisk(uri: vscode.Uri): Promise<void> {
    if (!isSysmlUri(uri)) return;
    const key = uriKey(uri);
    this.tracker.touch(key);
    if (!this.indexable(uri)) {
      this.index.removeDocument(key);
      return;
    }
    const timer = startTimer(this.logger, "debug", "model.index reindex");
    const text = await this.read(uri);
    if (text !== undefined && !this.disposed) {
      // Checked after the read, synchronously before the set: the file (or its folder) may have been deleted meanwhile,
      // and its delete event already handled, which would leave the file in the model for good (#635).
      if (!this.mayIndex(uri)) {
        this.remove(uri);
        return;
      }
      this.index.setDocument(key, text);
      timer.end({ file: vscode.workspace.asRelativePath(uri, false), cause: "file changed on disk" });
    }
  }

  /**
   * The server dropped these files (`sysml.core: rust`): drop the ones gone from disk from a built TypeScript index too.
   * Its own watcher can miss a delete (a folder removed and recreated at once), which left the agent tools listing a
   * deleted file after the Model view had dropped it.
   */
  forgetGone(keys: readonly string[]): void {
    if (!this.built) return;
    for (const key of keys) {
      const uri = vscode.Uri.parse(key);
      if (uri.scheme !== "file" || !this.built.index.getDocument(key) || existsSync(uri.fsPath)) continue;
      this.remove(uri);
    }
  }

  /** Run `fn` after `ms` unless disposed first; the dispose hook leaves `subs` when the timer fires. */
  private later(ms: number, fn: () => void): void {
    const sub = { dispose: () => clearTimeout(t) };
    const t = setTimeout(() => {
      const i = this.subs.indexOf(sub);
      if (i >= 0) this.subs.splice(i, 1);
      fn();
    }, ms);
    this.subs.push(sub);
  }

  /** Text read for `uri` may enter the model: unsaved editor text, or a file still on disk. */
  private mayIndex(uri: vscode.Uri): boolean {
    const key = uriKey(uri);
    const dirtyOpen = vscode.workspace.textDocuments.some((d) => uriKey(d.uri) === key && !d.isClosed && d.isDirty);
    return mayIndex({ scheme: uri.scheme, dirtyOpen, exists: () => existsSync(uri.fsPath) });
  }

  private remove(uri: vscode.Uri): void {
    const key = uriKey(uri);
    this.tracker.touch(key);
    // Only unsaved edits are protected: a clean editor of a deleted file stays open in VS Code but its model must go.
    if (vscode.workspace.textDocuments.some((d) => uriKey(d.uri) === key && !d.isClosed && d.isDirty)) return;
    clearTimeout(this.timers.get(key));
    this.timers.delete(key);
    this.index.removeDocument(key);
  }

  dispose(): void {
    this.disposed = true;
    for (const t of this.timers.values()) clearTimeout(t);
    this.timers.clear();
    for (const s of this.subs) s.dispose();
  }
}
