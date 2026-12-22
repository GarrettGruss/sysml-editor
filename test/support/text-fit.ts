/**
 * Measures the text of a drawn diagram (#1011), for tests: the box of every `<text>` of the SVG, which of them lie on another text,
 * and which labels of lines lie on a node. No DOM: the boxes come from the measure that the layout used.
 */
import type { ViewModel } from "../../src/diagram/view-model.js";
import { absoluteBoxes, describeBox, type Box, type Measure, type TextStyle } from "../../src/webview/diagram/geometry.js";
import type { SvgResult } from "../../src/webview/diagram/svg.js";

export interface TextBox { text: string; box: Box; /** The edge whose label it is, when it is one. */ edge?: string }

const unesc = (s: string): string => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Every text of the drawing with its box (the glyph area: the baseline less 0.85 of the size, and 1.05 of the size high). */
export function textBoxes(content: string, measure: Measure): TextBox[] {
  const out: TextBox[] = [];
  // Groups of nodes are translated: the stack holds the offset and the edge of each open group.
  const stack: { dx: number; dy: number; edge?: string }[] = [];
  for (const m of content.matchAll(/<g\b([^>]*)>|<\/g>|<text\b([^>]*)>([^<]*)<\/text>/g)) {
    if (m[0] === "</g>") { stack.pop(); continue; }
    if (m[1] !== undefined) {
      const t = /transform="translate\((-?[\d.]+) (-?[\d.]+)\)"/.exec(m[1]), e = /data-edge-label="([^"]*)"/.exec(m[1]);
      const up = stack.at(-1);
      stack.push({ dx: (up?.dx ?? 0) + (t ? Number(t[1]) : 0), dy: (up?.dy ?? 0) + (t ? Number(t[2]) : 0), ...(e ? { edge: unesc(e[1]!) } : up?.edge !== undefined ? { edge: up.edge } : {}) });
      continue;
    }
    const at = m[2]!, num = (k: string): number => Number(new RegExp(`\\b${k}="(-?[\\d.]+)"`).exec(at)![1]);
    const anchor = /text-anchor="(\w+)"/.exec(at)?.[1] ?? "start", size = num("font-size");
    const style: TextStyle = size < 12 ? "small" : at.includes("bold") ? "bold" : at.includes("italic") ? "italic" : "normal";
    const s = unesc(m[3]!), w = measure(s, style), up = stack.at(-1), x = num("x") + (up?.dx ?? 0), y = num("y") + (up?.dy ?? 0);
    out.push({ text: s, box: { x: anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x, y: y - size * 0.85, w, h: size * 1.05 }, ...(up?.edge !== undefined ? { edge: up.edge } : {}) });
  }
  return out;
}

const meet = (a: Box, b: Box, m = 1): boolean => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > m && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > m;

/** Pairs of texts that lie on each other. */
export function textOnText(texts: readonly TextBox[]): [TextBox, TextBox][] {
  const out: [TextBox, TextBox][] = [];
  texts.forEach((a, i) => { for (const b of texts.slice(i + 1)) if (meet(a.box, b.box)) out.push([a, b]); });
  return out;
}

/** The labels of lines that touch a node box (a container only by its border and its header, which is text of its own; a lifeline only by its head: its dashed line is no box). */
export function labelsOnNodes(vm: ViewModel, rel: ReadonlyMap<string, Box>, texts: readonly TextBox[], measure: Measure): { label: TextBox; node: string }[] {
  const abs = absoluteBoxes(vm, rel), holders = new Set(vm.nodes.flatMap((n) => (n.parent !== undefined ? [n.parent] : [])));
  const out: { label: TextBox; node: string }[] = [];
  for (const t of texts) {
    if (t.edge === undefined) continue;
    for (const n of vm.nodes) {
      const at = abs.get(n.id);
      if (!at || holders.has(n.id)) continue;
      const b = n.shape === "lifeline" ? { ...at, h: describeBox(n, measure, at.w).headerH } : at;
      if (meet(t.box, b, 0.5)) out.push({ label: t, node: n.id });
    }
  }
  return out;
}

/** The lines of the SVG result, for a message. */
export const describeTexts = (r: SvgResult, measure: Measure): string => textBoxes(r.content, measure).map((t) => `${t.text}@${Math.round(t.box.x)},${Math.round(t.box.y)}`).join(" | ");
