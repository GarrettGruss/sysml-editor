/** The smallest pan that brings an item into view clear of the floating panels (D196). Pure; coordinates are screen px. */
export interface Rect { left: number; top: number; right: number; bottom: number }

/** One axis. An item that fits is moved only when it is not wholly inside, and then just far enough (with `margin` when both sides allow it).
 *  An item larger than the free span keeps its start in view, in the first half of the span: its top left corner. */
function shift(start: number, end: number, lo: number, hi: number, margin: number): number {
  if (end - start > hi - lo) return start >= lo && start <= (lo + hi) / 2 ? 0 : lo + margin - start;
  if (start >= lo && end <= hi) return 0;
  const m = Math.min(margin, (hi - lo - (end - start)) / 2);
  return start < lo ? lo + m - start : hi - m - end;
}

export function panToReveal(item: Rect, free: Rect, margin: number): { dx: number; dy: number } {
  return { dx: shift(item.left, item.right, free.left, free.right, margin), dy: shift(item.top, item.bottom, free.top, free.bottom, margin) };
}

/** The canvas without the panels: a panel on the left or right edge takes the full height, which keeps the rule simple and never hides an item behind a short panel. */
export function freeArea(canvas: Rect, panels: readonly (Rect | undefined)[]): Rect {
  const mid = (canvas.left + canvas.right) / 2;
  let { left, right } = canvas;
  for (const p of panels) {
    if (!p || p.right <= p.left || p.bottom <= p.top) continue;
    if (p.left < mid && p.right > left) left = Math.min(Math.max(left, p.right), canvas.right);
    else if (p.left >= mid && p.left < right) right = Math.max(Math.min(right, p.left), canvas.left);
  }
  // Panels that leave almost nothing are ignored: the whole canvas is better than none.
  return right - left < 120 ? canvas : { left, top: canvas.top, right, bottom: canvas.bottom };
}

/** The view that shows all of `content` in the middle of `free`, never enlarged; the margin round it is `margin` px. */
export function fitIn(content: { x: number; y: number; w: number; h: number }, free: Rect, margin = 20): { x: number; y: number; k: number } {
  const w = free.right - free.left, h = free.bottom - free.top;
  const k = Math.max(0.01, Math.min(1, (w - 2 * margin) / Math.max(1, content.w), (h - 2 * margin) / Math.max(1, content.h)));
  return { k, x: free.left + (w - content.w * k) / 2 - content.x * k, y: free.top + (h - content.h * k) / 2 - content.y * k };
}
