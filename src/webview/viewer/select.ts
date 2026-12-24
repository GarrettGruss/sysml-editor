/** Selection of a node or a line (D252): which item, in which order, where it is. Pure; the DOM work is in main.ts. */
import type { ViewModel } from "../../diagram/view-model.js";
import { boundsOf, type Box, type Pt } from "../diagram/geometry.js";

/** What a screen reader says for a line: its kind, label and two ends. */
export function edgeName(vm: ViewModel, e: ViewModel["edges"][number]): string {
  const label = (id: string): string => vm.nodes.find((n) => n.id === id)?.label ?? id;
  return `${e.elementKind ?? e.style}${e.label ? ` ${e.label}` : ""}, from ${label(e.source)} to ${label(e.target)}`;
}

/** True when the centre of the box is in the visible part of the drawing. */
export function isInView(box: Box, v: { x: number; y: number; k: number }, canvas: { w: number; h: number }): boolean {
  const x = (box.x + box.w / 2) * v.k + v.x, y = (box.y + box.h / 2) * v.k + v.y;
  return x >= 0 && y >= 0 && x <= canvas.w && y <= canvas.h;
}

/** A press and release that moved less than `slop` pixels is a click; more is a pan. */
export const isClick = (down: Pt, up: Pt, slop = 4): boolean => Math.hypot(up.x - down.x, up.y - down.y) <= slop;

/** What a key does on a focused item. */
export function itemKeyAction(e: { key: string; shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }): "select" | "open" | "up" | "clear" | undefined {
  if (e.ctrlKey || e.altKey || e.metaKey) return undefined;
  // As in the editor (D184): Enter opens what is inside, Shift+Enter goes up. Space selects.
  if (e.key === "Enter") return e.shiftKey ? "up" : "open";
  if (e.key === " ") return "select";
  if (e.key === "Escape") return "clear";
  return undefined;
}

/** The box to bring into view: the node's box, or the line's route (else the boxes of its two ends). */
export function itemBox(vm: ViewModel, abs: ReadonlyMap<string, Box>, routes: ReadonlyMap<string, readonly Pt[]>, id: string): Box | undefined {
  const node = abs.get(id);
  if (node) return node;
  const e = vm.edges.find((x) => x.id === id);
  if (!e) return undefined;
  const pts = routes.get(id) ?? e.points;
  if (pts && pts.length > 0) return boundsOf(pts.map((p) => ({ x: p.x, y: p.y, w: 0, h: 0 })));
  const ends = [abs.get(e.source), abs.get(e.target)].filter((b): b is Box => b !== undefined);
  return ends.length ? boundsOf(ends) : undefined;
}
