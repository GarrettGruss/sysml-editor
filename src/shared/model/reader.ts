import type { DocumentState, Element } from "./types.js";

export interface Disposable {
  dispose(): void;
}

export interface ModelChangeEvent {
  /** URIs whose model or error state changed (removed documents included). */
  uris: string[];
}

/**
 * The read side of a model that the Model view, the Properties view, the diagram and requirements view models, DoDAF
 * and the element-detail consumers (inherited members, related groups, expression labels) use. The client's mirror of
 * the language server's model (`ServerIndex`, src/client/server-index.ts) implements it; so does the legacy TypeScript
 * `ModelIndex` until it is removed.
 */
export interface ModelReader {
  /** Bumped by every change of any document; derived caches (inherited members) are valid for one revision. */
  readonly revision: number;
  /** URIs of all documents. */
  uris(): string[];
  getDocument(uri: string): DocumentState | undefined;
  onDidChange(listener: (e: ModelChangeEvent) => void): Disposable;
  /** Resolve a name as written in the source from the point of view of `from`. */
  resolve(nameText: string, from: Element): Element | undefined;
  /** All candidates for a name in priority order; more than one means ambiguity. */
  resolveAll(nameText: string, from: Element): Element[];
  /** All elements with this qualified name (more than one when a package is declared in several files). */
  findByQualifiedName(qn: string): readonly Element[];
  /** True for standard-library documents and the elements in them (read-only content). */
  isReadOnly(target: string | Element): boolean;
  /** Resolves when the model is up to date (outstanding detail requests done; optionally the files on disk verified). */
  settled(timeoutMs?: number, verifyDisk?: boolean): Promise<void>;
  /** URIs whose error details are still being computed. */
  pendingDetails(): string[];
}
