/** A bounded plain-JSON description of a diagram for agents. No `vscode` import. */
import { analyze, interactionOf, isSynthetic } from "../shared/model/behavior.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import type { DiagramDocument, ElementLocator, LabelLayout, Point } from "../shared/diagram-format.js";
import { routeFits, type Box } from "./route-fit.js";
import { lanesOf, type LaneReport } from "./lanes.js";
import { makeSourceMapper, referenceFor, resolveDiagram, statementFingerprint, type Resolution, type ResolveOptions } from "./resolve.js";
import { buildViewModel } from "./view-model.js";

export const MAX_DESCRIBED_NODES = 500;
export const MAX_DESCRIBED_EDGES = 1000;
export const MAX_DESCRIBED_UNRESOLVED = 500;

export interface DescribedElement {
  name?: string;
  qualifiedName?: string;
  kind: string;
  types: string[];
  ends?: string[];
  /** A `start` or `done` node, or a succession implied by `then`: not an element with a declaration of its own. */
  implied?: boolean;
  /** For unnamed elements: owner, kind and ends (and an index among twins) that identify it. */
  locator?: ElementLocator;
  /** With a locator: a fingerprint of the statement's text and ordinal, to pass back with the locator so a stale locator is refused. */
  fingerprint?: string;
}

export interface DescribedItem {
  id: string;
  element?: DescribedElement;
  resolved: boolean;
}

/** What an agent needs to know about a behaviour statement drawn as an edge: guard, trigger, effect, order. */
export interface DescribedBehavior {
  /** `succession`, `flow`, `transition` or `message`. */
  type: string;
  /** Source text of a succession's guard (`else` for an else branch). */
  guard?: string;
  /** The succession is written as part of a node declaration (`then ...`). */
  implied?: boolean;
  /** Trigger, guard and effect of a transition, as source text. */
  trigger?: string;
  effect?: string;
  /** Flow: item type (`flow of T`) and the parameter ends as written. */
  item?: string;
  from?: string;
  to?: string;
  /** Message: item type, position in time order (from 0) and whether the model leaves its order against another message open. */
  itemType?: string;
  order?: number;
  unordered?: boolean;
}

export interface DiagramDescription {
  kind: string;
  root: string;
  sources: string[];
  nodes: (DescribedItem & { parent?: string; x?: number; y?: number; w?: number; h?: number; collapsed?: boolean; /** A Sequence View's root, drawn as the context box: selectable, not movable or removable (#833). */ context?: boolean; /** With swimlanes drawn: the lane the node stands in, its performer's id or `root`. */ lane?: string })[];
  edges: (DescribedItem & { source: string; target: string; points?: Point[]; /** The stored route no longer joins its end boxes, so the renderer discards (or repairs) it and `points` is not what is drawn. */ routeStale?: boolean; label?: LabelLayout; behavior?: DescribedBehavior })[];
  /** Sequence views: the messages in time order, with the lifelines they run between. Vertical positions are computed, never stored. */
  messages?: { id?: string; name?: string; itemType?: string; from: string; to: string; order: number; unordered: boolean }[];
  unresolved: { id: string; ref?: string; locator?: ElementLocator; /** Set when the element belongs to a project that is not a dependency. */ reason?: string }[];
  /** An Action Flow view with swimlanes on: the lanes, in the order they are drawn, each with its performer's id (or `root`) and the ids of its actions in flow order (add-action-swimlanes D226). */
  lanes?: LaneReport[];
  note?: string;
}

function behaviorOf(index: ModelReader, el: Element): DescribedBehavior | undefined {
  const owner = el.owner;
  if (!owner) return undefined;
  if (el.kind === "succession") {
    const s = analyze(index, owner).successions.find((x) => x.statement === el);
    return s ? { type: "succession", ...(s.guard !== undefined ? { guard: s.guard } : {}), ...(s.implied ? { implied: true } : {}) } : undefined;
  }
  if (el.kind === "transition") {
    const t = analyze(index, owner).transitions.find((x) => x.statement === el);
    return t ? { type: "transition", ...(t.trigger !== undefined ? { trigger: t.trigger } : {}), ...(t.guard !== undefined ? { guard: t.guard } : {}), ...(t.effect !== undefined ? { effect: t.effect } : {}) } : undefined;
  }
  if (el.kind === "flow" || el.kind === "succession flow") {
    const f = analyze(index, owner).flows.find((x) => x.statement === el);
    return f ? { type: el.kind === "flow" ? "flow" : "succession flow", ...(f.item !== undefined ? { item: f.item } : {}), from: f.sourceText, to: f.targetText } : undefined;
  }
  if (el.kind === "message") {
    const m = interactionOf(index, owner).messages.find((x) => x.statement === el);
    return m ? { type: "message", ...(m.itemType !== undefined ? { itemType: m.itemType } : {}), from: m.fromParticipant ?? m.from, to: m.toParticipant ?? m.to, order: m.order, unordered: m.unordered } : undefined;
  }
  return undefined;
}

/** How far from the border of its action a line may end at a pin: the pin (14 px) sits half outside. */
const PIN_REACH = 8.5;

/**
 * The stored lines whose saved route no longer joins their ends, so the renderer draws another one (`stale_routes` in `sysml-core`; the cases
 * of both are in `test/fixtures/stale-routes.json`). A flow is drawn from pin to pin (#728) while the file names the actions: an end at a pin
 * may lie on the pin, half outside its action. A line that is not drawn is not told.
 */
export function staleRoutes(doc: DiagramDocument, res: Resolution, index: ModelReader): Set<string> {
  // Stored node boxes are relative to the parent; the renderer judges a route in absolute coordinates.
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  const absBox = (id: string, depth = 0): Box | undefined => {
    const n = byId.get(id);
    if (!n || n.x === undefined || n.y === undefined || n.w === undefined || n.h === undefined || depth > 100) return undefined;
    if (n.parent === undefined) return { x: n.x, y: n.y, w: n.w, h: n.h };
    const p = absBox(n.parent, depth + 1);
    return p ? { x: p.x + n.x, y: p.y + n.y, w: n.w, h: n.h } : undefined;
  };
  const misses = (e: DiagramDocument["edges"][number], tolS?: number, tolT?: number): boolean => {
    const s = absBox(e.source), t = absBox(e.target);
    return !!s && !!t && (e.points?.length ?? 0) >= 2 && !routeFits(e.points, s, t, tolS ?? 1.5, tolT ?? 1.5);
  };
  const suspects = doc.edges.filter((e) => misses(e));
  if (!suspects.length) return new Set();
  const vm = buildViewModel(doc, res, index);
  const reach = (drawn: string, stored: string): number => (vm.nodes.some((n) => n.id === drawn && n.pin && n.attachedTo === stored) ? PIN_REACH : 1.5);
  return new Set(suspects.filter((e) => {
    const l = vm.edges.find((x) => x.id === e.id);
    return !!l && misses(e, reach(l.source, e.source), reach(l.target, e.target));
  }).map((e) => e.id));
}

/** What the tools say of an element: its qualified name, or for an unnamed statement the locator and fingerprint that address it. */
export function describedElement(el: Element, index: ModelReader): DescribedElement {
  const element: DescribedElement = { kind: el.kind, types: [...el.types] };
  if (el.name !== undefined) element.name = el.name;
  if (el.qualifiedName !== undefined) element.qualifiedName = el.qualifiedName;
  if (el.ends.length) element.ends = [...el.ends];
  if (isSynthetic(el)) element.implied = true;
  // An unnamed statement (a succession, transition or message) is addressed by this locator, e.g. by sysml_delete_element.
  if (el.qualifiedName === undefined) {
    const loc = referenceFor(el, index)?.locator;
    if (loc) {
      element.locator = loc;
      element.fingerprint = statementFingerprint(index, el, loc.index ?? 0);
    }
  }
  return element;
}

export function describeDiagram(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions & { resolution?: Resolution } = {}): DiagramDescription {
  const res = opts.resolution ?? resolveDiagram(doc, index, opts);
  const describe = (id: string): DescribedItem => {
    const el = res.get(id);
    return el ? { id, element: describedElement(el, index), resolved: true } : { id, resolved: false };
  };
  const swim = lanesOf(doc, res, index);
  const nodes = doc.nodes.slice(0, MAX_DESCRIBED_NODES).map((n) => {
    const out: DiagramDescription["nodes"][number] = { ...describe(n.id) };
    const lane = swim?.laneOf.get(n.id);
    if (lane !== undefined) out.lane = lane;
    if (n.parent !== undefined) out.parent = n.parent;
    if (doc.kind === "sequence" && n.ref === doc.root && doc.style?.sequenceContext !== false && out.resolved) out.context = true;
    for (const k of ["x", "y", "w", "h", "collapsed"] as const) if (n[k] !== undefined) (out as unknown as Record<string, unknown>)[k] = n[k];
    return out;
  });
  const stale = staleRoutes(doc, res, index);
  const edges = doc.edges.slice(0, MAX_DESCRIBED_EDGES).map((e) => {
    const out: DiagramDescription["edges"][number] = { ...describe(e.id), source: e.source, target: e.target };
    if (e.points?.length) {
      out.points = e.points;
      if (stale.has(e.id)) out.routeStale = true;
    }
    if (e.label) out.label = e.label;
    const el = res.get(e.id);
    const b = el ? behaviorOf(index, el) : undefined;
    if (b) out.behavior = b;
    return out;
  });
  const allUnresolved = [...doc.nodes, ...doc.edges].filter((i) => !res.get(i.id));
  const unresolved = allUnresolved.slice(0, MAX_DESCRIBED_UNRESOLVED).map((i) => ({
    id: i.id,
    ...(i.ref !== undefined ? { ref: i.ref } : {}),
    ...(i.locator !== undefined ? { locator: i.locator } : {}),
    ...((reason) => (reason !== undefined ? { reason } : {}))(i.ref !== undefined ? index.explainMissing?.(i.ref) : undefined),
  }));
  // The stored `sources` go stale when an element's package moves to another file: report where the shown elements are now.
  const sourceOf = opts.sourceOf ?? makeSourceMapper();
  const live = [...new Set([...res.values()].filter((e): e is Element => !!e && !isSynthetic(e) && !!e.uri).map((e) => sourceOf(e.uri)))].sort();
  const out: DiagramDescription = { kind: doc.kind, root: doc.root, sources: live.length ? live : doc.sources, nodes, edges, unresolved };
  if (swim) out.lanes = swim.lanes;
  if (doc.kind === "sequence") {
    const rootEl = res.get(doc.nodes.find((n) => n.ref === doc.root)?.id ?? "") ?? index.findByQualifiedName(doc.root)[0];
    if (rootEl) {
      const idOf = new Map<Element, string>();
      for (const e of doc.edges) { const x = res.get(e.id); if (x) idOf.set(x, e.id); }
      out.messages = interactionOf(index, rootEl).messages.map((m) => ({ ...(idOf.get(m.statement) ? { id: idOf.get(m.statement)! } : {}), ...(m.name !== undefined ? { name: m.name } : {}), ...(m.itemType !== undefined ? { itemType: m.itemType } : {}), from: m.fromParticipant ?? m.from, to: m.toParticipant ?? m.to, order: m.order, unordered: m.unordered }));
    }
  }
  const cut: string[] = [];
  if (doc.nodes.length > nodes.length) cut.push(`${doc.nodes.length} nodes (showing the first ${nodes.length})`);
  if (doc.edges.length > edges.length) cut.push(`${doc.edges.length} edges (showing the first ${edges.length})`);
  if (allUnresolved.length > unresolved.length) cut.push(`${allUnresolved.length} unresolved items (listing the first ${unresolved.length})`);
  if (cut.length) out.note = `Truncated: the diagram has ${cut.join(" and ")}.`;
  return out;
}
