/**
 * The outline of layout groups (add-layout-groups D210, D217). A group with `hull: "dashed"` is drawn always, with its title, and is part of
 * exports. Any other group is drawn faintly only while one of its nodes is selected, so the user sees what is grouped; exports have no
 * selection, so they leave it out. No DOM.
 */
import { resolveGroups } from "../../shared/diagram-groups.js";
import { groupName, nodesOf } from "../../diagram/groups.js";
import type { ViewModel } from "../../diagram/view-model.js";
import type { Box, Measure, Pt } from "./geometry.js";
import { HULL_PAD, HULL_TITLE, outlineBoxes } from "./layout-groups.js";
import { labelOnRoute, rectsOverlap } from "./routing.js";

export interface Hull {
  id: string;
  title: string;
  box: Box;
  /** Drawn whatever the selection (the file asks for it). */
  always: boolean;
  /** The nodes in the group, also those of the groups in it. */
  members: readonly string[];
}

/** The hulls to draw, outer groups first. */
export function groupHulls(vm: ViewModel, abs: ReadonlyMap<string, Box>, selected: ReadonlySet<string>): Hull[] {
  if (!vm.groups?.length || vm.kind === "sequence" || vm.swimlanes) return [];
  const { groups } = resolveGroups(vm.groups, vm.nodes.map((n) => ({ id: n.id, ...((n.attachedTo ?? n.parent) !== undefined ? { parent: (n.attachedTo ?? n.parent)! } : {}) })));
  const boxes = outlineBoxes(groups, abs, (g) => g.hull === "dashed" || nodesOf(groups, g.id).some((n) => selected.has(n)));
  return groups.flatMap((g) => { const box = boxes.get(g.id); return box ? [{ id: g.id, title: groupName(g), always: g.hull === "dashed", box, members: nodesOf(groups, g.id) }] : []; })
    .sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h || b.members.length - a.members.length);
}

/** What a title keeps off: boxes (nodes, headers, labels, other titles) and lines. */
export interface TitleRoom { boxes: readonly Box[]; routes: readonly (readonly Pt[])[] }

/**
 * The title of an outline, on its title line: at the left, or further right where a line or a node is in the way, and cut when it is wider
 * than the outline. A faint outline has no room of its own in the layout: without a clear place it has no title (Properties names it).
 */
export function hullTitle(h: Hull, measure: Measure, room: TitleRoom): { text: string; x: number; y: number; box: Box } | undefined {
  const max = h.box.w - 2 * HULL_PAD;
  let t = h.title;
  if (measure(t, "small") > max) { while (t.length > 1 && measure(t + "\u2026", "small") > max) t = t.slice(0, -1); t = t.trimEnd() + "\u2026"; }
  const w = measure(t, "small"), x0 = h.box.x + HULL_PAD, x1 = Math.max(x0, h.box.x + h.box.w - HULL_PAD - w);
  const at = (x: number): Box => ({ x, y: h.box.y + 5, w, h: HULL_TITLE - 2 });
  let best: { b: Box; cost: number } | undefined;
  for (let x = x0; x <= x1; x += 8) {
    const b = at(x), pad = { x: b.x - 2, y: b.y, w: b.w + 4, h: b.h };
    const cost = 10 * room.boxes.filter((o) => rectsOverlap(o, pad)).length + room.routes.filter((r) => labelOnRoute(pad, r)).length;
    if (!best || cost < best.cost) best = { b, cost };
    if (cost === 0) break;
  }
  if (!best || (best.cost > 0 && !h.always)) return undefined;
  return { text: t, x: best.b.x, y: best.b.y + 11, box: best.b };
}

/** Distance from `p` to the border of `b`, whichever side of it `p` is on. */
function borderDistance(b: Box, p: Pt): number {
  const dx = Math.max(b.x - p.x, 0, p.x - (b.x + b.w)), dy = Math.max(b.y - p.y, 0, p.y - (b.y + b.h));
  if (dx > 0 || dy > 0) return Math.hypot(dx, dy);
  return Math.min(p.x - b.x, b.x + b.w - p.x, p.y - b.y, b.y + b.h - p.y);
}

/**
 * The outline under a point (#1029): a drawn outline within `reach` of its border or on its title, else the border of the frame within
 * `reach`. Of nested outlines the nearest wins, the inner one on a tie; an outline wins over the frame. `hulls` lists outer groups first.
 * What lies on top of an outline (nodes, lines, labels) is the caller's: it asks only where nothing else is.
 */
export function outlineAt(p: Pt, hulls: readonly { id: string; box: Box; title?: Box }[], frame: Box | undefined, reach: number): { group: string; title: boolean } | { frame: true } | undefined {
  let best: { id: string; d: number; title: boolean } | undefined;
  for (const h of hulls) {
    const t = h.title, onTitle = t !== undefined && p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h;
    const d = onTitle ? 0 : borderDistance(h.box, p);
    if (d <= reach && (!best || d <= best.d)) best = { id: h.id, d, title: onTitle };
  }
  if (best) return { group: best.id, title: best.title };
  if (frame && borderDistance(frame, p) <= reach) return { frame: true };
  return undefined;
}
