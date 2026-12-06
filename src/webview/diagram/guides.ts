/**
 * Helper lines (D111): while nodes are dragged, their edges and centres line up with those of the neighbouring nodes. A pure
 * function over the scene and the move's plan: it returns the plan nudged onto the nearest alignment (within `GUIDE_RANGE`)
 * and the lines to draw. No DOM.
 */
import type { Box } from "./geometry.js";
import type { Plan, Scene } from "./interaction.js";

export const GUIDE_RANGE = 5;

/** A line to draw: `x` is a vertical line at x from `from` to `to` (y values); `y` a horizontal one. */
export interface Guide { axis: "x" | "y"; at: number; from: number; to: number }

const xs = (b: Box) => [b.x, b.x + b.w / 2, b.x + b.w];
const ys = (b: Box) => [b.y, b.y + b.h / 2, b.y + b.h];

/** The boxes (absolute) the moved nodes will have: only those the plan moves on their own, ports excepted. */
function moved(scene: Scene, plan: Plan, ids: readonly string[]): Box[] {
  const set = new Set(ids);
  return ids.flatMap((id) => {
    const it = scene.get(id), p = plan.get(id);
    if (!it || !p || it.owner !== undefined || scene.hasAncestorIn(id, set)) return [];
    return [{ x: it.abs.x + (p.x - it.rel.x), y: it.abs.y + (p.y - it.rel.y), w: it.abs.w, h: it.abs.h }];
  });
}

export function applyGuides(scene: Scene, ids: readonly string[], plan: Plan, range = GUIDE_RANGE): { plan: Plan; guides: Guide[] } {
  const boxes = moved(scene, plan, ids);
  if (!boxes.length) return { plan, guides: [] };
  const set = new Set(ids);
  const others = scene.items.filter((i) => i.owner === undefined && !set.has(i.id) && !scene.hasAncestorIn(i.id, set)).map((i) => i.abs);
  const left = Math.min(...boxes.map((b) => b.x)), top = Math.min(...boxes.map((b) => b.y));
  const group = { x: left, y: top, w: Math.max(...boxes.map((b) => b.x + b.w)) - left, h: Math.max(...boxes.map((b) => b.y + b.h)) - top };
  const best = (mine: number[], theirs: (o: Box) => number[]): number => {
    let d = 0, bd = range + 1;
    for (const o of others) for (const t of theirs(o)) for (const m of mine) if (Math.abs(t - m) < bd) { bd = Math.abs(t - m); d = t - m; }
    return bd <= range ? d : 0;
  };
  const dx = best(xs(group), xs), dy = best(ys(group), ys);
  const next: Plan = new Map(plan);
  if (dx || dy) for (const id of ids) {
    const p = plan.get(id), it = scene.get(id);
    if (p && it && it.owner === undefined && !scene.hasAncestorIn(id, set)) next.set(id, { ...p, x: p.x + dx, y: p.y + dy });
  }
  const now = { x: group.x + dx, y: group.y + dy, w: group.w, h: group.h };
  const guides: Guide[] = [];
  for (const m of xs(now)) {
    const hit = others.filter((o) => xs(o).some((t) => Math.abs(t - m) < 0.5));
    if (hit.length) guides.push({ axis: "x", at: m, from: Math.min(now.y, ...hit.map((o) => o.y)), to: Math.max(now.y + now.h, ...hit.map((o) => o.y + o.h)) });
  }
  for (const m of ys(now)) {
    const hit = others.filter((o) => ys(o).some((t) => Math.abs(t - m) < 0.5));
    if (hit.length) guides.push({ axis: "y", at: m, from: Math.min(now.x, ...hit.map((o) => o.x)), to: Math.max(now.x + now.w, ...hit.map((o) => o.x + o.w)) });
  }
  return { plan: next, guides };
}
