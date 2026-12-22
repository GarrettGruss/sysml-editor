/**
 * Keyboard modes in place of dragging (D193, D194). The pure parts: what each mode is called and says, the steps of the arrow and pick keys,
 * and where a new element goes. The renderer holds the state and sends the same edits a drag sends. No DOM, no `vscode`.
 */
import type { Box, Pt } from "./geometry.js";

export type { ModeKind } from "../../diagram/spoken.js";

/** The step of a Tab in a list of `len` choices from `i` (-1: none chosen yet); it wraps. */
export function pickStep(len: number, i: number, dir: 1 | -1): number {
  if (len <= 0) return -1;
  if (i < 0) return dir === 1 ? 0 : len - 1;
  return (i + dir + len) % len;
}

/** The arrow key as a step on the grid (4 steps with Shift), or undefined for another key. */
export function arrowStep(key: string, shift: boolean, grid = 8): Pt | undefined {
  const n = grid * (shift ? 4 : 1);
  switch (key) {
    case "ArrowLeft": return { x: -n, y: 0 };
    case "ArrowRight": return { x: n, y: 0 };
    case "ArrowUp": return { x: 0, y: -n };
    case "ArrowDown": return { x: 0, y: n };
    default: return undefined;
  }
}

/** The distance a segment moves for an arrow step: across its direction only (a horizontal segment moves up and down); undefined when the arrow runs along it. */
export function acrossStep(horizontal: boolean, step: Pt): number | undefined {
  const d = horizontal ? step.y : step.x;
  return d === 0 ? undefined : d;
}

/** The first position on the grid where a box of `size` fits in `area` clear of `occupied` (a margin of one grid step), scanning left to right, top to bottom; the corner of the area when none is free. */
export function firstFreeSpot(occupied: readonly Box[], area: Box, size: { w: number; h: number }, grid = 8): Pt {
  const up = (v: number) => Math.ceil(v / grid) * grid;
  const free = (x: number, y: number) => !occupied.some((o) => x < o.x + o.w + grid && x + size.w + grid > o.x && y < o.y + o.h + grid && y + size.h + grid > o.y);
  for (let y = up(area.y); y + size.h <= area.y + area.h; y += grid) {
    for (let x = up(area.x); x + size.w <= area.x + area.w; x += grid) if (free(x, y)) return { x, y };
  }
  return { x: up(area.x), y: up(area.y) };
}

/** `list` with `id` added or removed. */
export function toggled(list: readonly string[], id: string): { list: string[]; added: boolean } {
  const has = list.includes(id);
  return { list: has ? list.filter((x) => x !== id) : [...list, id], added: !has };
}
