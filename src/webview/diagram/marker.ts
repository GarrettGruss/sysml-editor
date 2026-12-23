/**
 * The diagram marker (D187): a small square inside a square at a node's top-right corner, shown on nodes that have a diagram of their own.
 * It is drawn in the overlay layer of the renderer and, for the editor screenshot only, in the window image. Never by `buildSvg`,
 * so image exports and the Markdown preview have none.
 */
import type { Box, Pt } from "./geometry.js";

/**
 * Marker size and hit area in screen pixels at 100% zoom and above. Below 100% they shrink with the diagram: a marker of constant size
 * would cover the node's name, and at the zoom of a large diagram the whole node.
 */
export const MARKER_SIZE = 16;
export const MARKER_HIT = 24;
const INSET = 2;
/** Diagram units of `px` marker pixels. */
const units = (px: number, zoom: number) => px / Math.max(zoom, 1);

export interface MarkerSpec { id: string; name: string; box: Box }

/** How far the pin mark of a node with a marker moves to the left, in diagram units. */
export const pinShift = (zoom: number): number => units(MARKER_SIZE + 2 * INSET, zoom);

/** The drawn square of a marker, in diagram coordinates. */
export function markerRect(box: Box, zoom: number): Box {
  const s = units(MARKER_SIZE, zoom), inset = units(INSET, zoom);
  return { x: box.x + box.w - s - inset, y: box.y + inset, w: s, h: s };
}

/** The pointer target of a marker, 24 px at 100% zoom, centred on the drawn square. */
export function markerHit(box: Box, zoom: number): Box {
  const r = markerRect(box, zoom), s = units(MARKER_HIT, zoom);
  return { x: r.x + r.w / 2 - s / 2, y: r.y + r.h / 2 - s / 2, w: s, h: s };
}

const within = (b: Box, p: Pt) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

/**
 * The marker under a point (topmost last), if any. `top` is the topmost node there: in the margin around the drawn square another node
 * (a port on the border, a neighbour) keeps its own press.
 */
export function markerAt(specs: readonly MarkerSpec[], p: Pt, zoom: number, top?: string): string | undefined {
  for (let i = specs.length - 1; i >= 0; i--) {
    const m = specs[i]!;
    if (within(markerRect(m.box, zoom), p) || (within(markerHit(m.box, zoom), p) && (top === undefined || top === m.id))) return m.id;
  }
  return undefined;
}

/** The tooltip, as the menu item and the button above the canvas say it. */
export const MARKER_TOOLTIP = "Open Inside";
/** The accessible name: starts with the visible text and tells several markers apart. */
export const markerLabel = (name: string): string => `${MARKER_TOOLTIP} ${name}`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (n: number) => String(Math.round(n * 100) / 100);

/** The markers as SVG. With a palette the colours are fixed (window image); otherwise classes in diagram.css follow the VS Code theme. */
export function markerSvg(specs: readonly MarkerSpec[], zoom: number, palette?: { bg: string; text: string }): string {
  let out = "";
  for (const m of specs) {
    const r = markerRect(m.box, zoom), sw = units(1.5, zoom), inner = r.w * 0.4;
    const paint = palette ? ` fill="${palette.bg}" stroke="${palette.text}"` : "";
    const ipaint = palette ? ` fill="${palette.text}" stroke="none"` : "";
    out += `<g data-marker="${esc(m.id)}" class="marker" role="button" aria-label="${esc(markerLabel(m.name))}"><title>${MARKER_TOOLTIP}</title>`
      + `<rect class="marker-box" x="${f(r.x)}" y="${f(r.y)}" width="${f(r.w)}" height="${f(r.h)}" stroke-width="${f(sw)}"${paint}/>`
      + `<rect class="marker-dot" x="${f(r.x + (r.w - inner) / 2)}" y="${f(r.y + (r.h - inner) / 2)}" width="${f(inner)}" height="${f(inner)}"${ipaint}/></g>`;
  }
  return out;
}
