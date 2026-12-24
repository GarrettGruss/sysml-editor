/**
 * What the Properties panel says about the element of a node, or of the whole diagram (drill-down, D188): what is inside it, what it is
 * connected to and which flows it has. Nothing outside the diagram is drawn; it is only listed. No `vscode` import.
 */
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { ModelReader } from "../shared/model/reader.js";
import type { Element } from "../shared/model/types.js";
import type { Inside } from "./inside.js";
import type { RelationGroup, RelationRow } from "./protocol.js";
import { endElement, relationOf, type RelationEnd } from "./relations.js";
import type { ShownIn } from "./shown-in.js";

export type { RelationGroup, RelationRow };

/** A connection or flow of the model: the features each end names, `units.radio` as [units, radio]. */
interface Link { kind: "connection" | "flow"; relation: Element; ends: Element[][] }

interface Cached { revision: number; byElement: Map<Element, Link[]>; /** The requirements an element satisfies, with the statement. */ satisfies: Map<Element, { requirement: Element; statement: Element }[]> }
const cache = new WeakMap<ModelReader, Cached>();

/** Statements with ends that are no connection between parts. */
const NOT_CONNECTIONS = new Set(["dependency", "allocate", "allocation"]);

function chainOf(index: ModelReader, end: RelationEnd): Element[] {
  const chain: Element[] = [];
  endElement(index, end, (e) => { chain.push(e); return true; });
  const features = chain.filter((e) => e.isUsage); // without the packages of `Pkg::part`
  return features.length ? features : chain.slice(-1);
}

/** The connections and flows by the elements their ends name. The whole model is walked once per revision, not once per selection. */
function linksOf(index: ModelReader): Map<Element, Link[]> {
  return cachedOf(index).byElement;
}

function cachedOf(index: ModelReader): Cached {
  const known = cache.get(index);
  if (known?.revision === index.revision) return known;
  const byElement = new Map<Element, Link[]>();
  const satisfies: Cached["satisfies"] = new Map();
  const visit = (e: Element): void => {
    const rel = e.kind === "flow" || e.ends.length >= 2 ? relationOf(e, index) : undefined;
    if (rel?.kind === "satisfy") {
      const by = endElement(index, rel.source, () => true);
      const requirement = endElement(index, rel.target, () => true);
      if (by && requirement && by !== requirement) satisfies.set(by, [...(satisfies.get(by) ?? []), { requirement, statement: e }]);
    }
    const kind = rel?.kind === "flow" ? "flow" : rel?.kind === "other" && !NOT_CONNECTIONS.has(e.kind) ? "connection" : undefined;
    if (rel && kind) {
      const scope = e.owner ?? e;
      const written: RelationEnd[] = kind === "connection" ? e.ends.map((text) => ({ scope, text })) : [rel.source, rel.target];
      const link: Link = { kind, relation: e, ends: written.map((end) => chainOf(index, end)) };
      for (const x of new Set(link.ends.flat())) {
        const at = byElement.get(x);
        if (at) at.push(link);
        else byElement.set(x, [link]);
      }
    }
    for (const m of e.members) visit(m);
  };
  for (const uri of index.uris()) if (!isLibraryUri(uri)) for (const r of index.getDocument(uri)?.model.roots ?? []) visit(r);
  const made = { revision: index.revision, byElement, satisfies };
  cache.set(index, made);
  return made;
}

/** `el` and the features it redefines: it takes over their connections. */
function withRedefined(index: ModelReader, el: Element): Set<Element> {
  const all = new Set([el]);
  for (const e of all) for (const text of e.redefines) { const r = index.resolve(text, e); if (r) all.add(r); }
  return all;
}

/** The features that name the part at an end, without the port (or parameter) the line is attached to; a port of the frame stands for itself. */
function partsOf(chain: Element[]): Element[] {
  const port = chain.findIndex((e) => e.direction !== undefined || e.kind.split(" ").pop() === "port");
  return port > 0 ? chain.slice(0, port) : chain.slice(0, port === 0 ? 1 : undefined);
}

const TITLES = { connection: "Connected to", flow: "Flows" } as const;

/**
 * The connection and flow groups of `el`, a group without rows left out. `onDiagram` gives the id of the node that shows an element
 * (undefined: it is not on the diagram). With `outsideOnly` (nothing selected) only the rows whose other end is not on the diagram are
 * listed, under titles that say so.
 */
export function connectionsOf(index: ModelReader, el: Element, onDiagram: (e: Element) => string | undefined, outsideOnly = false): RelationGroup[] {
  const mine = withRedefined(index, el);
  const links = new Set([...mine].flatMap((e) => linksOf(index).get(e) ?? []));
  /** An end of an inherited connection, as the owner of `el` redefines it. */
  const here = (e: Element): Element => (mine.has(e) ? e : mine.size > 1 ? el.owner?.members.find((m) => m.redefines.length && withRedefined(index, m).has(e)) ?? e : e);
  const groups: RelationGroup[] = [];
  for (const kind of ["connection", "flow"] as const) {
    const rows = new Map<string, RelationRow>();
    for (const link of links) {
      if (link.kind !== kind) continue;
      const others = link.ends.filter((c) => !c.some((e) => mine.has(e)));
      const via = link.relation.name ?? link.relation.kind;
      for (const chain of others) {
        const parts = partsOf(chain).map(here);
        // The line is drawn to the deepest part that is on the diagram.
        const shown = [...parts].reverse().find((e) => onDiagram(e) !== undefined);
        const end = shown ?? parts[parts.length - 1];
        if (!end || end.qualifiedName === undefined || isLibraryUri(end.uri) || (outsideOnly && shown)) continue;
        const id = shown && onDiagram(shown);
        const within = parts[0]!.qualifiedName;
        const name = parts.map((e) => e.name ?? e.kind).join(".");
        rows.set(`${name}\n${end.qualifiedName}\n${via}`, { name, qualifiedName: end.qualifiedName, via, outside: id === undefined, ...(id !== undefined ? { id } : within !== undefined && within !== end.qualifiedName ? { within } : {}) });
      }
    }
    if (rows.size) groups.push({ kind, title: outsideOnly ? `${TITLES[kind]}, outside this diagram` : TITLES[kind], rows: [...rows.values()] });
  }
  return groups;
}

/** The requirements `el` (or a feature it redefines) satisfies, from the table built once per model revision. */
export function satisfiedRequirements(index: ModelReader, el: Element): { requirement: Element; statement: Element }[] {
  const sat = cachedOf(index).satisfies;
  return [...withRedefined(index, el)].flatMap((e) => sat.get(e) ?? []);
}

/** What a place that shows an element is called, in both Properties views and in the Shown In list; `file` names a diagram file. */
export const shownName = (h: ShownIn, file: (uri: string) => string): string => (h.kind === "diagram" ? file(h.key) : `Requirements table of ${h.scope}`);

/** A row for an element that a group names; on the diagram when `onDiagram` finds its node. */
function rowFor(e: Element, onDiagram: (e: Element) => string | undefined): RelationRow | undefined {
  if (e.qualifiedName === undefined || isLibraryUri(e.uri)) return undefined;
  const id = onDiagram(e);
  return { name: e.name ?? e.kind, qualifiedName: e.qualifiedName, outside: id === undefined, ...(id !== undefined ? { id } : {}) };
}

/**
 * Typed by, Satisfies and Shown in of `el` (D198), after the groups of `connectionsOf`; a group without rows is left out. Typed by lists
 * the definitions the element is typed by, Satisfies the requirements it satisfies (read from a table built once per model revision, like
 * the connections), Shown in the other diagrams and tables that show it. `shown` comes from `shownInOthers`; `file` names a diagram file.
 */
export function relationshipGroups(index: ModelReader, el: Element, onDiagram: (e: Element) => string | undefined, shown: readonly ShownIn[], file: (uri: string) => string): RelationGroup[] {
  const groups: RelationGroup[] = [];
  const unique = (rows: (RelationRow | undefined)[]): RelationRow[] => {
    const seen = new Set<string>();
    return rows.filter((r): r is RelationRow => !!r && !seen.has(r.qualifiedName + (r.diagram ?? "")) && !!seen.add(r.qualifiedName + (r.diagram ?? "")));
  };
  const typed = unique(el.typeNames.map((t) => index.resolve(t, el)).filter((e): e is Element => !!e && e !== el).map((e) => rowFor(e, onDiagram)));
  if (typed.length) groups.push({ kind: "typed", title: "Typed by", rows: typed });
  const satisfied = unique(satisfiedRequirements(index, el).map((s) => { const r = rowFor(s.requirement, onDiagram); return r && s.statement.name ? { ...r, via: s.statement.name } : r; }));
  if (satisfied.length) groups.push({ kind: "satisfy", title: "Satisfies", rows: satisfied });
  const where = shown.map((h): RelationRow => ({ name: shownName(h, file), qualifiedName: el.qualifiedName ?? "", outside: true, ...(h.kind === "diagram" ? { diagram: h.key, itemId: h.itemId } : { table: h.scope }) }));
  if (where.length) groups.push({ kind: "shown", title: "Shown in", rows: where });
  return groups;
}

/**
 * Whether Open Inside from the diagram `here` has anything to open, and when it has not, why (the words of the command): nothing is inside,
 * or the open diagram already shows the inside (#1033).
 */
export function openInsideAnswer(inside: Inside, name: string, here?: string): { canOpenInside: boolean; openInsideWhy?: string } {
  if (inside.nothing) return { canOpenInside: false, openInsideWhy: `Nothing is inside ${name}` };
  if (inside.candidates.length && !inside.candidates.some((c) => c.uri !== here)) return { canOpenInside: false, openInsideWhy: `This diagram already shows the inside of ${name}` };
  return { canOpenInside: true };
}

/** The "Inside" line of a selected node of the diagram `here`: the diagram Open Inside would open, a new unsaved one, or nothing (D183). `file` names a diagram. */
export function insideLine(inside: Inside, file: (uri: string) => string, here?: string): string {
  if (inside.nothing) return "Nothing is inside";
  const candidates = inside.candidates.filter((c) => c.uri !== here);
  if (inside.candidates.length && !candidates.length) return "This diagram shows the inside";
  const first = candidates[0];
  if (!first) return "Open Inside opens a new unsaved diagram";
  if (candidates.length > 1) return `Open Inside lets you choose one of ${candidates.length} diagrams`;
  return first.viaDefinition ? `${file(first.uri)}, the diagram of its definition` : file(first.uri);
}
