/**
 * Less detail when zoomed out (#883). View state only: below a zoom at which the name would be smaller than MIN_NAME_PX on screen,
 * the compartments, documentation, line labels and pin labels are hidden (CSS, under one class on the root) and the name is drawn
 * larger inside the same box (an overlay group per node, built here). Nothing here touches the model, the layout, the file or an export.
 * Pure functions, no DOM.
 */
import { describeBox, FONT_SIZE, type Box, type Measure } from "./geometry.js";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";

/** The smallest size a name may have on screen before the diagram switches to the large-name drawing (TBR). */
export const MIN_NAME_PX = 7;
/** Leaving the low-detail drawing takes a zoom this much larger than entering it, so that the wheel does not make it flicker. */
export const HYSTERESIS = 1.15;
/** The size a name is drawn at on screen in the low-detail drawing, when its box allows. */
export const TARGET_PX = 11;
const MAX_LINES = 3;
const LINE = 1.15;
const PAD_X = 4;
const PAD_Y = 2;
/** A title (frame, swimlane header) grows to at most this many model units. */
export const MAX_TITLE = 30;

/** Whether the low-detail drawing applies at zoom `k`; `was` is whether it applied before. */
export const isLowDetail = (k: number, was: boolean): boolean => k * FONT_SIZE < (was ? MIN_NAME_PX * HYSTERESIS : MIN_NAME_PX);

/** The zoom steps the overlay is rebuilt at: a smooth wheel zoom does not rebuild it for each event. */
export const zoomBucket = (k: number): number => Math.round(Math.log(k) / Math.log(1.25));

/** The size of a title (model units) at zoom `k`: its screen size TARGET_PX, never below its size, never above MAX_TITLE. */
export const titleSize = (k: number): number => Math.min(MAX_TITLE, Math.max(FONT_SIZE, TARGET_PX / k));

export interface FitLine { text: string; y: number; size: number; keyword: boolean }
export interface NameFit { lines: FitLine[]; truncated: boolean }

/** Pieces of a name to wrap at: after a space, and between a lower case letter or digit and a capital (`FlightControl`). */
const pieces = (s: string): string[] => s.split(/(?<=\s)|(?<=[a-z0-9_.-])(?=[A-Z])/).filter((p) => p !== "");

function wrap(text: string, maxW: number, size: number, measure: Measure, style: "bold" | "italic"): { lines: string[]; truncated: boolean; broke: boolean } {
  const w = (s: string) => (measure(s, style) * size) / FONT_SIZE;
  let broke = false;
  const queue = pieces(text);
  const lines: string[] = [];
  let line = "";
  while (queue.length && lines.length < MAX_LINES) {
    const p = queue.shift()!;
    if (line !== "" && w((line + p).trimEnd()) > maxW) { lines.push(line.trimEnd()); line = ""; queue.unshift(p); continue; }
    line += p;
    if (w(line.trimEnd()) > maxW) {
      // One piece wider than the box: cut it by characters.
      let cut = line.length;
      while (cut > 1 && w(line.slice(0, cut)) > maxW) cut--;
      broke = true;
      queue.unshift(line.slice(cut));
      lines.push(line.slice(0, cut).trimEnd());
      line = "";
    }
  }
  if (line !== "" && lines.length < MAX_LINES) lines.push(line.trimEnd());
  return { lines, truncated: queue.some((q) => q.trim() !== ""), broke };
}

function ellipsize(line: string, maxW: number, size: number, measure: Measure, style: "bold" | "italic"): string {
  const w = (s: string) => (measure(s, style) * size) / FONT_SIZE;
  let s = line.trimEnd();
  while (s.length > 1 && w(s + "\u2026") > maxW) s = s.slice(0, -1).trimEnd();
  return s + "\u2026";
}

/**
 * The name (and the keyword, if there is room) in `area`: as large as TARGET_PX on screen at zoom `k`, never larger than the area,
 * never smaller than FONT_SIZE, on up to three lines, cut with an ellipsis only at the smallest size.
 */
export function fitName(label: string, keyword: string | undefined, area: { w: number; h: number }, k: number, measure: Measure): NameFit | undefined {
  const maxW = area.w - 2 * PAD_X, maxH = area.h - 2 * PAD_Y;
  if (maxW < 8 || maxH < FONT_SIZE) return undefined;
  const kwSize = (s: number) => s * 0.8;
  const place = (lines: string[], size: number, kw: boolean): FitLine[] => {
    const kwH = kw ? kwSize(size) * LINE : 0;
    const total = kwH + lines.length * size * LINE;
    let y = (area.h - total) / 2;
    const out: FitLine[] = [];
    if (kw) { out.push({ text: keyword!, y: y + kwSize(size) * 0.85, size: kwSize(size), keyword: true }); y += kwH; }
    for (const t of lines) { out.push({ text: t, y: y + size * 0.85, size, keyword: false }); y += size * LINE; }
    return out;
  };
  const top = Math.max(FONT_SIZE, Math.min(TARGET_PX / k, maxH / LINE));
  for (let s = top; ; s = Math.max(FONT_SIZE, s * 0.93)) {
    const { lines, truncated, broke } = wrap(label, maxW, s, measure, "bold");
    const nameH = lines.length * s * LINE;
    if (s <= FONT_SIZE + 0.01) {
      // The smallest size: as many lines as fit, the last one cut.
      const fit = Math.max(1, Math.min(lines.length, Math.floor(maxH / (s * LINE))));
      const shown = lines.slice(0, fit);
      const cut = truncated || fit < lines.length;
      if (cut) shown[shown.length - 1] = ellipsize(shown[shown.length - 1] ?? label, maxW, s, measure, "bold");
      const kw = keyword !== undefined && !cut && (measure(keyword, "italic") * kwSize(s)) / FONT_SIZE <= maxW && shown.length * s * LINE + kwSize(s) * LINE <= maxH;
      return { lines: place(shown, s, kw), truncated: cut };
    }
    if (!truncated && !broke && nameH <= maxH) {
      const kw = keyword !== undefined && (measure(keyword, "italic") * kwSize(s)) / FONT_SIZE <= maxW && nameH + kwSize(s) * LINE <= maxH;
      return { lines: place(lines, s, kw), truncated: false };
    }
  }
}

/** The area a node's large name may use: the whole box of a leaf, the header strip of a node that holds others. */
export function nameArea(vm: ViewModel, n: VmNode, b: Box, measure: Measure, parents: ReadonlySet<string>): { w: number; h: number; y: number } | undefined {
  if (n.attachedTo !== undefined || n.shape === "port" || n.shape === "start" || n.shape === "done" || n.shape === "fork" || n.shape === "decision") return undefined;
  const c = describeBox(n, measure);
  if (!c.rows.some((r) => r.kind === "label")) return undefined;
  if (n.shape === "package") return { w: b.w, y: 16, h: parents.has(n.id) ? Math.min(b.h - 16, 44) : b.h - 16 };
  if (parents.has(n.id)) return { w: b.w, y: 0, h: Math.min(b.h, Math.max(c.headerH, 28)) };
  if (n.shape === "lifeline") return { w: b.w, y: 0, h: c.headerH };
  return { w: b.w, y: 0, h: b.h };
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n: number): string => String(Math.round(n * 100) / 100);

/** The overlay group of one node (node coordinates), or undefined when the node keeps its drawing. The `title` is the full name for the pointer tooltip. */
export function nameOverlay(vm: ViewModel, n: VmNode, b: Box, k: number, measure: Measure, parents: ReadonlySet<string>): string | undefined {
  const area = nameArea(vm, n, b, measure, parents);
  if (!area) return undefined;
  const label = n.inherited ? "^" + n.label : n.label;
  const fit = fitName(label, n.keyword, area, k, measure);
  if (!fit) return undefined;
  const texts = fit.lines.map((l) => `<text class="${l.keyword ? "f-subtext" : "f-text"} s-none" x="${num(b.w / 2)}" y="${num(area.y + l.y)}" font-size="${num(l.size)}"${l.keyword ? "" : ' font-weight="bold"'}${l.keyword ? ' font-style="italic"' : ""} text-anchor="middle">${esc(l.text)}</text>`).join("");
  const full = [n.keyword, label].filter(Boolean).join(" ");
  return `<g class="zd-big" pointer-events="none"><title>${esc(full)}</title>${texts}</g>`;
}

/** The overlays of every node of the diagram at zoom `k`, by node id. */
export function nameOverlays(vm: ViewModel, boxes: ReadonlyMap<string, Box>, k: number, measure: Measure): Map<string, string> {
  const parents = new Set(vm.nodes.flatMap((n) => (n.parent !== undefined ? [n.parent] : [])));
  const out = new Map<string, string>();
  for (const n of vm.nodes) {
    const b = boxes.get(n.id);
    const g = b ? nameOverlay(vm, n, b, k, measure, parents) : undefined;
    if (g) out.set(n.id, g);
  }
  return out;
}

/** The full name of a node for the tooltip of the selected or current one. */
export const fullName = (n: VmNode): string => [n.keyword, n.inherited ? "^" + n.label : n.label].filter(Boolean).join(" ");
