/**
 * A text measure with Arial / Helvetica glyph widths, for tests that must reproduce the geometry of a real export.
 * The webview measures with a canvas (12 px normal, 10 px small); a flat per-character width wraps descriptions
 * differently, which gives boxes of other sizes than the real export and so a different layout (issue 244).
 */
import type { Measure } from "./geometry.js";

// Advance widths in 1/1000 em for the characters 32..126 (Helvetica AFM, metric-compatible with Arial).
const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];

export const arialMeasure: Measure = (text, style) => {
  let s = 0;
  for (const c of text) s += W[c.charCodeAt(0) - 32] ?? 556;
  // Bold Arial is about 8 % wider on average.
  return (s * (style === "small" ? 10 : 12) * (style === "bold" ? 1.08 : 1)) / 1000;
};
