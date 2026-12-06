/**
 * Lasso select (design D123, issue 404): hit tests of a freehand loop against node rectangles, ellipses and line routes.
 * A shape is selected when the loop area and the shape intersect; it need not lie inside. Pure geometry, no DOM.
 */
import type { Box, Pt } from "./geometry.js";

export interface LassoNode {
  id: string;
  box: Box;
  shape?: "rect" | "ellipse";
}

export interface LassoEdge {
  id: string;
  points: readonly Pt[];
}

/** A loop needs at least this many points to enclose an area. */
export const MIN_LASSO_POINTS = 3;

/** True when `p` lies inside the closed polygon (even-odd rule). */
export function pointInPolygon(p: Pt, poly: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** True when the segments a-b and c-d share a point (touching counts). */
export function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  const on = (p: Pt, q: Pt, r: Pt) => Math.min(p.x, q.x) <= r.x && r.x <= Math.max(p.x, q.x) && Math.min(p.y, q.y) <= r.y && r.y <= Math.max(p.y, q.y);
  return (d1 === 0 && on(c, d, a)) || (d2 === 0 && on(c, d, b)) || (d3 === 0 && on(a, b, c)) || (d4 === 0 && on(a, b, d));
}

/** The edges of the closed polygon as segments. */
function sides(poly: readonly Pt[]): [Pt, Pt][] {
  return poly.map((p, i) => [p, poly[(i + 1) % poly.length]!]);
}

export function polygonIntersectsRect(poly: readonly Pt[], r: Box): boolean {
  if (poly.length < MIN_LASSO_POINTS) return false;
  const corners: Pt[] = [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }];
  if (corners.some((c) => pointInPolygon(c, poly))) return true;
  if (poly.some((p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h)) return true;
  const rs = sides(corners);
  return sides(poly).some(([a, b]) => rs.some(([c, d]) => segmentsIntersect(a, b, c, d)));
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** The ellipse inscribed in `r` against the loop area: the plane is scaled so the ellipse becomes a circle. */
export function polygonIntersectsEllipse(poly: readonly Pt[], r: Box): boolean {
  if (poly.length < MIN_LASSO_POINTS || r.w <= 0 || r.h <= 0) return false;
  const rx = r.w / 2, ry = r.h / 2;
  const c = { x: r.x + rx, y: r.y + ry };
  const q = poly.map((p) => ({ x: (p.x - c.x) / rx, y: (p.y - c.y) / ry }));
  if (pointInPolygon({ x: 0, y: 0 }, q)) return true;
  return sides(q).some(([a, b]) => distToSegment({ x: 0, y: 0 }, a, b) <= 1);
}

/** A line route against the loop area: any point of the route inside the loop, or any segment crossing it. */
export function polygonIntersectsPolyline(poly: readonly Pt[], pts: readonly Pt[]): boolean {
  if (poly.length < MIN_LASSO_POINTS || pts.length === 0) return false;
  if (pts.some((p) => pointInPolygon(p, poly))) return true;
  const ps = sides(poly);
  for (let i = 0; i + 1 < pts.length; i++) if (ps.some(([a, b]) => segmentsIntersect(a, b, pts[i]!, pts[i + 1]!))) return true;
  return false;
}

/** Ids of the nodes and lines the loop touches. */
export function lassoSelect(poly: readonly Pt[], nodes: readonly LassoNode[], edges: readonly LassoEdge[]): { nodes: string[]; edges: string[] } {
  return {
    nodes: nodes.filter((n) => (n.shape === "ellipse" ? polygonIntersectsEllipse(poly, n.box) : polygonIntersectsRect(poly, n.box))).map((n) => n.id),
    edges: edges.filter((e) => polygonIntersectsPolyline(poly, e.points)).map((e) => e.id),
  };
}

/** Appends `p` unless it is closer than `minDist` to the last point (a freehand loop would otherwise collect a point per pixel). */
export function addLoopPoint(loop: Pt[], p: Pt, minDist: number): boolean {
  const last = loop[loop.length - 1];
  if (last && Math.hypot(p.x - last.x, p.y - last.y) < minDist) return false;
  loop.push(p);
  return true;
}
