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
 * the language server's model (`ServerIndex`, src/client/server-index.ts) implements it.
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
  /**
   * Why a qualified name that does not resolve here does not: it belongs to another open project that this project does not
   * depend on (D243). Only a reader of one project among several answers.
   */
  explainMissing?(qn: string): string | undefined;
}

/**
 * A reader that holds one model per project (`ModelReaders`, src/client/model-readers.ts) answers "the model of this file or
 * element" (D249). Copied projects share element IDs and qualified names, so an element is never looked up by name alone
 * across projects: a consumer that works on one file or element asks for that one's reader first.
 */
export interface ProjectReaders {
  /** How many projects there are; with one nothing has to be told apart. */
  readonly projectCount?: number;
  readerFor(target: string | { uri: string }): ModelReader;
  /** The root of the project a file belongs to; undefined while there is one project (requests then name none). */
  projectOf(target: string | { uri: string }): string | undefined;
  /** The reader of the project with this root (as `projectOf` names it); undefined when there is none. */
  readerForProject?(root: string): ModelReader | undefined;
  /**
   * Why the project of `target` cannot show `e`, in words with what to do about it: `e` belongs to a project it does not depend on
   * (D243). Undefined when it can.
   */
  missingFrom?(target: string | { uri: string }, e: Element): string | undefined;
  /** The name a message calls the project with this root by; undefined when there is none. */
  projectNameOf?(root: string): string | undefined;
  /** The name a message calls the project of a file by: its root when two projects have the same name. */
  projectName(target: string | { uri: string }): string | undefined;
}

const isProjectReaders = (r: ModelReader): r is ModelReader & ProjectReaders => typeof (r as Partial<ProjectReaders>).readerFor === "function";

/** The model of a file or element: the reader itself when it holds one project, which is every reader but `ModelReaders`. */
export function readerFor(reader: ModelReader, target: string | { uri: string }): ModelReader {
  return isProjectReaders(reader) ? reader.readerFor(target) : reader;
}

/** What a message calls the project of a file or element; undefined when the reader holds one project. */
export function projectName(reader: ModelReader, target: string | { uri: string }): string | undefined {
  return isProjectReaders(reader) ? reader.projectName(target) : undefined;
}

/** The project of a file or element to name in a request, or undefined when the reader holds one project. */
export function projectOf(reader: ModelReader, target: string | { uri: string }): string | undefined {
  return isProjectReaders(reader) ? reader.projectOf(target) : undefined;
}

/** The name a message calls the project with this root by; undefined with one project. */
export function projectNameOf(reader: ModelReader, root: string): string | undefined {
  return isProjectReaders(reader) ? reader.projectNameOf?.(root) : undefined;
}

/** Why the project of `target` cannot show `e` (`ProjectReaders.missingFrom`); undefined when it can, and always with one project. */
export function missingFrom(reader: ModelReader, target: string | { uri: string }, e: Element): string | undefined {
  return isProjectReaders(reader) ? reader.missingFrom?.(target, e) : undefined;
}

/** The model of the project with this root, or the reader itself when it holds one project or `root` is not given. */
export function readerOfProject(reader: ModelReader, root: string | undefined): ModelReader {
  return root !== undefined && isProjectReaders(reader) ? (reader.readerForProject?.(root) ?? reader) : reader;
}

/**
 * The copy of `e` that `reader` holds. With several projects each reader has its own objects for the elements of a dependency, so
 * an element is compared with those of another reader only after this. Undefined when `reader` does not hold the element.
 */
export function elementIn(reader: ModelReader, e: Element): Element | undefined {
  const chain: Element[] = [];
  for (let x: Element | undefined = e; x; x = x.owner) chain.unshift(x);
  let siblings: readonly Element[] = reader.getDocument(e.uri)?.model.roots ?? [];
  if (siblings.includes(chain[0]!)) return e;
  let found: Element | undefined;
  for (const x of chain) {
    found = siblings.find((s) => s.range.start.offset === x.range.start.offset && s.kind === x.kind && s.name === x.name);
    if (!found) return undefined;
    siblings = found.members;
  }
  return found;
}

/** `e` as the model of its own project holds it: the one object that stands for it across projects. `e` itself with one project. */
export function homeElement(reader: ModelReader, e: Element): Element {
  return elementFor(reader, e, e) ?? e;
}

/** `e` as the model of the project of `target` (a file, for example a diagram) holds it; undefined when that project has no such element. */
export function elementFor(reader: ModelReader, target: string | { uri: string }, e: Element): Element | undefined {
  return isProjectReaders(reader) && reader.projectCount !== 1 ? elementIn(reader.readerFor(target), e) : e;
}
