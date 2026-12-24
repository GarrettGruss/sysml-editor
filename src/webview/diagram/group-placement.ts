/**
 * A change of the layout groups on a diagram that is already arranged (add-layout-groups D217): only the groups that changed are laid
 * out, each where it stands. A node outside them moves only when a group needs its place, by the shortest way; every other node keeps
 * its place and every line that is not concerned its route. No DOM: ELK and text measuring are injected.
 */
import { chainOf, nodesOf } from "../../diagram/groups.js";
import type { EdgePoints, NodeBox } from "../../diagram/protocol.js";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";
import { resolveGroups, type DiagramGroup } from "../../shared/diagram-groups.js";
import { PAD, absoluteBoxes, describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import { isByHand, keepRoutes } from "./keep-routes.js";
import { outlineBoxes } from "./layout-groups.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { routeHitsBox } from "./selection-layout.js";
import { buildSvg, mergeCandidates } from "./svg.js";

/** A node nearer to a group than this is moved away from it (TBR). */
const TOO_NEAR = 12;
/** The space it then gets (TBR). */
const CLEAR = 40;

type Dir = "left" | "right" | "up" | "down";

/** What moves as one at a level: a node, or a group with all its members there. */
export interface Block { ids: string[]; box: Box; fixed?: boolean }

const near = (a: Box, b: Box, gap: number) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
const union = (bs: readonly Box[]): Box => { const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y)); return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }; };

/**
 * Make room for `mover`: each block in its way goes the shortest way out of it, and takes on what stands in its own way in the same
 * direction. A fixed block stays: a moving one passes it. `dirs`: a container has room to the right and below only. Changes the boxes.
 */
export function makeRoom(mover: Block, others: readonly Block[], dirs: readonly Dir[]): void {
  const by = (from: Box, b: Box, dir: Dir): number => (dir === "right" ? from.x + from.w + CLEAR - b.x : dir === "left" ? b.x + b.w + CLEAR - from.x : dir === "down" ? from.y + from.h + CLEAR - b.y : b.y + b.h + CLEAR - from.y);
  const queue: { from: Block; dir?: Dir }[] = [{ from: mover }];
  for (let i = 0; queue.length && i < 5000; i++) {
    const { from, dir } = queue.shift()!;
    for (const o of others) {
      if (o === from || o.fixed || !near(from.box, o.box, TOO_NEAR)) continue;
      const d = dir ?? dirs.reduce((a, b) => (by(from.box, o.box, b) < by(from.box, o.box, a) ? b : a));
      const move = (to: Box) => { const n = by(to, o.box, d); o.box = { ...o.box, x: o.box.x + (d === "right" ? n : d === "left" ? -n : 0), y: o.box.y + (d === "down" ? n : d === "up" ? -n : 0) }; };
      move(from.box);
      for (let k = 0; k < others.length; k++) { const wall = others.find((w) => w.fixed && near(w.box, o.box, 0)); if (!wall) break; move(wall.box); }
      queue.push({ from: o, dir: d });
    }
  }
}

export interface GroupPlacement {
  /** The boxes that changed, relative to the parent; empty when the change needs no layout (a title, a group dissolved). */
  boxes: NodeBox[];
  /** The route of every line that is stored. */
  edges: EdgePoints[];
  /** Members laid out anew: they lose the mark of a node placed by hand. */
  replaced: string[];
  /** The lines routed by hand that keep their route (#1073), and how many have to be drawn again. */
  keptRoutes: string[];
  redrawnRoutes: number;
}

/** The groups of `next` that are to be laid out: the outermost one round each group whose members, arrangement or outline changed. */
export function changedRoots(before: readonly DiagramGroup[], next: readonly DiagramGroup[]): DiagramGroup[] {
  const key = (g: DiagramGroup | undefined) => g && JSON.stringify([g.members, g.layout?.algorithm, g.layout?.direction, g.layout?.order, g.hull === "dashed"]);
  const roots = new Set<DiagramGroup>();
  for (const g of next) if (key(g) !== key(before.find((b) => b.id === g.id))) roots.add(chainOf(next, g.id).at(-1) ?? g);
  return [...roots];
}

/** `next` is the diagram with the new groups, `rel` the boxes as drawn now (relative to the parent). */
export async function placeGroups(before: readonly DiagramGroup[] | undefined, next: ViewModel, rel0: ReadonlyMap<string, Box>, elk: ElkLike, measure: Measure): Promise<GroupPlacement> {
  const none: GroupPlacement = { boxes: [], edges: [], replaced: [], keptRoutes: [], redrawnRoutes: 0 };
  if (next.kind === "sequence" || next.swimlanes) return none;
  const byId = new Map(next.nodes.map((n) => [n.id, n] as const));
  const up = (id: string): string | undefined => { const n = byId.get(id), p = n?.attachedTo ?? n?.parent; return p !== undefined && byId.has(p) ? p : undefined; };
  const chain = (id: string): string[] => { const out: string[] = []; for (let p = up(id); p !== undefined && out.length < 100; p = up(p)) out.push(p); return out; };
  const resolve = (gs: readonly DiagramGroup[] | undefined) => resolveGroups(gs, next.nodes.map((n) => { const p = up(n.id); return { id: n.id, ...(p !== undefined ? { parent: p } : {}) }; })).groups;
  const old = resolve(before), groups = resolve(next.groups);
  const roots = changedRoots(old, groups);
  if (!roots.length) return none;

  /** The container a group stands in and what it arranges there: its members, or the nodes that hold them (D212). */
  const unitsOf = (g: DiagramGroup): { at: string | undefined; units: string[] } => {
    const nodes = nodesOf(groups, g.id).map((n) => (byId.get(n)?.attachedTo !== undefined ? up(n) ?? n : n));
    const chains = nodes.map(chain);
    const at = chains[0]?.find((c) => chains.every((x) => x.includes(c)));
    return { at, units: [...new Set(nodes.map((n, i) => { const c = chains[i]!, k = at === undefined ? c.length : c.indexOf(at); return k > 0 ? c[k - 1]! : n; }))] };
  };
  const inTree = (root: DiagramGroup) => groups.filter((g) => g === root || chainOf(groups, g.id).includes(root));
  const dashed = (abs: ReadonlyMap<string, Box>) => outlineBoxes(groups, abs, (g) => g.hull === "dashed");
  const outer = groups.filter((g) => !chainOf(groups, g.id).length);

  let rel = new Map(rel0);
  const loose = new Set<string>();
  for (const root of roots) {
    const { at, units } = unitsOf(root);
    const free = new Set(inTree(root).flatMap((g) => unitsOf(g).units).filter((id) => !byId.get(id)!.pinned));
    if (!free.size) continue;
    for (const id of free) loose.add(id);
    const isFree = (n: VmNode) => !n.pinned && (free.has(n.id) || (n.attachedTo !== undefined && free.has(n.attachedTo)));
    // Everything else stands where it is, so that the order inside a group looks at where its partners really are.
    const stage: ViewModel = {
      ...next,
      nodes: next.nodes.map((n) => { const b = rel.get(n.id); const { geometry: _g, ...rest } = n; return !b || (isFree(n) && n.attachedTo !== undefined) ? rest : { ...rest, geometry: isFree(n) ? { w: b.w, h: b.h } : { ...b } }; }),
      edges: next.edges.map(({ points: _p, byHand: _h, ...e }) => e),
    };
    const lay = await layoutDiagram(stage, elk, measure);
    const was = new Map(rel);
    for (const n of next.nodes) { const b = lay.boxes.get(n.id); if (b && (isFree(n) || chain(n.id).some((a) => free.has(a)))) rel.set(n.id, { ...b }); }

    // The arrangement goes where the group stood: a changed group keeps its corner, a new one starts at its first member.
    const mates = units.filter((u) => was.has(u));
    const kept = old.some((g) => g.id === root.id) ? mates.filter((u) => { const mine = nodesOf(old, root.id); return mine.some((m) => m === u || chain(m).includes(u)); }) : [];
    const first = nodesOf(groups, groups.some((g) => g.id === root.members[0]) ? root.members[0]! : root.id);
    const lead = kept.length ? kept : mates.filter((u) => (groups.some((g) => g.id === root.members[0]) ? first : first.slice(0, 1)).some((m) => m === u || chain(m).includes(u)));
    const outline = (r: ReadonlyMap<string, Box>): Box => { const abs = absoluteBoxes(next, r), o = at !== undefined ? abs.get(at)! : { x: 0, y: 0 }; const b = union([...units.flatMap((u) => abs.get(u) ?? []), ...inTree(root).flatMap((g) => dashed(abs).get(g.id) ?? [])]); return { ...b, x: b.x - o.x, y: b.y - o.y }; };
    const top = at !== undefined ? describeBox(byId.get(at)!, measure).bodyTop + PAD : 0;
    if (!units.some((u) => byId.get(u)!.pinned) && lead.length) {
      const want = union(lead.map((u) => was.get(u)!)), now = union(units.map((u) => rel.get(u)!)), out = outline(rel);
      let dx = Math.round(want.x - now.x), dy = Math.round(want.y - now.y);
      if (at !== undefined) { dx = Math.max(dx, Math.ceil(PAD - out.x)); dy = Math.max(dy, Math.ceil(top - out.y)); }
      // Beside a pinned node, not over it: to the right of it.
      const walls = next.nodes.filter((n) => n.pinned && n.attachedTo === undefined && up(n.id) === at && !units.includes(n.id)).map((n) => rel.get(n.id)!);
      for (let i = 0; i <= walls.length; i++) { const hit = walls.find((w) => near({ ...out, x: out.x + dx, y: out.y + dy }, w, TOO_NEAR)); if (!hit) break; dx = Math.ceil(hit.x + hit.w + CLEAR - out.x); }
      for (const u of units) { const b = rel.get(u)!; rel.set(u, { ...b, x: b.x + dx, y: b.y + dy }); }
    }

    // Room at this level; a container that grew for it needs room at its own level, and so on up.
    let mover: Block = { ids: units, box: outline(rel) };
    for (let pid = at; ; pid = up(pid)) {
      const abs = absoluteBoxes(next, rel), o = pid !== undefined ? abs.get(pid)! : { x: 0, y: 0 };
      const taken = new Set(mover.ids), blocks: Block[] = [];
      const outlines = dashed(abs);
      const level = next.nodes.filter((n) => n.attachedTo === undefined && up(n.id) === pid && rel.has(n.id));
      for (const g of outer) {
        const { at: gAt, units: us } = unitsOf(g);
        if (gAt !== pid || us.some((u) => taken.has(u))) continue;
        const b = union([...us.flatMap((u) => abs.get(u) ?? []), ...groups.filter((x) => x === g || chainOf(groups, x.id).includes(g)).flatMap((x) => outlines.get(x.id) ?? [])]);
        blocks.push({ ids: us, box: { ...b, x: b.x - o.x, y: b.y - o.y }, fixed: us.some((u) => byId.get(u)!.pinned) });
        for (const u of us) taken.add(u);
      }
      for (const n of level) if (!taken.has(n.id)) blocks.push({ ids: [n.id], box: { ...rel.get(n.id)! }, fixed: n.pinned === true });
      const from = blocks.map((b) => ({ x: b.box.x, y: b.box.y }));
      makeRoom(mover, blocks, pid === undefined ? ["right", "down", "left", "up"] : ["right", "down"]);
      blocks.forEach((b, i) => { const dx = Math.round(b.box.x - from[i]!.x), dy = Math.round(b.box.y - from[i]!.y); if (dx || dy) for (const u of b.ids) { const r = rel.get(u)!; rel.set(u, { ...r, x: r.x + dx, y: r.y + dy }); } });
      if (pid === undefined) break;
      const all = union([mover.box, ...blocks.map((b) => b.box)]), box = rel.get(pid)!;
      const grown = { ...box, w: Math.max(box.w, Math.ceil(all.x + all.w + PAD)), h: Math.max(box.h, Math.ceil(all.y + all.h + PAD)) };
      if (grown.w === box.w && grown.h === box.h) break;
      rel.set(pid, grown);
      // Ports on the borders that moved go with them.
      for (const p of next.nodes) {
        const b = p.attachedTo === pid ? rel.get(p.id) : undefined;
        if (!b) continue;
        const right = Math.abs(b.x + b.w / 2 - box.w) <= b.w, bottom = Math.abs(b.y + b.h / 2 - box.h) <= b.h;
        rel.set(p.id, { ...b, x: b.x + (right ? grown.w - box.w : 0), y: b.y + (bottom ? grown.h - box.h : 0) });
      }
      mover = { ids: [pid], box: grown };
    }
  }

  // Lines: a route stays when nothing at it moved; one between two nodes that moved together moves with them; the others are routed anew.
  const abs0 = absoluteBoxes(next, rel0), abs1 = absoluteBoxes(next, rel);
  const delta = (id: string): Pt | undefined => { const a = abs0.get(id), b = abs1.get(id); return a && b && a.w === b.w && a.h === b.h ? { x: b.x - a.x, y: b.y - a.y } : undefined; };
  const inLoose = (id: string) => loose.has(id) || chain(id).some((a) => loose.has(a));
  const moved = next.nodes.flatMap((n) => { const d = delta(n.id), b = abs1.get(n.id); return b && n.attachedTo === undefined && (!d || d.x || d.y || inLoose(n.id)) ? [{ id: n.id, box: b }] : []; });
  const stays = new Map<string, Pt[]>();
  for (const e of next.edges) {
    if (!e.points?.length || isByHand(e)) continue;
    const a = delta(e.source), b = delta(e.target);
    if (!a || !b || a.x !== b.x || a.y !== b.y || ((a.x || a.y) && (inLoose(e.source) || inLoose(e.target)))) continue;
    const pts = e.points.map((p) => ({ x: p.x + a.x, y: p.y + a.y }));
    const ends = new Set([e.source, e.target, ...chain(e.source), ...chain(e.target)]);
    if (moved.some((m) => !ends.has(m.id) && routeHitsBox(pts, m.box))) continue;
    stays.set(e.id, pts);
  }
  const { kept, redrawn } = keepRoutes(next, abs0, abs1, stays);
  for (const [id, r] of kept) stays.set(id, r);
  const placed: ViewModel = {
    ...next,
    nodes: next.nodes.map((n) => { const b = rel.get(n.id); return b ? { ...n, geometry: { ...b } } : n; }),
    edges: next.edges.map(({ points: _p, byHand: _h, ...e }) => { const p = stays.get(e.id); return p ? { ...e, points: p, ...(kept.has(e.id) ? { byHand: true } : {}) } : e; }),
  };
  const lay = await layoutDiagram(placed, elk, measure);
  const svg = buildSvg(placed, lay.boxes, measure, {}, { routes: lay.routes });
  const merged = mergeCandidates(placed);
  const same = (a: Box | undefined, b: Box) => a !== undefined && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
  return {
    boxes: next.nodes.flatMap((n) => { const b = lay.boxes.get(n.id); return b && !same(rel0.get(n.id), b) ? [{ id: n.id, x: b.x, y: b.y, w: b.w, h: b.h }] : []; }),
    edges: next.edges.flatMap((e) => { const p = stays.get(e.id) ?? (merged.has(e.id) ? undefined : svg.routes.get(e.id)); return p && p.length >= 2 ? [{ id: e.id, points: p.map((q) => ({ x: q.x, y: q.y })) }] : []; }),
    replaced: next.nodes.filter((n) => n.placed && loose.has(n.id)).map((n) => n.id),
    keptRoutes: [...kept.keys()], redrawnRoutes: redrawn.length,
  };
}
