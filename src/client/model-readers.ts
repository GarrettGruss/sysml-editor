/**
 * `ModelReaders`: the client's model, one `ServerIndex` per project over one set of library documents (D249).
 *
 * With one project (and always while the option `projects` is off) it holds exactly one index that sends no `project`, so
 * requests, reads and timing are those of a bare `ServerIndex`. With several it holds one index per project, each asking the
 * server for its project's documents. A consumer that works on one file or element asks `readerFor(target)` for the model
 * of that file; the methods of `ModelReader` on this class are the whole-workspace view for consumers not yet moved over
 * (the Model view, diagrams, documents and agent tools of task groups 8 to 10): `uris()` is the union and
 * `findByQualifiedName` lists each project's element once. Copied projects share element IDs and names, so nothing here
 * looks an element up by name alone across projects for a caller that names a file.
 *
 * Pure: no `vscode` import.
 */
import type { DocumentState, Element } from "../shared/model/types.js";
import { elementIn, type Disposable, type ModelChangeEvent, type ModelReader, type ProjectReaders } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { ServerIndex, type ServerIndexOptions, type ServerIndexSource } from "./server-index.js";

/** One model that counts as a project, as `sysml/projects` lists it in a divided workspace. */
export interface ProjectModelInfo {
  name: string | null;
  root: string | null;
  /** The model of the folders without a manifest. */
  shared?: boolean;
}

export interface ModelReadersOptions extends Omit<ServerIndexOptions, "project" | "libraryFrom" | "own"> {
  /**
   * Lists the projects of the server; absent while the option `projects` is off (one index, no `project` sent). It returns
   * undefined when the server does not divide the workspace.
   */
  listProjects?: () => Promise<ProjectModelInfo[] | undefined>;
  /** The index key of a project root (a folder path); the key of a file is `key(uri)`. */
  rootKey?(root: string): string;
}

interface Entry {
  info: ProjectModelInfo | undefined;
  /** Key of the root folder with a trailing slash, to tell which files lie below it. */
  prefix: string | undefined;
  index: ServerIndex;
}

const defaultRootKey = (root: string): string => {
  const p = root.replace(/\\/g, "/");
  return "file://" + (p.startsWith("/") ? "" : "/") + p;
};

export class ModelReaders implements ModelReader, ProjectReaders {
  private entries: Entry[] = [];
  private readonly listeners = new Set<(e: ModelChangeEvent) => void>();
  private subs: Disposable[] = [];
  private unsubscribe: (() => void) | undefined;
  private disposed = false;
  private bootstrap: Promise<void>;
  /** Bumped when indexes are replaced, so `revision` never goes back. */
  private base = 0;
  private refreshing: Promise<void> = Promise.resolve();
  /** A refresh for an announcement is waiting to start: it answers for the later ones too. */
  private asked = false;

  constructor(private readonly source: ServerIndexSource, private readonly opts: ModelReadersOptions) {
    if (!opts.listProjects) {
      this.entries = [this.make(undefined, undefined)];
      this.bootstrap = Promise.resolve();
    } else {
      this.bootstrap = this.refreshProjects();
      // Folders, manifests and a restarted server change the set of projects. Only the server knows when it has taken such a
      // change in, and it then announces changed documents, so every announcement asks again (a small request).
      this.unsubscribe = source.onChanged(() => {
        if (this.asked) return;
        this.asked = true;
        void this.refreshProjects();
      });
    }
  }

  /** Key of a project root with a trailing slash. */
  private prefixOf(root: string): string {
    return (this.opts.rootKey ?? defaultRootKey)(root).replace(/\/+$/, "") + "/";
  }

  private make(info: ProjectModelInfo | undefined, lib: ServerIndex | undefined, all: readonly ProjectModelInfo[] = []): Entry {
    const root = info?.root ?? undefined;
    const { listProjects: _l, rootKey: _r, ...rest } = this.opts;
    const key = root === undefined ? undefined : this.prefixOf(root);
    // The project of a file is the nearest root above it; the files below none belong to the shared model.
    const prefixes = all.flatMap((p) => (p.root ? [this.prefixOf(p.root)] : []));
    const nearest = (uri: string) => prefixes.filter((p) => uri.startsWith(p)).sort((a, b) => b.length - a.length)[0];
    const own = all.length > 1 ? { own: (uri: string) => nearest(uri) === key } : {};
    const index = new ServerIndex(this.source, { ...rest, ...own, ...(root !== undefined ? { project: root } : {}), ...(lib ? { libraryFrom: lib } : {}) });
    if (this.opts.listProjects && info) index.explainMissing = (qn) => this.explain(qn, index);
    this.subs.push(
      index.onDidChange((e) => {
        if (!this.entries.some((x) => x.index === index)) return; // still loading, not shown yet
        for (const l of [...this.listeners]) l(e);
      }),
    );
    return { info, prefix: key, index };
  }

  /**
   * Asks the server for its projects and makes one index for each (one index with no `project` when there is one). A change
   * of the set replaces every index; the views are told every document changed. Called at start, on a restarted server,
   * and by the extension when workspace folders or manifests change.
   */
  refreshProjects(): Promise<void> {
    const run = async (): Promise<void> => {
      this.asked = false;
      const list = this.opts.listProjects;
      if (!list || this.disposed) return;
      let models: ProjectModelInfo[] | undefined;
      for (let i = 0; i < (this.opts.retries ?? 240) && !this.disposed; i++) {
        try {
          models = await list();
          break;
        } catch (err) {
          this.opts.log?.(`sysml/projects failed: ${err instanceof Error ? err.message : String(err)}`);
          await new Promise((r) => setTimeout(r, this.opts.retryDelayMs ?? 250));
        }
      }
      if (this.disposed) return;
      const wanted = models && models.length > 1 ? models : undefined;
      const same = wanted
        ? this.entries.length === wanted.length && this.entries.every((e, i) => e.info?.root === wanted[i]!.root)
        : this.entries.length === 1 && this.entries[0]!.info === undefined;
      if (same) return;
      const old = this.entries;
      const oldSubs = this.subs;
      this.subs = [];
      const entries: Entry[] = [];
      for (const info of wanted ?? [undefined]) entries.push(this.make(info, entries[0]?.index, wanted));
      if (old.length) {
        // The old indexes answer until the new ones are loaded: a view must never see an empty model and drop what it shows.
        try {
          await Promise.all(entries.map((e) => e.index.whenReady()));
        } catch (err) {
          this.opts.log?.(`the projects could not be loaded: ${err instanceof Error ? err.message : String(err)}`);
          for (const s of this.subs) s.dispose();
          this.subs = oldSubs;
          for (const e of entries) e.index.dispose();
          return;
        }
        if (this.disposed) return void entries.forEach((e) => e.index.dispose());
      }
      const before = this.uris();
      this.base += old.reduce((n, e) => n + e.index.revision, 0) + 1;
      for (const s of oldSubs) s.dispose();
      for (const e of old) e.index.dispose();
      this.entries = entries;
      if (old.length) {
        const all = [...new Set([...before, ...this.uris()])];
        if (all.length) for (const l of [...this.listeners]) l({ uris: all });
      }
    };
    const next = this.refreshing.then(run, run);
    this.refreshing = next.catch(() => undefined);
    return next;
  }

  // ---- project of a file -----------------------------------------------------------------------------------------

  /** Number of models that count as projects. */
  get projectCount(): number {
    return this.entries.length;
  }

  /** The projects of a divided workspace (empty with one). */
  projects(): ProjectModelInfo[] {
    return this.entries.flatMap((e) => (e.info ? [e.info] : []));
  }

  /** The entry of the project a file belongs to: the nearest root above it, else the model that holds it, else the shared one. */
  private entryFor(target: string | { uri: string }): Entry {
    const only = this.entries[0];
    if (this.entries.length === 1 && only) return only;
    const uri = typeof target === "string" ? target : target.uri;
    let best: Entry | undefined;
    for (const e of this.entries) if (e.prefix && uri.startsWith(e.prefix) && (!best || e.prefix.length > best.prefix!.length)) best = e;
    // A file outside every project: the model that holds it (the shared one), else the shared model.
    best ??= this.entries.find((e) => e.info?.shared && e.index.getDocument(uri)) ?? this.entries.find((e) => e.index.getDocument(uri)) ?? this.entries.find((e) => e.info?.shared) ?? this.entries[0];
    if (!best) throw new Error("SysML language server is not ready");
    return best;
  }

  readerFor(target: string | { uri: string }): ServerIndex {
    return this.entryFor(target).index;
  }

  projectOf(target: string | { uri: string }): string | undefined {
    if (this.entries.length < 2) return undefined;
    return this.entryFor(target).info?.root ?? undefined;
  }

  /** Words for a name that does not resolve in `own` but is an element of another project (D243). */
  private explain(qn: string, own: ServerIndex): string | undefined {
    if (own.findByQualifiedName(qn).length > 0) return undefined;
    const me = this.entries.find((e) => e.index === own);
    for (const e of this.entries) {
      if (e.index === own || !e.info) continue;
      if (e.index.findByQualifiedName(qn).some((x) => !isLibraryUri(x.uri) && this.owned(e.index, x.uri)))
        return this.notADependency(qn, e, me);
    }
    return undefined;
  }

  /** Why `mine` cannot show `what` of project `other`, and what to do about it. */
  private notADependency(what: string, other: Entry, mine: Entry | undefined): string {
    const [a, b] = [this.nameOf(other), mine ? this.nameOf(mine) : "this project"];
    const said = `${what} belongs to project ${a}, which is not a dependency of ${b}.`;
    if (!mine) return said;
    if (other.info?.shared) return `${said} The folder of ${a} has no sysml.toml, so it cannot be one: run \`sysml init\` there first.`;
    if (mine.info?.shared) return `${said} The folder of ${b} has no sysml.toml, so it has no dependencies: run \`sysml init\` there first.`;
    // Dependencies must not go round.
    if (mine.prefix && other.index.uris().some((u) => u.startsWith(mine.prefix!) && this.owned(mine.index, u))) return `${said} It cannot be one, because ${a} depends on ${b}.`;
    const from = (mine.info?.root ?? "").replace(/\\/g, "/").split("/"), to = (other.info?.root ?? "").replace(/\\/g, "/").split("/");
    let same = 0;
    while (same < from.length && same < to.length && from[same] === to[same]) same++;
    const path = [...from.slice(same).map(() => ".."), ...to.slice(same)].join("/") || ".";
    const quote = (t: string) => (/^[\w./@+-]+$/.test(t) ? t : `"${t}"`);
    return `${said} To use it, run \`sysml add ${quote(other.info?.name ?? a)} --path ${quote(path)}\` in the folder of ${b}.`;
  }

  missingFrom(target: string | { uri: string }, e: Element): string | undefined {
    if (this.entries.length < 2) return undefined;
    const [mine, other] = [this.entryFor(target), this.entryFor(e)];
    if (mine === other || elementIn(mine.index, e)) return undefined;
    return this.notADependency(e.qualifiedName ?? e.name ?? e.kind, other, mine);
  }

  /** The name of a project, or its root when another one has the same name. */
  private nameOf(e: Entry): string {
    const root = (e.info?.root ?? "").replace(/[\\/]+$/, "");
    const short = (x: Entry) => x.info?.name ?? ((x.info?.root ?? "").replace(/[\\/]+$/, "").split(/[\\/]/).pop() || "project");
    return this.entries.filter((x) => short(x) === short(e)).length > 1 && root ? root : short(e);
  }

  /** The project with this root, or with this name when no other has it (D244). */
  private entryOf(root: string): Entry | undefined {
    const r = root.replace(/[\\/]+$/, "");
    return this.entries.find((e) => typeof e.info?.root === "string" && e.info.root.replace(/[\\/]+$/, "") === r) ?? this.entries.find((e) => e.info && this.nameOf(e) === root);
  }

  readerForProject(root: string): ServerIndex | undefined {
    return this.entryOf(root)?.index;
  }

  projectNameOf(root: string): string | undefined {
    const e = this.entryOf(root);
    return e && this.nameOf(e);
  }

  projectName(target: string | { uri: string }): string | undefined {
    if (this.entries.length < 2) return undefined;
    return this.nameOf(this.entryFor(target));
  }

  /** Every index, to ask each one (a change of a file reaches every model that holds it). */
  readers(): readonly ServerIndex[] {
    return this.entries.map((e) => e.index);
  }

  private owned(index: ServerIndex, uri: string): boolean {
    return this.entries.length < 2 || this.entryFor(uri).index === index;
  }

  // ---- ServerIndex surface ---------------------------------------------------------------------------------------

  get ready(): Promise<void> {
    return this.whenReady();
  }

  async whenReady(): Promise<void> {
    await this.bootstrap;
    await this.refreshing;
    await Promise.all(this.entries.map((e) => e.index.whenReady()));
  }

  reload(): Promise<void> {
    return Promise.all(this.entries.map((e) => e.index.reload())).then(() => undefined);
  }

  expectFiles(created: readonly string[], removed: readonly string[]): void {
    // A new file is waited for in its own project only: the others may never hold it.
    for (const e of this.entries) e.index.expectFiles(created.filter((u) => this.owned(e.index, u)), removed);
  }

  changedOnDisk(key: string): void {
    for (const e of this.entries) e.index.changedOnDisk(key);
  }

  async settled(timeoutMs = 5000, verifyDisk = false): Promise<void> {
    await this.refreshing;
    await Promise.all(this.entries.map((e) => e.index.settled(timeoutMs, verifyDisk)));
  }

  get revision(): number {
    return this.base + this.entries.reduce((n, e) => n + e.index.revision, 0);
  }

  pendingDetails(): string[] {
    return [];
  }

  uris(): string[] {
    const only = this.entries[0];
    if (this.entries.length === 1 && only) return only.index.uris();
    const out = new Set<string>();
    for (const e of this.entries) for (const u of e.index.uris()) out.add(u);
    return [...out];
  }

  textOf(uri: string): string | undefined {
    if (this.entries.length === 0) return undefined;
    return this.entryFor(uri).index.textOf(uri);
  }

  getDocument(uri: string): DocumentState | undefined {
    if (this.entries.length === 0) return undefined;
    return this.entryFor(uri).index.getDocument(uri);
  }

  isReadOnly(target: string | Element): boolean {
    if (this.entries.length === 0) return typeof target === "string" ? isLibraryUri(target) : isLibraryUri(target.uri);
    return this.entryFor(target as string | { uri: string }).index.isReadOnly(target);
  }

  resolve(nameText: string, from: Element): Element | undefined {
    return this.entryFor(from).index.resolve(nameText, from);
  }

  resolveAll(nameText: string, from: Element): Element[] {
    return this.entryFor(from).index.resolveAll(nameText, from);
  }

  /** Each project's elements of this name, once (an element of a dependency counts for its own project). */
  findByQualifiedName(qn: string): readonly Element[] {
    const only = this.entries[0];
    if (this.entries.length === 1 && only) return only.index.findByQualifiedName(qn);
    const out: Element[] = [];
    for (const e of this.entries) for (const x of e.index.findByQualifiedName(qn)) if (isLibraryUri(x.uri) ? e === this.entries[0] : this.owned(e.index, x.uri)) out.push(x);
    return out;
  }

  /** References from other documents into `uri`, from the model of the project that holds each one. */
  referencesInto(uri: string): { uri: string; count: number }[] {
    const only = this.entries[0];
    if (this.entries.length === 1 && only) return only.index.referencesInto(uri);
    const per = new Map<string, number>();
    for (const e of this.entries) for (const r of e.index.referencesInto(uri)) if (this.owned(e.index, r.uri)) per.set(r.uri, (per.get(r.uri) ?? 0) + r.count);
    return [...per].map(([u, count]) => ({ uri: u, count }));
  }

  onDidChange(listener: (e: ModelChangeEvent) => void): Disposable {
    this.listeners.add(listener);
    return { dispose: () => void this.listeners.delete(listener) };
  }

  dispose(): void {
    this.disposed = true;
    this.unsubscribe?.();
    for (const s of this.subs) s.dispose();
    for (const e of this.entries) e.index.dispose();
    this.listeners.clear();
  }
}
