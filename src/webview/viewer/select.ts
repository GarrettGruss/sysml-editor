/** Selection of a node or a line (D252): which item, in which order, where it is. Pure; the DOM work is in main.ts. */
import type { ViewModel } from "../../diagram/view-model.js";
import { boundsOf, type Box, type Pt } from "../diagram/geometry.js";

/** Tab order: nodes in diagram order, then lines. */
export const itemOrder = (vm: ViewModel): string[] => [...vm.nodes.map((n) => n.id), ...vm.edges.map((e) => e.id)];

/** The item after a step, wrapping; none selected goes to the first (or last) one. */
export function stepItem(order: readonly string[], current: string | undefined, dir: 1 | -1): string | undefined {
  if (order.length === 0) return undefined;
  const i = current === undefined ? -1 : order.indexOf(current);
  if (i < 0) return dir === 1 ? order[0] : order[order.length - 1];
  return order[(i + dir + order.length) % order.length];
}

/** A press and release that moved less than `slop` pixels is a click; more is a pan. */
export const isClick = (down: Pt, up: Pt, slop = 4): boolean => Math.hypot(up.x - down.x, up.y - down.y) <= slop;

/** What a key does on a focused item. */
export function itemKeyAction(e: { key: string; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }): "select" | "clear" | undefined {
  if (e.ctrlKey || e.altKey || e.metaKey) return undefined;
  if (e.key === "Enter" || e.key === " ") return "select";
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
