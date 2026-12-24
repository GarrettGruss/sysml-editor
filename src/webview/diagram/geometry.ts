/** Pure geometry and text-fitting for the diagram renderer: no DOM, so it is unit tested. */
import type { VmNode, ViewModel } from "../../diagram/view-model.js";

export interface Box { x: number; y: number; w: number; h: number }
export interface Pt { x: number; y: number }
/** Width in pixels of `text` in the diagram font. */
export type Measure = (text: string, style: TextStyle) => number;
export type TextStyle = "normal" | "bold" | "italic" | "small";

export const FONT_FAMILY = "Arial, 'Liberation Sans', Helvetica, sans-serif";
export const FONT_SIZE = 12;
export const SMALL_SIZE = 10;
export const PAD = 10;
export const PORT_SIZE = 14;
export const MIN_NODE_W = 90;
export const WRAP_W = 240;
const ROW = 16;
const TAB_H = 16;
/** Horizontal padding of a package name inside its tab. */
export const TAB_PAD = 6;
/** Width of a package tab for a name of the given text width. */
export const tabWidth = (textW: number, boxW: number): number => Math.min(boxW, Math.ceil(textW) + 2 * TAB_PAD);

export type RowKind = "keyword" | "label" | "doc" | "ctitle" | "cline" | "icline" | "warn";
export interface Row { kind: RowKind; text: string; /** Baseline y within the node. */ y: number; style: TextStyle; /** Drawn left-aligned in the name tab of a package, not in the body. */ tab?: boolean; /** A row of a compartment: the element it stands for (issues 681, 1034). Only a part row anchors a composition line. */ ref?: string }
export interface BoxContent {
  /** Natural width and height to hold all text. */
  w: number;
  h: number;
  /** Height of the part above the area for nested nodes. */
  headerH: number;
  /** Where the area for nested nodes starts: below the header and below the last compartment (equal to `headerH` without compartments). */
  bodyTop: number;
  rows: Row[];
  /** Divider line y positions (before each compartment, below a requirement label). */
  dividers: number[];
  /** The description area (top and height within the node), when the node shows one. */
  docArea?: { y: number; h: number };
}

/** Lines of a description shown on a node; more are clipped with an ellipsis (the tooltip has the full text). */
export const MAX_DOC_LINES = 3;

/** `lines` cut to `max` lines, the last one ending in an ellipsis when something was cut. */
export function clipLines(lines: readonly string[], max: number, measure: Measure, width: number): string[] {
  if (lines.length <= max) return [...lines];
  const out = lines.slice(0, max);
  let last = out[max - 1]!;
  while (last.length > 0 && measure(last + "\u2026", "normal") > width) last = last.slice(0, -1);
  out[max - 1] = last.trimEnd() + "\u2026";
  return out;
}

/** Break text into lines no wider than `max`, at spaces; a single long word is split by characters. */
export function wrapText(text: string, max: number, measure: Measure, style: TextStyle = "normal", wholeWords = false): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = "";
    const words = para.split(/\s+/).filter(Boolean);
    // With `wholeWords` (line labels, issue 286) a line breaks only between words, and a ':' stays with the type after it.
    if (wholeWords) for (let i = words.length - 2; i >= 0; i--) if (words[i] === ":") words.splice(i, 2, `: ${words[i + 1]}`);
    for (const word of words) {
      let w = word;
      while (!wholeWords && measure(w, style) > max && w.length > 1) {
        let n = w.length - 1;
        while (n > 1 && measure(w.slice(0, n), style) > max) n--;
        if (line) { out.push(line); line = ""; }
        out.push(w.slice(0, n));
        w = w.slice(n);
      }
      const next = line ? `${line} ${w}` : w;
      if (line && measure(next, style) > max) { out.push(line); line = w; } else line = next;
    }
    out.push(line);
  }
  return out.length ? out : [""];
}

/** The width of the text of a node that is not its description: keyword, name, warning and compartments. */
function restW(n: VmNode, measure: Measure): number {
  const shown = n.inherited && n.shape !== "unresolved" ? "^" + n.label : n.label;
  let w = n.keyword ? measure(n.keyword, "italic") : 0;
  w = Math.max(w, n.shape === "package" ? measure(shown, "bold") + 2 * TAB_PAD - 2 * PAD : measure(shown, "bold"));
  for (const c of n.compartments ?? []) {
    if (c.title !== "") w = Math.max(w, measure(c.title, "italic"));
    c.lines.forEach((l, i) => { w = Math.max(w, c.inherited?.[i] !== undefined ? measure("^" + l, "italic") : measure(l, "normal")); });
  }
  return w;
}

/** Fixed sizes of the pseudostates and control nodes (the label, if any, is not drawn inside them). */
export const CONTROL_SIZE: Record<string, { w: number; h: number }> = {
  start: { w: 20, h: 20 }, done: { w: 26, h: 26 }, fork: { w: 90, h: 8 }, decision: { w: 40, h: 40 },
};

/**
 * Rows, dividers and natural size of a node box, from its text only. The description is as wide as the rest of the box's text,
 * or as `boxW` (the width the box is drawn at, when that is more), but at least WRAP_W; it takes at most MAX_DOC_LINES lines and
 * ends in an ellipsis only when more follows.
 */
export function describeBox(n: VmNode, measure: Measure, boxW?: number): BoxContent {
  const fixed = CONTROL_SIZE[n.shape];
  if (fixed) return { ...fixed, headerH: fixed.h, bodyTop: fixed.h, rows: [], dividers: [] };
  const rows: Row[] = [];
  const dividers: number[] = [];
  let y = n.shape === "package" ? TAB_H : 0;
  let w = 0;
  const push = (kind: RowKind, text: string, style: TextStyle, height = ROW) => {
    y += height;
    rows.push({ kind, text, y: y - 4, style });
    w = Math.max(w, measure(text, style));
  };
  y += 4;
  // SysML v2 marks an inherited feature with a ^ before its name.
  const shown = n.inherited && n.shape !== "unresolved" ? "^" + n.label : n.label;
  if (n.keyword) push("keyword", n.keyword, "italic");
  if (n.shape === "package") {
    // The name sits in the tab, not in the body.
    rows.push({ kind: "label", text: shown, y: TAB_H - 4, style: "bold", tab: true });
    w = Math.max(w, measure(shown, "bold") + 2 * TAB_PAD - 2 * PAD);
  } else push("label", shown, "bold", 18);
  if (n.shape === "unresolved") {
    push("warn", "unresolved", "italic");
    for (const l of wrapText(n.unresolvedRef ?? "", WRAP_W, measure, "small")) push("warn", l, "small", 14);
  }
  let headerH = y + 4;
  let docArea: { y: number; h: number } | undefined;
  if (n.doc) {
    y += 4;
    dividers.push(y);
    y += 2;
    const top = y;
    const docW = Math.max(WRAP_W, Math.ceil(restW(n, measure)), boxW !== undefined ? boxW - 2 * PAD : 0);
    for (const l of clipLines(wrapText(n.doc, docW, measure), MAX_DOC_LINES, measure, docW)) push("doc", l, "normal");
    docArea = { y: top, h: y - top };
    headerH = y + 4;
  }
  for (const c of n.compartments ?? []) {
    y += 4;
    dividers.push(y);
    y += 2;
    if (c.title !== "") push("ctitle", c.title, "italic");
    c.lines.forEach((l, i) => {
      push(c.inherited?.[i] !== undefined ? "icline" : "cline", c.inherited?.[i] !== undefined ? "^" + l : l, c.inherited?.[i] !== undefined ? "italic" : "normal");
      if (c.rows?.[i]) rows[rows.length - 1]!.ref = c.rows[i]!.qualifiedName;
    });
  }
  if (n.shape === "usecase") {
    // An oval: wider than its text, and the text sits in the middle.
    const ow = Math.max(120, Math.ceil(w * 1.35) + 2 * PAD);
    const oh = Math.max(64, y + 24);
    const shift = (oh - (y + 8)) / 2;
    return { w: ow, h: oh, headerH: oh, bodyTop: oh, rows: rows.map((r) => ({ ...r, y: r.y + shift })), dividers, ...(docArea ? { docArea: { y: docArea.y + shift, h: docArea.h } } : {}) };
  }
  if (n.shape === "lifeline") return { w: Math.max(MIN_NODE_W, Math.ceil(w) + 2 * PAD), h: y + 8, headerH: y + 8, bodyTop: y + 8, rows, dividers };
  return { w: Math.max(MIN_NODE_W, Math.ceil(w) + 2 * PAD), h: y + 8, headerH, bodyTop: Math.max(headerH, y), rows, dividers, ...(docArea ? { docArea } : {}) };
}

/** Where on the box border the line from the centre towards `to` leaves it. */
export function clipToBox(b: Box, to: Pt): Pt {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const dx = to.x - cx;
  const dy = to.y - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const sx = dx === 0 ? Infinity : b.w / 2 / Math.abs(dx);
  const sy = dy === 0 ? Infinity : b.h / 2 / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: cx + dx * s, y: cy + dy * s };
}

export const centre = (b: Box): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Polyline from the source border to the target border through optional bend points. */
export function routeEdge(src: Box, tgt: Box, bends: readonly Pt[] = []): Pt[] {
  const first = bends[0] ?? centre(tgt);
  const last = bends[bends.length - 1] ?? centre(src);
  return [clipToBox(src, first), ...bends, clipToBox(tgt, last)];
}

/** Three points of an arrow head: the tip, and the two wings behind it (towards `from`). */
export function headPoints(tip: Pt, from: Pt, len: number, half: number): [Pt, Pt, Pt] {
  const dx = from.x - tip.x;
  const dy = from.y - tip.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const bx = tip.x + ux * len;
  const by = tip.y + uy * len;
  return [tip, { x: bx - uy * half, y: by + ux * half }, { x: bx + uy * half, y: by - ux * half }];
}

/** Four points of a diamond at `tip` pointing along the line away from `from`. */
export function diamondPoints(tip: Pt, from: Pt, len: number, half: number): [Pt, Pt, Pt, Pt] {
  const [t, a, b] = headPoints(tip, from, len / 2, half);
  const dx = from.x - tip.x;
  const dy = from.y - tip.y;
  const d = Math.hypot(dx, dy) || 1;
  return [t, a, { x: tip.x + (dx / d) * len, y: tip.y + (dy / d) * len }, b];
}

/** Absolute boxes: stored/laid-out boxes are relative to the parent (ports: to their owner). */
export function absoluteBoxes(vm: ViewModel, rel: ReadonlyMap<string, Box>): Map<string, Box> {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const out = new Map<string, Box>();
  const visit = (id: string, guard = 0): Box | undefined => {
    const done = out.get(id);
    if (done) return done;
    const n = byId.get(id);
    const r = rel.get(id);
    if (!n || !r || guard > 100) return undefined;
    const pid = n.attachedTo ?? n.parent;
    const p = pid !== undefined ? visit(pid, guard + 1) : undefined;
    const b = { x: r.x + (p?.x ?? 0), y: r.y + (p?.y ?? 0), w: r.w, h: r.h };
    out.set(id, b);
    return b;
  };
  for (const n of vm.nodes) visit(n.id);
  return out;
}

const area = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Number of overlapping pairs among siblings (same parent; ports compared with ports of the same owner). */
export function countOverlaps(vm: ViewModel, abs: ReadonlyMap<string, Box>): number {
  const groups = new Map<string, Box[]>();
  for (const n of vm.nodes) {
    const b = abs.get(n.id);
    if (!b) continue;
    const key = n.attachedTo !== undefined ? `port:${n.attachedTo}` : `node:${n.parent ?? ""}`;
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  let count = 0;
  for (const list of groups.values())
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (area(list[i]!, list[j]!) > 0.5) count++;
  return count;
}

export function boundsOf(boxes: Iterable<Box>, margin = 0): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h);
  }
  if (!Number.isFinite(x0)) return { x: 0, y: 0, w: 100, h: 100 };
  return { x: x0 - margin, y: y0 - margin, w: x1 - x0 + 2 * margin, h: y1 - y0 + 2 * margin };
}

/** Number of child nodes (not ports) that intersect their parent's header or compartment area (children belong BELOW the compartments). */
export function countOverCompartments(vm: ViewModel, abs: ReadonlyMap<string, Box>, measure: Measure): number {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  let count = 0;
  for (const n of vm.nodes) {
    if (n.parent === undefined || n.attachedTo !== undefined) continue;
    const parent = byId.get(n.parent);
    const b = abs.get(n.id);
    const p = abs.get(n.parent);
    if (parent && b && p && b.y < p.y + describeBox(parent, measure, p.w).bodyTop - 0.5) count++;
  }
  return count;
}

/** Number of child nodes (not ports) whose box is not inside their parent's box. */
export function countOutsideParent(vm: ViewModel, abs: ReadonlyMap<string, Box>): number {
  let count = 0;
  for (const n of vm.nodes) {
    if (n.parent === undefined || n.attachedTo !== undefined) continue;
    const b = abs.get(n.id);
    const p = abs.get(n.parent);
    if (b && p && (b.x < p.x - 0.5 || b.y < p.y - 0.5 || b.x + b.w > p.x + p.w + 0.5 || b.y + b.h > p.y + p.h + 0.5)) count++;
  }
  return count;
}

/** The boxes of the rows of a node's compartments that stand for an element, in the diagram's coordinates: each is a diagram object of its own (issues 681, 1034). */
export function partRows(n: VmNode, box: Box, measure: Measure): { ref: string; box: Box }[] {
  const c = describeBox(n, measure, box.w);
  return c.rows.filter((r) => r.ref !== undefined).map((r) => ({ ref: r.ref!, box: { x: box.x, y: box.y + r.y - 12, w: box.w, h: 16 } }));
}

/** The box of a node's description, in the diagram's coordinates (undefined without one): a click on it selects the description (#1034). */
export function descriptionBox(n: VmNode, box: Box, measure: Measure): Box | undefined {
  const a = describeBox(n, measure, box.w).docArea;
  return a ? { x: box.x, y: box.y + a.y - 2, w: box.w, h: a.h + 4 } : undefined;
}
