/**
 * Which diagrams are inside an element, and the path and parent of a diagram (drill-down, D182 to D186).
 * Pure functions of the model, `DiagramFileIndex.rootedAt` and the remembered origin. No `vscode` import.
 */
import { isActionLike, isStateKind } from "../shared/model/behavior.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { ModelReader } from "../shared/model/reader.js";
import type { Element } from "../shared/model/types.js";
import type { DiagramKind } from "../shared/diagram-format.js";
import { isStructure } from "./create.js";
import type { RootedDiagram } from "./diagram-index.js";

/** Finds the diagrams whose root is an element; bind `DiagramFileIndex.rootedAt` with the model, source mapper and open documents. */
export type RootedAt = (element: Element) => RootedDiagram[];

/** A candidate diagram for Open Inside. `viaDefinition` is set when it is the definition's diagram, not the element's own. */
export interface InsideCandidate extends RootedDiagram {
  viaDefinition: boolean;
}

export interface Inside {
  /** Own diagrams first; the definition's only when the element has none. One opens at once, several are a chooser. */
  candidates: InsideCandidate[];
  /** Kind of the new unsaved diagram when there are no candidates and something is inside. */
  newKind?: DiagramKind;
  /** No candidate and nothing a diagram could show: say "Nothing is inside <name>". */
  nothing: boolean;
}

const isUserDefined = (e: Element) => !isLibraryUri(e.uri);

/**
 * The definition of a usage (D183): the first user-defined definition it is typed by; when it declares no type, the one the feature it
 * subsets or redefines is typed by. Specialisations of the definition are not followed. Undefined for a definition or when none is found.
 */
export function definitionOf(index: ModelReader, usage: Element): Element | undefined {
  if (!usage.isUsage) return undefined;
  const typedBy = (e: Element): Element | undefined =>
    e.typeNames.map((t) => index.resolve(t, e)).find((t): t is Element => !!t && t !== e && !t.isUsage && isUserDefined(t));
  const own = typedBy(usage);
  if (own || usage.typeNames.length) return own;
  for (const text of [...usage.subsets, ...usage.redefines]) {
    const f = index.resolve(text, usage);
    const d = f && f !== usage ? typedBy(f) : undefined;
    if (d) return d;
  }
  return undefined;
}

/** The kind of the new diagram Open Inside makes for `element` (D183). */
export function newDiagramKind(element: Element): DiagramKind {
  if (isStructure(element)) return "interconnection";
  if (isActionLike(element)) return "actionFlow";
  if (isStateKind(element.kind)) return "stateTransition";
  return "general";
}

/** Whether a diagram could show something inside `element`: a member of its own or one inherited from a user-defined definition. */
export function hasInside(index: ModelReader, element: Element): boolean {
  return element.members.length > 0 || inheritedMembers(index, element).some((i) => isUserDefined(i.declaredIn));
}

/** What Open Inside does for `element` (D183). */
export function insideOf(index: ModelReader, element: Element, rootedAt: RootedAt): Inside {
  const own = rootedAt(element).map((d) => ({ ...d, viaDefinition: false }));
  if (own.length) return { candidates: own, nothing: false };
  const def = definitionOf(index, element);
  const viaDef = def ? rootedAt(def).map((d) => ({ ...d, viaDefinition: true })) : [];
  if (viaDef.length) return { candidates: viaDef, nothing: false };
  if (hasInside(index, element)) return { candidates: [], newKind: newDiagramKind(element), nothing: false };
  return { candidates: [], nothing: true };
}

// ---- path and parent (D185, D186) -----------------------------------------------------------

/** One level of the path above the canvas. */
export interface PathLevel {
  label: string;
  /** Qualified name of the element of the level, when it has one. */
  qualifiedName?: string;
  /** The diagram the level opens, when it is a button. Several diagrams of an ownership level: `choose` lists them. */
  uri?: string;
  choose?: RootedDiagram[];
}

/** Where the user came from, remembered in memory by the host per editor group and diagram (D185). */
export interface Origin {
  /** The diagram the user came from. */
  uri: string;
  /** That diagram's own path. */
  path: PathLevel[];
  /** The nodes of that diagram that contain the opened node, outermost first, without the diagram's root. */
  containers: Element[];
  /** The node the user opened, and the element it shows. */
  nodeId?: string;
  opened: Element;
  /** The origin's own origin, so the chain survives a replaced preview tab. */
  parent?: Origin;
}

function ownersOf(e: Element): Element[] {
  const out: Element[] = [];
  for (let o = e.owner; o; o = o.owner) out.unshift(o);
  return out;
}

const labelOf = (e: Element) => e.name ?? e.shortName ?? e.kind;

function levelFor(e: Element, rootedAt: RootedAt, label = labelOf(e)): PathLevel {
  const found = rootedAt(e);
  return {
    label,
    ...(e.qualifiedName !== undefined ? { qualifiedName: e.qualifiedName } : {}),
    ...(found.length === 1 ? { uri: found[0]!.uri } : {}),
    ...(found.length > 1 ? { choose: found } : {}),
  };
}

/**
 * The path above a diagram (D185). Without an origin: the owners of `root` from the outermost package, then the root. With one: the
 * origin's path, the nodes that contain the opened node, then the opened element (`name : Definition` when the diagram is the definition's).
 * The last level is the current diagram and is never a button.
 */
export function pathOf(index: ModelReader, root: Element, origin: Origin | undefined, rootedAt: RootedAt): PathLevel[] {
  if (!origin) {
    return [...ownersOf(root).filter((o) => o.name !== undefined).map((o) => levelFor(o, rootedAt)), { label: labelOf(root), ...(root.qualifiedName !== undefined ? { qualifiedName: root.qualifiedName } : {}) }];
  }
  const last = origin.opened;
  const def = definitionOf(index, last);
  const viaDefinition = root !== last && def === root;
  const label = viaDefinition ? `${labelOf(last)} : ${labelOf(root)}` : labelOf(last);
  // An origin level opens the origin diagram, whatever other diagrams its element is the root of.
  const prefix = origin.path.map((l, i) => (i === origin.path.length - 1 ? { ...l, uri: origin.uri, choose: undefined } : l)).map(({ choose, ...l }) => (choose ? { ...l, choose } : l));
  return [...prefix, ...origin.containers.map((c) => levelFor(c, rootedAt)), { label, ...(last.qualifiedName !== undefined ? { qualifiedName: last.qualifiedName } : {}) }];
}

/** Where Go Up leads. */
export type Parent =
  /** One diagram: open it and select (and reveal) `select`, a node id when known, else the node that shows `qualifiedName`. */
  | { uri: string; nodeId?: string; qualifiedName?: string }
  /** The nearest owner has several diagrams: a chooser; select `qualifiedName` in the one chosen. */
  | { choose: RootedDiagram[]; qualifiedName?: string };

/**
 * The parent of the diagram rooted at `root` (D186): the origin diagram when it still exists, else the diagram of the nearest owner of the
 * root that has one. `exists` says whether a diagram is saved or open. Undefined when there is none.
 */
export function parentOf(root: Element, origin: Origin | undefined, rootedAt: RootedAt, exists: (uri: string) => boolean): Parent | undefined {
  if (origin && exists(origin.uri)) {
    return { uri: origin.uri, ...(origin.nodeId !== undefined ? { nodeId: origin.nodeId } : {}), ...(origin.opened.qualifiedName !== undefined ? { qualifiedName: origin.opened.qualifiedName } : {}) };
  }
  const select = root.qualifiedName !== undefined ? { qualifiedName: root.qualifiedName } : {};
  for (let o = root.owner; o; o = o.owner) {
    const found = rootedAt(o);
    if (found.length === 1) return { uri: found[0]!.uri, ...select };
    if (found.length > 1) return { choose: found, ...select };
  }
  return undefined;
}
