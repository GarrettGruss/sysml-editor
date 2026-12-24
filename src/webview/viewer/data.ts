/** The files the gallery viewer reads (D253): written by `scripts/viewer-data.ts`, read by the page. Types and the pure part of the details only; no DOM, no `vscode`. */
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";

export const FORMAT_VERSION = 1;

export interface ManifestDiagram {
  id: string;
  title: string;
  kind: string;
  /** The editor's name of the kind, for example "Action Flow View". */
  kindLabel: string;
  root: string;
  /** Where this diagram sits among the others (D255); absent in data made before levels. */
  levels?: Levels;
}

/** What is inside a node: the diagrams of its own, else its definition's (`viaDefinition`); ids of the manifest. */
export interface InsideData {
  to: string[];
  viaDefinition?: boolean;
  /** What the path adds when the reader goes in here: the nodes that contain this one, then its element (`name : Definition` for a definition's diagram). */
  path: PathData[];
}

/** One level of the path above a diagram: the owners of its root. `to` lists the diagrams that are rooted at the level's element. */
export interface PathData { label: string; qualifiedName?: string; to?: string[]; /** The title of the diagram itself, after an element that has several (#1032). */ title?: true }

/** A diagram Go Up can open and the node to select in it. */
export interface ParentData { diagram: string; node?: string }

export interface Levels {
  /** By node id: only the nodes that have a diagram inside, other than this one. */
  inside: Record<string, InsideData>;
  /** The owners of the root, outermost first, then the root itself as the last level. */
  path: PathData[];
  /** The diagrams of the nearest owner of the root that has any (without a remembered origin). */
  parent: ParentData[];
}

export interface Manifest {
  formatVersion: number;
  case: string;
  diagrams: ManifestDiagram[];
}

export interface Relationship {
  kind: string;
  direction: "out" | "in";
  other: string;
}

/** What the details panel shows for a node or a line, as far as it has it. */
export interface Details {
  name?: string;
  kind?: string;
  qualifiedName?: string;
  type?: string;
  multiplicity?: string;
  documentation?: string;
  owner?: string;
  relationships?: Relationship[];
}

const strip = (s: string): string => s.replace(/[«»]/g, "");

/** The owner's qualified name: the qualified name without its last segment (quoted segments may hold `::`). */
export function ownerOfQualified(qn: string): string | undefined {
  let depth = 0, cut = -1;
  for (let i = 0; i < qn.length; i++) {
    if (qn[i] === "'") depth ^= 1;
    else if (!depth && qn[i] === ":" && qn[i + 1] === ":") { cut = i; i++; }
  }
  return cut > 0 ? qn.slice(0, cut) : undefined;
}

const clean = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0))) as T;

/** By code unit, not by the locale of the machine, so the same input gives the same bytes everywhere. */
const order = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Details of every node and line of a view model, by key. */
export function detailsOf(vm: ViewModel): Record<string, Details> {
  const label = new Map<string, string>(vm.nodes.map((n) => [n.id, n.label] as const));
  const rels = new Map<string, Relationship[]>();
  const add = (id: string, r: Relationship): void => { (rels.get(id) ?? rels.set(id, []).get(id)!).push(r); };
  const edgeKind = (e: VmEdge): string => e.elementKind ?? e.style;
  for (const e of vm.edges) {
    add(e.source, { kind: edgeKind(e), direction: "out", other: label.get(e.target) ?? e.target });
    add(e.target, { kind: edgeKind(e), direction: "in", other: label.get(e.source) ?? e.source });
  }
  const out: Record<string, Details> = {};
  for (const n of vm.nodes as VmNode[]) {
    const p = n.props;
    const qn = p?.qualifiedName;
    out[n.id] = clean<Details>({
      name: p?.name ?? n.label,
      kind: p?.kind ?? (n.keyword ? strip(n.keyword) : n.shape),
      qualifiedName: qn,
      type: p?.type,
      multiplicity: p?.multiplicity,
      documentation: p?.documentation ?? n.doc,
      owner: qn === undefined ? undefined : ownerOfQualified(qn),
      relationships: (rels.get(n.id) ?? []).sort((a, b) => order(a.kind, b.kind) || order(a.other, b.other) || order(a.direction, b.direction)),
    });
  }
  // The element that owns the lifelines of a Sequence View is drawn as a box and is no node, but has a row in the outline.
  const c = vm.context;
  if (c) out[c.id] = clean<Details>({
    name: c.props?.name ?? c.label, kind: c.props?.kind ?? strip(c.keyword), qualifiedName: c.qualifiedName, type: c.props?.type, multiplicity: c.props?.multiplicity,
    documentation: c.props?.documentation, owner: c.qualifiedName === undefined ? undefined : ownerOfQualified(c.qualifiedName),
  });
  for (const e of vm.edges) {
    out[e.id] = clean<Details>({
      name: e.label,
      kind: edgeKind(e),
      relationships: [
        { kind: "from", direction: "out" as const, other: label.get(e.source) ?? e.source },
        { kind: "to", direction: "in" as const, other: label.get(e.target) ?? e.target },
      ],
    });
  }
  return out;
}
