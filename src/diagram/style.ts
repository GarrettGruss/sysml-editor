/**
 * Diagram style kept in the `.sysmld` file (D49): hidden compartments per node, the legend toggle and named aspects.
 * Pure edits of a document; layout only, so the model is never touched. No `vscode` import.
 */
import type { DiagramDocument, DiagramNode } from "../shared/diagram-format.js";

export type NodeFlag = "hidden" | "faded" | "pinned" | "placed";
export const isFlagged = (n: Pick<DiagramNode, "style">, flag: NodeFlag): boolean => n.style?.[flag] === true;
export const showsIcons = (doc: Pick<DiagramDocument, "style">): boolean => doc.style?.icons === true;
export const hidesInherited = (doc: Pick<DiagramDocument, "style">): boolean => doc.style?.hideInherited === true;
export const exposedPackage = (doc: Pick<DiagramDocument, "style">): { package: string; recursive: boolean } | undefined => {
  const e = doc.style?.expose;
  return typeof e === "string" && e !== "" ? { package: e, recursive: doc.style?.recursive === true } : undefined;
};

// ---- frame, banner and node style (D112) ----------------------------------------------------

/** A colour the diagram accepts: `#rgb`, `#rrggbb`, `#rrggbbaa` or a CSS colour name. Anything else is ignored, so a hand-edited file cannot inject markup. */
export const isColor = (c: unknown): c is string => typeof c === "string" && /^(#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|[a-zA-Z]{3,20})$/.test(c);

export interface NodeStyle { fill?: string; line?: string; fontColor?: string; bold?: boolean }
export type NodeStylePatch = { [K in keyof NodeStyle]?: NodeStyle[K] | null };

/** The fill, line and font a node stores in its style; invalid values are left out. */
export function nodeStyleOf(n: Pick<DiagramNode, "style">): NodeStyle {
  const s = n.style;
  const out: NodeStyle = {};
  if (isColor(s?.fill)) out.fill = s!.fill as string;
  if (isColor(s?.line)) out.line = s!.line as string;
  const font = s?.font as { color?: unknown; bold?: unknown } | undefined;
  if (font && typeof font === "object") {
    if (isColor(font.color)) out.fontColor = font.color;
    if (font.bold === true) out.bold = true;
  }
  return out;
}

/** Set or clear (`null`) the style of nodes `ids`; undefined when nothing changes or a colour is not valid. */
export function applyNodeStyle(doc: DiagramDocument, ids: readonly string[], patch: NodeStylePatch): DiagramDocument | undefined {
  for (const k of ["fill", "line", "fontColor"] as const) if (patch[k] != null && !isColor(patch[k])) return undefined;
  const want = new Set(ids);
  let changed = false;
  const nodes = doc.nodes.map((n): DiagramNode => {
    if (!want.has(n.id)) return n;
    const cur = nodeStyleOf(n);
    const next: NodeStyle = { ...cur };
    for (const k of ["fill", "line", "fontColor"] as const) if (patch[k] !== undefined) { if (patch[k] === null) delete next[k]; else next[k] = patch[k] as string; }
    if (patch.bold !== undefined) { if (patch.bold) next.bold = true; else delete next.bold; }
    if (JSON.stringify(next) === JSON.stringify(cur)) return n;
    changed = true;
    const { style, ...rest } = n;
    const kept: Record<string, unknown> = { ...style };
    delete kept.fill; delete kept.line; delete kept.font;
    if (next.fill) kept.fill = next.fill;
    if (next.line) kept.line = next.line;
    if (next.fontColor || next.bold) kept.font = { ...(next.fontColor ? { color: next.fontColor } : {}), ...(next.bold ? { bold: true } : {}) };
    return Object.keys(kept).length ? { ...rest, style: kept } : rest;
  });
  return changed ? { ...doc, nodes } : undefined;
}

export interface FrameValue { title?: string; kind?: string; /** Text drawn once inside the frame, below the drawing (#771). */ legend?: string }
export const frameOf = (doc: Pick<DiagramDocument, "frame">): FrameValue | undefined => {
  const f = doc.frame;
  if (!f || typeof f !== "object") return undefined;
  const title = typeof f.title === "string" && f.title.trim() ? f.title.trim() : undefined;
  const kind = typeof f.kind === "string" && f.kind.trim() ? f.kind.trim() : undefined;
  const legend = typeof f.legend === "string" && f.legend.trim() ? f.legend.trim() : undefined;
  return title || kind || legend ? { ...(title ? { title } : {}), ...(kind ? { kind } : {}), ...(legend ? { legend } : {}) } : undefined;
};
export const bannerOf = (doc: Pick<DiagramDocument, "banner">): string | undefined => (typeof doc.banner === "string" && doc.banner.trim() ? doc.banner.trim() : undefined);

/** Set the frame (`null` or empty: none); undefined when nothing changes. */
export function applyFrame(doc: DiagramDocument, frame: FrameValue | null): DiagramDocument | undefined {
  const next = frame ? frameOf({ frame }) : undefined;
  if (JSON.stringify(next) === JSON.stringify(frameOf(doc))) return undefined;
  const { frame: _f, ...rest } = doc;
  return next ? { ...rest, frame: next } : (rest as DiagramDocument);
}

/** Set the banner text (`null` or empty: none); undefined when nothing changes. */
export function applyBanner(doc: DiagramDocument, text: string | null): DiagramDocument | undefined {
  const next = text === null ? undefined : text.trim() || undefined;
  if (next === bannerOf(doc)) return undefined;
  const { banner: _b, ...rest } = doc;
  return next ? { ...rest, banner: next } : (rest as DiagramDocument);
}

export const showsLegend = (doc: Pick<DiagramDocument, "style">): boolean => doc.style?.legend === true;

/** Quick handles are on unless the diagram stores `style.quickHandles: false` (#680). */
export const showsQuickHandles = (doc: Pick<DiagramDocument, "style">): boolean => doc.style?.quickHandles !== false;

/** An Action Flow View draws one lane per performer when the diagram stores `style.swimlanes: true` (add-action-swimlanes D222, #791). Absent: no lanes. */
export const showsSwimlanes = (doc: Pick<DiagramDocument, "kind" | "style">): boolean => doc.kind === "actionFlow" && doc.style?.swimlanes === true;

/** A Sequence View draws its owner as the context unless the diagram stores `style.sequenceContext: false` (#788). */
export const showsSequenceContext = (doc: Pick<DiagramDocument, "style">): boolean => doc.style?.sequenceContext !== false;

export const showsContainment = (doc: Pick<DiagramDocument, "style">): boolean => doc.style?.containment === true;
/** The stored layout direction (D71); anything but `down`, `right`, `left` or `up` is ignored. */
export function layoutDirectionOf(doc: Pick<DiagramDocument, "style">): "down" | "right" | "left" | "up" | undefined {
  const d = doc.style?.layoutDirection;
  return d === "down" || d === "right" || d === "left" || d === "up" ? d : undefined;
}

/** Compartment titles hidden on a node. */
export function hiddenCompartments(n: Pick<DiagramNode, "style">): string[] {
  const h = n.style?.hiddenCompartments;
  return Array.isArray(h) ? h.filter((x): x is string => typeof x === "string") : [];
}

const without = (o: Record<string, unknown> | undefined, key: string): Record<string, unknown> => {
  const rest: Record<string, unknown> = { ...o };
  delete rest[key];
  return rest;
};

/** Replace the diagram style; an empty style is removed. */
function withStyle(doc: DiagramDocument, style: Record<string, unknown>): DiagramDocument {
  const { style: _old, ...rest } = doc;
  return Object.keys(style).length ? { ...rest, style } : (rest as DiagramDocument);
}

/**
 * Hide the compartments `hidden` (titles) of node `id`. The node's stored height is dropped so it takes the size of what it shows
 * (a hidden compartment shrinks it). Undefined when nothing changes.
 */
export function applyCompartments(doc: DiagramDocument, id: string, hidden: readonly unknown[]): DiagramDocument | undefined {
  const node = doc.nodes.find((n) => n.id === id);
  if (!node || !Array.isArray(hidden)) return undefined;
  const next = [...new Set(hidden.filter((h): h is string => typeof h === "string" && h !== ""))].sort();
  const cur = [...hiddenCompartments(node)].sort();
  if (next.length === cur.length && next.every((h, i) => h === cur[i])) return undefined;
  const style = next.length ? { ...node.style, hiddenCompartments: next } : without(node.style, "hiddenCompartments");
  const { style: _s, h: _h, ...rest } = node;
  const updated: DiagramNode = { ...rest, ...(Object.keys(style).length ? { style } : {}) };
  return { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? updated : n)) };
}

// ---- aspects --------------------------------------------------------------------------------

/** The saved aspects: name to the ids of the nodes they show. */
export function aspectsOf(doc: Pick<DiagramDocument, "style">): Record<string, string[]> {
  const a = doc.style?.aspects;
  const out: Record<string, string[]> = {};
  if (typeof a === "object" && a !== null && !Array.isArray(a)) {
    for (const [name, ids] of Object.entries(a)) if (Array.isArray(ids)) out[name] = ids.filter((i): i is string => typeof i === "string");
  }
  return out;
}

/** The name of the applied aspect, when it exists. */
export function activeAspect(doc: Pick<DiagramDocument, "style">): string | undefined {
  const n = doc.style?.activeAspect;
  return typeof n === "string" && aspectsOf(doc)[n] !== undefined ? n : undefined;
}

/** Save the nodes `ids` as aspect `name` (replacing one of that name). Undefined for an empty name or no nodes. */
export function saveAspect(doc: DiagramDocument, name: string, ids: readonly string[]): DiagramDocument | undefined {
  const clean = typeof name === "string" ? name.trim() : "";
  const known = new Set(doc.nodes.map((n) => n.id));
  const keep = ids.filter((i) => known.has(i));
  if (!clean || !keep.length) return undefined;
  const style = { ...doc.style, aspects: { ...aspectsOf(doc), [clean]: keep } };
  return withStyle(doc, style);
}

/** Apply aspect `name`, or clear the applied one (`undefined`). Undefined when nothing changes or the aspect does not exist. */
export function applyAspect(doc: DiagramDocument, name: string | undefined): DiagramDocument | undefined {
  if (name === undefined) return doc.style?.activeAspect === undefined ? undefined : withStyle(doc, without(doc.style, "activeAspect"));
  if (aspectsOf(doc)[name] === undefined || doc.style?.activeAspect === name) return undefined;
  return withStyle(doc, { ...doc.style, activeAspect: name });
}

/** Delete aspect `name`; when it is applied, every node shows again. */
export function deleteAspect(doc: DiagramDocument, name: string): DiagramDocument | undefined {
  const all = aspectsOf(doc);
  if (all[name] === undefined) return undefined;
  const { [name]: _gone, ...rest } = all;
  let style: Record<string, unknown> = Object.keys(rest).length ? { ...doc.style, aspects: rest } : without(doc.style, "aspects");
  if (doc.style?.activeAspect === name) style = without(style, "activeAspect");
  return withStyle(doc, style);
}

/**
 * A node added while an aspect is applied joins that aspect, so it stays visible (a node added to a diagram must not vanish).
 * `next` is returned as it is when no aspect is applied or no node is new. Nodes that merely come back (undo) are not new to `prev` only when
 * they were there, so they keep whatever the aspect said.
 */
export function keepNewNodesVisible(prev: DiagramDocument, next: DiagramDocument): DiagramDocument {
  const name = activeAspect(next);
  if (name === undefined) return next;
  const had = new Set(prev.nodes.map((n) => n.id));
  const byId = new Map(next.nodes.map((n) => [n.id, n] as const));
  const fresh: string[] = [];
  for (const n of next.nodes) {
    if (had.has(n.id)) continue;
    // The ancestors come too (outermost first), or a node whose parent is outside the aspect would stay hidden.
    const chain: string[] = [];
    for (let c: DiagramNode | undefined = n, i = 0; c && i < 100; c = c.parent !== undefined ? byId.get(c.parent) : undefined, i++) chain.unshift(c.id);
    fresh.push(...chain);
  }
  const listed = aspectsOf(next)[name]!;
  const add = [...new Set(fresh)].filter((id) => !listed.includes(id));
  if (!add.length) return next;
  return withStyle(next, { ...next.style, aspects: { ...aspectsOf(next), [name]: [...listed, ...add] } });
}

/**
 * The diagram as the applied aspect shows it: nodes not in the aspect (and nodes inside a hidden one) are left out, and so are the
 * lines that lose an end. Ids that no longer exist are ignored. The document itself is returned when no aspect is applied.
 */
export function visibleDocument(doc: DiagramDocument): DiagramDocument {
  const name = activeAspect(doc);
  const anyHidden = doc.nodes.some((n) => n.style?.hidden === true);
  if (name === undefined && !anyHidden) return doc;
  const listed = name === undefined ? undefined : new Set(aspectsOf(doc)[name]);
  const byId = new Map(doc.nodes.map((n) => [n.id, n] as const));
  // A hidden node (D111) and everything inside it are left out, like a node outside the applied aspect.
  const shown = (n: DiagramNode, depth = 0): boolean => n.style?.hidden !== true && (listed === undefined || listed.has(n.id)) && (n.parent === undefined || (depth < 100 && byId.has(n.parent) && shown(byId.get(n.parent)!, depth + 1)));
  const nodes = doc.nodes.filter((n) => shown(n));
  const ids = new Set(nodes.map((n) => n.id));
  return { ...doc, nodes, edges: doc.edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
}

/** Change one part of the frame or the banner from the canvas or the Properties panel (#790); empty text removes the part (`frame`: the whole frame). */
export function applyFramePart(doc: DiagramDocument, part: "frame" | "title" | "kind" | "legend" | "banner", text: string): DiagramDocument | undefined {
  if (part === "banner") return applyBanner(doc, text);
  const cur = frameOf(doc) ?? {};
  if (part === "frame") return text.trim() === "" ? applyFrame(doc, null) : applyFrame(doc, { ...cur, title: text });
  if (part === "title" && text.trim() === "") return applyFrame(doc, null);
  const next: FrameValue = { ...cur };
  if (text.trim() === "") delete next[part]; else next[part] = text;
  return applyFrame(doc, next);
}
