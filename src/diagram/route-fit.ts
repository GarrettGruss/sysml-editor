/** The rule that keeps or discards a stored edge route: shared by the webview renderer and read_diagram. Pure, no `vscode` or DOM. */
export interface Box { x: number; y: number; w: number; h: number }
export interface Pt { x: number; y: number }

const eq = (a: number, b: number) => Math.abs(a - b) < 0.01;

/** Whether `inner` lies inside `outer`. */
export const contains = (outer: Box, inner: Box, tol = 0.5): boolean =>
  inner.x >= outer.x - tol && inner.y >= outer.y - tol && inner.x + inner.w <= outer.x + outer.w + tol && inner.y + inner.h <= outer.y + outer.h + tol;

export const onBorder = (p: Pt, b: Box, tol: number): boolean => {
  const inX = p.x >= b.x - tol && p.x <= b.x + b.w + tol;
  const inY = p.y >= b.y - tol && p.y <= b.y + b.h + tol;
  return inX && inY && (Math.abs(p.x - b.x) <= tol || Math.abs(p.x - b.x - b.w) <= tol || Math.abs(p.y - b.y) <= tol || Math.abs(p.y - b.y - b.h) <= tol);
};

export const isOrthogonal = (pts: readonly Pt[]): boolean => pts.every((p, i) => i === 0 || eq(p.x, pts[i - 1]!.x) || eq(p.y, pts[i - 1]!.y));

/** Whether an axis-aligned segment passes through the interior of a box (a 1 px rim does not count). */
export function segmentThroughBox(p: Pt, q: Pt, box: Box, rim = 1): boolean {
  const x0 = box.x + rim, y0 = box.y + rim, x1 = box.x + box.w - rim, y1 = box.y + box.h - rim;
  if (x1 <= x0 || y1 <= y0) return false;
  const lx = Math.min(p.x, q.x), hx = Math.max(p.x, q.x), ly = Math.min(p.y, q.y), hy = Math.max(p.y, q.y);
  return hx > x0 && lx < x1 && hy > y0 && ly < y1;
}

export const routeThroughBox = (pts: readonly Pt[], box: Box): boolean => pts.some((p, i) => i > 0 && segmentThroughBox(pts[i - 1]!, p, box));

/** A stored or computed route is kept only while it still joins the borders of the two end boxes. */
export function routeFits(pts: readonly Pt[] | undefined, src: Box, tgt: Box, tol = 1.5, tolTgt = tol): pts is Pt[] {
  if (!pts || pts.length < 2 || !pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) return false;
  if (!isOrthogonal(pts)) return false;
  if (!onBorder(pts[0]!, src, tol) || !onBorder(pts[pts.length - 1]!, tgt, tolTgt)) return false;
  const nested = contains(src, tgt) || contains(tgt, src);
  return nested || (!routeThroughBox(pts, src) && !routeThroughBox(pts, tgt));
}

