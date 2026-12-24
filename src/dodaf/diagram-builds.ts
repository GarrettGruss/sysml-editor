/** Which element and content each DoDAF diagram view is drawn from when the architecture root is a package (#137, #138). No `vscode` import. */
import { withDefaultLanes } from "../diagram/lanes.js";
import { createDiagram, addElement, addElements, isStructure, rootProblem } from "../diagram/create.js";
import type { DiagramDocument, DiagramEdge, DiagramKind } from "../shared/diagram-format.js";
import { nodesWithMessages } from "../diagram/lint.js";
import { relationOf } from "../diagram/relations.js";
import { ownedCandidates, referenceFor, resolveDiagram, type SourceMapper } from "../diagram/resolve.js";
import { isActionLike, ownsMessages } from "../shared/model/behavior.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { functionHomes } from "./allocation.js";
import { isRefUsage, selectByMetadata } from "./library.js";
import { dodafNames } from "./tables/common.js";
import type { ViewId } from "./mapping.js";
import { VIEWS } from "./mapping.js";

export type PlanVariant = "overview" | "detail" | "group" | "collapsed";

export interface DiagramBuild {
  root: Element;
  kind: DiagramKind;
  /** Elements added to the diagram besides what the root shows. */
  extra: Element[];
  /** Edges of these statement kinds are dropped (SV-1 shows interfaces, SV-2 resource flows). */
  dropEdges?: readonly string[];
  /** Elements nested in the root (any depth) or owned elsewhere, each shown inside the node of its nearest shown owner. */
  deep?: Element[];
  /** Elements whose owned relationship statements (flows, successions, connections) are drawn when both ends are shown, wherever they are owned. */
  scan?: Element[];
  /** Drop flows that start and end on the same node (functions of one system): SV-2 shows flows between systems only. */
  systemFlowsOnly?: boolean;
  /** Drop connector edges (connect, connection, interface) between a pair of nodes that also has a flow: OV-2 draws only the flows there (SV-2 already drops all connectors) (#267). */
  connectorsUnlessFlows?: boolean;
  /** Show only these members of the root besides the root itself (qualified names). */
  only?: string[];
  /** Systems only: the functions are hidden and flows between functions are drawn between their systems. */
  overview?: boolean;
  /** Qualified names of the systems of an overview. */
  systems?: string[];
  /** Functions drawn inside a system that does not own them (`allocate fn to sys`): function to system. */
  homes?: Map<Element, Element>;
  /** Drop nodes no edge touches, except the root and containers (SV-2 shows the systems that exchange resources). */
  dropIdle?: boolean;
  /** Behaviour view: show only the root and its direct sub-actions; what is nested deeper is hidden. */
  collapse?: boolean;
  /** Drop `ref item` nodes (SV-1 and SV-2 show the systems and their interfaces, not the standard items they reference). */
  dropRefItems?: boolean;
  /** Keep only statement edges of these kinds (CV-2: none; specialisations are drawn from the nodes, not stored as edges). */
  onlyEdges?: readonly string[];
}

const FLOW_KINDS = ["message", "flow", "succession flow", "flow def"];


const isUnder = (anc: Element, e: Element): boolean => {
  for (let o = e.owner; o; o = o.owner) if (o === anc) return true;
  return false;
};

/** The elements of `selected` that are not nested in another element of `selected`. */
const outermost = (selected: Element[]): Element[] => selected.filter((e) => !selected.some((o) => o !== e && isUnder(o, e)));

/** The part usages nested under `root` at any depth, parents before children. */
function nestedParts(root: Element): Element[] {
  const out: Element[] = [];
  const walk = (e: Element): void => {
    for (const m of e.members) {
      if (m.qualifiedName === undefined || !/(^|\s)part$/.test(m.kind)) continue;
      out.push(m);
      walk(m);
    }
  };
  walk(root);
  return out.slice(0, 80);
}

/** Every element under `root`, itself included, that owns a flow or succession statement. */
function statementOwners(index: ModelReader, root: Element): Element[] {
  const out: Element[] = [];
  const walk = (e: Element): void => {
    if (ownedCandidates(e, index).some((c) => (c.kind === "flow" || c.kind === "succession") && relationOf(c, index))) out.push(e);
    for (const m of e.members) if (m.qualifiedName !== undefined) walk(m);
  };
  walk(root);
  return out;
}

/** Structures under `root` that are, or contain, an element of `tagged`; the richest first. */
function structuresHolding(root: Element, tagged: Element[]): Element[] {
  const score = (s: Element) => tagged.filter((t) => t === s || isUnder(s, t)).length;
  const set = new Set<Element>();
  for (const t of tagged) {
    if (t !== root && isStructure(t) && t.members.length > 0 && t.qualifiedName) set.add(t);
    for (let o = t.owner; o && o !== root; o = o.owner) if (isStructure(o) && o.qualifiedName) set.add(o);
  }
  return [...set].sort((a, b) => score(b) - score(a));
}

/** The diagrams to try for view `id`, best first. `p.root` is the architecture root; the last candidate is the plain root. */
export function candidateBuilds(index: ModelReader, id: ViewId, kind: DiagramKind, root: Element, variant?: PlanVariant, systems?: readonly string[], arch?: Element): DiagramBuild[] {
  const builds = candidateBuildsOf(index, id, kind, root, variant, systems, arch);
  // SV-4 shows the systems and their functions, not the standard items they cite (#259).
  return id === "SV-4" ? builds.map((b) => ({ ...b, dropRefItems: true })) : builds;
}

function candidateBuildsOf(index: ModelReader, id: ViewId, kind: DiagramKind, root: Element, variant?: PlanVariant, systems?: readonly string[], arch?: Element): DiagramBuild[] {
  if (id === "OV-5b" && variant === "collapsed") return [{ root, kind, extra: [], collapse: true }];
  const under = (e: Element) => e.qualifiedName !== undefined && e.qualifiedName.startsWith(`${root.qualifiedName}::`);
  const tagged = (defs: readonly string[]) => defs.flatMap((d) => selectByMetadata(index, d).filter(under));
  const selects = VIEWS.find((v) => v.id === id)?.selects ?? [];
  const picks = tagged(selects);
  const plain: DiagramBuild[] = [root, ...picks].slice(0, 20).map((r) => ({ root: r, kind, extra: [] }));
  const withMessages = (defs: readonly string[]): DiagramBuild[] => {
    const holders = structuresHolding(root, tagged(defs)).filter(ownsMessages);
    if (ownsMessages(root)) holders.push(root);
    return holders.map((r) => ({ root: r, kind, extra: [] }));
  };
  switch (id) {
    case "OV-6c": return withMessages(["OperationalPerformer"]);
    case "SV-10c": return withMessages(["System"]);
    // OV-2 shows needlines and resource flows between performers (messages belong to OV-6c); OV-1 is the high-level concept: performers and their connections, no flows.
    case "OV-2": return [...structuresHolding(root, tagged(["OperationalPerformer", "OperationalExchange"])).map((r) => ({ root: r, kind, extra: [], dropEdges: ["message"], connectorsUnlessFlows: true, deep: nestedParts(r), scan: [r, ...nestedParts(r)] })), ...plain];
    case "OV-1": return [...structuresHolding(root, tagged(["OperationalPerformer"])).map((r) => ({ root: r, kind, extra: [], dropEdges: FLOW_KINDS, deep: nestedParts(r), scan: [r, ...nestedParts(r)] })), ...plain];
    case "SV-1": case "SV-2": {
      const systems = structuresHolding(root, tagged(["System"])).filter((s) => s.members.some((m) => m.kind === "connect" || m.kind === "message" || m.kind.includes("interface") || m.kind.includes("flow")));
      const dropEdges = id === "SV-1" ? FLOW_KINDS : ["connect", "connection", "bind", "interface", "message"];
      return [...systems.map((r) => ({ root: r, kind, extra: [], dropEdges, dropRefItems: true, systemFlowsOnly: id === "SV-2", ...(id === "SV-2" ? { dropIdle: true } : {}) })), ...plain.map((b) => ({ ...b, dropRefItems: true }))];
    }
    case "SV-4": {
      // A detail diagram is rooted at one system whose functions may be allocated to it from elsewhere in the architecture.
      const scope = variant === "detail" && arch ? arch : root;
      const allFns = outermost(selectByMetadata(index, "SystemFunction").filter((e) => e.qualifiedName !== undefined && e.qualifiedName.startsWith(`${scope.qualifiedName}::`)).filter(isActionLike));
      const homes = functionHomes(index, scope, allFns);
      const all = variant === "detail" ? allFns.filter((f) => homes.get(f) === root || under(f)) : allFns;
      if (all.length === 0) return plain;
      const moved = new Map([...homes].filter(([f, h]) => f.owner !== h && all.includes(f)));
      // Systems functionality: the functions drawn inside the system that performs each one (the structure that owns it, or the system it is allocated to), with the flows between them wherever those are owned. The frame is the plan root when it is itself a system, else the common owner of the systems (a system of systems, or a package: systems are then peers, not contained in one of them).
      const owners = [...new Set(all.map((f) => homes.get(f)).filter((o): o is Element => o !== undefined && o.qualifiedName !== undefined))];
      const scan = statementOwners(index, moved.size > 0 ? scope : root);
      if (owners.length === 0 || all.some((f) => !homes.has(f))) {
        // The functions sit in an action (def) or a package: an action flow view needs an action root, so take the first and draw the others beside it.
        const home = all[0]!.owner;
        if (home && home.qualifiedName !== undefined && isActionLike(home) && all.every((f) => f.owner === home) && rootProblem(kind, home) === undefined) return [{ root: home, kind, extra: [], scan }, ...plain];
        const first = all[0]!;
        return [{ root: first, kind, extra: all.filter((f) => f !== first), scan }, ...plain];
      }
      const overview = variant === "overview";
      const group = systems ? owners.filter((o) => systems.includes(o.qualifiedName!)) : owners;
      const fns = systems ? all.filter((f) => group.includes(homes.get(f)!)) : all;
      if (group.length === 0) return plain;
      const extraHomes = moved.size > 0 ? { homes: moved } : {};
      if (!overview && !systems && isStructure(root) && all.some((f) => homes.get(f) === root)) return [{ root, kind: "interconnection", extra: [], deep: all, scan, ...extraHomes }, ...plain];
      if (group.length === 1 && !overview) return [{ root: group[0]!, kind: "interconnection", extra: [], deep: fns, scan, ...extraHomes }, ...plain];
      let anc: Element | undefined = group[0]!.owner;
      while (anc && !group.every((o) => isUnder(anc!, o))) anc = anc.owner;
      if (!anc || anc.qualifiedName === undefined || !(anc === root || isUnder(root, anc))) anc = root;
      // The systems are shown (nested in the frame when they are below it) so the functions are always grouped inside the system that performs them.
      return [{ root: anc, kind: isStructure(anc) ? "interconnection" : "general", extra: [], only: [], deep: [...group, ...fns], scan, ...extraHomes, ...(overview ? { overview: true, systems: group.map((o) => o.qualifiedName!) } : {}) }, ...plain];
    }
    case "CV-2": {
      const all = tagged(["Capability"]);
      const caps = outermost(all);
      if (caps.length === 0) return plain;
      let owner = caps[0]!.owner;
      while (owner && !caps.every((c) => c.owner === owner || isUnder(owner!, c))) owner = owner.owner;
      const top = owner && owner.qualifiedName ? owner : root;
      // Only the capabilities (and what relates them) are drawn, not the other members of the package that owns them.
      return [{ root: top, kind, extra: [], only: [], deep: all, scan: [top, ...all], onlyEdges: [] }, ...plain];
    }
    default: return plain;
  }
}

/** Why no candidate can head this view, for the gap the plan reports. */
export function missingRootAdvice(id: ViewId): string | undefined {
  if (id === "OV-6c") return "no part that is, or contains, a tagged element owns a `message`: add messages between @OperationalPerformer parts, or feature chains such as `org.performer`, in that part (e.g. `message m of Item from a to b;`)";
  if (id === "SV-10c") return "no part that is, or contains, a @System element owns a `message`: add messages between its parts, or feature chains such as `a.b`, in the tagged part or its part definition (e.g. `message m of Item from a to b;`)";
  return undefined;
}

/** Whether the candidate can head a diagram of its kind. */
export const buildable = (b: DiagramBuild): boolean => rootProblem(b.kind, b.root) === undefined;

/** `keepFrame`: keep a package root's frame node (the plan's size check counts it, so the split threshold stays as it was). */
export function makeDiagram(index: ModelReader, b: DiagramBuild, sourceOf: SourceMapper, keepFrame = false): DiagramDocument {
  return tagKeywords(buildDiagram(index, b, sourceOf, keepFrame));
}

/** The diagram of an intentionally empty view (#583): one node, the author's comment, drawn as a note. */
export function noteDiagram(index: ModelReader, root: Element, note: Element, sourceOf: SourceMapper): DiagramDocument {
  const ref = referenceFor(note, index);
  if (!ref) throw new Error("the intentionally-empty comment cannot be referenced");
  return tagKeywords({ version: 1, kind: "general", root: root.qualifiedName ?? "", sources: [sourceOf(note.uri)], nodes: [{ id: "n1", ...ref }], edges: [] });
}

/** Marks the diagram so the view shows DoDAF tags as node keywords, resolved from the model when drawn (#249). */
function tagKeywords(doc: DiagramDocument): DiagramDocument {
  return { ...doc, dodaf: true };
}

function buildDiagram(index: ModelReader, b: DiagramBuild, sourceOf: SourceMapper, keepFrame: boolean): DiagramDocument {
  let doc = createDiagram(index, b.root.qualifiedName!, b.kind, { sourceOf, ...(b.only ? { elements: b.only } : {}) });
  if (b.extra.length) doc = addElements(doc, index, b.extra, { sourceOf, lines: "all" }).doc;
  // Edges drawn while only the root's direct members were shown end on those members: draw them again once the nested ends are shown.
  if (b.deep) doc = { ...doc, edges: [] };
  if (b.deep || b.scan) doc = addNested(doc, index, b, sourceOf);
  if (b.overview) doc = aggregateToSystems(doc, new Set(b.systems));
  if (b.collapse) doc = collapseNested(doc);
  if (doc.kind === "sequence") doc = dropIdleLifelines(doc, b.root);
  if (b.dropEdges) {
    const res = resolveDiagram(doc, index, { sourceOf });
    const drop = new Set(doc.edges.filter((e) => b.dropEdges!.includes(res.get(e.id)?.kind ?? "")).map((e) => e.id));
    if (b.systemFlowsOnly) {
      for (const e of doc.edges) {
        const el = res.get(e.id);
        if (el?.kind !== "flow") continue;
        if (e.source === e.target) drop.add(e.id);
      }
    }
    if (drop.size) doc = { ...doc, edges: doc.edges.filter((e) => !drop.has(e.id)) };
  }
  if (b.connectorsUnlessFlows) {
    const res = resolveDiagram(doc, index, { sourceOf });
    const byId = new Map(doc.nodes.map((n) => [n.id, n]));
    // A port is a node of its own: key an edge by the nearest non-port node at each end.
    const owner = (id: string): string => { let n = byId.get(id); while (n && res.get(n.id)?.kind.includes("port") && n.parent !== undefined && byId.has(n.parent)) n = byId.get(n.parent); return n?.id ?? id; };
    const pair = (e: { source: string; target: string }): string => [owner(e.source), owner(e.target)].sort().join("|");
    const flowPairs = new Set(doc.edges.filter((e) => FLOW_KINDS.includes(res.get(e.id)?.kind ?? "")).map(pair));
    const drop = new Set(doc.edges.filter((e) => ["connect", "connection", "interface"].includes(res.get(e.id)?.kind ?? "") && flowPairs.has(pair(e))).map((e) => e.id));
    if (drop.size) doc = { ...doc, edges: doc.edges.filter((e) => !drop.has(e.id)) };
  }
  if (b.onlyEdges) {
    const res = resolveDiagram(doc, index, { sourceOf });
    doc = { ...doc, edges: doc.edges.filter((e) => b.onlyEdges!.includes(res.get(e.id)?.kind ?? "")) };
  }
  if (b.dropIdle) doc = dropIdleNodes(doc);
  if (b.dropRefItems) doc = dropRefItemNodes(doc, index, sourceOf);
  doc = dropContainerAllocations(doc, index, sourceOf);
  doc = dropStrayEdges(doc, b.root);
  doc = withDefaultLanes(doc, index, { sourceOf });
  return keepFrame ? doc : dropPackageFrame(doc, b.root);
}

/** Removes edges whose ends are not both drawn nodes, and edges that collapse onto one node that holds others (a package-level flow drawn as a loop on the frame). */
function dropStrayEdges(doc: DiagramDocument, root: Pick<Element, "kind">): DiagramDocument {
  const ids = new Set(doc.nodes.map((n) => n.id));
  const isPackage = root.kind === "package" || root.kind === "library package";
  const frame = isPackage || doc.nodes.some((n) => n.parent === doc.nodes[0]?.id) ? doc.nodes[0]?.id : undefined;
  const keep = doc.edges.filter((e) => ids.has(e.source) && ids.has(e.target) && !(e.source === e.target && e.source === frame));
  return keep.length === doc.edges.length ? doc : { ...doc, edges: keep };
}

/**
 * Removes the root node when the root is a package that only frames the whole diagram (#232): no edge touches it and
 * every other node sits inside it. Its children become top-level nodes; the frame and the package's doc are noise.
 */
export function dropPackageFrame(doc: DiagramDocument, root: Pick<Element, "kind" | "qualifiedName">): DiagramDocument {
  if (root.kind !== "package" && root.kind !== "library package") return doc;
  const frame = doc.nodes.find((n) => n.ref === root.qualifiedName && n.parent === undefined);
  if (!frame || doc.nodes.length < 2) return doc;
  if (doc.edges.some((e) => e.source === frame.id || e.target === frame.id)) return doc;
  if (doc.nodes.some((n) => n !== frame && n.parent === undefined)) return doc;
  return { ...doc, nodes: doc.nodes.filter((n) => n !== frame).map((n) => (n.parent === frame.id ? (({ parent: _p, ...r }) => r)(n) : n)) };
}

/** Removes allocation edges whose target already contains the source node: the nesting shows it. */
function dropContainerAllocations(doc: DiagramDocument, index: ModelReader, sourceOf: SourceMapper): DiagramDocument {
  if (!doc.edges.length) return doc;
  const res = resolveDiagram(doc, index, { sourceOf });
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const inside = (id: string, anc: string): boolean => { for (let p = byId.get(id)?.parent; p !== undefined; p = byId.get(p)?.parent) if (p === anc) return true; return false; };
  const drop = new Set(doc.edges.filter((e) => ["allocation", "allocate"].includes(res.get(e.id)?.kind ?? "") && inside(e.source, e.target)).map((e) => e.id));
  return drop.size ? { ...doc, edges: doc.edges.filter((e) => !drop.has(e.id)) } : doc;
}

/** Adds the nested elements, each inside its nearest shown owner, then the relationship statements the scanned owners hold. */
function addNested(doc0: DiagramDocument, index: ModelReader, b: DiagramBuild, sourceOf: SourceMapper): DiagramDocument {
  let doc = doc0;
  for (const el of b.deep ?? []) {
    const res = resolveDiagram(doc, index, { sourceOf });
    let parent: string | undefined;
    const home = b.homes?.get(el);
    if (home) parent = doc.nodes.find((n) => res.get(n.id) === home)?.id;
    for (let o = el.owner; o && parent === undefined; o = o.owner) parent = doc.nodes.find((n) => res.get(n.id) === o)?.id;
    doc = addElement(doc, index, el, parent, { sourceOf }).doc;
  }
  const resolution = resolveDiagram(doc, index, { sourceOf });
  for (const owner of b.scan ?? []) {
    for (const cand of ownedCandidates(owner, index)) {
      if (relationOf(cand, index)) doc = addElement(doc, index, cand, undefined, { sourceOf, resolution }).doc;
    }
  }
  return doc;
}

/** Removes the nodes no edge touches, except the root frame and nodes that hold others. */
function dropIdleNodes(doc: DiagramDocument): DiagramDocument {
  const used = new Set(doc.edges.flatMap((e) => [e.source, e.target]));
  const parents = new Set(doc.nodes.flatMap((n) => (n.parent !== undefined ? [n.parent] : [])));
  const idle = new Set(doc.nodes.slice(1).filter((n) => !used.has(n.id) && !parents.has(n.id) && n.parent === doc.nodes[0]!.id).map((n) => n.id));
  return idle.size && idle.size < doc.nodes.length - 1 ? { ...doc, nodes: doc.nodes.filter((n) => !idle.has(n.id)) } : doc;
}

/** Removes the lifelines no message touches (#175); the root frame stays. */
function dropIdleLifelines(doc: DiagramDocument, root: Element): DiagramDocument {
  const touched = nodesWithMessages(doc);
  const idle = new Set(doc.nodes.filter((n) => n.ref !== root.qualifiedName && !touched.has(n.id)).map((n) => n.id));
  return idle.size ? { ...doc, nodes: doc.nodes.filter((n) => !idle.has(n.id)) } : doc;
}

/** Hides every node that is not the frame or a system and draws the flows between functions between the systems that hold them, one edge per pair of systems (the format has no edge label text, so the edge keeps one flow's reference). */
function aggregateToSystems(doc: DiagramDocument, systems: Set<string>): DiagramDocument {
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const frame = doc.nodes[0]!.id;
  const isSystem = (id: string) => { const r = byId.get(id)?.ref; return r !== undefined && systems.has(r); };
  const systemOf = (id: string): string | undefined => {
    for (let cur = byId.get(id); cur; cur = cur.parent !== undefined ? byId.get(cur.parent) : undefined) if (isSystem(cur.id)) return cur.id;
    return undefined;
  };
  const keep = new Set(doc.nodes.filter((n) => n.id === frame || isSystem(n.id)).map((n) => n.id));
  const seen = new Set<string>();
  const edges: DiagramEdge[] = [];
  for (const e of doc.edges) {
    const s = systemOf(e.source);
    const t = systemOf(e.target);
    if (s === undefined || t === undefined || s === t) continue;
    const key = `${s}>${t}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push({ ...e, source: s, target: t });
  }
  return { ...doc, nodes: doc.nodes.filter((n) => keep.has(n.id)).map((n) => (n.parent !== undefined && !keep.has(n.parent) ? (({ parent: _p, ...r }) => r)(n) : n)), edges };
}

/** Removes the nodes nested more than one level below the root, with the edges that touch them. */
function collapseNested(doc: DiagramDocument): DiagramDocument {
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const root = doc.nodes[0]!.id;
  const deep = (n: { parent?: string }): boolean => n.parent !== undefined && n.parent !== root && byId.has(n.parent);
  const drop = new Set(doc.nodes.filter(deep).map((n) => n.id));
  return { ...doc, nodes: doc.nodes.filter((n) => !drop.has(n.id)), edges: doc.edges.filter((e) => !drop.has(e.source) && !drop.has(e.target)) };
}

/** Removes the nodes of `ref item` usages (and anything nested in them) with the edges that touch them. */
/** Drops the `ref item` nodes that cite a #Standard; other ref items stay. */
function dropRefItemNodes(doc: DiagramDocument, index: ModelReader, sourceOf: SourceMapper): DiagramDocument {
  const res = resolveDiagram(doc, index, { sourceOf });
  const drop = new Set(doc.nodes.filter((n) => ((e) => e !== undefined && (e.kind === "ref item" || (/(^|\s)item$/.test(e.kind) && isRefUsage(index, e))) && e.typeNames.some((t) => { const r = index.resolve(t, e); return r !== undefined && dodafNames(index, r).includes("Standard"); }))(res.get(n.id))).map((n) => n.id));
  if (drop.size === 0) return doc;
  for (let grew = true; grew;) {
    grew = false;
    for (const n of doc.nodes) if (!drop.has(n.id) && n.parent !== undefined && drop.has(n.parent)) { drop.add(n.id); grew = true; }
  }
  return { ...doc, nodes: doc.nodes.filter((n) => !drop.has(n.id)), edges: doc.edges.filter((e) => !drop.has(e.source) && !drop.has(e.target)) };
}
