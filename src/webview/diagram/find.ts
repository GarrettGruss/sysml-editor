/** Find in diagram: a search over the labels of the nodes shown. Pure; the box and the centring are in renderer.ts. Never edits the model or the layout. */
import type { Box } from "./geometry.js";

export interface FindNode {
  id: string;
  label: string;
  keyword?: string;
}

/** Ids of the nodes (callers pass only those drawn on the canvas, so hidden ones are not counted) whose label contains the query, ignoring case, in diagram order. Empty for a blank query. */
export function findMatches(nodes: readonly FindNode[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return nodes.filter((n) => n.label.toLowerCase().includes(q)).map((n) => n.id);
}

/** The match index after a step, wrapping around; -1 when there are no matches. `current` -1 means none shown yet. */
export function stepMatch(count: number, current: number, dir: 1 | -1): number {
  if (count <= 0) return -1;
  if (current < 0) return dir === 1 ? 0 : count - 1;
  return (current + dir + count) % count;
}

/** What a key does in the find box. */
export function findKeyAction(e: { key: string; shiftKey?: boolean }): "next" | "previous" | "close" | undefined {
  if (e.key === "Enter") return e.shiftKey ? "previous" : "next";
  if (e.key === "Escape") return "close";
  return undefined;
}

/** The view that puts the centre of `box` at the centre of the canvas, keeping the zoom. */
export function centreOn(box: Box, canvas: { w: number; h: number }, k: number): { x: number; y: number; k: number } {
  return { k, x: canvas.w / 2 - (box.x + box.w / 2) * k, y: canvas.h / 2 - (box.y + box.h / 2) * k };
}

/** How many nodes match, for a screen reader while the user types. */
export function findCount(count: number, query: string): string {
  return !query.trim() ? "" : count === 0 ? "No matches" : count === 1 ? "1 match" : `${count} matches`;
}

/** The "n of m" text beside the box. */
export function findStatus(count: number, current: number, query: string): string {
  if (!query.trim()) return "";
  return count === 0 ? "No matches" : `${current + 1} of ${count}`;
}
