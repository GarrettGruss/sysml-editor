/**
 * Arrange the selected nodes in a row, a column or a grid, and give them the same size (D111): layout-only plans over the
 * scene's boxes, like `align.ts`. No DOM. Ports slide on their owner's border and nodes inside a selected parent move with
 * it, so neither is placed on its own.
 */
import { Scene, type Plan, type SceneItem } from "./interaction.js";

export type ArrangeMode = "row" | "column" | "grid";
export type SameSizeMode = "width" | "height" | "both";
/** Space kept between arranged nodes. */
export const ARRANGE_GAP = 24;

function movable(scene: Scene, ids: Iterable<string>): SceneItem[] {
  const set = new Set(ids);
  return [...set].flatMap((id) => {
    const it = scene.get(id);
    return it && it.owner === undefined && !scene.hasAncestorIn(id, set) ? [it] : [];
  });
}

/** Row: left to right in the order they are now, tops aligned to the topmost. Column: top to bottom, lefts aligned to the leftmost. Grid: reading order in about square rows. Needs two nodes. */
export function planArrange(scene: Scene, ids: Iterable<string>, mode: ArrangeMode, gap = ARRANGE_GAP): Plan {
  const items = movable(scene, ids);
  const plan: Plan = new Map();
  if (items.length < 2) return plan;
  const left = Math.min(...items.map((i) => i.abs.x));
  const top = Math.min(...items.map((i) => i.abs.y));
  const put = (it: SceneItem, x: number, y: number) => plan.set(it.id, { x: it.rel.x + (x - it.abs.x), y: it.rel.y + (y - it.abs.y) });
  if (mode === "row") {
    let at = left;
    for (const it of [...items].sort((a, b) => a.abs.x - b.abs.x || a.abs.y - b.abs.y)) { put(it, at, top); at += it.abs.w + gap; }
  } else if (mode === "column") {
    let at = top;
    for (const it of [...items].sort((a, b) => a.abs.y - b.abs.y || a.abs.x - b.abs.x)) { put(it, left, at); at += it.abs.h + gap; }
  } else {
    const cols = Math.ceil(Math.sqrt(items.length));
    const ordered = [...items].sort((a, b) => a.abs.y - b.abs.y || a.abs.x - b.abs.x);
    const rows = Math.ceil(ordered.length / cols);
    const colW = Array.from({ length: cols }, (_, c) => Math.max(0, ...ordered.filter((_, i) => i % cols === c).map((i) => i.abs.w)));
    const rowH = Array.from({ length: rows }, (_, r) => Math.max(0, ...ordered.slice(r * cols, r * cols + cols).map((i) => i.abs.h)));
    ordered.forEach((it, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      put(it, left + colW.slice(0, c).reduce((s, w) => s + w + gap, 0), top + rowH.slice(0, r).reduce((s, h) => s + h + gap, 0));
    });
  }
  return plan;
}

/** Every selected node gets the largest width and/or height among them (never below its own minimum); the top-left corner stays. Ports go with their owner's border. Needs two nodes. */
export function planSameSize(scene: Scene, ids: Iterable<string>, mode: SameSizeMode): Plan {
  const items = movable(scene, ids);
  const plan: Plan = new Map();
  if (items.length < 2) return plan;
  const w = Math.max(...items.map((i) => i.rel.w)), h = Math.max(...items.map((i) => i.rel.h));
  for (const it of items) {
    const nw = mode === "height" ? it.rel.w : Math.max(w, it.min.w), nh = mode === "width" ? it.rel.h : Math.max(h, it.min.h);
    if (nw === it.rel.w && nh === it.rel.h) continue;
    plan.set(it.id, { x: it.rel.x, y: it.rel.y, w: nw, h: nh });
    for (const p of scene.ports(it.id)) {
      const lo = it.headerH;
      const left = p.rel.x + p.rel.w / 2 < it.rel.w / 2;
      plan.set(p.id, { x: left ? -p.rel.w / 2 : nw - p.rel.w / 2, y: Math.min(Math.max(p.rel.y, lo), Math.max(lo, nh - p.rel.h)) });
    }
  }
  return plan;
}
