/**
 * Visibility controls kept in the `.sysmld` file (D111): hide, fade and pin per node, the icon and inherited-member toggles, and the
 * exposed package. Pure edits of a document; layout only, so the model is never touched. No `vscode` import.
 */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { addElements } from "./create.js";
import type { DiagramDocument, DiagramNode } from "../shared/diagram-format.js";
import { endElement, relationOf } from "./relations.js";
import { ownedCandidates, resolveDiagram, resolveReference, type ResolveOptions } from "./resolve.js";
import { applyCompartments, exposedPackage, hidesInherited, isFlagged, showsIcons } from "./style.js";
import type { ViewModel, VmNode } from "./view-model.js";

const isPackage = (e: Element) => e.kind === "package" || e.kind.endsWith(" package");

import type { NodeFlag } from "./style.js";
export type { NodeFlag };
export const NODE_FLAGS: readonly NodeFlag[] = ["hidden", "faded", "pinned"];

export { isFlagged, showsIcons, hidesInherited, exposedPackage };

/** Set or clear `flag` on the nodes `ids`; undefined when nothing changes. */
export function setNodeFlag(doc: DiagramDocument, ids: readonly string[], flag: NodeFlag, on: boolean): DiagramDocument | undefined {
  const want = new Set(ids);
  let changed = false;
  const nodes = doc.nodes.map((n): DiagramNode => {
    if (!want.has(n.id) || isFlagged(n, flag) === on) return n;
    changed = true;
    const { style, ...rest } = n;
    const next: Record<string, unknown> = { ...style };
    if (on) next[flag] = true;
    else delete next[flag];
    return Object.keys(next).length ? { ...rest, style: next } : rest;
  });
  return changed ? { ...doc, nodes } : undefined;
}

/** Show every hidden node again. */
export function showAllHidden(doc: DiagramDocument): DiagramDocument | undefined {
  return setNodeFlag(doc, doc.nodes.filter((n) => isFlagged(n, "hidden")).map((n) => n.id), "hidden", false);
}

/** Replace the diagram style keys; `undefined` removes a key and an empty style is dropped. */
function patchStyle(doc: DiagramDocument, patch: Record<string, unknown>): DiagramDocument | undefined {
  const { style: old, ...rest } = doc;
  const style: Record<string, unknown> = { ...old };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) delete style[k];
    else style[k] = v;
  }
  if (JSON.stringify(style) === JSON.stringify(old ?? {})) return undefined;
  return Object.keys(style).length ? { ...rest, style } : (rest as DiagramDocument);
}

/** The icon and inherited-member toggles of the whole diagram. */
export function applyViewOptions(doc: DiagramDocument, o: { icons?: boolean; inherited?: boolean }): DiagramDocument | undefined {
  const patch: Record<string, unknown> = {};
  if (typeof o.icons === "boolean") patch.icons = o.icons ? true : undefined;
  if (typeof o.inherited === "boolean") patch.hideInherited = o.inherited ? undefined : true;
  return patchStyle(doc, patch);
}

// ---- node content --------------------------------------------------------------------------

export type ContentAction = "hideAll" | "showValued" | "reset";

/** Hide all content, show only the compartments that hold values (the attributes, or a line holding `=`), or show everything again. */
export function applyContent(doc: DiagramDocument, node: VmNode, action: ContentAction): DiagramDocument | undefined {
  const titles = node.compartmentTitles ?? [];
  if (action === "reset") return applyCompartments(doc, node.id, []);
  if (action === "hideAll") return applyCompartments(doc, node.id, titles);
  const valued = new Set((node.compartments ?? []).filter((c) => c.title === "attributes" || c.lines.some((l) => l.includes("="))).map((c) => c.title));
  return applyCompartments(doc, node.id, titles.filter((t) => !valued.has(t)));
}

// ---- filter menu ---------------------------------------------------------------------------

export type NodeState = "hidden" | "faded" | "pinned" | "collapsed" | "inherited";
export type FilterAction = "select" | "collapse" | "expand" | "show" | "hide" | "fade" | "unfade" | "pin" | "unpin";

/** The kind a node is filtered by: its keyword (`part def`) or its shape. */
export const kindOf = (n: Pick<VmNode, "keyword" | "shape">): string => (n.keyword ? n.keyword.replace(/[«»]/g, "") : n.shape);

/** The kinds of the nodes drawn. */
export function kindsDrawn(vm: ViewModel): string[] {
  return [...new Set(vm.nodes.filter((n) => n.shape !== "unresolved" || n.resolved).map(kindOf))].sort();
}

/** Ids of the nodes of the diagram with the kind and state given (both must match when both are given). Hidden nodes are not drawn, so they match only the `hidden` state. */
export function matchNodes(doc: DiagramDocument, vm: ViewModel, f: { kind?: string; state?: NodeState }): string[] {
  const drawn = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const out: string[] = [];
  for (const d of doc.nodes) {
    const v = drawn.get(d.id);
    if (f.state === "hidden") { if (isFlagged(d, "hidden") && (f.kind === undefined || (v !== undefined && kindOf(v) === f.kind))) out.push(d.id); continue; }
    if (!v) continue;
    if (f.kind !== undefined && kindOf(v) !== f.kind) continue;
    if (f.state === "faded" && !isFlagged(d, "faded")) continue;
    if (f.state === "pinned" && !isFlagged(d, "pinned")) continue;
    if (f.state === "collapsed" && !((v.hiddenCompartments?.length ?? 0) > 0 && v.hiddenCompartments!.length === (v.compartmentTitles?.length ?? 0))) continue;
    if (f.state === "inherited" && !v.inherited) continue;
    out.push(d.id);
  }
  return out;
}

/** Apply a filter-menu action to `ids`; `select` is not an edit. */
export function applyFilterAction(doc: DiagramDocument, vm: ViewModel, ids: readonly string[], action: Exclude<FilterAction, "select">): DiagramDocument | undefined {
  if (action === "show") return setNodeFlag(doc, ids, "hidden", false);
  if (action === "hide") return setNodeFlag(doc, ids, "hidden", true);
  if (action === "fade") return setNodeFlag(doc, ids, "faded", true);
  if (action === "unfade") return setNodeFlag(doc, ids, "faded", false);
  if (action === "pin") return setNodeFlag(doc, ids, "pinned", true);
  if (action === "unpin") return setNodeFlag(doc, ids, "pinned", false);
  let cur = doc;
  let changed = false;
  for (const id of ids) {
    const v = vm.nodes.find((n) => n.id === id);
    if (!v) continue;
    const r = applyContent(cur, v, action === "collapse" ? "hideAll" : "reset");
    if (r) { cur = r; changed = true; }
  }
  return changed ? cur : undefined;
}

// ---- expose --------------------------------------------------------------------------------

export interface ExposeResult { doc: DiagramDocument; added: number; problem?: string }

/** The named members of `pkg`, and with `recursive` those of the packages nested in it. */
function exposedMembers(pkg: Element, recursive: boolean, index: ModelReader): Element[] {
  const out: Element[] = [];
  const seen = new Set<Element>();
  const walk = (p: Element, depth: number) => {
    if (seen.has(p) || depth > 50) return;
    seen.add(p);
    for (const m of ownedCandidates(p, index)) {
      if (m.qualifiedName === undefined || relationOf(m, index)) continue;
      out.push(m);
      if (recursive && isPackage(m)) walk(m, depth + 1);
    }
  };
  walk(pkg, 0);
  return out;
}

/**
 * Expose package `qn` (D111): store `expose` and `recursive` in the diagram style and draw the package's members as nodes
 * (those of nested packages too when recursive). A layout edit; the model is not touched.
 */
export function exposePackage(doc: DiagramDocument, index: ModelReader, qn: string, recursive: boolean, opts: ResolveOptions = {}): ExposeResult {
  const pkg = resolveReference({ ref: qn }, doc, index, opts);
  if (!pkg || !isPackage(pkg)) return { doc, added: 0, problem: `No package named ${qn}.` };
  const members = exposedMembers(pkg, recursive, index);
  const r = addElements(doc, index, members, opts);
  const stamped = patchStyle(r.doc, { expose: pkg.qualifiedName ?? qn, recursive: recursive ? true : undefined });
  return { doc: stamped ?? r.doc, added: r.added.length };
}

/** Stop exposing; the nodes drawn stay. */
export function clearExpose(doc: DiagramDocument): DiagramDocument | undefined {
  return patchStyle(doc, { expose: undefined, recursive: undefined });
}

// ---- display paths -------------------------------------------------------------------------

/** Add the relationship lines between the selected nodes that are in the model but not drawn. Returns the number of lines added. */
export function displayPaths(doc: DiagramDocument, index: ModelReader, ids: readonly string[], opts: ResolveOptions = {}): { doc: DiagramDocument; added: number } {
  const res = resolveDiagram(doc, index, opts);
  const els = ids.map((id) => res.get(id)).filter((e): e is Element => !!e);
  const owners = new Set<Element>();
  for (const e of els) { owners.add(e); if (e.owner) owners.add(e.owner); }
  const cands: Element[] = [];
  for (const o of owners) for (const c of ownedCandidates(o, index)) if (relationOf(c, index)) cands.push(c);
  const mine = new Set(els);
  const r = addElements(doc, index, cands.filter((c) => {
    const rel = relationOf(c, index);
    return !!rel && endElement(index, rel.source, (x) => mine.has(x)) !== undefined && endElement(index, rel.target, (x) => mine.has(x)) !== undefined;
  }), opts);
  return { doc: r.doc, added: r.added.length };
}

/**
 * The diagram with its layout dropped so it is laid out again when it opens (the layout of a closed diagram): every node loses its
 * box and every line its route, except a pinned node, which keeps its place (D111). `base` carries the other changes (a direction).
 */
export function withoutLayout(doc: DiagramDocument, base: DiagramDocument = doc, replacePlaced = false): DiagramDocument {
  const keep = (n: DiagramNode): boolean => isFlagged(n, "pinned") || (!replacePlaced && isFlagged(n, "placed"));
  return {
    ...base,
    nodes: doc.nodes.map((n) => {
      if (keep(n)) return n;
      const { x: _x, y: _y, w: _w, h: _h, ...rest } = n;
      return isFlagged(rest, "placed") ? (setNodeFlag({ ...doc, nodes: [rest] }, [rest.id], "placed", false)?.nodes[0] ?? rest) : rest;
    }),
    edges: doc.edges.map(({ points: _p, ...e }) => e),
  };
}
