/**
 * An index of the diagram files in the workspace: which diagram shows which element. The files
 * are parsed once and kept; the VS Code adapter keeps it current with a file watcher. No `vscode` import.
 */
import type { Element } from "../shared/model/types.js";
import { elementFor, readerFor, type ModelReader } from "../shared/model/reader.js";
import { parseDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import type { DiagramKind } from "../shared/diagram-format.js";
import { resolveDiagram, resolveReference, type SourceMapper } from "./resolve.js";
import type { DiagramEntry } from "./shown-in.js";

export interface DiagramHit {
  /** URI string of the diagram file. */
  uri: string;
  /** The node (or edge) that shows the element. */
  itemId: string;
}

/** A diagram whose root is a given element. */
export interface RootedDiagram {
  /** URI string of the diagram file (or of the unsaved document). */
  uri: string;
  kind: DiagramKind;
}

export class DiagramFileIndex {
  private readonly docs = new Map<string, DiagramDocument>();
  /** Files that exist but do not parse: kept (flagged), so they can be listed, but they show no element. */
  private readonly unparsed = new Set<string>();

  /** Texts stored by `setLazy` and not parsed yet: a workspace with thousands of diagrams is listed without parsing any of them. */
  private readonly pending = new Map<string, string>();

  /** Store a file's text; it is parsed when something needs its content (`get`, `showing`, `uris`, `isUnparsed`). */
  setLazy(uri: string, text: string): void {
    this.docs.delete(uri);
    this.unparsed.delete(uri);
    this.byRoot = undefined;
    this.pending.set(uri, text);
  }

  /** How many files are stored and not parsed yet. */
  get pendingCount(): number {
    return this.pending.size;
  }

  /** Files by the text of their root, for `rootedAt`: built on the first question and dropped when a file changes. */
  private byRoot: Map<string, string[]> | undefined;

  private settle(uri?: string): void {
    if (uri === undefined) {
      for (const u of [...this.pending.keys()]) this.settle(u);
      return;
    }
    const text = this.pending.get(uri);
    if (text === undefined) return;
    this.pending.delete(uri);
    this.set(uri, text);
  }

  /** Parse and store a file's text. A file that does not parse is remembered as unparsed and returns false. */
  set(uri: string, text: string): boolean {
    this.pending.delete(uri);
    this.byRoot = undefined;
    const r = parseDiagram(text);
    if (!r.ok) {
      this.docs.delete(uri);
      this.unparsed.add(uri);
      return false;
    }
    this.unparsed.delete(uri);
    this.docs.set(uri, r.doc);
    return true;
  }

  delete(uri: string): void {
    this.byRoot = undefined;
    this.pending.delete(uri);
    this.docs.delete(uri);
    this.unparsed.delete(uri);
  }

  /** URIs of the files that parse. */
  uris(): string[] {
    this.settle();
    return [...this.docs.keys()].sort();
  }

  /** URIs of every indexed file, parsed or not. */
  allUris(): string[] {
    return [...this.docs.keys(), ...this.pending.keys(), ...this.unparsed].sort();
  }

  /** Whether the file is indexed, parsed or not. */
  has(uri: string): boolean {
    return this.docs.has(uri) || this.pending.has(uri) || this.unparsed.has(uri);
  }

  isUnparsed(uri: string): boolean {
    this.settle(uri);
    return this.unparsed.has(uri);
  }

  /** Every parsed diagram (open documents replace the file's content), for `shownIn`. */
  entries(sourceOf: (diagramUri: string) => SourceMapper, overrides: ReadonlyMap<string, DiagramDocument> = new Map()): DiagramEntry[] {
    this.settle();
    const uris = new Set([...this.docs.keys(), ...overrides.keys()]);
    return [...uris].flatMap((uri) => {
      const doc = overrides.get(uri) ?? this.docs.get(uri);
      return doc ? [{ key: uri, doc, sourceOf: sourceOf(uri) }] : [];
    });
  }

  get(uri: string): DiagramDocument | undefined {
    this.settle(uri);
    return this.docs.get(uri);
  }

  /**
   * The diagrams in which `element` appears, found by resolving every file against the model.
   * `overrides` hold the in-memory content of diagrams that are open. With several projects `index` is the reader of all of them:
   * each diagram is resolved in its own project (D243).
   */
  showing(element: Element, index: ModelReader, sourceOf: (diagramUri: string) => SourceMapper, overrides: ReadonlyMap<string, DiagramDocument> = new Map()): DiagramHit[] {
    const out: DiagramHit[] = [];
    this.settle();
    const uris = new Set([...this.docs.keys(), ...overrides.keys()]);
    for (const uri of [...uris].sort()) {
      const doc = overrides.get(uri) ?? this.docs.get(uri);
      if (!doc) continue;
      const own = readerFor(index, uri);
      const el = elementFor(index, uri, element);
      if (!el) continue;
      const res = resolveDiagram(doc, own, { sourceOf: sourceOf(uri) });
      const hit = doc.nodes.find((n) => res.get(n.id) === el);
      if (hit) out.push({ uri, itemId: hit.id });
    }
    return out;
  }

  /**
   * The diagrams whose root resolves to `element` (D182), sorted by URI. The root is resolved the way nodes are, with the diagram's
   * own `sources`, because several files may declare the same qualified name. `overrides` hold the content of open diagrams, unsaved
   * ones included; they replace the file of the same URI. A file that does not parse, or whose root does not resolve, is no candidate.
   */
  rootedAt(element: Element, index: ModelReader, sourceOf: (diagramUri: string) => SourceMapper, overrides: ReadonlyMap<string, DiagramDocument> = new Map()): RootedDiagram[] {
    const name = element.qualifiedName;
    if (name === undefined) return []; // a diagram names its root by qualified name
    this.settle();
    if (!this.byRoot) {
      this.byRoot = new Map();
      for (const [uri, doc] of this.docs) this.byRoot.set(doc.root, [...(this.byRoot.get(doc.root) ?? []), uri]);
    }
    const uris = (this.byRoot.get(name) ?? []).filter((u) => !overrides.has(u));
    for (const [uri, doc] of overrides) if (doc.root === name) uris.push(uri);
    return uris.sort().flatMap((uri) => {
      const doc = overrides.get(uri) ?? this.docs.get(uri)!;
      // `diagramUri` as in the editor: of several files that declare the name, the one nearest to the diagram counts.
      const own = readerFor(index, uri);
      const el = elementFor(index, uri, element);
      return el && resolveReference({ ref: doc.root }, doc, own, { sourceOf: sourceOf(uri), diagramUri: uri }) === el ? [{ uri, kind: doc.kind }] : [];
    });
  }
}
