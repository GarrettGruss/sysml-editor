/**
 * The `.sysmld` diagram file format (design D5): types, a validating parser and a canonical
 * serializer. No `vscode` import. A diagram holds presentation state only; model elements are
 * referenced by qualified name (`ref`) or, when unnamed, by a structural `locator` (design D3).
 */

import type { DiagramGroup } from "./diagram-groups.js";

export const DIAGRAM_VERSION = 1;
export const DIAGRAM_KINDS = ["general", "interconnection", "requirements", "actionFlow", "stateTransition", "sequence"] as const;
export type DiagramKind = (typeof DIAGRAM_KINDS)[number];

export interface ElementLocator {
  /** Qualified name of the (nearest named) owner. */
  owner: string;
  /** Element kind, e.g. `connect`. */
  kind: string;
  /** Endpoint texts as written in the source. */
  ends: string[];
  /** Position among otherwise identical siblings; only present when needed. */
  index?: number;
  [extra: string]: unknown;
}

export interface Point {
  x: number;
  y: number;
}

/** Exactly one of `ref` or `locator` is set. */
export interface ElementReference {
  ref?: string;
  locator?: ElementLocator;
}

/** Layout of the label drawn on a line, stored in the edge entry and relative to the route's label anchor (the middle of its longest segment). */
export interface LabelLayout {
  /** Top-left corner of the label relative to the anchor. */
  dx: number;
  dy: number;
  /** Size of the label box; absent: the size of the text. */
  w?: number;
  h?: number;
  /** Wrap the text within the width; absent means yes. */
  wrap?: boolean;
}

/** The snap points a line's ends are on (D145): the side of the node and the index along it. Layout, saved with the diagram. */
export interface EdgeSnapRef { side: "L" | "R" | "U" | "D"; index: number }
export interface EdgeSnaps { src?: EdgeSnapRef; tgt?: EdgeSnapRef }

export interface DiagramNode extends ElementReference {
  id: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  collapsed?: boolean;
  /** Id of the containing node. */
  parent?: string;
  style?: Record<string, unknown>;
  [extra: string]: unknown;
}

export interface DiagramEdge extends ElementReference {
  id: string;
  /** Node ids (a port is a node). */
  source: string;
  target: string;
  points?: Point[];
  label?: LabelLayout;
  /** The snap points the ends were moved to (D145); absent: routed automatically. */
  snap?: EdgeSnaps;
  /** True when the user drew `points` (segment, bend, end point): Auto Layout keeps such a route while it still fits (#1073). Absent: automatic. Older readers keep the key unread. */
  byHand?: boolean;
  style?: Record<string, unknown>;
  [extra: string]: unknown;
}

/** The layout kept for an edge the model derives (it has no statement of its own), keyed by its derived id `d:...` in `derivedEdges`. */
export interface DerivedEdgeLayout {
  points?: Point[];
  label?: LabelLayout;
  snap?: EdgeSnaps;
  /** As on `DiagramEdge`: the route in `points` is the user's (#1073). */
  byHand?: boolean;
}

export interface DiagramDocument {
  version: 1;
  kind: DiagramKind;
  root: string;
  sources: string[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  /** Routes, labels and snap points of derived edges, by derived id; entries whose edge is gone are dropped on the next edge edit. */
  derivedEdges?: Record<string, DerivedEdgeLayout>;
  /** Layout groups (D210): view data, undoable and saved with the diagram; an older reader keeps them. */
  groups?: DiagramGroup[];
  /** `layoutStrategy` in `style` names the strategy an agent or user chose; absent means automatic. */
  style?: Record<string, unknown>;
  /** The frame drawn round the diagram (D112): a title and the kind of diagram it shows. */
  frame?: { title?: string; kind?: string; /** Text drawn once inside the frame (#771). */ legend?: string };
  /** A banner line drawn above and below the diagram (D112), such as a classification marking. */
  banner?: string;
  [extra: string]: unknown;
}

export interface DiagramProblem {
  /** JSON path, e.g. `$.nodes[2].parent`. */
  path: string;
  message: string;
}

export type ParseResult = { ok: true; doc: DiagramDocument } | { ok: false; problems: DiagramProblem[] };

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Said of a version 2 file (stable IDs, written by `sysml diagram migrate`): this reader and the editor handle version 1 only.
 * The Rust tools say the same (`VERSION_2_MESSAGE` in `crates/sysml-core/src/tools/diagram_tools.rs`).
 */
export const VERSION_2_MESSAGE =
  "Version 2 diagram (written by `sysml diagram migrate`): the editor cannot open it yet. Run `sysml diagram migrate --to 1 FILE` to write version 1 again, or restore the .v1.bak file next to it.";

export function parseDiagram(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    return { ok: false, problems: [{ path: "$", message: `Not valid JSON: ${(e as Error).message}` }] };
  }
  const problems: DiagramProblem[] = [];
  const bad = (path: string, message: string) => void problems.push({ path, message });
  if (!isObj(raw)) return { ok: false, problems: [{ path: "$", message: "A diagram must be a JSON object" }] };
  if (raw.version === 2) return { ok: false, problems: [{ path: "$.version", message: VERSION_2_MESSAGE }] };

  if (raw.version === undefined) bad("$.version", "Missing required field");
  else if (raw.version !== DIAGRAM_VERSION) bad("$.version", `Unsupported version ${JSON.stringify(raw.version)} (expected ${DIAGRAM_VERSION})`);
  if (raw.kind === undefined) bad("$.kind", "Missing required field");
  else if (!(DIAGRAM_KINDS as readonly unknown[]).includes(raw.kind)) bad("$.kind", `Unknown kind ${JSON.stringify(raw.kind)} (expected ${DIAGRAM_KINDS.join(", ")})`);
  if (raw.root === undefined) bad("$.root", "Missing required field");
  else if (typeof raw.root !== "string" || raw.root === "") bad("$.root", "Must be a non-empty qualified name");
  // The root need not have a node: a diagram may leave its root out.
  if (raw.sources === undefined) bad("$.sources", "Missing required field");
  else if (!Array.isArray(raw.sources) || raw.sources.some((s) => typeof s !== "string")) bad("$.sources", "Must be an array of strings");
  if (raw.style !== undefined && !isObj(raw.style)) bad("$.style", "Must be an object");
  if (raw.frame !== undefined) {
    if (!isObj(raw.frame)) bad("$.frame", "Must be an object");
    else for (const k of ["title", "kind", "legend"]) if (raw.frame[k] !== undefined && typeof raw.frame[k] !== "string") bad(`$.frame.${k}`, "Must be a string");
  }
  if (raw.derivedEdges !== undefined && !isObj(raw.derivedEdges)) bad("$.derivedEdges", "Must be an object");
  if (raw.banner !== undefined && typeof raw.banner !== "string") bad("$.banner", "Must be a string");

  const nodeIds = new Set<string>();
  const allIds = new Set<string>();
  const parents: [number, string][] = [];

  const checkId = (o: Obj, path: string) => {
    if (typeof o.id !== "string" || o.id === "") return bad(`${path}.id`, "Missing or empty id");
    if (allIds.has(o.id)) bad(`${path}.id`, `Duplicate id ${JSON.stringify(o.id)}`);
    allIds.add(o.id);
  };
  const checkRef = (o: Obj, path: string) => {
    const hasRef = o.ref !== undefined;
    const hasLoc = o.locator !== undefined;
    if (hasRef === hasLoc) return bad(path, hasRef ? "Has both ref and locator; exactly one is allowed" : "Needs exactly one of ref or locator");
    if (hasRef && (typeof o.ref !== "string" || o.ref === "")) bad(`${path}.ref`, "Must be a non-empty qualified name");
    if (hasLoc) {
      const l = o.locator;
      const lp = `${path}.locator`;
      if (!isObj(l)) return bad(lp, "Must be an object");
      if (typeof l.owner !== "string" || l.owner === "") bad(`${lp}.owner`, "Missing or empty owner");
      if (typeof l.kind !== "string" || l.kind === "") bad(`${lp}.kind`, "Missing or empty kind");
      if (!Array.isArray(l.ends) || l.ends.some((e) => typeof e !== "string")) bad(`${lp}.ends`, "Must be an array of strings");
      if (l.index !== undefined && !(Number.isInteger(l.index) && (l.index as number) >= 0)) bad(`${lp}.index`, "Must be a non-negative integer");
    }
  };
  const checkNum = (o: Obj, k: string, path: string, min?: number) => {
    const v = o[k];
    if (v === undefined) return;
    if (typeof v !== "number" || !Number.isFinite(v)) bad(`${path}.${k}`, "Must be a number");
    else if (min !== undefined && v < min) bad(`${path}.${k}`, `Must be >= ${min}`);
  };

  const nodes = Array.isArray(raw.nodes) ? raw.nodes : undefined;
  const edges = Array.isArray(raw.edges) ? raw.edges : undefined;
  if (raw.nodes === undefined) bad("$.nodes", "Missing required field");
  else if (!nodes) bad("$.nodes", "Must be an array");
  if (raw.edges === undefined) bad("$.edges", "Missing required field");
  else if (!edges) bad("$.edges", "Must be an array");

  nodes?.forEach((n, i) => {
    const p = `$.nodes[${i}]`;
    if (!isObj(n)) return bad(p, "Must be an object");
    checkId(n, p);
    if (typeof n.id === "string") nodeIds.add(n.id);
    checkRef(n, p);
    for (const k of ["x", "y"]) checkNum(n, k, p);
    for (const k of ["w", "h"]) checkNum(n, k, p, 0);
    if (n.collapsed !== undefined && typeof n.collapsed !== "boolean") bad(`${p}.collapsed`, "Must be a boolean");
    if (n.style !== undefined && !isObj(n.style)) bad(`${p}.style`, "Must be an object");
    if (n.parent !== undefined) {
      if (typeof n.parent !== "string") bad(`${p}.parent`, "Must be a node id");
      else parents.push([i, n.parent]);
    }
  });
  edges?.forEach((e, i) => {
    const p = `$.edges[${i}]`;
    if (!isObj(e)) return bad(p, "Must be an object");
    checkId(e, p);
    checkRef(e, p);
    for (const k of ["source", "target"]) {
      if (typeof e[k] !== "string" || e[k] === "") bad(`${p}.${k}`, "Missing node id");
    }
    if (e.points !== undefined) {
      if (!Array.isArray(e.points)) bad(`${p}.points`, "Must be an array");
      else if (e.points.length > 1000) bad(`${p}.points`, "At most 1000 points");
      else e.points.forEach((pt, j) => {
        if (!isObj(pt) || typeof pt.x !== "number" || typeof pt.y !== "number" || !Number.isFinite(pt.x) || !Number.isFinite(pt.y))
          bad(`${p}.points[${j}]`, "Must be an object with numeric x and y");
      });
    }
    if (e.label !== undefined) {
      const l = e.label;
      if (!isObj(l)) bad(`${p}.label`, "Must be an object");
      else {
        for (const k of Object.keys(l)) if (!["dx", "dy", "w", "h", "wrap"].includes(k)) bad(`${p}.label.${k}`, "Unknown property");
        for (const k of ["dx", "dy"]) if (typeof l[k] !== "number" || !Number.isFinite(l[k]) || Math.abs(l[k] as number) > 1_000_000) bad(`${p}.label.${k}`, "Must be a number within +-1000000");
        for (const k of ["w", "h"]) if (l[k] !== undefined && (typeof l[k] !== "number" || !Number.isFinite(l[k]) || (l[k] as number) <= 0 || (l[k] as number) > 1_000_000)) bad(`${p}.label.${k}`, "Must be a positive number of at most 1000000");
        if (l.wrap !== undefined && typeof l.wrap !== "boolean") bad(`${p}.label.wrap`, "Must be a boolean");
      }
    }
    if (e.snap !== undefined) {
      const sn = e.snap;
      if (!isObj(sn)) bad(`${p}.snap`, "Must be an object");
      else for (const k of Object.keys(sn)) {
        const r = sn[k];
        if (k !== "src" && k !== "tgt") bad(`${p}.snap.${k}`, "Unknown property");
        else if (!isObj(r) || !["L", "R", "U", "D"].includes(r.side as string) || !Number.isInteger(r.index) || (r.index as number) < 0 || (r.index as number) > 100) bad(`${p}.snap.${k}`, "Must be an object with a side (L, R, U or D) and an index");
      }
    }
    if (e.style !== undefined && !isObj(e.style)) bad(`${p}.style`, "Must be an object");
  });

  // Dangling references (only meaningful when the ids themselves were readable).
  for (const [i, parent] of parents) {
    if (!nodeIds.has(parent)) bad(`$.nodes[${i}].parent`, `Refers to unknown node ${JSON.stringify(parent)}`);
  }
  edges?.forEach((e, i) => {
    if (!isObj(e)) return;
    for (const k of ["source", "target"]) {
      const v = e[k];
      if (typeof v === "string" && v !== "" && !nodeIds.has(v)) bad(`$.edges[${i}].${k}`, `Refers to unknown node ${JSON.stringify(v)}`);
    }
  });
  // Parent cycles.
  if (nodes) {
    const parentOf = new Map<string, string>();
    for (const n of nodes) if (isObj(n) && typeof n.id === "string" && typeof n.parent === "string") parentOf.set(n.id, n.parent);
    nodes.forEach((n, i) => {
      if (!isObj(n) || typeof n.id !== "string") return;
      const seen = new Set<string>([n.id]);
      for (let c = parentOf.get(n.id); c !== undefined; c = parentOf.get(c)) {
        if (seen.has(c)) return void bad(`$.nodes[${i}].parent`, "Containment cycle");
        seen.add(c);
      }
    });
  }

  if (problems.length) return { ok: false, problems };
  return { ok: true, doc: raw as unknown as DiagramDocument };
}

// ---- Canonical serialization -------------------------------------------------------------

/** Geometry is rounded to two decimals. */
function num(n: number): number {
  const r = Math.round(n * 100) / 100;
  return r === 0 ? 0 : r;
}

function sortedKeys(o: Obj, first: readonly string[]): string[] {
  const rest = Object.keys(o).filter((k) => !first.includes(k)).sort();
  return [...first.filter((k) => o[k] !== undefined), ...rest];
}

/** Plain JSON values (style objects, unknown extras) with keys sorted recursively. */
function canonicalValue(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(canonicalValue);
  if (isObj(v)) {
    const out: Obj = {};
    for (const k of Object.keys(v).sort()) if (v[k] !== undefined) out[k] = canonicalValue(v[k]);
    return out;
  }
  return typeof v === "number" && v === 0 ? 0 : v; // -0 becomes 0, other numbers pass through
}

function ordered(o: Obj, first: readonly string[], special: (k: string, v: unknown) => unknown = (_k, v) => canonicalValue(v)): Obj {
  const out: Obj = {};
  for (const k of sortedKeys(o, first)) {
    if (o[k] !== undefined) out[k] = special(k, o[k]);
  }
  return out;
}

/** Groups keep their order; each has a fixed key order (`canonical_groups` in `crates/sysml-core/src/edit/diagrams.rs`). */
function canonicalGroups(v: unknown): unknown {
  if (!Array.isArray(v)) return canonicalValue(v);
  return v.map((g) => (isObj(g) ? ordered(g, ["id", "title", "members", "layout", "hull"], (k, x) => (k === "layout" && isObj(x) ? ordered(x, ["algorithm", "direction", "order"]) : canonicalValue(x))) : canonicalValue(g)));
}

const GEOM = new Set(["x", "y", "w", "h"]);

function canonicalLocator(l: ElementLocator): Obj {
  return ordered(l, ["owner", "kind", "ends", "index"]);
}

function canonicalItem(o: Obj, first: readonly string[]): Obj {
  return ordered(o, first, (k, v) => {
    if (k === "locator" && isObj(v)) return canonicalLocator(v as ElementLocator);
    if (GEOM.has(k) && typeof v === "number") return num(v);
    if (k === "label" && isObj(v)) return ordered(v, ["dx", "dy", "w", "h", "wrap"], (_k, x) => (typeof x === "number" ? num(x) : x));
    if (k === "snap" && isObj(v)) return ordered(v, ["src", "tgt"], (_k, x) => (isObj(x) ? ordered(x, ["side", "index"]) : x));
    if (k === "points" && Array.isArray(v)) return v.map((p) => ordered(p as Obj, ["x", "y"], (_k, x) => (typeof x === "number" ? num(x) : x)));
    return canonicalValue(v);
  });
}

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Canonical text: UTF-8, 2-space indent, fixed key order, items sorted by id, trailing newline. */
export function serializeDiagram(doc: DiagramDocument): string {
  const out = ordered(doc, ["version", "kind", "root", "sources", "nodes", "edges", "derivedEdges", "groups", "frame", "banner", "style"], (k, v) => {
    if (k === "groups") return canonicalGroups(v);
    if (k === "sources") return [...new Set(v as string[])].sort();
    if (k === "nodes") return [...(v as DiagramNode[])].sort(byId).map((n) => canonicalItem(n, ["id", "ref", "locator", "x", "y", "w", "h"]));
    if (k === "edges") return [...(v as DiagramEdge[])].sort(byId).map((e) => canonicalItem(e, ["id", "ref", "locator", "source", "target", "points"]));
    return canonicalValue(v);
  });
  return JSON.stringify(out, null, 2) + "\n";
}
