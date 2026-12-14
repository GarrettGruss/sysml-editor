import { antlrDocumentParser } from "./antlr-parser.js";
import { kermlOutlineParser } from "./kerml-outline.js";
import { isLibraryUri } from "./library-uri.js";
import { Resolver } from "./resolve.js";
import {
  emptyModel,
  type DetailsProvider,
  type DetailsReply,
  type DocumentModel,
  type DocumentParser,
  type DocumentState,
  type Element,
  type ModelSyntaxError,
  type ParsedDocument,
} from "./types.js";

/** Picks the parser by file extension: `.kerml` uses the outline indexer, anything else ANTLR. */
export const defaultDocumentParser: DocumentParser = (uri, text, opts) => {
  const path = uri.split(/[?#]/, 1)[0]!.toLowerCase();
  return path.endsWith(".kerml") ? kermlOutlineParser(uri, text) : antlrDocumentParser(uri, text, opts);
};

export const DETAILS_UNAVAILABLE_MESSAGE = "Syntax error (details unavailable)";

export interface ModelIndexOptions {
  /**
   * Computes precise results for texts that fail the parser's fast path. When given, the parser
   * is called with `fastOnly` and never blocks on a slow parse; when absent, every parse is the
   * full synchronous one (tests, scripts).
   */
  details?: DetailsProvider;
  /** Test hook: called with the each resolver scope lookup, with the number of candidates it returned (resolution work). */
  onLookup?: (candidates: number) => void;
}

export interface ModelChangeEvent {
  /** URIs whose model or error state changed (removed documents included). */
  uris: string[];
}

/**
 * The read side of a model that the Model view, the Properties view and the element-detail consumers (inherited
 * members, related groups, expression labels) use. `ModelIndex` is one; with `sysml.core: rust` the client's mirror of
 * the server's model (`ServerIndex`, src/client/server-index.ts) is the other, so those consumers never build the TS index.
 */
export type ModelReader = Pick<ModelIndex, "uris" | "getDocument" | "onDidChange" | "resolve" | "resolveAll" | "findByQualifiedName" | "isReadOnly" | "settled" | "pendingDetails"> & { readonly revision: number };

export interface Disposable {
  dispose(): void;
}

interface Entry {
  text: string;
  model: DocumentModel;
  errors: ModelSyntaxError[];
  everParsedCleanly: boolean;
  /** Sequence number of `text`; increases on every change. */
  version: number;
  detailsPending: boolean;
}

let nextVersion = 1;

/**
 * Library packages that the extension bundles but that are not part of the standard SysML library. A workspace
 * document that declares a root package of the same name shadows the bundled one entirely: name resolution,
 * qualified-name lookup and everything built on them see only the workspace declaration, so a copy of the package in
 * the workspace (e.g. `sysml.copyDocumentAnnotations`) is never ambiguous with the bundled copy.
 */
export const SHADOWABLE_LIBRARY_PACKAGES: ReadonlySet<string> = new Set(["DocumentAnnotations"]);

/**
 * Holds the models of many documents, keyed by URI string, with a workspace-wide qualified-name
 * index and name resolution. Synchronous and free of debouncing; callers (the VS Code adapter)
 * decide when to call `setDocument`.
 */
export class ModelIndex {
  private readonly docs = new Map<string, Entry>();
  private readonly byQn = new Map<string, Element[]>();
  private readonly roots = new Map<string, Element[]>();
  private readonly listeners = new Set<(e: ModelChangeEvent) => void>();
  private readonly resolver: Resolver;
  private readonly details?: DetailsProvider;
  private readonly onLookup?: (candidates: number) => void;
  /** Last text per URI that was parsed synchronously because details were unavailable, with its result. */
  private readonly syncResolved = new Map<string, { text: string; parsed: ParsedDocument }>();
  private readonly inFlight = new Set<Promise<void>>();
  /** Set on forks: the key arrays that are still shared with the original index (copy before writing). */
  private shared?: { byQn: Set<string>; roots: Set<string> };
  /** Bumped by every change of any document; derived caches (inherited members) are valid for one revision. */
  revision = 0;

  constructor(
    private readonly parser: DocumentParser = defaultDocumentParser,
    opts: ModelIndexOptions = {},
  ) {
    this.details = opts.details;
    this.onLookup = opts.onLookup;
    this.resolver = new Resolver({
      modelOf: (uri) => this.docs.get(uri)?.model,
      rootsNamed: (name) => this.counted(this.unshadowed(name, this.roots.get(name) ?? [])),
      withQualifiedName: (qn) => this.counted(this.unshadowed(qn.split("::")[0]!, this.byQn.get(qn) ?? [])),
    });
  }

  /**
   * Parse `text` and (re)build the model for `uri`. On syntax errors the last good model is kept
   * (empty if there never was one) and the errors are recorded.
   */
  setDocument(uri: string, text: string): void {
    if (this.apply(uri, text)) this.emit([uri]);
  }

  /**
   * Offer an already parsed result for `uri`; it is used instead of parsing when the document is
   * next set to exactly `text`. Used by the library cache.
   */
  seedParsed(uri: string, text: string, parsed: ParsedDocument): void {
    this.syncResolved.set(uri, { text, parsed });
  }

  /** Several documents with a single change event. */
  setDocuments(entries: Iterable<[uri: string, text: string]>): void {
    const changed: string[] = [];
    for (const [uri, text] of entries) if (this.apply(uri, text)) changed.push(uri);
    if (changed.length) this.emit(changed);
  }

  removeDocument(uri: string): boolean {
    const e = this.docs.get(uri);
    if (!e) return false;
    this.clearResolver();
    this.invalidateResolver(uri, e.model);
    this.unindex(e.model);
    this.docs.delete(uri);
    this.syncResolved.delete(uri);
    this.emit([uri]);
    return true;
  }

  getDocument(uri: string): DocumentState | undefined {
    const e = this.docs.get(uri);
    if (!e) return undefined;
    return {
      uri,
      text: e.text,
      model: e.model,
      errors: e.errors,
      stale: e.errors.length > 0,
      everParsedCleanly: e.everParsedCleanly,
      detailsPending: e.detailsPending,
    };
  }

  /**
   * A copy of this index in which the given documents have the given texts (parsed synchronously,
   * no details provider). Unchanged documents are shared, not re-parsed; the original is not
   * modified. Used to check what an edit would do before it is applied.
   */
  withTexts(changes: ReadonlyMap<string, string>): ModelIndex {
    const f = new ModelIndex(this.parser);
    for (const [uri, e] of this.docs) f.docs.set(uri, { ...e });
    for (const [k, v] of this.byQn) f.byQn.set(k, v);
    for (const [k, v] of this.roots) f.roots.set(k, v);
    f.shared = { byQn: new Set(this.byQn.keys()), roots: new Set(this.roots.keys()) };
    for (const [uri, text] of changes) f.apply(uri, text);
    return f;
  }

  /** Bumps the revision. The resolver memo is not cleared here; `invalidateResolver` drops what a model change affects. */
  private clearResolver(): void {
    this.revision++;
  }

  private invalidateResolver(uri: string, ...models: (DocumentModel | undefined)[]): void {
    const names: string[] = [];
    for (const m of models) for (const r of m?.roots ?? []) names.push(...[r.name, r.shortName].filter((n): n is string => n !== undefined));
    this.resolver.invalidate([uri], names);
  }

  private counted(list: readonly Element[]): readonly Element[] {
    this.onLookup?.(list.length);
    return list;
  }

  /** The array for `key` in one of the maps, copied first when the original index still shares it. */
  private writable(which: "byQn" | "roots", key: string): Element[] | undefined {
    const map = this[which];
    const a = map.get(key);
    if (a && this.shared?.[which].delete(key)) {
      const copy = [...a];
      map.set(key, copy);
      return copy;
    }
    return a;
  }

  /** True for standard-library documents and the elements in them (read-only content). */
  isReadOnly(target: string | Element): boolean {
    return isLibraryUri(typeof target === "string" ? target : target.uri);
  }

  uris(): string[] {
    return [...this.docs.keys()];
  }

  /** All elements with this qualified name (more than one when a package is declared in several files). */
  findByQualifiedName(qn: string): readonly Element[] {
    return this.unshadowed(qn.split("::")[0]!, this.byQn.get(qn) ?? []);
  }

  /** `list` without the bundled library declarations of the root package `root` when a workspace document declares it too. */
  private unshadowed(root: string, list: readonly Element[]): readonly Element[] {
    if (!SHADOWABLE_LIBRARY_PACKAGES.has(root) || list.length < 2 || !list.some((e) => isLibraryUri(e.uri))) return list;
    if (!(this.roots.get(root) ?? []).some((r) => !isLibraryUri(r.uri))) return list;
    return list.filter((e) => !isLibraryUri(e.uri));
  }

  /** Resolve a name as written in the source from the point of view of `from`. */
  resolve(nameText: string, from: Element): Element | undefined {
    return this.resolver.resolve(nameText, from);
  }

  /** All candidates for a name in priority order (see `Resolver.resolveAll`); more than one means ambiguity. */
  resolveAll(nameText: string, from: Element): Element[] {
    return this.resolver.resolveAll(nameText, from);
  }

  /** URIs whose error details are still being computed. */
  pendingDetails(): string[] {
    return [...this.docs].filter(([, e]) => e.detailsPending).map(([u]) => u);
  }

  /** Resolves when no detail request is outstanding (including ones started meanwhile). */
  /** The arguments are the server index's (timeout, check the files on disk); this index has neither. */
  async settled(_timeoutMs?: number, _verifyDisk?: boolean): Promise<void> {
    while (this.inFlight.size > 0) await Promise.all([...this.inFlight]);
  }

  onDidChange(listener: (e: ModelChangeEvent) => void): Disposable {
    this.listeners.add(listener);
    return { dispose: () => void this.listeners.delete(listener) };
  }

  // ---------------------------------------------------------------- internals

  private apply(uri: string, text: string): boolean {
    this.clearResolver();
    const old = this.docs.get(uri);
    if (old && old.text === text) return false;
    let parsed;
    const cached = this.syncResolved.get(uri);
    try {
      // Library texts are known to be valid and are never edited: always allow the LL retry.
      parsed = cached && cached.text === text ? cached.parsed : this.parser(uri, text, this.details ? { fastOnly: true, fullContextRetry: isLibraryUri(uri) } : undefined);
    } catch (e) {
      parsed = { model: emptyModel(uri), errors: [{ line: 0, column: 0, message: `internal parser error: ${String(e)}` }] };
    }
    const version = nextVersion++;
    const pending = !!parsed.detailsPending && !!this.details;
    if (parsed.errors.length === 0 && !parsed.detailsPending) {
      this.setClean(uri, text, version, parsed.model, old);
    } else {
      // Keep the last good model (or an empty one); only the text and errors change.
      const model = old?.model ?? emptyModel(uri);
      this.docs.set(uri, {
        text,
        model,
        errors: parsed.errors,
        everParsedCleanly: old?.everParsedCleanly ?? false,
        version,
        detailsPending: pending,
      });
      if (pending) this.requestDetails(uri, version, text);
    }
    return true;
  }

  private setClean(uri: string, text: string, version: number, model: DocumentModel, old: Entry | undefined): void {
    this.invalidateResolver(uri, old?.model, model);
    if (old) this.unindex(old.model);
    this.index(model);
    this.docs.set(uri, { text, model, errors: [], everParsedCleanly: true, version, detailsPending: false });
  }

  private requestDetails(uri: string, version: number, text: string): void {
    let reply: Promise<DetailsReply | undefined>;
    try {
      reply = this.details!.request({ uri, version, text });
    } catch (e) {
      reply = Promise.reject(e);
    }
    const p = reply.then(
      (r) => this.onDetails(uri, version, r),
      (e) => {
        console.error("details provider failed:", e);
        this.onDetails(uri, version, undefined);
      },
    );
    this.inFlight.add(p);
    void p.finally(() => this.inFlight.delete(p));
  }

  /** Applies a reply unless the document changed (or went away) since the request. */
  private onDetails(uri: string, version: number, r: DetailsReply | undefined): void {
    const e = this.docs.get(uri);
    if (!e || e.version !== version || !e.detailsPending) return;
    this.clearResolver();
    if (!r) {
      // Details are unavailable: parse exactly, once, on this thread (a one-off slow path) so the
      // outcome is always correct.
      const parsed = this.syncFallback(uri, e.text);
      if (parsed && parsed.errors.length === 0 && !parsed.detailsPending) {
        this.setClean(uri, e.text, version, parsed.model, e);
      } else {
        e.errors = parsed && parsed.errors.length > 0 && !parsed.detailsPending ? parsed.errors : e.errors.map((x) => ({ ...x, message: DETAILS_UNAVAILABLE_MESSAGE }));
        e.detailsPending = false;
      }
    } else if (r.errors.length === 0 && r.model) {
      this.setClean(uri, e.text, version, r.model, e);
    } else {
      e.errors = r.errors.length > 0 ? r.errors : e.errors;
      e.detailsPending = false;
    }
    this.emit([uri]);
  }

  private syncFallback(uri: string, text: string): ParsedDocument | undefined {
    const c = this.syncResolved.get(uri);
    if (c && c.text === text) return c.parsed;
    console.warn(`sysml: syntax error details unavailable for ${uri}; parsing synchronously on the main thread`);
    try {
      const parsed = this.parser(uri, text);
      this.syncResolved.set(uri, { text, parsed });
      return parsed;
    } catch (err) {
      console.error("synchronous fallback parse failed:", err);
      return undefined;
    }
  }

  private index(model: DocumentModel): void {
    const add = (which: "byQn" | "roots", key: string, e: Element) => {
      const a = this.writable(which, key);
      if (a) a.push(e);
      else this[which].set(key, [e]);
    };
    const walk = (e: Element) => {
      if (e.qualifiedName !== undefined) add("byQn", e.qualifiedName, e);
      for (const m of e.members) walk(m);
    };
    for (const r of model.roots) {
      if (r.name !== undefined) add("roots", r.name, r);
      if (r.shortName !== undefined && r.shortName !== r.name) add("roots", r.shortName, r);
      walk(r);
    }
  }

  private unindex(model: DocumentModel): void {
    const drop = (which: "byQn" | "roots", key: string, e: Element) => {
      const a = this.writable(which, key);
      if (!a) return;
      const i = a.indexOf(e);
      if (i >= 0) a.splice(i, 1);
      if (a.length === 0) this[which].delete(key);
    };
    const walk = (e: Element) => {
      if (e.qualifiedName !== undefined) drop("byQn", e.qualifiedName, e);
      for (const m of e.members) walk(m);
    };
    for (const r of model.roots) {
      if (r.name !== undefined) drop("roots", r.name, r);
      if (r.shortName !== undefined) drop("roots", r.shortName, r);
      walk(r);
    }
  }

  private emit(uris: string[]): void {
    this.clearResolver();
    for (const l of [...this.listeners]) {
      try {
        l({ uris });
      } catch (e) {
        console.error("ModelIndex listener threw:", e);
      }
    }
  }
}

export * from "./types.js";
export { kermlOutlineParser, buildKermlOutline } from "./kerml-outline.js";
export { LIBRARY_URI_SCHEME, isLibraryUri } from "./library-uri.js";
export { loadLibrary } from "./library.js";
export { loadLibraryChunked } from "./library.js";
export * from "./behavior.js";
export { buildDocumentModel, documentFromParse, mapSyntaxErrors } from "./antlr-builder.js";
export { antlrDocumentParser, DETAILS_PENDING_MESSAGE } from "./antlr-parser.js";
export { serializeModel, deserializeModel, type SerializedModel } from "./serialize.js";
export { quoteName, unquoteName, splitQualified, processDocComment } from "./names.js";
export { inheritedMembers, inheritedFrom, inheritedVia, isInheritedIn, supertypesOf, locate, type InheritedMember, type Located } from "./inherited.js";
export { isVariation, isVariant, variantsOf, leadingWords, findVariationPoint, variantName } from "./variability.js";
