/**
 * The diagram marker (D187): a small square inside a square at a node's top-right corner, shown on nodes that have a diagram of their own.
 * It is drawn in the overlay layer of the renderer and, for the editor screenshot only, in the window image. Never by `buildSvg`,
 * so image exports and the Markdown preview have none.
 */
import type { Box, Pt } from "./geometry.js";

/** Marker size and hit area in screen pixels at any zoom. */
export const MARKER_SIZE = 16;
export const MARKER_HIT = 24;
const INSET = 2;

export interface MarkerSpec { id: string; name: string; box: Box }

/** The drawn square of a marker, in diagram coordinates (constant on screen). */
export function markerRect(box: Box, zoom: number): Box {
  const s = MARKER_SIZE / zoom;
  return { x: box.x + box.w - s - INSET / zoom, y: box.y + INSET / zoom, w: s, h: s };
}

/** The pointer target of a marker, at least 24 px on screen, centred on the drawn square. */
export function markerHit(box: Box, zoom: number): Box {
  const r = markerRect(box, zoom), s = MARKER_HIT / zoom;
  return { x: r.x + r.w / 2 - s / 2, y: r.y + r.h / 2 - s / 2, w: s, h: s };
}

/** The marker under a point (topmost last), if any. */
export function markerAt(specs: readonly MarkerSpec[], p: Pt, zoom: number): string | undefined {
  for (let i = specs.length - 1; i >= 0; i--) {
    const h = markerHit(specs[i]!.box, zoom);
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return specs[i]!.id;
  }
  return undefined;
}

export const markerLabel = (name: string): string => `Open the inside of ${name}`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (n: number) => String(Math.round(n * 100) / 100);

/** The markers as SVG. With a palette the colours are fixed (window image); otherwise classes in diagram.css follow the VS Code theme. */
export function markerSvg(specs: readonly MarkerSpec[], zoom: number, palette?: { bg: string; text: string }): string {
  let out = "";
  for (const m of specs) {
    const r = markerRect(m.box, zoom), sw = 1.5 / zoom, inner = r.w * 0.4;
    const paint = palette ? ` fill="${palette.bg}" stroke="${palette.text}"` : "";
    const ipaint = palette ? ` fill="${palette.text}" stroke="none"` : "";
    out += `<g data-marker="${esc(m.id)}" class="marker" role="button" aria-label="${esc(markerLabel(m.name))}"><title>${esc(markerLabel(m.name))}</title>`
      + `<rect class="marker-box" x="${f(r.x)}" y="${f(r.y)}" width="${f(r.w)}" height="${f(r.h)}" stroke-width="${f(sw)}"${paint}/>`
      + `<rect class="marker-dot" x="${f(r.x + (r.w - inner) / 2)}" y="${f(r.y + (r.h - inner) / 2)}" width="${f(inner)}" height="${f(inner)}"${ipaint}/></g>`;
  }
  return out;
}
