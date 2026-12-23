/**
 * Which diagrams are inside an element, and the path and parent of a diagram (drill-down, D182 to D186).
 * Pure functions of the model, `DiagramFileIndex.rootedAt` and the remembered origin. No `vscode` import.
 */
import { isActionLike, isStateKind } from "../shared/model/behavior.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { homeElement, readerFor, type ModelReader } from "../shared/model/reader.js";
import type { Element } from "../shared/model/types.js";
import type { DiagramDocument, DiagramKind } from "../shared/diagram-format.js";
import { isStructure } from "./create.js";
import type { DiagramFileIndex, RootedDiagram } from "./diagram-index.js";
import { resolveReference, type SourceMapper } from "./resolve.js";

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
export function definitionOf(all: ModelReader, usage: Element): Element | undefined {
  if (!usage.isUsage) return undefined;
  const index = readerFor(all, usage);
  const found = definitionIn(index, homeElement(all, usage));
  return found && homeElement(all, found);
}

function definitionIn(index: ModelReader, usage: Element): Element | undefined {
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

/** Members that no diagram draws: documentation, comments and imports. */
const NOT_DRAWN = new Set(["doc", "comment", "import", "expose"]);

/** Whether a diagram could show something inside `element`: a member of its own or one inherited from a user-defined definition. */
export function hasInside(index: ModelReader, element: Element): boolean {
  return element.members.some((m) => !NOT_DRAWN.has(m.kind)) || inheritedMembers(readerFor(index, element), homeElement(index, element)).some((i) => isUserDefined(i.declaredIn));
}

/** The diagrams Open Inside can open for `element`, own ones first; a node has a marker (D187) when there is one. */
export function insideCandidates(index: ModelReader, element: Element, rootedAt: RootedAt): InsideCandidate[] {
  const own = rootedAt(element);
  if (own.length) return own.map((d) => ({ ...d, viaDefinition: false }));
  const def = definitionOf(index, element);
  return def ? rootedAt(def).map((d) => ({ ...d, viaDefinition: true })) : [];
}

/** What Open Inside does for `element` (D183). An element without a qualified name cannot be the root of a new diagram. */
export function insideOf(index: ModelReader, element: Element, rootedAt: RootedAt): Inside {
  const candidates = insideCandidates(index, element, rootedAt);
  if (candidates.length) return { candidates, nothing: false };
  if (element.qualifiedName !== undefined && hasInside(index, element)) return { candidates, newKind: newDiagramKind(element), nothing: false };
  return { candidates, nothing: true };
}

// ---- path and parent (D185, D186) -----------------------------------------------------------

/** What the path and Go Up read: the model as it is now and the diagrams as they are now. Make one per question with `drillContext`. */
export interface DrillContext {
  index: ModelReader;
  rootedAt: RootedAt;
  /** Whether the diagram is saved or open. */
  exists(uri: string): boolean;
  /** The content of a diagram that parses, with what its nodes and its root show now. */
  diagram(uri: string): { doc: DiagramDocument; root: Element | undefined; elementOf(nodeId: string): Element | undefined } | undefined;
}

/**
 * The context over the indexed diagram files; `open` holds the content of the open diagrams, unsaved ones included. With several projects
 * `index` is the reader of all of them: each diagram is resolved in its own project (D243), and its elements are given as their own
 * project holds them (`homeElement`), so that a level can lead into a dependency and back.
 */
export function drillContext(files: DiagramFileIndex, index: ModelReader, sourceOf: (diagramUri: string) => SourceMapper, open: ReadonlyMap<string, DiagramDocument> = new Map()): DrillContext {
  return {
    index,
    rootedAt: (e) => files.rootedAt(e, index, sourceOf, open),
    exists: (uri) => open.has(uri) || files.has(uri),
    diagram: (uri) => {
      const doc = open.get(uri) ?? files.get(uri);
      if (!doc) return undefined;
      const opts = { sourceOf: sourceOf(uri), diagramUri: uri };
      const own = readerFor(index, uri);
      const home = (e: Element | undefined): Element | undefined => e && homeElement(index, e);
      // The markers ask for every node of a large diagram: found by id, not by a search each.
      let byId: Map<string, DiagramDocument["nodes"][number]> | undefined;
      return {
        doc,
        root: home(resolveReference({ ref: doc.root }, doc, own, opts)),
        elementOf: (id) => {
          byId ??= new Map(doc.nodes.map((n) => [n.id, n]));
          const node = byId.get(id);
          return node && home(resolveReference(node, doc, own, opts));
        },
      };
    },
  };
}

/**
 * Where the user came from, remembered in memory by the host per editor group and diagram (D185). It holds no `Element`: the model is
 * indexed again after every edit, and an element can be renamed, moved or deleted meanwhile. The node of the origin diagram is the
 * stable handle, because a diagram's references follow renames and moves; `openedNode` reads the element from it when asked.
 */
export interface Origin {
  /** The diagram the user came from. */
  uri: string;
  /** The node the user opened. */
  nodeId: string;
  /** Qualified name of the element it showed then: tells the node from another one that got its id later. */
  opened?: string;
  /** The origin's own origin, so the chain survives a replaced preview tab. */
  parent?: Origin;
}

/** The origin to remember when Open Inside opens the node `nodeId` of the diagram `uri`; `parent` is the origin of that diagram. */
export function originOf(ctx: DrillContext, uri: string, nodeId: string, parent?: Origin): Origin {
  const opened = ctx.diagram(uri)?.elementOf(nodeId)?.qualifiedName;
  return { uri, nodeId, ...(opened !== undefined ? { opened } : {}), ...(parent ? { parent } : {}) };
}

/**
 * The node the user opened and what it shows now, for the diagram rooted at `root`. Undefined when the element was deleted, or the node
 * was removed from the origin diagram. The node counts when it still shows the element of that name, or (renamed or moved) when the
 * diagram opened from it still is the inside of what it shows. Else another node that shows the element of that name counts.
 */
export function openedNode(ctx: DrillContext, root: Element | undefined, origin: Origin): { nodeId: string; element: Element } | undefined {
  const d = ctx.diagram(origin.uri);
  if (!d) return undefined;
  const at = d.elementOf(origin.nodeId);
  if (at && at.qualifiedName === origin.opened) return { nodeId: origin.nodeId, element: at };
  const again = origin.opened === undefined ? undefined : d.doc.nodes.find((n) => n.ref === origin.opened);
  const same = again && d.elementOf(again.id);
  if (same) return { nodeId: again.id, element: same };
  if (at && root && (at === root || definitionOf(ctx.index, at) === root)) return { nodeId: origin.nodeId, element: at };
  return undefined;
}

/** One level of the path above the canvas. */
export interface PathLevel {
  label: string;
  /** Qualified name of the element of the level, when it has one. */
  qualifiedName?: string;
  /** The diagram the level opens, when it is a button. Several diagrams of an ownership level: `choose` lists them. */
  uri?: string;
  choose?: RootedDiagram[];
  /** On the level of an origin diagram: the node to select there, as Go Up does. Other levels select the element of the next level. */
  nodeId?: string;
  /** The last level is the title of the open diagram, which its element shares with other diagrams (#1032). */
  title?: true;
}

function ownersOf(e: Element): Element[] {
  const out: Element[] = [];
  for (let o = e.owner; o; o = o.owner) out.unshift(o);
  return out;
}

const labelOf = (e: Element) => e.name ?? e.shortName ?? e.kind;

/** A level that is text: the last one is the open diagram. */
const textLevel = (e: Element, label = labelOf(e)): PathLevel => ({ label, ...(e.qualifiedName !== undefined ? { qualifiedName: e.qualifiedName } : {}) });

function levelFor(e: Element, rootedAt: RootedAt): PathLevel {
  const found = rootedAt(e);
  return { ...textLevel(e), ...(found.length === 1 ? { uri: found[0]!.uri } : {}), ...(found.length > 1 ? { choose: found } : {}) };
}

/** The file name without its folder and `.sysmld`. */
const fileTitle = (uri: string): string => { const n = uri.split("/").at(-1) ?? uri; try { return decodeURIComponent(n).replace(/\.sysmld$/, ""); } catch { return n.replace(/\.sysmld$/, ""); } };

/** The title of the diagram `uri` in a path (#1032): the title of its frame, else its file name; the file name too when another diagram of the root has the same title. */
function pathTitle(ctx: DrillContext, uri: string, all: readonly RootedDiagram[]): string {
  const frame = (u: string) => ctx.diagram(u)?.doc.frame?.title?.trim() || undefined;
  const title = frame(uri);
  return title === undefined || all.some((o) => o.uri !== uri && (frame(o.uri) ?? fileTitle(o.uri)) === title) ? fileTitle(uri) : title;
}

/**
 * The last levels of a path: the level of `root` (or `level`, its text), and, when `root` is the root of several diagrams and the open one
 * (`self`) is among them, the level of the element lists them and a last level, the current page, holds the title of the open diagram.
 */
function endOf(ctx: DrillContext, root: Element | undefined, self: string | undefined, level: PathLevel): PathLevel[] {
  const found = root && self !== undefined ? ctx.rootedAt(root) : [];
  if (found.length < 2 || !found.some((f) => f.uri === self)) return [level];
  return [{ ...level, choose: found }, { label: pathTitle(ctx, self!, found), title: true }];
}

/**
 * The path above the diagram rooted at `root` (D185). Without an origin, or when the origin diagram is gone: the owners of `root` from the
 * outermost package, then the root. With one: the origin's path, the nodes that contain the opened node (without the origin's root), then
 * the opened element (`name : Definition` when the diagram is the definition's). When the opened element is gone, the root stands for it.
 * Everything is read from the model as it is now. The last level is the current diagram and is never a button. When `self` (the uri of the
 * open diagram) is given and its root is the root of several diagrams, the path ends with the title of the open diagram (#1032).
 */
export function pathOf(ctx: DrillContext, root: Element | undefined, origin?: Origin, self?: string): PathLevel[] {
  const from = origin && ctx.diagram(origin.uri);
  if (!origin || !from) return root ? [...ownersOf(root).filter((o) => o.name !== undefined).map((o) => levelFor(o, ctx.rootedAt)), ...endOf(ctx, root, self, textLevel(root))] : [];
  const opened = openedNode(ctx, root, origin);
  const prefix = pathOf(ctx, from.root, origin.parent, origin.uri);
  // An origin level opens the origin diagram, whatever other diagrams its element is the root of.
  const last = prefix.pop() ?? { label: from.doc.root };
  prefix.push({ ...last, uri: origin.uri, ...(opened ? { nodeId: opened.nodeId } : {}) });
  if (!opened) return root ? [...prefix, ...endOf(ctx, root, self, textLevel(root))] : prefix;
  const containers: PathLevel[] = [];
  const seen = new Set([opened.nodeId]);
  for (let n = from.doc.nodes.find((x) => x.id === opened.nodeId); n?.parent !== undefined && !seen.has(n.parent); ) {
    const up: string = n.parent;
    seen.add(up);
    const el = from.elementOf(up);
    if (el && el !== from.root) containers.unshift(levelFor(el, ctx.rootedAt));
    n = from.doc.nodes.find((x) => x.id === up);
  }
  const viaDefinition = root !== undefined && root !== opened.element && definitionOf(ctx.index, opened.element) === root;
  return [...prefix, ...containers, ...endOf(ctx, root, self, textLevel(opened.element, viaDefinition ? `${labelOf(opened.element)} : ${labelOf(root!)}` : undefined))];
}

/** A diagram Go Up can open, and the node to select and reveal in it. Without `nodeId` nothing is selected and the drawing is fitted. */
export interface ParentDiagram {
  uri: string;
  nodeId?: string;
}

/** Where Go Up leads: one diagram, or a chooser when the nearest owner has several. */
export type Parent = ParentDiagram | { choose: (RootedDiagram & ParentDiagram)[] };

/**
 * The parent of the diagram rooted at `root` (D186): the origin diagram while it exists, else the diagram of the nearest owner of the root
 * that has one. Undefined when there is none.
 */
export function parentOf(ctx: DrillContext, root: Element | undefined, origin?: Origin): Parent | undefined {
  if (origin && ctx.exists(origin.uri)) {
    const opened = openedNode(ctx, root, origin);
    return { uri: origin.uri, ...(opened ? { nodeId: opened.nodeId } : {}) };
  }
  const showing = (uri: string): { nodeId?: string } => {
    const d = ctx.diagram(uri);
    const n = d?.doc.nodes.find((x) => d.elementOf(x.id) === root);
    return n ? { nodeId: n.id } : {};
  };
  for (let o = root?.owner; o; o = o.owner) {
    const found = ctx.rootedAt(o);
    if (found.length === 1) return { uri: found[0]!.uri, ...showing(found[0]!.uri) };
    if (found.length > 1) return { choose: found.map((f) => ({ ...f, ...showing(f.uri) })) };
  }
  return undefined;
}
