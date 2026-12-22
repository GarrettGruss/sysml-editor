/** Pan and zoom of the viewer's drawing (D252): pure maths on a view `{x, y, k}` (screen = canvas * k + x, y), no DOM. The wheel and arrow steps are those of the editor (view-input.ts). */
import type { Box } from "../diagram/geometry.js";
import { arrowPan, wheelFactor } from "../diagram/view-input.js";

export interface View { x: number; y: number; k: number }
export interface Size { w: number; h: number }

export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 8;
/** Zoom step of the `+` and `-` keys and the buttons. */
export const ZOOM_STEP = 1.25;

export const clampZoom = (k: number): number => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));

/** Zooms by `factor` keeping the canvas point under screen point (`px`, `py`) fixed. */
export function zoomAt(v: View, factor: number, px: number, py: number): View {
  const k = clampZoom(v.k * factor);
  const f = k / v.k;
  return { k, x: px - (px - v.x) * f, y: py - (py - v.y) * f };
}

/** The view that shows all of `content` in `canvas` with a margin, never enlarging beyond 1:1. */
export function fitView(content: Box, canvas: Size, margin = 24): View {
  const w = Math.max(1, content.w), h = Math.max(1, content.h);
  const k = clampZoom(Math.min(1, (canvas.w - 2 * margin) / w, (canvas.h - 2 * margin) / h));
  return { k, x: (canvas.w - w * k) / 2 - content.x * k, y: (canvas.h - h * k) / 2 - content.y * k };
}

/** The SVG `viewBox` that shows the canvas region this view looks at (the SVG fills the canvas, so no transform is needed). */
export function viewBoxOf(v: View, canvas: Size): string {
  const r = (n: number): number => Math.round(n * 1000) / 1000;
  return `${r(-v.x / v.k)} ${r(-v.y / v.k)} ${r(canvas.w / v.k)} ${r(canvas.h / v.k)}`;
}

export type ViewAction = { type: "pan"; dx: number; dy: number } | { type: "zoom"; factor: number } | { type: "fit" };

/** What a key does to the view: arrows pan (Shift: a large step), `+`/`=` and `-` zoom, `0` fits. Undefined for any other key, and with Ctrl, Alt or Meta held. */
export function keyAction(e: { key: string; shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }): ViewAction | undefined {
  if (e.ctrlKey || e.altKey || e.metaKey) return undefined;
  const pan = arrowPan(e.key, !!e.shiftKey);
  if (pan) return { type: "pan", ...pan };
  if (e.key === "+" || e.key === "=") return { type: "zoom", factor: ZOOM_STEP };
  if (e.key === "-" || e.key === "_") return { type: "zoom", factor: 1 / ZOOM_STEP };
  if (e.key === "0") return { type: "fit" };
  return undefined;
}

/** The view after an action; zoom is about the canvas centre. `content` is the drawing's bounds, for fit. */
export function applyAction(v: View, a: ViewAction, canvas: Size, content: Box): View {
  if (a.type === "pan") return { ...v, x: v.x + a.dx, y: v.y + a.dy };
  if (a.type === "zoom") return zoomAt(v, a.factor, canvas.w / 2, canvas.h / 2);
  return fitView(content, canvas);
}

/** The view after a wheel turn at a screen point. */
export const wheelView = (v: View, deltaY: number, px: number, py: number): View => zoomAt(v, wheelFactor(deltaY), px, py);

/** Pinch: zoom by the change of distance between two touches, and follow the midpoint. */
export function pinchView(v: View, before: { x1: number; y1: number; x2: number; y2: number }, after: { x1: number; y1: number; x2: number; y2: number }): View {
  const d0 = Math.hypot(before.x2 - before.x1, before.y2 - before.y1) || 1;
  const d1 = Math.hypot(after.x2 - after.x1, after.y2 - after.y1) || 1;
  const m0 = { x: (before.x1 + before.x2) / 2, y: (before.y1 + before.y2) / 2 };
  const m1 = { x: (after.x1 + after.x2) / 2, y: (after.y1 + after.y2) / 2 };
  const z = zoomAt(v, d1 / d0, m0.x, m0.y);
  return { ...z, x: z.x + (m1.x - m0.x), y: z.y + (m1.y - m0.y) };
}
