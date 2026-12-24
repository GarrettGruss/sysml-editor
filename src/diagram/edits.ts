/** Pure edits of a diagram document made by the user's layout actions. No `vscode` import. */
import type { DerivedEdgeLayout, DiagramDocument, EdgeSnaps, LabelLayout, Point } from "../shared/diagram-format.js";
import type { BoxPatch, EdgePatch, EdgePoints, NodeBox } from "./protocol.js";
import type { ViewModel } from "./view-model.js";
import { adjustRoute } from "../webview/diagram/route-edit.js";
import type { Box } from "../webview/diagram/geometry.js";
import { MAX_COORD, validBox } from "./session.js";
import { addElement } from "./create.js";
import { setNodeFlag } from "./visibility.js";
import { groupsWithout } from "../shared/diagram-groups.js";
import type { ModelReader } from "../shared/model/reader.js";
import type { SourceMapper } from "./resolve.js";

const MAX_POINTS = 1000;
const sameBox = (a: Box, b: Box) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const finite = (v: unknown, max = MAX_COORD): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max;

/** Ids of the nodes under `ids` (children, and ports attached to them), by the stored parents and the view model. */
export function withDescendants(doc: DiagramDocument, ids: Iterable<string>, vm?: ViewModel, keepMembers = false): Set<string> {
  const gone = new Set<string>(ids);
  const links: [string, string][] = [];
  // `keepMembers`: only what is attached to a node (its ports) goes with it, not the nodes drawn inside it.
  if (!keepMembers) for (const n of doc.nodes) if (n.parent !== undefined) links.push([n.id, n.parent]);
  for (const n of vm?.nodes ?? []) {
    if (n.parent !== undefined && !keepMembers) links.push([n.id, n.parent]);
    if (n.attachedTo !== undefined) links.push([n.id, n.attachedTo]);
  }
  for (let grew = true; grew; ) {
    grew = false;
    for (const [child, parent] of links) if (gone.has(parent) && !gone.has(child)) { gone.add(child); grew = true; }
  }
  return gone;
}

/**
 * Remove nodes with their child nodes and every edge attached to any of them. Nothing else changes.
 * With `keepMembers` a removed node's child nodes stay: each moves up to the removed node's parent (or the top level), keeping its place on the canvas.
 */
export function removeItems(doc: DiagramDocument, ids: readonly string[], vm?: ViewModel, keepMembers = false): DiagramDocument {
  const known = new Set([...doc.nodes, ...doc.edges].map((i) => i.id));
  const wanted = ids.filter((i) => known.has(i));
  if (!wanted.length) return doc;
  const gone = withDescendants(doc, wanted.filter((i) => doc.nodes.some((n) => n.id === i)), vm, keepMembers);
  const goneEdges = new Set(wanted.filter((i) => doc.edges.some((e) => e.id === i)));
  // Edges the view model draws between removed nodes also go (their stored ends may differ from the drawn ones).
  for (const e of vm?.edges ?? []) if (gone.has(e.source) || gone.has(e.target)) goneEdges.add(e.id);
  const { derivedEdges, groups, ...rest } = doc;
  const keptDerived = Object.entries(derivedEdges ?? {}).filter(([id]) => !goneEdges.has(id));
  // A removed node leaves its group; a group left empty is removed (D211).
  const keptGroups = groupsWithout(groups, gone);
  return {
    ...rest,
    ...(keptGroups ? { groups: keptGroups } : {}),
    nodes: (keepMembers ? doc.nodes.map((n) => lifted(doc, n, gone)) : doc.nodes).filter((n) => !gone.has(n.id)),
    edges: doc.edges.filter((e) => !goneEdges.has(e.id) && !gone.has(e.source) && !gone.has(e.target)),
    ...(keptDerived.length ? { derivedEdges: Object.fromEntries(keptDerived) } : {}),
  };
}

/** A node whose parent was removed, moved up to the nearest kept ancestor with its place on the canvas unchanged. */
function lifted(doc: DiagramDocument, n: DiagramDocument["nodes"][number], gone: ReadonlySet<string>): DiagramDocument["nodes"][number] {
  if (n.parent === undefined || !gone.has(n.parent)) return n;
  let x = n.x, y = n.y;
  let up: string | undefined = n.parent;
  for (let i = 0; up !== undefined && gone.has(up) && i < 100; i++) {
    const p = doc.nodes.find((m) => m.id === up);
    if (!p) break;
    if (x !== undefined && y !== undefined && p.x !== undefined && p.y !== undefined) { x += p.x; y += p.y; } else { x = undefined; y = undefined; }
    up = p.parent;
  }
  const { parent: _parent, x: _x, y: _y, ...rest } = n;
  return { ...rest, ...(up !== undefined && !gone.has(up) ? { parent: up } : {}), ...(x !== undefined && y !== undefined ? { x, y } : {}) };
}

/** Absolute box of a node from the stored relative boxes (a port: relative to its owner). Undefined when a box on the way is not stored. */
function absBox(nodes: readonly DiagramDocument["nodes"][number][], id: string, vm?: ViewModel): Box | undefined {
  let x = 0, y = 0;
  let w: number | undefined, h: number | undefined;
  for (let cur: string | undefined = id, i = 0; cur !== undefined; i++) {
    const n = nodes.find((m) => m.id === cur);
    if (!n || i > 100 || n.x === undefined || n.y === undefined) return undefined;
    x += n.x; y += n.y;
    if (i === 0) { w = n.w; h = n.h; }
    cur = n.parent ?? vm?.nodes.find((m) => m.id === cur)?.attachedTo;
  }
  return w !== undefined && h !== undefined ? { x, y, w, h } : undefined;
}

/** Write moved or resized boxes; the stored route of an edge whose two ends moved together moves with them. Undefined when nothing changes. */
export function applyBoxPatches(doc: DiagramDocument, patches: readonly BoxPatch[], extra?: { routes?: readonly EdgePoints[]; drop?: readonly string[] }, vm?: ViewModel): DiagramDocument | undefined {
  const byId = new Map<string, BoxPatch>();
  for (const p of patches) {
    if (!p || typeof p.id !== "string" || !finite(p.x) || !finite(p.y)) continue;
    if (p.w !== undefined && !(finite(p.w) && p.w > 0)) continue;
    if (p.h !== undefined && !(finite(p.h) && p.h > 0)) continue;
    byId.set(p.id, p);
  }
  const changed = new Set<string>();
  const nodes = doc.nodes.map((n) => {
    const p = byId.get(n.id);
    if (!p) return n;
    // A lifeline's `y` and `h` are computed from the messages (design D17): only the column order (`x`) and width are stored.
    const next = doc.kind === "sequence" ? { ...n, x: p.x, ...(p.w !== undefined ? { w: p.w } : {}) } : { ...n, x: p.x, y: p.y, ...(p.w !== undefined ? { w: p.w } : {}), ...(p.h !== undefined ? { h: p.h } : {}) };
    if (next.x === n.x && next.y === n.y && next.w === n.w && next.h === n.h) return n;
    changed.add(n.id);
    return next;
  });
  if (!changed.size) return undefined;
  // Stored routes of edges whose ends changed: the webview sends the routes it adjusted (`routes`) or the ids to drop. For callers
  // that send neither, a route moves with its ends when both moved by the same absolute amount, and is dropped when it no longer fits.
  const sent = new Map((extra?.routes ?? []).filter((r) => Array.isArray(r?.points) && r.points.length >= 2 && r.points.length <= MAX_POINTS && r.points.every((q) => finite(q?.x) && finite(q?.y))).map((r) => [r.id, r.points] as const));
  const dropped = new Set(extra?.drop ?? []);
  const edges = doc.edges.map((e) => {
    if (!e.points) return e;
    if (dropped.has(e.id)) { const { points: _p, snap: _s, byHand: _h, ...rest } = e; return rest as typeof e; }
    const p = sent.get(e.id);
    if (p) return { ...e, points: p.map((q) => ({ x: q.x, y: q.y })) };
    const os = absBox(doc.nodes, e.source, vm), ot = absBox(doc.nodes, e.target, vm), ns = absBox(nodes, e.source, vm), nt = absBox(nodes, e.target, vm);
    if (!os || !ot || !ns || !nt || (sameBox(os, ns) && sameBox(ot, nt))) return e;
    const r = adjustRoute(e.points, os, ot, ns, nt);
    if (r) return r.every((q, i) => q.x === e.points![i]?.x && q.y === e.points![i]?.y) && r.length === e.points.length ? e : { ...e, points: r };
    const { points: _p, snap: _s, byHand: _h, ...rest } = e;
    return rest as typeof e;
  });
  // Derived edges keep their routes in `derivedEdges` (#675): they follow their ends the same way; the ends come from the view model.
  let derivedEdges = doc.derivedEdges;
  if (derivedEdges) {
    const out: Record<string, DerivedEdgeLayout> = {};
    for (const [id, l] of Object.entries(derivedEdges)) {
      const drop = (): void => { const { points: _p, snap: _s, byHand: _h, ...rest } = l; if (Object.keys(rest).length) out[id] = rest; };
      if (!l.points) { out[id] = l; continue; }
      if (dropped.has(id)) { drop(); continue; }
      const p = sent.get(id);
      if (p) { out[id] = { ...l, points: p.map((q) => ({ x: q.x, y: q.y })) }; continue; }
      const v = vm?.edges.find((x) => x.id === id);
      const os = v && absBox(doc.nodes, v.source, vm), ot = v && absBox(doc.nodes, v.target, vm), ns = v && absBox(nodes, v.source, vm), nt = v && absBox(nodes, v.target, vm);
      if (!os || !ot || !ns || !nt || (sameBox(os, ns) && sameBox(ot, nt))) { out[id] = l; continue; }
      const r = adjustRoute(l.points, os, ot, ns, nt);
      if (r) out[id] = { ...l, points: r };
      else drop();
    }
    derivedEdges = out;
  }
  const { derivedEdges: _d, ...base } = doc;
  return { ...base, nodes, edges, ...(derivedEdges && Object.keys(derivedEdges).length ? { derivedEdges } : {}) };
}

/** Auto-layout: every node gets a new box and every listed edge a new route; routes of other edges are dropped. The nodes in `replaced` lose the mark of a node placed by hand (D217). */
export function applyAutoLayout(doc: DiagramDocument, boxes: readonly NodeBox[], routes: readonly EdgePoints[], replaced: readonly string[] = [], direction?: "down" | "right" | "left" | "up", keptRoutes: readonly string[] = []): DiagramDocument | undefined {
  // The direction the layout runs in is stored with it, so that the toolbar and the next layout start from what is drawn (D216).
  const turned = direction ? applyDiagramStyle(doc, { layoutDirection: direction }) : undefined;
  if (turned) doc = turned;
  const unmarked = setNodeFlag(doc, replaced, "placed", false);
  if (unmarked) doc = unmarked;
  const byId = new Map(boxes.filter(validBox).map((b) => [b.id, b] as const));
  const pts = new Map(routes.filter((r) => Array.isArray(r.points) && r.points.length >= 2 && r.points.every((p) => finite(p?.x) && finite(p?.y))).map((r) => [r.id, r.points] as const));
  let changed = unmarked !== undefined || turned !== undefined;
  const nodes = doc.nodes.map((n) => {
    const b = byId.get(n.id);
    if (!b) return n;
    if (doc.kind === "sequence") {
      if (n.x !== b.x || n.w !== b.w || n.y !== undefined || n.h !== undefined) changed = true;
      const { y: _y, h: _h, ...rest } = n;
      return { ...rest, x: b.x, w: b.w };
    }
    if (n.x !== b.x || n.y !== b.y || n.w !== b.w || n.h !== b.h) changed = true;
    return { ...n, x: b.x, y: b.y, w: b.w, h: b.h };
  });
  const edges = doc.edges.map((e) => {
    const p = doc.kind === "sequence" ? undefined : pts.get(e.id);
    // A route the user drew keeps its mark only when the layout kept it (#1073); a route drawn again loses it.
    const hand = keptRoutes.includes(e.id);
    if (!p) {
      if (e.points === undefined) return e;
      changed = true;
      const { points: _p, byHand: _h, ...rest } = e;
      return rest as typeof e;
    }
    const lost = e.byHand === true && !hand;
    if (lost || JSON.stringify(e.points) !== JSON.stringify(p)) changed = true;
    const { byHand: _h, ...plain } = e;
    return { ...(lost || !hand ? plain : e), points: p.map((q) => ({ x: q.x, y: q.y })) } as typeof e;
  });
  // Derived edges (#675): listed ones get the new route, the others lose theirs, as stored edges do.
  let derivedEdges: Record<string, DerivedEdgeLayout> | undefined;
  if (doc.derivedEdges) {
    derivedEdges = {};
    for (const [id, l] of Object.entries(doc.derivedEdges)) {
      const p = doc.kind === "sequence" ? undefined : pts.get(id);
      if (p) {
        const hand = keptRoutes.includes(id);
        if ((l.byHand === true && !hand) || JSON.stringify(l.points) !== JSON.stringify(p)) changed = true;
        const { byHand: _h, ...plain } = l;
        derivedEdges[id] = { ...(hand ? l : plain), points: p.map((q) => ({ x: q.x, y: q.y })) };
      } else if (l.points !== undefined) {
        changed = true;
        const { points: _p, byHand: _h, ...rest } = l;
        if (Object.keys(rest).length) derivedEdges[id] = rest;
      } else derivedEdges[id] = l;
    }
  }
  // Every drawn line is saved (D214): a derived line that the file does not list yet (an allocation, a typing) gets its drawn route, so the saved file can be checked without the editor.
  if (doc.kind !== "sequence") {
    const stored = new Set(doc.edges.map((e) => e.id));
    for (const [id, p] of pts) {
      if (stored.has(id) || derivedEdges?.[id]) continue;
      derivedEdges ??= {};
      derivedEdges[id] = { points: p.map((q) => ({ x: q.x, y: q.y })) };
      changed = true;
    }
  }
  if (!changed) return undefined;
  const { derivedEdges: _d, ...base } = doc;
  return { ...base, nodes, edges, ...(derivedEdges && Object.keys(derivedEdges).length ? { derivedEdges } : {}) };
}

const r2 = (n: number): number => Math.round(n * 100) / 100;
const validLabel = (l: unknown): l is NonNullable<EdgePatch["label"]> => {
  if (typeof l !== "object" || l === null) return false;
  const o = l as Record<string, unknown>;
  return finite(o.dx) && finite(o.dy) && (o.w === undefined || (finite(o.w) && o.w > 0)) && (o.h === undefined || (finite(o.h) && o.h > 0)) && (o.wrap === undefined || typeof o.wrap === "boolean");
};

const validSnap = (s: unknown): s is NonNullable<EdgePatch["snap"]> => {
  if (typeof s !== "object" || s === null) return false;
  const ok = (r: unknown) => r === undefined || (typeof r === "object" && r !== null && ["L", "R", "U", "D"].includes((r as { side?: string }).side as string) && Number.isInteger((r as { index?: number }).index) && (r as { index: number }).index >= 0 && (r as { index: number }).index <= 100);
  const o = s as { src?: unknown; tgt?: unknown };
  return ok(o.src) && ok(o.tgt) && (o.src !== undefined || o.tgt !== undefined);
};

/**
 * Hand-edited routes and label layouts of lines; layout only, so the edges' model references are untouched. A derived edge's layout is kept
 * in `derivedEdges` under its derived id, and an entry whose edge the model no longer derives is dropped (given `vm`). Sequence messages
 * and fixed edges are not adjustable (their patches are ignored). Undefined when nothing changes.
 */
export function applyEdgeLayout(doc: DiagramDocument, patches: readonly EdgePatch[], vm?: ViewModel): DiagramDocument | undefined {
  const byId = new Map(patches.filter((p) => p && typeof p.id === "string").map((p) => [p.id, p] as const));
  let changed = false;
  const patchItem = <T extends { points?: Point[]; label?: LabelLayout; snap?: EdgeSnaps; byHand?: boolean }>(e: T, p: EdgePatch): T => {
    let next = e;
    if (p.points === null && next.points !== undefined) { const { points: _p, ...rest } = next; next = rest as typeof e; }
    // The mark that the route is the user's (#1073): set by a hand edit, removed by Reset and by a patch that says so.
    if ((p.points === null || p.byHand === false) && next.byHand !== undefined) { const { byHand: _h, ...rest } = next; next = rest as typeof e; }
    if (p.snap === null) { if (next.snap !== undefined) { const { snap: _s, ...rest } = next; next = rest as typeof e; } }
    else if (validSnap(p.snap) && JSON.stringify(p.snap) !== JSON.stringify(next.snap)) next = { ...next, snap: { ...(p.snap.src ? { src: { side: p.snap.src.side, index: p.snap.src.index } } : {}), ...(p.snap.tgt ? { tgt: { side: p.snap.tgt.side, index: p.snap.tgt.index } } : {}) } };
    if (p.points !== undefined && p.points !== null && Array.isArray(p.points) && p.points.length >= 2 && p.points.length <= MAX_POINTS && p.points.every((q) => finite(q?.x) && finite(q?.y))) {
      const pts = p.points.map((q) => ({ x: r2(q.x), y: r2(q.y) }));
      if (JSON.stringify(pts) !== JSON.stringify(e.points?.map((q) => ({ x: r2(q.x), y: r2(q.y) })))) next = { ...next, points: pts };
    }
    if (p.byHand === true && next.points !== undefined && next.byHand !== true) next = { ...next, byHand: true };
    if (p.label === null) {
      if (next.label !== undefined) { const { label: _l, ...rest } = next; next = rest as typeof e; }
    } else if (validLabel(p.label)) {
      const l = { dx: r2(p.label.dx), dy: r2(p.label.dy), ...(p.label.w !== undefined ? { w: r2(p.label.w) } : {}), ...(p.label.h !== undefined ? { h: r2(p.label.h) } : {}), ...(p.label.wrap === false ? { wrap: false } : {}) };
      const cur = next.label && { ...next.label, dx: r2(next.label.dx), dy: r2(next.label.dy) };
      if (JSON.stringify(l) !== JSON.stringify(cur)) next = { ...next, label: l };
    }
    return next;
  };
  const edges = doc.edges.map((e) => {
    const p = byId.get(e.id);
    if (!p) return e;
    const v = vm?.edges.find((x) => x.id === e.id);
    if (doc.kind === "sequence" || v?.derived || v?.fixed || e.locator?.kind === "message") return e;
    const next = patchItem(e, p);
    if (next !== e) changed = true;
    return next;
  });
  if (vm && doc.kind !== "sequence") {
    const live = new Set(vm.edges.filter((x) => x.derived && !x.fixed).map((x) => x.id));
    const kept: Record<string, DerivedEdgeLayout> = {};
    for (const [id, l] of Object.entries(doc.derivedEdges ?? {})) if (live.has(id)) kept[id] = l;
    for (const id of live) {
      const p = byId.get(id);
      if (!p) continue;
      const cur = kept[id] ?? {};
      const next = patchItem(cur, p);
      if (next !== cur) kept[id] = next;
      if (kept[id] && !Object.keys(kept[id]!).length) delete kept[id];
    }
    if (JSON.stringify(kept) !== JSON.stringify(doc.derivedEdges ?? {})) {
      const { derivedEdges: _d, ...rest } = doc;
      return { ...rest, edges, ...(Object.keys(kept).length ? { derivedEdges: kept } : {}) } as DiagramDocument;
    }
  }
  return changed ? { ...doc, edges } : undefined;
}

/**
 * Pins the diagram does not store (ids start with `pin:`) get a node under their action when the user moves one: the patch then
 * addresses that node. Pins whose feature or action cannot be found are dropped from the patches.
 */
export function materializePins(doc: DiagramDocument, patches: readonly BoxPatch[], vm: ViewModel | undefined, index: ModelReader, sourceOf?: SourceMapper): { doc: DiagramDocument; boxes: BoxPatch[] } {
  let cur = doc;
  const boxes: BoxPatch[] = [];
  for (const p of patches) {
    if (!p || typeof p.id !== "string" || !p.id.startsWith("pin:")) {
      boxes.push(p);
      continue;
    }
    const pin = vm?.nodes.find((n) => n.id === p.id);
    const qn = pin?.pin?.qualifiedName;
    const el = qn !== undefined ? index.findByQualifiedName(qn)[0] : undefined;
    // The file names a feature by its qualified name, which finds the first of an `in` and an `out` of one name: the other cannot be stored, and moving it must not move the first (#956).
    if (!pin || !el || el.direction !== pin.pin?.direction || pin.attachedTo === undefined || !cur.nodes.some((n) => n.id === pin.attachedTo)) continue;
    const r = addElement(cur, index, el, pin.attachedTo, sourceOf ? { sourceOf } : {});
    if (!r.id) continue;
    cur = r.doc;
    boxes.push({ ...p, id: r.id });
  }
  return { doc: cur, boxes };
}

/**
 * The per-diagram style (D35, D49): `descriptions` shows or hides the descriptions on the nodes (stored as `style.descriptions: false`,
 * showing removes the key); `legend` turns the legend on (`style.legend: true`). An empty `style` is removed. Layout only.
 * Undefined when nothing changes.
 */
export function applyDiagramStyle(doc: DiagramDocument, patch: { descriptions?: boolean; legend?: boolean; containment?: boolean; layoutDirection?: "down" | "right" | "left" | "up"; quickHandles?: boolean; sequenceContext?: boolean; swimlanes?: boolean }): DiagramDocument | undefined {
  const d = typeof patch?.descriptions === "boolean" ? patch.descriptions : undefined;
  const l = typeof patch?.legend === "boolean" ? patch.legend : undefined;
  const c = typeof patch?.containment === "boolean" ? patch.containment : undefined;
  const { style: old, ...rest } = doc;
  let style: Record<string, unknown> = { ...old };
  if (d !== undefined && d !== (doc.style?.descriptions !== false)) {
    if (d) delete style.descriptions;
    else style.descriptions = false;
  }
  if (l !== undefined && l !== (doc.style?.legend === true)) {
    if (l) style.legend = true;
    else delete style.legend;
  }
  if (c !== undefined && c !== (doc.style?.containment === true)) {
    if (c) style.containment = true;
    else delete style.containment;
  }
  // On and off are both stored: no key means that nobody decided, so only then a new view's default applies (add-action-swimlanes D226).
  if (typeof patch?.swimlanes === "boolean" && doc.kind === "actionFlow") style.swimlanes = patch.swimlanes;
  // Both default to on; only the off state is stored, so old files and new files without the key read the same.
  for (const k of ["quickHandles", "sequenceContext"] as const) {
    const v = patch?.[k];
    if (typeof v === "boolean" && v !== (doc.style?.[k] !== false)) {
      if (v) delete style[k];
      else style[k] = false;
    }
  }
  if (patch?.layoutDirection === "down" || patch?.layoutDirection === "right" || patch?.layoutDirection === "left" || patch?.layoutDirection === "up") style.layoutDirection = patch.layoutDirection;
  if (JSON.stringify(style) === JSON.stringify(old ?? {})) return undefined;
  return Object.keys(style).length ? { ...rest, style } : (rest as DiagramDocument);
}
