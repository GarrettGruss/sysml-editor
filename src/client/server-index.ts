/**
 * `ServerIndex`: the client's mirror of the Rust server's element model (#536).
 *
 * The Model view, the Properties view and the element-detail consumers (inherited members, related groups, expression
 * labels, cursor sync, selection restore) read the model synchronously, many times per refresh, through the read side of
 * the model (`ModelReader`: `uris`, `getDocument`, `resolve`, `findByQualifiedName`, `revision`, `onDidChange`). A
 * request per read would make every tree expansion a round trip, so this module keeps a cache instead:
 *
 * - `model/documents` returns whole documents as the TypeScript `Element` shape (all members, ranges as UTF-16
 *   offsets, short-name range, payload types, expression refs, scope names, documentation) with element indices for
 *   owner and members, plus `resolved`: the server's resolution of every name an element writes (types, supertypes,
 *   ends, payload types, alias and import targets, expression refs) as `[uri, element index]`, and for a target in
 *   another workspace document also its qualified name.
 * - The cache loads every workspace document and the standard library once (`ready`), then on `model/changed` fetches
 *   the changed and affected documents again and fires `onDidChange` with their keys. Affected are the documents whose
 *   resolutions may differ; one whose targets only moved within a changed document is not sent again, and its targets are
 *   found by qualified name (`lookup`). A notification without documents (a restarted server) reloads everything.
 * - `resolve` answers from the element's `resolved` table, then its owners' (a name written in an owner's scope),
 *   then by qualified name. The TypeScript resolver is not used: the server's resolution is the one shown.
 * - A document with syntax errors keeps its last good model (`stale`), as the TypeScript index does; a document that
 *   never parsed cleanly has an empty model. Error details are final (`detailsPending` is always false).
 *
 * Pure: no `vscode` import. The extension supplies the request source, the key function (index keys are `uriKey`
 * strings) and the include predicate (`sysml.exclude`, `.sysml` only, as the TypeScript scan).
 */
import type { DocumentState, Element, ModelSyntaxError, SourceRange } from "../shared/model/types.js";
import type { ModelChangeEvent, ModelReader, Disposable } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { ModelChanged } from "./model-requests.js";

interface RangeDto {
  start: { offset: number; line: number; column: number };
  end: { offset: number; line: number; column: number };
}

/** One element of a `model/documents` answer (the TypeScript `Element`, with indices for owner and members). */
export interface ServerElementDto {
  kind: string;
  isDefinition: boolean;
  isUsage: boolean;
  isReference: boolean;
  name: string | null;
  shortName: string | null;
  nameImplicit: boolean;
  qualifiedName: string | null;
  owner: number | null;
  members: number[];
  types: string[];
  typeNames: string[];
  typeConjugated: boolean[];
  payloadTypes: string[];
  specializes: string[];
  subsets: string[];
  redefines: string[];
  references: string[];
  ends: string[];
  multiplicity: string | null;
  direction: "in" | "out" | "inout" | null;
  visibility: "public" | "private" | "protected" | null;
  aliasFor: string | null;
  importInfo: { target: string; wildcard: boolean; recursive: boolean; all: boolean } | null;
  documentation: string | null;
  range: RangeDto;
  nameRange: RangeDto | null;
  shortNameRange: RangeDto | null;
  bodyRange: RangeDto | null;
  expressionRefs: { name: string; range: RangeDto }[];
  scopeNames: string[];
  /** Name text to `[uri, element index, qualified name]`; the last only for a target in another workspace document. */
  resolved: Record<string, [string, number, (string | null)?]>;
}

export interface ServerDocumentDto {
  uri: string;
  library: boolean;
  text: string | null;
  errors: ModelSyntaxError[];
  roots: number[];
  elements: ServerElementDto[];
}

export interface DocumentsResult {
  revision: number;
  documents: ServerDocumentDto[];
  missing: string[];
}

export interface ServerIndexSource {
  request<T>(method: string, params: unknown): Promise<T>;
  onChanged(listener: (e: ModelChanged) => void): () => void;
}

export interface ServerIndexOptions {
  /** The index key of a URI the server sends (`uriKey`). */
  key(uri: string): string;
  /** Whether a workspace document belongs in the model (`.sysml`, not excluded). Library documents always do. */
  include(key: string): boolean;
  /**
   * Whether an included document is a manifest dependency (bundled `sysml-dependency:` text, or a model file outside every
   * workspace folder). Such documents resolve names but are read-only: `isReadOnly` is true, so they are not listed as
   * workspace content, and they are never read from disk (`sysml-dependency:` is not a file system scheme).
   */
  dependency?(key: string): boolean;
  /** With several projects: whether a document is one of this project's own. Its elements come before those of a dependency with the same name. */
  own?(key: string): boolean;
  log?: (m: string) => void;
  /**
   * The text the editors hold for each open document (key to text). `settled()` also waits until the server's model has
   * that text for every document it already knows, so a read after an edit sees the edit, not the model before it.
   */
  editorTexts?(): ReadonlyMap<string, string>;
  /** The text of a file on disk (for `changedOnDisk`); undefined when it cannot be read. */
  readDisk?(key: string): Promise<string | undefined>;
  /** The project (its root) this index mirrors; sent as `project` with every request. Absent while the workspace has one project. */
  project?: string;
  /**
   * Another index whose library documents this one uses instead of loading them again (D249): the standard library is
   * the same for every project and large. That index must have loaded them (`project` unset or the first one).
   */
  libraryFrom?: ServerIndex;
  /** First-load attempts before `ready` reports the server as not ready (default 240). */
  retries?: number;
  /** Milliseconds between first-load attempts (default 250). */
  retryDelayMs?: number;
}

/** What consumers see while the server has not answered the first load. */
export const SERVER_NOT_READY = "SysML language server is not ready";

/** One name an element writes, as the server resolved it. */
interface Target {
  key: string;
  /** The target's index in its document as the server held that document then. */
  idx: number;
  /** The load that brought this resolution. */
  gen: number;
  /** The target's qualified name; undefined when it has none. */
  qn: string | undefined;
  /** Set when several elements of the document have that name: which of how many it is (`of` 0: not known). */
  dup?: { nth: number; of: number };
}

interface Doc {
  state: DocumentState;
  /** The load that built `elements`; a resolution made before a later rebuild finds its target by name, not by index. */
  gen: number;
  /** The document's resolution tables as the server sent them, to tell a refetch that changed only resolutions. */
  resolvedSig: string;
  /** Elements by server index (the current text's; the shown model may be an older, stale one). */
  elements: Element[];
  /** `elements` by qualified name, built on the first resolution from another document that needs it (`named`). */
  byQn?: Map<string, Element[]>;
}

const range = (r: RangeDto): SourceRange => ({ start: { ...r.start }, end: { ...r.end } });

export class ServerIndex implements ModelReader {
  /** Set by `ModelReaders` when the workspace has several projects. */
  explainMissing?: (qn: string) => string | undefined;
  private readonly docs = new Map<string, Doc>();
  /** The index whose library documents this one reads (`ServerIndexOptions.libraryFrom`). */
  private readonly lib: ServerIndex | undefined;
  /** Keys of the manifest dependency documents (read-only, see `ServerIndexOptions.dependency`). */
  private readonly deps = new Set<string>();
  private readonly excluded = new Map<string, string>();
  private readonly listeners = new Set<(e: ModelChangeEvent) => void>();
  /** Per element: name text to what the server resolved it to. */
  private readonly resolved = new WeakMap<Element, Record<string, Target>>();
  /** Number of the current load; a document built by it carries it as `gen`. */
  private gen = 0;
  private byQn: Map<string, Element[]> | undefined;
  private queue: Promise<void> = Promise.resolve();
  private readonly unsubscribe: () => void;
  private disposed = false;
  revision = 0;
  /** Whether the first load (workspace and library) has come in. */
  private loaded = false;
  private readonly initial: Promise<void>;

  /**
   * Resolves when the first load (workspace and library) is in. Read per use: after the retries gave up it tries the load
   * once more and rejects with "SysML language server is not ready" while the server is down, so a later call succeeds
   * once the server has recovered.
   */
  get ready(): Promise<void> {
    return this.whenReady();
  }

  async whenReady(): Promise<void> {
    await this.initial;
    if (!this.loaded) await this.enqueue(() => this.loadFirst());
    if (!this.loaded) throw new Error(SERVER_NOT_READY);
  }

  /** One attempt at the first load; a failure is logged and leaves the index not loaded. */
  private async loadFirst(): Promise<void> {
    if (this.loaded || this.disposed) return;
    try {
      if (this.lib) await this.lib.whenReady();
      await this.load({ library: !this.lib }, true, !!this.lib);
      this.loaded = true;
    } catch (err) {
      this.opts.log?.(`model/documents failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  constructor(private readonly source: ServerIndexSource, private readonly opts: ServerIndexOptions) {
    this.lib = opts.libraryFrom;
    // The server may still be starting: the first load tries again until it answers (or the index is disposed, or the
    // retries run out; a later call or a model/changed notification then tries again).
    this.initial = this.enqueue(async () => {
      for (let i = 0; i < (opts.retries ?? 240) && !this.loaded && !this.disposed; i++) {
        if (i > 0) await new Promise((r) => setTimeout(r, opts.retryDelayMs ?? 250));
        await this.loadFirst();
      }
    });
    this.unsubscribe = source.onChanged((e) => {
      const uris = [...new Set([...e.changed, ...e.affected])];
      // Not loaded yet (the server was down): the notification is the sign it is back, so load everything.
      if (!this.loaded) return void this.enqueue(() => this.loadFirst());
      // No documents named: a restarted server; the library is static, so only the workspace is fetched again.
      void this.enqueue(() => (uris.length ? this.load({ uris }, false) : this.load({ library: false }, true, true)));
    });
  }

  /** Fetch every document again (the Refresh command). */
  reload(): Promise<void> {
    return this.enqueue(() => this.load({ library: false }, true, true));
  }

  /** Files the extension just created (true) or removed (false): `settled()` waits until the server's model reflects them. */
  private readonly expected = new Map<string, boolean>();

  /** The extension wrote or deleted these files; the server learns of them from the file watcher, so `settled()` waits for it. */
  expectFiles(created: readonly string[], removed: readonly string[]): void {
    for (const u of created) this.expected.set(u, true);
    for (const u of removed) this.expected.set(u, false);
  }

  /** Files changed on disk (the file watcher): `settled()` waits until the server's model has their text. */
  private readonly onDisk = new Set<string>();

  changedOnDisk(key: string): void {
    if (this.opts.readDisk) this.onDisk.add(key);
  }

  /** Resolves once every fetch started so far is applied and the files named by `expectFiles` are (or are no longer) in the model. */
  async settled(timeoutMs = 5000, verifyDisk = false): Promise<void> {
    await this.queue;
    const end = Date.now() + timeoutMs;
    // An edit reaches the server as a document change and comes back as `model/changed`: until then the model is the old one.
    const behind = (): boolean => {
      const texts = this.opts.editorTexts?.();
      if (!texts) return false;
      for (const [u, t] of texts) {
        const have = this.textOf(u);
        if (have !== undefined && have !== t) return true;
      }
      return false;
    };
    const met = (): boolean => {
      for (const [u, want] of this.expected) if ((this.textOf(u) !== undefined) === want) this.expected.delete(u);
      return this.expected.size === 0 && !behind();
    };
    // Files changed on disk and not open in an editor: the server reads them through its own watcher, later.
    const disk = new Map<string, string>();
    // A caller that must not plan from old text (the DoDAF plan) asks for every model file to be compared with disk: a file an
    // agent wrote a moment ago may not have reached the watcher yet.
    if (verifyDisk && this.opts.readDisk) for (const u of this.docs.keys()) if (!this.isReadOnly(u)) this.onDisk.add(u);
    for (const u of [...this.onDisk]) {
      this.onDisk.delete(u);
      if (this.opts.editorTexts?.().has(u)) continue;
      const t = await this.opts.readDisk?.(u);
      if (t !== undefined && this.textOf(u) !== undefined) disk.set(u, t);
    }
    const diskBehind = (): boolean => [...disk].some(([u, t]) => this.textOf(u) !== undefined && this.textOf(u) !== t);
    while ((!met() || diskBehind()) && Date.now() < end && !this.disposed) {
      await new Promise((r) => setTimeout(r, 20));
      await this.queue;
    }
    if (behind()) this.opts.log?.("rust core: the server did not catch up with the editors in time");
    if (this.expected.size) {
      this.opts.log?.(`rust core: the server did not report ${[...this.expected.keys()].join(", ")} in time`);
      this.expected.clear();
    }
  }

  pendingDetails(): string[] {
    return [];
  }

  uris(): string[] {
    return this.lib ? [...this.docs.keys(), ...this.libraryKeys()] : [...this.docs.keys()];
  }

  /** The library documents another index holds for this one. */
  private libraryKeys(): string[] {
    return this.lib ? [...this.lib.docs.keys()].filter(isLibraryUri) : [];
  }

  /** A document of this model, or a library document of the index this one shares them with. */
  private docOf(key: string): Doc | undefined {
    return this.docs.get(key) ?? (this.lib && isLibraryUri(key) ? this.lib.docs.get(key) : undefined);
  }

  private tableOf(e: Element): Record<string, Target> | undefined {
    return this.resolved.get(e) ?? this.lib?.resolved.get(e);
  }

  /** The server's text of a document, including documents left out of the model by the include predicate. */
  textOf(uri: string): string | undefined {
    return this.docOf(uri)?.state.text ?? this.excluded.get(uri);
  }

  getDocument(uri: string): DocumentState | undefined {
    return this.docOf(uri)?.state;
  }

  isReadOnly(target: string | Element): boolean {
    const uri = typeof target === "string" ? target : target.uri;
    return isLibraryUri(uri) || this.deps.has(uri);
  }

  findByQualifiedName(qn: string): readonly Element[] {
    if (!this.byQn) {
      this.byQn = new Map();
      const own = this.opts.own;
      const docs = [...this.docs.entries()];
      const ordered = own ? [...docs.filter(([k]) => own(k)), ...docs.filter(([k]) => !own(k))] : docs;
      for (const [, d] of ordered) for (const r of d.state.model.roots) this.addQn(r);
      for (const k of this.libraryKeys()) for (const r of this.lib!.docs.get(k)!.state.model.roots) this.addQn(r);
    }
    return this.byQn.get(qn) ?? [];
  }

  /**
   * The server's resolution of a name `from` writes, or that one of its direct members writes (the reference scan resolves
   * a member's names from its owner). Nothing else is guessed: a name the server did not resolve resolves to nothing.
   */
  resolve(nameText: string, from: Element): Element | undefined {
    const own = this.lookup(from, nameText);
    if (own !== null) return own;
    for (const m of from.members) {
      const hit = this.lookup(m, nameText);
      if (hit !== null) return hit;
    }
    return undefined;
  }

  /**
   * References from other workspace documents into `uri`, counted from the server's resolutions only (one per element and
   * name written): what Delete File reports with the Rust core.
   */
  referencesInto(uri: string): { uri: string; count: number }[] {
    const per = new Map<string, number>();
    for (const [key, d] of this.docs) {
      if (key === uri || isLibraryUri(key)) continue;
      for (const e of d.elements) {
        const table = this.resolved.get(e);
        if (!table) continue;
        for (const [name, hit] of Object.entries(table)) {
          // Only whole written names (not the `::` prefixes the table also holds for the reference scan).
          if (hit.key !== uri || !isWritten(e, name)) continue;
          if (this.lookup(e, name)) per.set(key, (per.get(key) ?? 0) + 1);
        }
      }
    }
    return [...per].map(([u, count]) => ({ uri: u, count }));
  }

  /**
   * `undefined` when the table has the name but its target is gone (never a wrong element); `null` when it lacks it.
   * The index points into the target document as the server held it when it answered. The document held here can be a
   * later one (rebuilt since, while the referring document was not affected: the reference still means the same element)
   * or, for a moment, an earlier one (an edit whose `model/changed` is still queued). So the index counts only when the
   * element there has the name the server gave; else the target is found by that name.
   */
  private lookup(e: Element, nameText: string): Element | undefined | null {
    const hit = this.tableOf(e)?.[nameText];
    if (!hit) return null;
    const doc = this.docOf(hit.key);
    if (!doc) return undefined;
    if (doc.gen <= hit.gen) {
      const at = doc.elements[hit.idx];
      if (at?.qualifiedName === hit.qn) return at;
    }
    if (hit.qn === undefined) return undefined;
    const same = this.named(doc, hit.qn);
    // Elements of one name keep their order while their number is unchanged (another number is a change of that name, so
    // the server lists the referring document).
    if (hit.dup || same.length > 1) return hit.dup?.of === same.length ? same[hit.dup.nth] : undefined;
    return same[0];
  }

  private named(doc: Doc, qn: string): readonly Element[] {
    if (!doc.byQn) {
      doc.byQn = new Map();
      for (const t of doc.elements) {
        if (!t.qualifiedName) continue;
        const l = doc.byQn.get(t.qualifiedName);
        if (l) l.push(t);
        else doc.byQn.set(t.qualifiedName, [t]);
      }
    }
    return doc.byQn.get(qn) ?? [];
  }

  /** The resolutions of one element of the document `from`, stamped as made by this load. */
  private table(x: ServerElementDto, from: string, fresh: Map<string, Doc>): Record<string, Target> {
    const r: Record<string, Target> = {};
    for (const [name, [u, idx, qn]] of Object.entries(x.resolved)) {
      const key = isLibraryUri(u) ? u : this.opts.key(u);
      const doc = fresh.get(key) ?? this.docOf(key);
      const at = doc?.elements[idx];
      const t: Target = { key, idx, gen: this.gen, qn: qn === undefined ? at?.qualifiedName : (qn ?? undefined) };
      // The document itself and the library never change under a resolution.
      if (doc && t.qn !== undefined && key !== from && !isLibraryUri(key)) {
        const same = this.named(doc, t.qn);
        if (same.length > 1) t.dup = at && same.includes(at) ? { nth: same.indexOf(at), of: same.length } : { nth: 0, of: 0 };
      }
      r[name] = t;
    }
    return r;
  }

  resolveAll(nameText: string, from: Element): Element[] {
    const t = this.resolve(nameText, from);
    return t ? [t] : [];
  }

  onDidChange(listener: (e: ModelChangeEvent) => void): Disposable {
    this.listeners.add(listener);
    return { dispose: () => void this.listeners.delete(listener) };
  }

  dispose(): void {
    this.disposed = true;
    this.unsubscribe();
    this.listeners.clear();
  }

  private addQn(e: Element): void {
    if (e.qualifiedName) {
      const list = this.byQn!.get(e.qualifiedName);
      if (list) list.push(e);
      else this.byQn!.set(e.qualifiedName, [e]);
    }
    for (const m of e.members) this.addQn(m);
  }

  private enqueue(job: () => Promise<void>): Promise<void> {
    const next = this.queue.then(job, job).catch((err: unknown) => this.opts.log?.(`model/documents failed: ${err instanceof Error ? err.message : String(err)}`));
    this.queue = next;
    return next;
  }

  /** Fetch documents and apply them; `full` replaces the whole cache (documents not returned are gone). */
  private async load(params: { uris?: string[]; library?: boolean }, full: boolean, keepLibrary = false): Promise<void> {
    const res = await this.source.request<DocumentsResult>("model/documents", this.opts.project === undefined ? params : { ...params, project: this.opts.project });
    if (this.disposed) return;
    this.gen++;
    const changed = new Set<string>();
    let quiet = false;
    const seen = new Set<string>();
    const built: { key: string; d: ServerDocumentDto; prev: Doc | undefined; next: Doc }[] = [];
    for (const d of res.documents) {
      const key = d.library ? d.uri : this.opts.key(d.uri);
      if (!d.library && !this.opts.include(key)) {
        // Not shown (sysml.exclude), but the server reads it: a server plan may list it as a source.
        if (d.text !== null) this.excluded.set(key, d.text);
        continue;
      }
      seen.add(key);
      if (!d.library && this.opts.dependency?.(key)) this.deps.add(key);
      else this.deps.delete(key);
      const prev = this.docs.get(key);
      built.push({ key, d, prev, next: this.build(key, d, prev) });
    }
    // What each resolution names, as the element it reaches (its qualified name, else its kind and index), not as the
    // index: an edit that only moves the elements of a target document (one inserted above) leaves the documents that
    // refer into it as they were, so they are not announced and their elements stay the same objects.
    const fresh = new Map(built.map((b) => [b.key, b.next]));
    const target = (u: string, idx: number, qn?: string | null): string => {
      const k = isLibraryUri(u) ? u : this.opts.key(u);
      const t = (fresh.get(k) ?? this.docOf(k))?.elements[idx];
      return `${k}|${qn ?? (t ? (t.qualifiedName ?? `${t.kind}#${idx}`) : `?${idx}`)}`;
    };
    const sigOf = (d: ServerDocumentDto): string => JSON.stringify(d.elements.map((x) => Object.entries(x.resolved).map(([n, [u, i, qn]]) => [n, target(u, i, qn)])));
    const sigs = new Map<string, string>();
    for (const b of built) {
      // The previous signature is computed with the targets as they were (before this load replaced any of them).
      const sig = sigOf(b.d);
      sigs.set(b.key, sig);
      b.next.resolvedSig = sig;
    }
    for (const { key, d, next } of built) d.elements.forEach((x, i) => this.resolved.set(next.elements[i]!, this.table(x, key, fresh)));
    for (const { key, d, prev, next } of built) {
      // Same text, errors and resolutions (a document refetched because another changed): the views are not told, so a
      // refresh does not drop their selection for nothing.
      if (!prev || prev.state.text !== next.state.text || JSON.stringify(prev.state.errors) !== JSON.stringify(d.errors) || prev.resolvedSig !== sigs.get(key)) {
        changed.add(key);
        this.docs.set(key, next);
      } else {
        // Unchanged: the elements stay the same objects, so a consumer holding them (a selection, a running generator,
        // a set of elements compared by identity) still finds them in the model.
        // Their resolutions (the same indices) are stamped with this load, as the targets may have been rebuilt by it.
        quiet = true;
        prev.elements.forEach((e, i) => {
          this.resolved.set(e, this.resolved.get(next.elements[i]!) ?? {});
        });
      }
    }
    const gone = full ? [...this.docs.keys()].filter((k) => !seen.has(k) && !(keepLibrary && isLibraryUri(k))) : res.missing.map((u) => this.opts.key(u));
    for (const k of gone) {
      this.excluded.delete(k);
      if (this.docs.delete(k)) changed.add(k);
    }
    if (changed.size === 0 && !quiet) return;
    this.revision++;
    this.byQn = undefined;
    if (changed.size === 0) return;
    const e = { uris: [...changed] };
    for (const l of [...this.listeners]) l(e);
  }

  private build(key: string, d: ServerDocumentDto, prev: Doc | undefined): Doc {
    const els: Record<string, unknown>[] = d.elements.map((x) => {
      const e: Record<string, unknown> = {
        uri: key,
        kind: x.kind,
        isDefinition: x.isDefinition,
        isUsage: x.isUsage,
        members: [],
        types: x.types,
        typeNames: x.typeNames,
        typeConjugated: x.typeConjugated,
        specializes: x.specializes,
        subsets: x.subsets,
        redefines: x.redefines,
        references: x.references,
        ends: x.ends,
        range: range(x.range),
      };
      if (x.name !== null) e.name = x.name;
      if (x.shortName !== null) e.shortName = x.shortName;
      if (x.qualifiedName !== null) e.qualifiedName = x.qualifiedName;
      if (x.payloadTypes.length) e.payloadTypes = x.payloadTypes;
      if (x.nameImplicit) e.nameImplicit = true;
      if (x.multiplicity !== null) e.multiplicity = x.multiplicity;
      if (x.documentation !== null) e.documentation = x.documentation;
      if (x.direction !== null) e.direction = x.direction;
      if (x.isReference) e.isReference = true;
      if (x.visibility !== null) e.visibility = x.visibility;
      if (x.importInfo) e.importInfo = x.importInfo.all ? x.importInfo : { target: x.importInfo.target, wildcard: x.importInfo.wildcard, recursive: x.importInfo.recursive };
      if (x.aliasFor !== null) e.aliasFor = x.aliasFor;
      if (x.nameRange) e.nameRange = range(x.nameRange);
      if (x.shortNameRange) e.shortNameRange = range(x.shortNameRange);
      if (x.bodyRange) e.bodyRange = range(x.bodyRange);
      if (x.expressionRefs.length) e.expressionRefs = x.expressionRefs.map((r) => ({ name: r.name, range: range(r.range) }));
      if (x.scopeNames.length) e.scopeNames = x.scopeNames;
      return e;
    });
    d.elements.forEach((x, i) => {
      const e = els[i]!;
      if (x.owner !== null) e.owner = els[x.owner];
      e.members = x.members.map((m) => els[m]!);
    });
    const roots = d.roots.map((i) => els[i] as unknown as Element);
    const clean = d.errors.length === 0;
    // On syntax errors the last good model stays (as the former TypeScript index did).
    const keep = !clean && prev?.state.everParsedCleanly;
    const state: DocumentState = {
      uri: key,
      text: d.text ?? prev?.state.text ?? "",
      model: keep ? prev!.state.model : { uri: key, roots: clean ? roots : [] },
      errors: d.errors,
      stale: !clean,
      everParsedCleanly: clean || !!prev?.state.everParsedCleanly,
      detailsPending: false,
    };
    // Shown: the last good model while the text has errors. Looked up by index (other documents' resolutions): always
    // the elements of the server's current parse, which those indices refer to.
    return { state, gen: this.gen, resolvedSig: "", elements: els as unknown as Element[] };
  }
}

/** Whether `name` is written by `e` (rather than a prefix of a written name). */
function isWritten(e: Element, name: string): boolean {
  return [e.types, e.typeNames, e.specializes, e.subsets, e.redefines, e.references, e.ends, e.payloadTypes ?? []].some((l) => l.includes(name))
    || e.aliasFor === name || e.importInfo?.target === name || (e.expressionRefs ?? []).some((r) => r.name === name);
}
