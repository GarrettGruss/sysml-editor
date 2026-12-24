/** Creating diagrams from the model and adding elements to them. No `vscode` import. */
import { analyze, interactionOf, isActionNode, isPerformerKind, isActionLike, isStateKind, isStateNode, ownsMessages, syntheticMembers, isVirtualKind, type SharedEnd } from "../shared/model/behavior.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { isVisible } from "../tree/tree-model.js";
import { inheritedMembers, ownNames, supertypeLevels } from "../shared/model/inherited.js";
import type { DiagramDocument, DiagramEdge, DiagramKind, DiagramNode } from "../shared/diagram-format.js";
import { endElement, relationOf, type Relation } from "./relations.js";
import { makeSourceMapper, ownedCandidates, ownedStatements, resolveReference, referenceFor, resolveDiagram, shadowedBy, type Resolution, type ResolveOptions, type SourceMapper } from "./resolve.js";
import { referenceKey } from "../shared/reference-key.js";
import { splitQualified } from "../shared/model/names.js";
import { buildViewModel, edgeStyleOf } from "./view-model.js";
import { defaultLanesAfterAdd, withDefaultLanes } from "./lanes.js";

export interface CreateOptions {
  /** Restrict the members shown to these qualified names (the root is always shown). */
  elements?: string[];
  /** Maps document URIs to the workspace-relative paths stored in `sources`. */
  sourceOf?: SourceMapper;
  /**
   * Also draw the members the root inherits from its user-defined definitions, at every level, with the lines between them (D183).
   * A line to a member that the root redefines ends at the redefining one.
   * Only for General, Interconnection, Action Flow and State Transition Views; set by Open Inside. Library members are left out.
   */
  inherited?: boolean;
}

/** Next unused id with the given prefix (`n` for nodes, `e` for edges): `n1`, `n2`, ... */
export function nextId(doc: Pick<DiagramDocument, "nodes" | "edges">, prefix: "n" | "e"): string {
  let max = 0;
  for (const item of [...doc.nodes, ...doc.edges]) {
    const m = new RegExp(`^${prefix}(\\d+)$`).exec(item.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}${max + 1}`;
}


/** The kinds of diagram a root can have. A general view fits everything; the behaviour views need a matching element. */
export function diagramKindsFor(element: Element): DiagramKind[] {
  const kinds: DiagramKind[] = ["general"];
  if (isStructure(element)) kinds.push("interconnection");
  kinds.push("requirements");
  if ((isActionLike(element) || performsActions(element)) && element.qualifiedName !== undefined) kinds.push("actionFlow");
  if (isStateKind(element.kind) && element.qualifiedName !== undefined) kinds.push("stateTransition");
  if (ownsMessages(element)) kinds.push("sequence");
  return kinds;
}

/** Whether a part, item or other structure owns `perform` or other action steps: an Action Flow View of it shows what it performs (#768). */
export function performsActions(e: Element): boolean {
  return isStructure(e) && e.members.some(isActionNode);
}

const STRUCTURE_KEYWORDS = new Set(["part", "item", "interface", "connection"]);

/** Whether the element is a part, item, interface or connection definition or usage (an Interconnection View shows what it owns). */
export function isStructure(e: Element): boolean {
  const words = e.kind.split(" ");
  const base = words[words.length - 1] === "def" ? words[words.length - 2] : words[words.length - 1];
  return base !== undefined && STRUCTURE_KEYWORDS.has(base);
}

/** Why `element` cannot be the root of a diagram of this kind, or undefined. */
export function rootProblem(kind: DiagramKind, element: Element): string | undefined {
  const what = `${element.kind}${element.name !== undefined ? ` '${element.name}'` : ""}`;
  if (kind === "interconnection" && !isStructure(element)) return `An Interconnection View needs a part, item, interface or connection definition or usage as its root; ${what} is none of these.`;
  if (kind === "actionFlow" && !isActionLike(element) && !performsActions(element)) return `An Action Flow View needs an action, an action definition, or a part (definition) that performs actions as its root; ${what} is none of these.`;
  if (kind === "stateTransition" && !isStateKind(element.kind)) return `A State Transition View needs a state or a state definition as its root; ${what} is neither.`;
  if (kind === "sequence" && !ownsMessages(element)) return `A Sequence View needs an occurrence, part or interaction that owns messages as its root; ${what} owns no \`message\`.`;
  return undefined;
}

/**
 * The steps the part usages owned by `owner` perform, at any depth of part usages: they belong to the flow of the action (#1009).
 * A part the owner does not own is not looked at, so its steps stay outside the root (#975). The twin of `performed_steps` in the Rust core.
 */
export function performedSteps(owner: Pick<Element, "members">, depth = 0): Element[] {
  const out: Element[] = [];
  if (depth > 8) return out;
  for (const m of owner.members) {
    if (!(m.isUsage && isPerformerKind(m.kind) && m.name !== undefined)) continue;
    out.push(...m.members.filter(isActionNode), ...performedSteps(m, depth + 1));
  }
  return out;
}

/** Behaviour views: the root and what it owns, recursively, as nested nodes, then the successions, flows, transitions or messages. */
function createBehavior(doc0: DiagramDocument, index: ModelReader, root: Element, kind: DiagramKind, sourceOf: SourceMapper, inherited: Inherited = NOTHING_INHERITED): DiagramDocument {
  let doc = doc0;
  const rootId = doc.nodes[0]!.id;
  const containers: Element[] = [];
  const shown = (m: Element) => (kind === "stateTransition" ? isStateNode(m) : isActionNode(m));
  const addTree = (el: Element, id: string, depth: number): void => {
    containers.push(el);
    const stepsOf = (e: Pick<Element, "members">) => (kind === "actionFlow" ? performedSteps(e) : []);
    // The part usages a root inherits perform its steps too.
    const inheritedHere = el === root ? [...inherited.members.filter(shown), ...stepsOf(inherited)] : [];
    const performed = stepsOf(el);
    for (const m of [...el.members.filter(shown), ...performed, ...inheritedHere]) {
      const r = addElement(doc, index, m, id, { sourceOf });
      doc = r.doc;
      if (r.id && depth < 8 && (m.members.some(shown) || stepsOf(m).length)) addTree(m, r.id, depth + 1);
      else if (r.id) containers.push(m);
    }
    for (const v of syntheticMembers(index, el).filter((x) => isVirtualKind(x.kind))) doc = addElement(doc, index, v, id, { sourceOf }).doc;
  };
  addTree(root, rootId, 0);
  // The definition's start and done, and the successions or transitions it declares, belong to what the usage inherits.
  // There is one start and one done: those of the root when it uses them, else the nearest definition's stand for the others.
  const standIn = new Map(inherited.standIn);
  const virtuals = new Map(syntheticMembers(index, root).filter((x) => isVirtualKind(x.kind)).map((v) => [v.kind, v]));
  for (const d of inherited.declarers) for (const v of syntheticMembers(index, d).filter((x) => isVirtualKind(x.kind))) {
    const first = virtuals.get(v.kind);
    if (first) standIn.set(v, first);
    else {
      virtuals.set(v.kind, v);
      doc = addElement(doc, index, v, rootId, { sourceOf }).doc;
    }
  }
  const resolution = resolveDiagram(doc, index, { sourceOf });
  for (const c of containers) {
    for (const cand of ownedCandidates(c, index)) {
      if (!relationOf(cand, index)) continue;
      doc = addElement(doc, index, cand, undefined, { sourceOf, resolution }).doc;
    }
  }
  for (const s of inherited.statements) doc = addElement(doc, index, s, undefined, { sourceOf, resolution, standIn }).doc;
  // A new Action Flow view has lanes with 2 to 6 performers (add-action-swimlanes D226); of a root alone, its first add decides.
  return kind === "actionFlow" ? withDefaultLanes(doc, index, { sourceOf }) : doc;
}

/** What a usage inherits from its user-defined definitions, as a new diagram draws it (D183). */
interface Inherited {
  /** Features that become nodes, nearest definition first. */
  members: readonly Element[];
  /** The definitions, nearest first. */
  declarers: readonly Element[];
  /** Their relationship statements, without those a nearer element redefines. */
  statements: readonly Element[];
  /** A redefined feature, which is not drawn, to the feature that is drawn in its place. */
  standIn: ReadonlyMap<Element, Element>;
}

const NOTHING_INHERITED: Inherited = { members: [], declarers: [], statements: [], standIn: new Map() };

function inheritedOf(index: ModelReader, root: Element): Inherited {
  const isRelationship = (e: Element) => relationOf(e, index) !== undefined;
  const members = inheritedMembers(index, root).map((i) => i.member).filter((m) => !isLibraryUri(m.uri) && !isRelationship(m));
  const levels = supertypeLevels(index, root);
  const kept = new Set(members);
  const standIn = new Map<Element, Element>();
  const statements: Element[] = [];
  const names = (e: Element) => ownNames(index, { ...e, members: [e] });
  const drawn = [...root.members.filter((m) => m.isUsage && !isRelationship(m)), ...members].map((e) => ({ e, names: names(e) }));
  const taken = ownNames(index, root);
  for (const level of levels) {
    for (const d of level) {
      for (const m of d.members) {
        if (m.name === undefined || kept.has(m) || !m.isUsage || isRelationship(m)) continue;
        const by = drawn.find((x) => x.names.has(m.name!));
        if (by) standIn.set(m, by.e);
      }
      for (const s of ownedCandidates(d, index)) if (isRelationship(s) && (s.name === undefined || !taken.has(s.name))) statements.push(s);
    }
    for (const d of level) for (const n of ownNames(index, d)) taken.add(n);
  }
  return { members, declarers: levels.flat(), statements, standIn };
}

/** A Sequence View: the participants as lifelines and the messages between them. */
function createSequence(doc0: DiagramDocument, index: ModelReader, root: Element, sourceOf: SourceMapper): DiagramDocument {
  let doc = doc0;
  const inter = interactionOf(index, root);
  for (const p of inter.participants) if (p.element) doc = addElement(doc, index, p.element, undefined, { sourceOf }).doc;
  const resolution = resolveDiagram(doc, index, { sourceOf });
  for (const m of inter.messages) doc = addElement(doc, index, m.statement, undefined, { sourceOf, resolution }).doc;
  return doc;
}

/**
 * Pre-populate a diagram with the root and its visible direct members; no positions are written. Give the root as an element when it
 * is at hand: several files may declare its qualified name, and a name alone takes the first of them.
 */
export function createDiagram(index: ModelReader, rootOrName: string | Element, kind: DiagramKind, options: CreateOptions = {}): DiagramDocument {
  const sourceOf = options.sourceOf ?? makeSourceMapper();
  const rootQualifiedName = typeof rootOrName === "string" ? rootOrName : rootOrName.qualifiedName;
  if (rootQualifiedName === undefined) throw new Error("A diagram needs a named element as its root.");
  const root = typeof rootOrName !== "string" ? rootOrName : index.findByQualifiedName(rootQualifiedName).length
    ? resolveReference({ ref: rootQualifiedName }, { sources: [] }, index, { sourceOf })
    : undefined;
  if (!root) throw new Error(`No element named ${rootQualifiedName}`);
  const problem = rootProblem(kind, root);
  if (problem) throw new Error(problem);
  const isRelationship = (e: Element) => relationOf(e, index) !== undefined;
  const allow = options.elements ? new Set(options.elements) : undefined;
  let members = root.members.filter(isVisible).filter((m) => !allow || (m.qualifiedName !== undefined && allow.has(m.qualifiedName)) || (allow && m.qualifiedName === undefined && isRelationship(m)));
  if (kind === "requirements" && !allow) members = requirementsMembers(members, index);

  let doc: DiagramDocument = { version: 1, kind, root: rootQualifiedName, sources: [sourceOf(root.uri)], nodes: [], edges: [] };
  doc = addElement(doc, index, root, undefined, { sourceOf }).doc;
  const inherited = options.inherited && kind !== "requirements" && kind !== "sequence" ? inheritedOf(index, root) : NOTHING_INHERITED;
  if (kind === "actionFlow" || kind === "stateTransition") {
    doc = createBehavior(doc, index, root, kind, sourceOf, inherited);
    // Given elements outside the root (a feature of a part definition the root's steps name): placed as an add does.
    const performed = kind === "actionFlow" ? new Set(performedSteps(root)) : new Set<Element>();
    const outside = [...(allow ?? [])].map((q) => index.findByQualifiedName(q)[0]).filter((e): e is Element => !!e && e !== root && !performed.has(e) && !isRelationship(e) && !isLibraryUri(e.uri));
    return outside.length ? addElements(doc, index, outside, { sourceOf, nest: true, lines: "all" }).doc : doc;
  }
  if (kind === "sequence") return createSequence(doc, index, root, sourceOf);
  const rootId = doc.nodes[0]!.id;
  // A use case is an oval: its subject, actors and included use cases stand beside it, connected by lines, not inside it.
  const beside = kind === "general" && (root.kind === "use case" || root.kind === "use case def") ? undefined : rootId;
  for (const m of members.filter((m) => !isRelationship(m))) doc = addElement(doc, index, m, beside, { sourceOf }).doc;
  // What the usage inherits stands in its node, marked as inherited by the view model; relationships are the definition's.
  for (const m of inherited.members) doc = addElement(doc, index, m, beside, { sourceOf }).doc;
  if (allow) {
    // Named elements deeper than the root's direct members (or typed members of a part) stand in the node of their owner (#857).
    const deeper = [...allow].map((q) => index.findByQualifiedName(q)[0]).filter((e): e is Element => !!e && e !== root && !members.includes(e) && !isRelationship(e) && !isLibraryUri(e.uri));
    if (deeper.length) doc = addElements(doc, index, deeper, { sourceOf, nest: true, lines: "all" }).doc;
  }
  if (kind === "requirements") {
    // Requirements the root's relationships refer to, wherever they are declared.
    for (const m of members.filter(isRelationship)) {
      const r = relationOf(m, index)!;
      for (const end of [r.source, r.target]) {
        const el = endElement(index, end, (x) => x.kind.includes("requirement") && !x.kind.includes("satisfy") && !isRelationship(x));
        if (el && !isLibraryUri(el.uri)) doc = addElement(doc, index, el, rootId, { sourceOf }).doc;
      }
    }
  }
  if (kind === "requirements" && !allow && root.kind.includes("requirement")) {
    // A view rooted at a requirement shows what satisfies or verifies it, wherever the statement is owned (#728).
    const walk = (e: Element): void => {
      if (e.kind.includes("satisfy") || e.kind.includes("verify")) {
        const r = relationOf(e, index);
        const hits = r && endElement(index, r.target, (x) => x === root);
        const from = r && endElement(index, r.source, (x) => x.qualifiedName !== undefined && !isLibraryUri(x.uri) && !x.kind.includes("package") && !relationOf(x, index));
        if (hits && from) doc = addElement(doc, index, from, undefined, { sourceOf }).doc;
      }
      for (const m of e.members) walk(m);
    };
    for (const uri of index.uris()) if (!isLibraryUri(uri)) for (const r of index.getDocument(uri)?.model.roots ?? []) walk(r);
  }
  // Edges do not change which nodes exist, so resolve once for all relationship ends.
  const resolution = resolveDiagram(doc, index, { sourceOf });
  for (const m of members.filter(isRelationship)) doc = addElement(doc, index, m, undefined, { sourceOf, resolution }).doc;
  if (allow) {
    // The lines between the listed elements, wherever their statements are owned, and the listed statements themselves.
    const shown = doc.nodes.map((n) => resolution.get(n.id)).filter((e): e is Element => !!e);
    const has = new Set(shown);
    const listed = [...allow].map((q) => index.findByQualifiedName(q)[0]).filter((e): e is Element => !!e && !isLibraryUri(e.uri) && isRelationship(e));
    const owners = new Set([root, ...shown.flatMap((e) => (e.owner ? [e, e.owner] : [e]))]);
    for (const s of new Set([...listed, ...[...owners].flatMap((o) => ownedStatements(o, index))])) {
      const rel = relationOf(s, index);
      if (rel && endElement(index, rel.source, (x) => has.has(x)) && endElement(index, rel.target, (x) => has.has(x))) doc = addElement(doc, index, s, undefined, { sourceOf, resolution }).doc;
    }
  }
  for (const s of inherited.statements) doc = addElement(doc, index, s, undefined, { sourceOf, resolution, standIn: inherited.standIn }).doc;
  if (kind === "requirements") {
    const shown = new Set([...resolution.values()].filter((e): e is Element => !!e));
    const through = (end: Relation["source"]) => onTheWay(end, endElement(index, end, (x) => shown.has(x)));
    for (const s of requirementStatements(index)) {
      const rel = relationOf(s, index);
      if (rel && !through(rel.source) && !through(rel.target)) doc = addElement(doc, index, s, undefined, { sourceOf, resolution }).doc;
    }
  }
  return doc;
}

/** A statement of a line; asked where it has no relation, because an end of it names no element or a shared one. */
const isUndrawnLine = (e: Element): boolean => e.kind === "succession" || e.kind === "transition";

/** Why the line of a `SharedEnd` is not drawn. */
const sharedReason = (s: SharedEnd): string => `${s.text} and ${s.other} are the same element ${s.definition.name ?? ""}::${s.feature.name ?? ""}, and its one node cannot say which part is meant`;

/** Why a line is not drawn: an end that is not on the diagram, or ends that are both shown with a line the view does not draw. */
function endsReason(doc: DiagramDocument, index: ModelReader, e: Element, shown: ReadonlySet<Element>): string {
  const rel = relationOf(e, index);
  const from = rel && endElement(index, rel.source, (x) => shown.has(x));
  const to = rel && endElement(index, rel.target, (x) => shown.has(x));
  // Two nested ends that both fall on the node of their owner are not on the diagram themselves.
  return from && to && from !== to ? `both its ends are on the diagram, but a ${doc.kind} diagram draws no line for it` : "its ends are not both on the diagram";
}

/**
 * What a create or add left out of the elements it was given, each with the reason: an element that is not on the diagram after the call
 * (a line whose ends are not both drawn, or a node the view has no place for). The twin of `not_placed` in the Rust core.
 */
export function notPlaced(doc: DiagramDocument, index: ModelReader, names: readonly string[], sourceOf: SourceMapper): { element: string; reason: string }[] {
  const shown = new Set([...resolveDiagram(doc, index, { sourceOf }).values()].filter((e): e is Element => !!e));
  const out: { element: string; reason: string }[] = [];
  const shared = (e: Element): string | undefined => {
    const s = e.owner && analyze(index, e.owner).shared.find((x) => x.statement === e && shown.has(x.feature));
    return s && sharedReason(s);
  };
  for (const q of names) {
    const e = index.findByQualifiedName(q)[0];
    if (!e || shown.has(e)) continue;
    const reason = isLibraryUri(e.uri) ? "it is in a library" : relationOf(e, index) ? (shared(e) ?? endsReason(doc, index, e, shown)) : isUndrawnLine(e) ? (shared(e) ?? "one of its ends names no element") : `a ${doc.kind} diagram has no place for a ${e.kind}`;
    out.push({ element: q, reason });
  }
  return out;
}

/**
 * The lines of the shown elements that are not drawn because one end is a chain through a part that sibling parts share the definition of
 * (`host1.open`, `host2.open`: one node stands for both), once per definition. The twin of `shared_lines` in the Rust core.
 */
export function sharedLines(doc: DiagramDocument, index: ModelReader, sourceOf: SourceMapper): { line: string; end: string; reason: string }[] {
  const shown = new Set([...resolveDiagram(doc, index, { sourceOf }).values()].filter((e): e is Element => !!e));
  const owners = new Set<Element>();
  for (const e of shown) { owners.add(e); if (e.owner) owners.add(e.owner); }
  const seen = new Set<Element>();
  const out: { line: string; end: string; reason: string }[] = [];
  for (const o of owners) {
    for (const s of analyze(index, o).shared) {
      if (!shown.has(s.feature) || seen.has(s.definition)) continue;
      seen.add(s.definition);
      const text = index.getDocument(o.uri);
      const line = text && "text" in text && typeof text.text === "string" ? text.text.slice(s.statement.range.start.offset, s.statement.range.end.offset).split(/\s+/).filter(Boolean).join(" ") : "";
      out.push({ line, end: s.text, reason: sharedReason(s) });
    }
  }
  return out;
}

/**
 * Whether an end falls on a package only because its name leads through it (`Reqs::r1` while just `Reqs` is shown), or because
 * the package owns the verification case that is meant: a line to that frame would not say what the statement says. The twin of `on_the_way` in the Rust core.
 */
function onTheWay(end: Relation["source"], el: Element | undefined): boolean {
  if (!el || end.element || !isPackage(el)) return false;
  return end.text === undefined || splitQualified(end.text).pop() !== el.name;
}

/** Satisfy, verify and derivation statements anywhere in the workspace, wherever they are owned (`workspace_requirement_statements` in the Rust core). */
function requirementStatements(index: ModelReader): Element[] {
  const out: Element[] = [];
  const walk = (e: Element): void => {
    if (e.kind.includes("satisfy") || e.kind.includes("verify") || (e.kind === "connection" && relationOf(e, index)?.kind === "derivation")) out.push(e);
    for (const m of e.members) walk(m);
  };
  for (const uri of index.uris()) if (!isLibraryUri(uri)) for (const r of index.getDocument(uri)?.model.roots ?? []) walk(r);
  return out;
}

/** A Requirements View shows the requirements and the elements that relationships tie them to. */
function requirementsMembers(members: Element[], index: ModelReader): Element[] {
  const related = new Set<Element>();
  for (const m of members) {
    const r = relationOf(m, index);
    if (!r) continue;
    for (const end of [r.source, r.target]) {
      const el = endElement(index, end, (x) => members.includes(x));
      if (el) related.add(el);
    }
  }
  return members.filter((m) => m.kind.includes("requirement") || related.has(m) || relationOf(m, index) !== undefined);
}

const INTERCONNECTIONS: ReadonlySet<string> = new Set(["connection", "interface", "binding", "connect", "bind"]);

export interface AddResult {
  doc: DiagramDocument;
  /** The node (or edge) id for the element; undefined when it cannot be placed. */
  id?: string;
  added: boolean;
}

/** `resolution`: the document already resolved. `standIn`: elements that are not shown to the shown element that a line to them joins. */
type AddOptions = ResolveOptions & { resolution?: Resolution; standIn?: ReadonlyMap<Element, Element> };

/** Node id of the element an end of a relationship names (or, without text, its nearest shown owner). */
function endNode(doc: DiagramDocument, index: ModelReader, end: Parameters<typeof endElement>[1], opts: AddOptions): string | undefined {
  const res = opts.resolution ?? resolveDiagram(doc, index, opts);
  const shown = new Set<Element>();
  for (const nd of doc.nodes) { const el = res.get(nd.id); if (el) shown.add(el); }
  const named = endElement(index, end, (x) => shown.has(x) || opts.standIn?.has(x) === true);
  const target = named && (opts.standIn?.get(named) ?? named);
  return target ? doc.nodes.find((nd) => res.get(nd.id) === target)?.id : undefined;
}

/**
 * Add an element as a node (relationship statements become edges when both ends are shown).
 * Adding an element that is already on the diagram is a no-op returning the existing item.
 */
export function addElement(doc: DiagramDocument, index: ModelReader, element: Element, parentNodeId?: string, opts: AddOptions = {}): AddResult {
  const ref = referenceFor(element, index);
  if (!ref) return { doc, added: false };
  const key = referenceKey(ref);
  const existing = [...doc.nodes, ...doc.edges].find((i) => referenceKey(i) === key);
  if (existing) return { doc, id: existing.id, added: false };
  // An element of a dependency whose name the diagram's project declares too would be drawn as the project's own one (#996).
  if (opts.sourceOf?.foreign?.(element.uri) && shadowedBy(doc, index, [element], opts)) return { doc, added: false };
  if (parentNodeId !== undefined && !doc.nodes.some((n) => n.id === parentNodeId)) throw new Error(`No node ${parentNodeId}`);

  const sourceOf = opts.sourceOf ?? makeSourceMapper();
  const src = sourceOf(element.uri);
  // Old files hold a path of the machine, or an empty string, for an element of a dependency: the stable name replaces them (#996).
  const legacy = makeSourceMapper()(element.uri);
  const stale = (s: string) => s === "" || (src !== legacy && s === legacy);
  const kept = doc.sources.filter((s) => !stale(s) || s === src);
  const sources = kept.includes(src) ? kept : [...kept, src].sort();

  const rel = relationOf(element, index);
  if (rel) {
    const from = endNode(doc, index, rel.source, opts);
    const to = endNode(doc, index, rel.target, opts);
    if (!from || !to) return { doc, added: false };
    // A requirements view shows requirement relationships, not interconnections.
    if (doc.kind === "requirements" && rel.kind === "other" && element.kind.split(" ").some((k) => INTERCONNECTIONS.has(k))) return { doc, added: false };
    // Ends naming different nested parts that are not drawn fall on one node: no self-loop.
    if (from === to && rel.source.text !== rel.target.text) return { doc, added: false };
    const edge: DiagramEdge = { id: nextId(doc, "e"), ...ref, source: from, target: to };
    return { doc: { ...doc, sources, edges: [...doc.edges, edge] }, id: edge.id, added: true };
  }
  // A succession or transition with an end that leads nowhere is still a line, never a node.
  if (isUndrawnLine(element)) return { doc, added: false };
  const node: DiagramNode = { id: nextId(doc, "n"), ...ref, ...(parentNodeId !== undefined ? { parent: parentNodeId } : {}) };
  return { doc: { ...doc, sources, nodes: [...doc.nodes, node] }, id: node.id, added: true };
}

/**
 * Points the stored lines of connections, interfaces, bindings, satisfy and verify statements at the nodes their ends name now:
 * a line added before the nested part or port it joins was drawn sits on the owning node until then (#728, #857).
 */
export function refreshEdges(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions = {}): DiagramDocument {
  const res = resolveDiagram(doc, index, opts);
  let changed = false;
  const edges = doc.edges.map((e) => {
    const el = res.get(e.id);
    const rel = el && relationOf(el, index);
    if (!rel || !(rel.kind === "other" || rel.kind === "satisfy" || rel.kind === "verify" || rel.kind === "derivation")) return e;
    const from = endNode(doc, index, rel.source, { ...opts, resolution: res });
    const to = endNode(doc, index, rel.target, { ...opts, resolution: res });
    if (!from || !to || (from === to && rel.source.text !== rel.target.text)) return e;
    if (e.source === from && e.target === to) return e;
    changed = true;
    // The stored route, label place and snap points were drawn for the old ends: the line is routed again.
    const { points: _p, label: _l, snap: _s, byHand: _h, ...rest } = e as DiagramEdge & { snap?: unknown };
    return { ...rest, source: from, target: to } as DiagramEdge;
  });
  return changed ? { ...doc, edges } : doc;
}

const ancestors = (e: Element): Element[] => {
  const out: Element[] = [];
  for (let o = e.owner; o; o = o.owner) out.push(o);
  return out;
};
/** The views whose nodes nest by ownership; a behaviour view lays out steps, states or lifelines. */
const isStructureView = (doc: DiagramDocument): boolean => doc.kind === "general" || doc.kind === "interconnection" || doc.kind === "requirements";
const isPackage = (e: Element): boolean => e.kind === "package" || e.kind.endsWith(" package");

/**
 * The node a step of the root of an Action Flow view goes into when it is added: the nearest shown action on the way up, else the root's frame (#1009).
 * The rule of creation: only steps the root owns or inherits, directly or through part usages. The twin of `step_parent` in the Rust core.
 */
function stepParent(doc: DiagramDocument, index: ModelReader, res: Resolution, element: Element): string | undefined {
  if (doc.kind !== "actionFlow" || !isActionNode(element)) return undefined;
  const shown = (o: Element): string | undefined => doc.nodes.find((n) => res.get(n.id) === o)?.id;
  const root = doc.nodes.find((n) => res.get(n.id)?.qualifiedName === doc.root);
  if (!root) return undefined;
  const from = new Set(supertypeLevels(index, res.get(root.id)!).flat());
  let near: string | undefined;
  for (let o = element.owner; o; o = o.owner) {
    if (o.qualifiedName === doc.root || from.has(o)) return near ?? root.id;
    if (!(o.isUsage && (isPerformerKind(o.kind) || isActionNode(o)))) return undefined;
    near ??= shown(o);
  }
  return undefined;
}

/**
 * The node an element without a more specific place goes inside: that of its nearest owner on the diagram, the root's frame
 * included. Nothing goes inside a use case root (an oval); in a requirements view only packages hold nodes (a nested
 * requirement is drawn beside its owner, with a line). The twin of `nearest_owner_node` in the Rust core.
 */
function nearestOwnerNode(doc: DiagramDocument, res: Resolution, element: Element): string | undefined {
  if (!isStructureView(doc)) return undefined;
  for (const o of ancestors(element)) {
    if ((o.kind === "use case" || o.kind === "use case def") && o.qualifiedName === doc.root) continue;
    const pkg = isPackage(o);
    if (doc.kind === "requirements" && !pkg) continue;
    // A package declared in several files is one node.
    const node = doc.nodes.find((n) => { const el = res.get(n.id); return !!el && (el === o || (pkg && o.qualifiedName !== undefined && el.qualifiedName === o.qualifiedName)); });
    if (node) return node.id;
  }
  return undefined;
}

/** The node a port sits on: its owner's, added inside its own nearest shown owner when it is not shown. None for a package or library owner. */
function portOwnerNode(out: AddedElements, index: ModelReader, owner: Element | undefined, opts: ResolveOptions): string | undefined {
  if (!owner || isLibraryUri(owner.uri) || isPackage(owner) || relationOf(owner, index)) return undefined;
  const res = resolveDiagram(out.doc, index, opts);
  const shown = out.doc.nodes.find((n) => res.get(n.id) === owner)?.id;
  if (shown !== undefined) return shown;
  const parent = (owner.kind === "port" ? portOwnerNode(out, index, owner.owner, opts) : undefined) ?? nearestOwnerNode(out.doc, res, owner);
  const r = addElement(out.doc, index, owner, parent, opts);
  out.doc = r.doc;
  if (r.added && r.id) out.added.push(r.id);
  return r.id;
}

/**
 * Which lines `addElements` draws around what it adds (#918): `"all"` every relationship whose ends are drawn (creating a diagram);
 * otherwise a line between a new node and a shown node, of a kind the view shows already or draws as its main lines, and nothing between two nodes
 * that were there before. `extra` names kinds drawn among all shown nodes as well. The same rule as `Lines` in `crates/sysml-core/src/tools/diagram_model.rs`.
 */
export type AddLines = "all" | { extra?: readonly string[] };

/** The kinds of line a view draws when an element is added to it, besides those it shows already. */
export function mainLines(kind: DiagramKind): readonly string[] {
  switch (kind) {
    case "actionFlow": return ["succession", "flow", "succession-flow"];
    case "stateTransition": return ["transition"];
    case "sequence": return ["message"];
    case "requirements": return ["satisfy", "verify", "derivation"];
    case "interconnection": return ["connection", "interface", "binding", "flow"];
    default: return ["transition", "message", "allocation", "connection", "interface", "binding", "flow", "succession", "satisfy", "verify", "derivation"];
  }
}

interface LinePolicy { allowed: Set<string>; extra: Set<string>; before: Set<string> }

function linePolicy(doc: DiagramDocument, index: ModelReader, extra: readonly string[], opts: ResolveOptions): LinePolicy {
  const vm = buildViewModel(doc, resolveDiagram(doc, index, opts), index);
  return {
    allowed: new Set([...mainLines(doc.kind), ...vm.edges.map((e) => e.style), ...extra]),
    extra: new Set(extra),
    before: new Set(doc.nodes.map((n) => n.id)),
  };
}

const wantsLine = (p: LinePolicy, style: string, from: string, to: string): boolean => p.extra.has(style) || (p.allowed.has(style) && (!p.before.has(from) || !p.before.has(to)));

/** The answer's account of the lines an add left out. */
export function leftOutAnswer(byKind: Readonly<Record<string, number>>): { count: number; byKind: Record<string, number>; toAdd: string } {
  return { count: Object.values(byKind).reduce((a, b) => a + b, 0), byKind: { ...byKind }, toAdd: "Pass `lines` with the kinds to draw them among all shown nodes (for example [\"dependency\"]), or name the relationship in `elements`." };
}

export interface AddedElements {
  doc: DiagramDocument;
  /** The lines drawn of its own accord, as `style source -> target` (#918). */
  drawn?: string[];
  /** Lines whose ends are both drawn that were not drawn, counted by kind (#918). */
  leftOut?: Record<string, number>;
  /** Node id for each element that is now on the diagram (added or already there). */
  ids: string[];
  /** Ids of nodes and edges that were new. */
  added: string[];
}

/**
 * Add elements the way the user does (drop, "Add to Diagram"): a node inside
 * the node of its owner when that is on an Interconnection View, otherwise at top level, plus the
 * relationship statements around it whose ends are both on the diagram. Touches only the diagram.
 * With `nest` (the agent tools and `createDiagram`, as in the Rust core) a node goes inside its nearest shown owner on
 * the free views too, and a port on its owner, which is added when it is not shown (#826, #889).
 */
export function addElements(doc: DiagramDocument, index: ModelReader, elements: readonly Element[], opts: ResolveOptions & { at?: { x: number; y: number }; nest?: boolean; lines?: AddLines } = {}): AddedElements {
  const out: AddedElements = { doc, ids: [], added: [], drawn: [], leftOut: {} };
  const policy = opts.lines === "all" ? undefined : linePolicy(doc, index, opts.lines?.extra ?? [], opts);
  /** The statements left out so far, with their kind of line. */
  const left = new Map<Element, string>();
  // The relationship statements of an owner are the same for every element added.
  const stated = new Map<Element, [Element, Relation][]>();
  const statedBy = (owner: Element): [Element, Relation][] => {
    let hit = stated.get(owner);
    if (!hit) stated.set(owner, (hit = ownedStatements(owner, index).flatMap((c): [Element, Relation][] => { const rel = relationOf(c, index); return rel ? [[c, rel]] : []; })));
    return hit;
  };
  const isDrawn = (cand: Element): boolean => {
    const ref = referenceFor(cand, index);
    if (!ref) return false;
    const key = referenceKey(ref);
    return [...out.doc.nodes, ...out.doc.edges].some((i) => referenceKey(i) === key);
  };
  /** Draws the statements whose ends are both shown and whose line the policy wants. */
  const draw = (statements: Iterable<[Element, Relation]>): void => {
    // Lines do not change which element a node shows: resolve the nodes once.
    const resolution = resolveDiagram(out.doc, index, opts);
    const nodeOf = new Map<Element, string>();
    for (const n of out.doc.nodes) { const el = resolution.get(n.id); if (el && !nodeOf.has(el)) nodeOf.set(el, n.id); }
    const endOf = (end: Relation["source"]): string | undefined => { const el = endElement(index, end, (x) => nodeOf.has(x)); return el && nodeOf.get(el); };
    for (const [cand, rel] of statements) {
      const from = endOf(rel.source), to = from && endOf(rel.target);
      if (!from || !to) continue;
      let label: string | undefined;
      if (policy) {
        if (onTheWay(rel.source, resolution.get(from)) || onTheWay(rel.target, resolution.get(to)) || isDrawn(cand)) continue;
        const style = rel.kind === "derivation" ? "derivation" : edgeStyleOf(cand.kind);
        if (!wantsLine(policy, style, from, to)) { if (from !== to) left.set(cand, style); continue; }
        label = `${style} ${resolution.get(from)?.qualifiedName ?? from} -> ${resolution.get(to)?.qualifiedName ?? to}`;
      }
      const e = addElement(out.doc, index, cand, undefined, { ...opts, resolution });
      out.doc = e.doc;
      if (e.added && e.id) { out.added.push(e.id); if (label) out.drawn!.push(label); }
    }
  };
  // Owners before what they own, so a nested element lands inside its owner's node whatever the order given; lines last (#826).
  const rank = (e: Element): number => (relationOf(e, index) ? Infinity : ancestors(e).length);
  const ordered = opts.nest ? elements.map((e) => [rank(e), e] as const).sort(([a], [b]) => (a === b ? 0 : a - b)).map(([, e]) => e) : elements;
  for (const element of ordered) {
    if (relationOf(element, index)) {
      const r = addElement(out.doc, index, element, undefined, opts);
      out.doc = r.doc;
      if (r.id) out.ids.push(r.id);
      if (r.added && r.id) out.added.push(r.id);
      continue;
    }
    let parent: string | undefined;
    const res0 = resolveDiagram(out.doc, index, opts);
    if (out.doc.kind === "interconnection" && element.owner) {
      parent = out.doc.nodes.find((n) => res0.get(n.id) === element.owner)?.id;
      // A port or part of a definition sits on the shown usage that is typed by that definition (#857).
      // A part goes inside only when exactly one shown usage is typed by its definition; with several it is not guessed.
      if (parent === undefined && (element.kind === "port" || element.kind.startsWith("part"))) {
        const typed = out.doc.nodes.filter((n) => {
          const el = res0.get(n.id);
          return !!el && el.typeNames.some((t) => index.resolve(t, el) === element.owner);
        });
        parent = element.kind === "port" || typed.length === 1 ? typed[0]?.id : undefined;
      }
    }
    if (opts.nest) {
      if (element.kind === "port" && isStructureView(out.doc)) parent ??= portOwnerNode(out, index, element.owner, opts);
      parent ??= nearestOwnerNode(out.doc, res0, element);
    }
    parent ??= stepParent(out.doc, index, res0, element);
    const r = addElement(out.doc, index, element, parent, opts);
    out.doc = r.doc;
    if (!r.id) continue;
    out.ids.push(r.id);
    // An element that is shown already gets the kinds `lines` names, so an add can be followed by one that asks for what it left out.
    if (r.added) out.added.push(r.id);
    else if (!policy) continue;
    // A drop puts a top-level node at the pointer (several are staggered); the layout keeps a stored position.
    if (r.added && opts.at && parent === undefined) {
      const k = out.added.filter((i) => i.startsWith("n")).length - 1;
      out.doc = { ...out.doc, nodes: out.doc.nodes.map((n) => (n.id === r.id ? { ...n, x: Math.round(opts.at!.x + 24 * k), y: Math.round(opts.at!.y + 24 * k) } : n)) };
    }
    const rootEl = resolveReference({ ref: out.doc.root }, out.doc, index, opts);
    const parentEl = parent !== undefined ? res0.get(parent) : undefined;
    // Every owner above: `first manifest.stepA then project.stepB` belongs to the action that owns both performers (#918).
    // A requirement does not know the cases that verify it: ask those on the diagram.
    const cases = [...resolveDiagram(out.doc, index, opts).values()].filter((e) => e?.kind === "verification" || e?.kind === "verification def");
    const owners = [...new Set([element, element.owner, parentEl, rootEl, ...ancestors(element), ...cases].filter((o): o is Element => !!o))];
    for (const owner of owners) draw(statedBy(owner));
  }
  out.doc = refreshEdges(out.doc, index, opts);
  // A satisfy, verify or derivation statement may be owned anywhere.
  if (out.doc.kind === "requirements") draw(requirementStatements(index).flatMap((c): [Element, Relation][] => { const rel = relationOf(c, index); return rel ? [[c, rel]] : []; }));
  // A statement left out at first may be drawn since: named itself, or an end was added later.
  for (const [cand, style] of left) if (!isDrawn(cand)) out.leftOut![style] = (out.leftOut![style] ?? 0) + 1;
  // The first actions of a new Action Flow view decide whether it has lanes (add-action-swimlanes D226).
  if (out.added.length) out.doc = defaultLanesAfterAdd(doc, out.doc, index, opts);
  return out;
}
