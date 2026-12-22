/**
 * Less detail when zoomed out (#883). View state only: below a zoom at which the name would be smaller than MIN_NAME_PX on screen,
 * the compartments, documentation, line labels and pin labels are hidden (CSS, under one class on the root) and the name is drawn
 * larger inside the same box (an overlay group per node, built here). Nothing here touches the model, the layout, the file or an export.
 * Pure functions, but for `drawDetail` and `clearDetail`, which put the overlays in a drawing and take them out again.
 */
import { describeBox, FONT_SIZE, type Box, type Measure } from "./geometry.js";
import { markerRect, pinShift } from "./marker.js";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";

/** The smallest size a name may have on screen before the diagram switches to the large-name drawing (TBR). */
export const MIN_NAME_PX = 7;
/** Leaving the low-detail drawing takes a zoom this much larger than entering it, so that the wheel does not make it flicker. */
export const HYSTERESIS = 1.15;
/** The size a name is drawn at on screen in the low-detail drawing, when its box allows. */
export const TARGET_PX = 11;
/** A whole name that would be smaller than this on screen is cut and drawn at MIN_NAME_PX instead, when its box is high enough (TBR). */
export const MIN_WHOLE_PX = 5.5;
/** A cut name shows at least this many characters; with less room the whole name stays, however small. */
const MIN_CUT_CHARS = 6;
const MAX_LINES = 3;
const LINE = 1.15;
const PAD_X = 4;
const PAD_Y = 2;
const KEYWORD = 0.8;

/** Whether the low-detail drawing applies at zoom `k`; `was` is whether it applied before. */
export const isLowDetail = (k: number, was: boolean): boolean => k * FONT_SIZE < (was ? MIN_NAME_PX * HYSTERESIS : MIN_NAME_PX);

/** The zoom steps the overlay is rebuilt at: a smooth wheel zoom does not rebuild it for each event. */
export const zoomBucket = (k: number): number => Math.round(Math.log(k) / Math.log(1.25));

export interface FitLine { text: string; x: number; y: number; size: number; keyword: boolean }
export interface NameFit { lines: FitLine[]; truncated: boolean }

/** Pieces of a name to wrap at: after a space, `_`, `.`, `-` and `::`, and before a capital that starts a word (`FlightControl`, `HTTPServer`). */
export const pieces = (s: string): string[] => s.split(/(?<=\s)(?![\s:])|(?<=::)|(?<=[_.-])(?![_.\s-])|(?<=[\p{Ll}\p{N}])(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/u).filter((p) => p !== "");

interface Wrapped { lines: string[]; /** Width of the widest line at FONT_SIZE. */ w: number }
const wrapped = new WeakMap<Measure, Map<string, Wrapped[]>>();

/** The name on one, two and three lines, each broken where its widest line is narrowest. Kept: a zoom step asks for the same names again. */
function wraps(label: string, measure: Measure): Wrapped[] {
  let memo = wrapped.get(measure);
  if (!memo) wrapped.set(measure, (memo = new Map()));
  const known = memo.get(label);
  if (known) return known;
  const ps = pieces(label), n = ps.length, widths = new Map<number, number>();
  const text = (i: number, j: number) => ps.slice(i, j).join("").trim();
  const w = (i: number, j: number) => { const key = i * (n + 1) + j; let v = widths.get(key); if (v === undefined) widths.set(key, (v = measure(text(i, j), "bold"))); return v; };
  const out: Wrapped[] = [{ lines: [text(0, n)], w: w(0, n) }];
  const best = (cuts: (readonly number[])[]): void => {
    let min: Wrapped | undefined;
    for (const c of cuts) {
      const at = [0, ...c, n], width = Math.max(...at.slice(1).map((e, i) => w(at[i]!, e)));
      if (!min || width < min.w) min = { lines: at.slice(1).map((e, i) => text(at[i]!, e)), w: width };
    }
    if (min) out.push(min);
  };
  // A sentence as a name: its breaks are not searched for beyond this, it is cut anyway.
  if (n > 1 && n <= 40) {
    const two: number[][] = [], three: number[][] = [];
    for (let i = 1; i < n; i++) { two.push([i]); for (let j = i + 1; j < n && MAX_LINES > 2; j++) three.push([i, j]); }
    best(two);
    best(three);
  }
  if (memo.size > 5000) memo.clear();
  memo.set(label, out);
  return out;
}

/** The name in lines that fit `maxW` (in units of FONT_SIZE): the start on the first lines, and the last line cut in its middle, because names of one diagram often differ at the end only. */
function cutLines(label: string, maxW: number, count: number, measure: Measure): string[] {
  const fits = (s: string) => measure(s.trim(), "bold") <= maxW;
  const lines: string[] = [];
  let rest = pieces(label);
  while (lines.length < count - 1 && rest.length > 1 && fits(rest[0]!)) {
    let n = 1;
    while (n < rest.length - 1 && fits(rest.slice(0, n + 1).join(""))) n++;
    lines.push(rest.slice(0, n).join("").trim());
    rest = rest.slice(n);
  }
  const last = Array.from(rest.join("").trim());
  if (fits(last.join(""))) return [...lines, last.join("")];
  for (let m = last.length - 1; m > 1; m--) {
    const tail = Math.ceil(m * 0.7), s = last.slice(0, m - tail).join("").trimEnd() + "\u2026" + last.slice(last.length - tail).join("").trimStart();
    if (fits(s)) return [...lines, s];
  }
  return [...lines, "\u2026"];
}

const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Box, b: Box): boolean => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

/** The largest rectangles of `area` that touch none of `taken` (a marker, a pin, an icon, the pins on the border). */
export function freeRects(area: Box, taken: readonly Box[]): Box[] {
  let rects = [area];
  for (const t of taken) {
    const next: Box[] = [];
    for (const r of rects) {
      if (!overlaps(r, t)) { next.push(r); continue; }
      next.push({ ...r, w: t.x - r.x }, { ...r, x: t.x + t.w, w: r.x + r.w - t.x - t.w }, { ...r, h: t.y - r.y }, { ...r, y: t.y + t.h, h: r.y + r.h - t.y - t.h });
    }
    const usable = next.filter((r) => r.w >= 2 * PAD_X + 8 && r.h >= 2 * PAD_Y + FONT_SIZE);
    rects = usable.filter((r, i) => !usable.some((o, j) => j !== i && inside(r, o) && (j < i || !inside(o, r)))).sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 16);
  }
  return rects;
}

/**
 * The name in the best of the free rectangles `areas`: as large as TARGET_PX on screen at zoom `k` and on up to three lines, never outside its rectangle.
 * The name gets the room first; the keyword is drawn only in what is left. A name that would stay unreadable is cut, if that makes it readable.
 * Undefined when the name would not become larger than FONT_SIZE, the size it has without this drawing.
 */
export function fitName(label: string, keyword: string | undefined, areas: readonly Box[], k: number, measure: Measure): NameFit | undefined {
  if (label.trim() === "" || !areas.length) return undefined;
  const mid = (r: Box) => r.x + r.w / 2, centre = mid(areas.reduce((a, b) => (b.w > a.w ? b : a)));
  let best: { r: Box; size: number; lines: string[] } | undefined;
  for (const r of areas) {
    const maxW = r.w - 2 * PAD_X, maxH = r.h - 2 * PAD_Y;
    for (const o of wraps(label, measure)) {
      const size = Math.min(TARGET_PX / k, (maxW * FONT_SIZE) / o.w, maxH / (o.lines.length * LINE));
      if (!best || size > best.size * 1.001 || (size > best.size * 0.999 && Math.abs(mid(r) - centre) < Math.abs(mid(best.r) - centre) - 0.5)) best = { r, size, lines: o.lines };
    }
  }
  let truncated = false;
  if (best!.size * k < MIN_WHOLE_PX) {
    const size = Math.max(FONT_SIZE, MIN_NAME_PX / k);
    let shown = MIN_CUT_CHARS - 1;
    for (const r of areas) {
      const count = Math.min(MAX_LINES, Math.floor((r.h - 2 * PAD_Y) / (size * LINE)));
      if (count < 1) continue;
      const lines = cutLines(label, ((r.w - 2 * PAD_X) * FONT_SIZE) / size, count, measure), n = lines.join("").length - 1;
      if (n > shown) { shown = n; best = { r, size, lines }; truncated = true; }
    }
  }
  const { r, size, lines } = best!;
  if (size < FONT_SIZE) return undefined;
  const nameH = lines.length * size * LINE, kwSize = size * KEYWORD;
  const kw = keyword !== undefined && !truncated && (measure(keyword, "italic") * kwSize) / FONT_SIZE <= r.w - 2 * PAD_X && nameH + kwSize * LINE <= r.h - 2 * PAD_Y;
  const out: FitLine[] = [];
  let y = r.y + (r.h - nameH - (kw ? kwSize * LINE : 0)) / 2;
  if (kw) { out.push({ text: keyword, x: mid(r), y: y + kwSize * 0.85, size: kwSize, keyword: true }); y += kwSize * LINE; }
  for (const t of lines) { out.push({ text: t, x: mid(r), y: y + size * 0.85, size, keyword: false }); y += size * LINE; }
  return { lines: out, truncated };
}

/** What the drawing puts on or in the boxes, for the names to keep clear of. */
export interface Around {
  /** Nodes that show the marker of a diagram inside. */
  marked?: ReadonlySet<string>;
}
interface Attached { children: Map<string, Box[]>; ports: Map<string, Box[]>; icons: boolean }

/** The area a node's large name may use (node coordinates): the whole box of a leaf, the strip above its contents of a node that holds others. */
export function nameArea(n: VmNode, b: Box, measure: Measure, children: readonly Box[] = []): Box | undefined {
  if (n.attachedTo !== undefined || n.shape === "port" || n.shape === "start" || n.shape === "done" || n.shape === "fork" || n.shape === "decision") return undefined;
  const c = describeBox(n, measure, b.w);
  if (!c.rows.some((r) => r.kind === "label")) return undefined;
  // An oval: the box inside it that is as wide as a name needs.
  if (n.shape === "usecase") return { x: b.w * 0.1, y: b.h * 0.2, w: b.w * 0.8, h: b.h * 0.6 };
  if (n.shape === "lifeline") return { x: 0, y: 0, w: b.w, h: c.headerH };
  const y = n.shape === "package" ? 16 : 0;
  if (!children.length) return { x: 0, y, w: b.w, h: b.h - y };
  const top = Math.min(...children.map((r) => r.y));
  return { x: 0, y, w: b.w, h: Math.min(b.h - y, top - y, n.shape === "package" ? 44 : Math.max(c.headerH, 28)) };
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n: number): string => String(Math.round(n * 100) / 100);

/** An overlay: the texts, and the full name for the pointer when the drawn one is cut or still small. */
export interface Overlay { svg: string; tip?: string }

function overlay(label: string, keyword: string | undefined, areas: readonly Box[], k: number, measure: Measure, color?: string): Overlay | undefined {
  const fit = fitName(label, keyword, areas, k, measure);
  if (!fit) return undefined;
  const paint = color ? ` data-fill="${esc(color)}"` : "";
  const texts = fit.lines.map((l) => `<text class="${l.keyword ? "f-subtext" : "f-text"} s-none"${paint} x="${num(l.x)}" y="${num(l.y)}" font-size="${num(l.size)}"${l.keyword ? ' font-style="italic"' : ' font-weight="bold"'} text-anchor="middle">${esc(l.text)}</text>`).join("");
  const small = fit.lines.at(-1)!.size * k < MIN_NAME_PX;
  return { svg: `<g class="zd-big" pointer-events="none">${texts}</g>`, ...(fit.truncated || small ? { tip: [keyword, label].filter(Boolean).join(" ") } : {}) };
}

/** The overlay of one node (node coordinates), or undefined when the node keeps its drawing. */
function nameOverlay(n: VmNode, b: Box, k: number, measure: Measure, at: Attached, around: Around): Overlay | undefined {
  const area = nameArea(n, b, measure, at.children.get(n.id));
  if (!area) return undefined;
  const marked = around.marked?.has(n.id) === true, taken: Box[] = [...(at.ports.get(n.id) ?? [])];
  if (marked) taken.push(markerRect({ x: 0, y: 0, w: b.w, h: b.h }, k));
  if (n.pinned) taken.push({ x: b.w - 13 - (marked ? pinShift(k) : 0), y: 3, w: 10, h: 16 });
  if (at.icons && n.shape !== "unresolved") taken.push({ x: 3, y: 3, w: 14, h: 14 });
  return overlay(n.inherited ? "^" + n.label : n.label, n.keyword, freeRects(area, taken), k, measure, n.style?.fontColor);
}

/** The overlays of every node of the diagram at zoom `k`, by node id. */
export function nameOverlays(vm: ViewModel, boxes: ReadonlyMap<string, Box>, k: number, measure: Measure, around: Around = {}): Map<string, Overlay> {
  const at: Attached = { children: new Map(), ports: new Map(), icons: vm.icons === true };
  for (const n of vm.nodes) {
    const owner = n.attachedTo ?? n.parent, o = owner !== undefined ? boxes.get(owner) : undefined, b = boxes.get(n.id);
    if (!o || !b) continue;
    const into = n.attachedTo !== undefined ? at.ports : at.children, list = into.get(owner!);
    const rel = { ...b, x: b.x - o.x, y: b.y - o.y };
    if (list) list.push(rel); else into.set(owner!, [rel]);
  }
  const out = new Map<string, Overlay>();
  for (const n of vm.nodes) {
    const b = boxes.get(n.id);
    const g = b ? nameOverlay(n, b, k, measure, at, around) : undefined;
    if (g) out.set(n.id, g);
  }
  return out;
}

/** The band a title stands in, as `buildSvg` writes it for the screen (`data-zd-band`): the header of a lane or of a sequence's context, the tab of the frame. */
export const bandAttr = (band: Box, title: string, keyword?: string): string =>
  ` data-zd-band="${[band.x, band.y, band.w, band.h].map(num).join(" ")}" data-zd-title="${esc(title)}"${keyword ? ` data-zd-keyword="${esc(keyword)}"` : ""}`;

/** Take the large names out of a drawing: it is then, element by element, what it was before. */
export function clearDetail(root: ParentNode): void {
  for (const e of root.querySelectorAll(".zd-big, .zd-name")) e.remove();
  for (const e of root.querySelectorAll("[data-zd-on]")) e.removeAttribute("data-zd-on");
}

/** Draw the large names of the nodes and the titles in a drawing, instead of those of an earlier zoom step. Nothing is measured on the page. */
export function drawDetail(root: ParentNode, vm: ViewModel, boxes: ReadonlyMap<string, Box>, k: number, measure: Measure, around: Around = {}): void {
  clearDetail(root);
  const overlays = nameOverlays(vm, boxes, k, measure, around), put: [Element, Overlay][] = [];
  for (const g of root.querySelectorAll("g[data-node]")) { const o = overlays.get(g.getAttribute("data-node") ?? ""); if (o) put.push([g, o]); }
  for (const g of root.querySelectorAll("g[data-zd-band]")) {
    const [x, y, w, h] = g.getAttribute("data-zd-band")!.split(" ").map(Number) as [number, number, number, number];
    const o = overlay(g.getAttribute("data-zd-title") ?? "", g.getAttribute("data-zd-keyword") ?? undefined, [{ x, y, w, h }], k, measure);
    if (o) put.push([g, o]);
  }
  // Parsed once for all, and not assigned as markup; as HTML, because a control character in a name stops the XML parser. The names are escaped.
  const doc = new DOMParser().parseFromString(`<svg>${put.map(([, o]) => o.svg).join("")}</svg>`, "text/html");
  const drawn = [...(doc.querySelector("svg")?.children ?? [])];
  put.forEach(([g, o], i) => {
    g.setAttribute("data-zd-on", "true");
    g.append(document.importNode(drawn[i]!, true));
    if (o.tip === undefined) return;
    // The browser shows the first title of an element: the full name, then what the node's own tooltip says.
    const t = document.createElementNS("http://www.w3.org/2000/svg", "title"), own = g.querySelector(":scope > title")?.textContent;
    t.setAttribute("class", "zd-name");
    t.textContent = own ? `${o.tip}\n\n${own}` : o.tip;
    g.prepend(t);
  });
}

/** The full name of a node for the tooltip of the selected or current one. */
export const fullName = (n: VmNode): string => [n.keyword, n.inherited ? "^" + n.label : n.label].filter(Boolean).join(" ");
