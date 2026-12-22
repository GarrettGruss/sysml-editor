/**
 * The router for lines that no level of the layout routed: lines between layout groups, and the lines of a hub (add-layout-groups D214,
 * D220). It routes a set of lines together on one grid, so that a line can make way for another one:
 *  - lines between the same two nodes are one bundle: they are routed once and drawn side by side;
 *  - a route is the cheapest way through the grid. Crossing another line costs far more than a detour, running close to another line
 *    or along a border costs per px, and a node or the frame the line must stay in cannot be crossed at all;
 *  - every line is then taken out and routed again among all the others, and two lines that still cross are tried in the other order.
 *    A change is kept only when the sum of all costs falls, so this ends.
 * The work is limited by a count of steps, never by time: the same diagram always gets the same lines. No DOM, no `vscode`.
 */
import type { Box, Pt } from "./geometry.js";
import { boxRouteDist, clean } from "./routing.js";
import { SETBACK } from "./routing-intents.js";

export type Side = "L" | "R" | "U" | "D";

/** Distance between the lines of one bundle, and the least distance wanted between any two parallel lines. */
export const LINE_PITCH = 16;
/** An end this near to the middle of a pin seems to be a flow from (or to) that pin: half the pin, half an arrowhead and a gap (TBR). */
const PIN_CLEAR = 16;
/** Lines keep this far from nodes. */
const NODE_CLEAR = 8;
/** Another line nearer than this to a label, compared with the label's own line, makes it unclear which line the label names (TBR). */
export const LABEL_MARGIN = 6;

// Costs, in px of extra length (TBR).
const CROSS = 600, BEND = 40, OVERLAP = 60, CLOSE = 5, NEAR = 0.2, BESIDE_NODE = 0.5, ALONG_BORDER = 25, OUTSIDE = 4, THROUGH_LABEL = 12, OFF_CENTRE = 1, SHORT_STUB = 60;
/** The most grid points; a larger drawing gets a coarser grid. */
const MAX_CELLS = 45_000;
/** Steps the improving rounds may take after every line has a route. */
const MAX_STEPS = 1_000_000;
const ROUNDS = 5;
/** A line on the canvas runs at most this far outside the nodes: an exported picture has a margin of 24 px. */
const OUTSIDE_MAX = 16;

/** Where a line may meet a node: each side with the range its end may take, or the exact places. */
export interface EndSide { side: Side; lo: number; hi: number; at?: readonly number[]; /** Places an end keeps `PIN_CLEAR` off: the pins on this side. */ off?: readonly number[] }
export interface RouterEnd { id: string; box: Box; sides: readonly EndSide[]; /** Heights an end keeps off (compartment dividers). */ avoid?: readonly number[] }
export interface RouterLine {
  id: string;
  src: RouterEnd;
  tgt: RouterEnd;
  /** The line never leaves this box (the inside of the container both ends stand in). */
  within?: Box;
  /** Obstacles by index in `RouterInput.obstacles` that this line may cross (what holds its ends). */
  free: ReadonlySet<number>;
  label?: { w: number; h: number };
}
export interface RouterInput {
  obstacles: readonly Box[];
  lines: readonly RouterLine[];
  /** Borders a line may cross but not follow: frames of containers, dashed hulls. */
  borders: readonly Box[];
  /** What labels keep off and lines may cross: the borders of swimlanes. */
  labelsOff?: readonly Box[];
  /** Lines that stay as they are. */
  fixed: readonly (readonly Pt[])[];
  /** The drawing: running outside it costs extra. */
  extent: Box;
}

interface Bundle {
  lines: RouterLine[];
  /** Distance between its lines, and half its width. */
  gap: number; hw: number; cls: number;
  blocked: Uint8Array;
  path?: Pt[];
  drawn: Pt[][];
  labels: Box[];
  /** A label has no clear place yet: it holds one that other lines must leave. */
  unclear?: boolean;
}
/** Cost arrays for bundles of one width: the cost of the step to the next grid point right (`h`) and down (`v`). */
interface Costs { hw: number; h: Int32Array; v: Int32Array }

const horizontal = (s: Side) => s === "L" || s === "R";
const OUT: Record<Side, number> = { R: 0, L: 1, D: 2, U: 3 };
const lower = (a: readonly number[], v: number): number => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m]! < v) lo = m + 1; else hi = m; } return lo; };

/** The polyline `o` px to the right of `r` as seen along it; undefined when a stretch is too short to keep its direction. */
export function offsetRoute(r: readonly Pt[], o: number): Pt[] | undefined {
  if (o === 0) return r.map((p) => ({ ...p }));
  const dir = r.slice(1).map((q, i) => ({ x: Math.sign(q.x - r[i]!.x), y: Math.sign(q.y - r[i]!.y) }));
  const out = r.map((p, i) => {
    const a = dir[Math.max(0, i - 1)]!, b = dir[Math.min(dir.length - 1, i)]!;
    // The right-hand normal of each neighbouring stretch; at a corner both apply.
    const one = i === 0 || i === r.length - 1;
    return { x: p.x + o * (one ? -b.y * (i === 0 ? 1 : 0) - a.y * (i === 0 ? 0 : 1) : -a.y - b.y), y: p.y + o * (one ? b.x * (i === 0 ? 1 : 0) + a.x * (i === 0 ? 0 : 1) : a.x + b.x) };
  });
  for (let i = 1; i < out.length; i++) if (Math.sign(Math.round(out[i]!.x - out[i - 1]!.x)) !== dir[i - 1]!.x || Math.sign(Math.round(out[i]!.y - out[i - 1]!.y)) !== dir[i - 1]!.y) return undefined;
  return out;
}

/** Places for a label beside a line: along every stretch it fits on, the longest first, on both sides. */
export function labelSpots(pts: readonly Pt[], w: number, h: number): Box[] {
  const segs = pts.slice(1).map((q, i) => ({ p: pts[i]!, q, len: Math.abs(q.x - pts[i]!.x) + Math.abs(q.y - pts[i]!.y) })).sort((a, b) => b.len - a.len);
  const out: Box[] = [];
  for (const { p, q, len } of segs) {
    const flat = Math.abs(p.y - q.y) < 0.5, need = flat ? w : h;
    if (len < need) continue;
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9]) {
      const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t;
      if (flat ? Math.min(x - Math.min(p.x, q.x), Math.max(p.x, q.x) - x) < w / 2 : Math.min(y - Math.min(p.y, q.y), Math.max(p.y, q.y) - y) < h / 2) continue;
      if (flat) out.push({ x: x - w / 2, y: y - h - 3, w, h }, { x: x - w / 2, y: y + 3, w, h });
      else out.push({ x: x + 8, y: y - h / 2, w, h }, { x: x - w - 8, y: y - h / 2, w, h });
    }
  }
  return out;
}

const meets = (a: Box, b: Box, m: number) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
const inside = (o: Box, b: Box, m = 0) => b.x >= o.x + m && b.y >= o.y + m && b.x + b.w <= o.x + o.w - m && b.y + b.h <= o.y + o.h - m;

/** Route the lines; one that finds no way at all is left out of the result. */
export function routeChannels(inp: RouterInput): Map<string, Pt[]> {
  const out = new Map<string, Pt[]>();
  if (!inp.lines.length) return out;
  const { xs, ys } = grid(inp);
  const W = xs.length, H = ys.length, N = W * H;

  // Bundles: the lines between the same two nodes. An end at one exact place cannot hold several lines side by side.
  const bundles: Bundle[] = [];
  const byPair = new Map<string, Bundle>();
  for (const l of inp.lines) {
    const exact = [l.src, l.tgt].some((e) => e.sides.some((s) => s.at));
    const key = [l.src.id, l.tgt.id].sort().join("\u0000");
    const had = exact ? undefined : byPair.get(key);
    if (had) { had.lines.push(l); continue; }
    const b: Bundle = { lines: [l], gap: 0, hw: 0, cls: 0, blocked: new Uint8Array(0), drawn: [], labels: [] };
    bundles.push(b);
    if (!exact) byPair.set(key, b);
  }
  const classes: Costs[] = [];
  for (const b of bundles) {
    const k = b.lines.length, room = Math.min(...[b.lines[0]!.src.box, b.lines[0]!.tgt.box].flatMap((x) => [x.w, x.h])) - 8;
    b.gap = k > 1 ? Math.max(3, Math.min(LINE_PITCH, Math.floor(room / (k - 1)))) : 0;
    b.hw = (b.gap * (k - 1)) / 2;
    b.cls = classes.findIndex((c) => c.hw === b.hw);
    if (b.cls < 0) b.cls = classes.push(baseCosts(b.hw)) - 1;
    b.blocked = blockedFor(b);
  }

  /** The cost of a step on an empty drawing: its length, more beside a node, along a border and outside the drawing. */
  function baseCosts(hw: number): Costs {
    const h = new Int32Array(N), v = new Int32Array(N);
    const e = inp.extent;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const outX = xs[i]! < e.x - 0.5 || xs[i]! > e.x + e.w + 0.5, outY = ys[j]! < e.y - 0.5 || ys[j]! > e.y + e.h + 0.5;
      const f = 10 * (outX || outY ? 1 + OUTSIDE : 1);
      if (i + 1 < W) h[j * W + i] = Math.round((xs[i + 1]! - xs[i]!) * f);
      if (j + 1 < H) v[j * W + i] = Math.round((ys[j + 1]! - ys[j]!) * f);
    }
    const c = { hw, h, v };
    for (const b of inp.borders) for (const [p, q] of edgesOf(b)) beside(c, p, q, (d) => (d < NODE_CLEAR ? ALONG_BORDER : 0), NODE_CLEAR, 1);
    for (const b of inp.obstacles) for (const [p, q] of edgesOf(b)) beside(c, p, q, (d) => (d < NODE_CLEAR + 6 ? BESIDE_NODE : 0), NODE_CLEAR + 6, 1);
    return c;
  }
  /** Add a cost per px to every step that runs beside the stretch p-q, by its distance from it. */
  function beside(c: Costs, p: Pt, q: Pt, per: (d: number) => number, reach: number, sign: number): void {
    const flat = Math.abs(p.y - q.y) < 0.01, r = reach + c.hw;
    const [along, across, arr] = flat ? [xs, ys, c.h] as const : [ys, xs, c.v] as const;
    const lo = flat ? Math.min(p.x, q.x) : Math.min(p.y, q.y), hi = flat ? Math.max(p.x, q.x) : Math.max(p.y, q.y), at = flat ? p.y : p.x;
    for (let a = lower(across, at - r + 0.01); a < across.length && across[a]! < at + r - 0.01; a++) {
      const cost = per(Math.max(0, Math.abs(across[a]! - at) - c.hw));
      if (!cost) continue;
      for (let i = Math.max(0, lower(along, lo - 4) - 1); i + 1 < along.length && along[i]! < hi + 4; i++) {
        const len = Math.min(along[i + 1]!, hi + 4) - Math.max(along[i]!, lo - 4);
        if (len > 0.5) { const k = flat ? a * W + i : i * W + a; arr[k] = arr[k]! + sign * Math.round(10 * cost * len); }
      }
    }
  }
  /** Add (or take away) one drawn line: what it costs others to cross it, or to run close to it. */
  function mark(r: readonly Pt[], sign: number): void {
    for (const c of classes) for (let m = 1; m < r.length; m++) {
      const p = r[m - 1]!, q = r[m]!;
      beside(c, p, q, (d) => (d < 6 ? OVERLAP : d < LINE_PITCH - 1.5 ? CLOSE : d < 1.5 * LINE_PITCH ? near : 0), 1.5 * LINE_PITCH, sign);
      if (Math.abs(p.y - q.y) < 0.01) {
        // Steps down through this level stretch.
        const j = lower(ys, p.y) - 1, lo = Math.min(p.x, q.x) - c.hw - 0.5, hi = Math.max(p.x, q.x) + c.hw + 0.5;
        if (j >= 0 && j + 1 < H) for (let i = lower(xs, lo); i < W && xs[i]! <= hi; i++) c.v[j * W + i] = c.v[j * W + i]! + sign * 10 * CROSS;
      } else {
        const i = lower(xs, p.x) - 1, lo = Math.min(p.y, q.y) - c.hw - 0.5, hi = Math.max(p.y, q.y) + c.hw + 0.5;
        if (i >= 0 && i + 1 < W) for (let j = lower(ys, lo); j < H && ys[j]! <= hi; j++) c.h[j * W + i] = c.h[j * W + i]! + sign * 10 * CROSS;
      }
    }
  }
  /** Add (or take away) a label: other lines keep off it and far enough from it that it does not seem to be theirs. */
  function markLabel(b: Box, sign: number): void {
    const add = Math.round(10 * THROUGH_LABEL);
    for (const c of classes) {
      const m = LABEL_MARGIN + 3 + c.hw;
      for (let j = lower(ys, b.y - m); j < H && ys[j]! <= b.y + b.h + m; j++) for (let i = lower(xs, b.x - m); i < W && xs[i]! <= b.x + b.w + m; i++) {
        const k = j * W + i;
        if (i + 1 < W) c.h[k] = c.h[k]! + sign * Math.round(add * (xs[i + 1]! - xs[i]!));
        if (j + 1 < H) c.v[k] = c.v[k]! + sign * Math.round(add * (ys[j + 1]! - ys[j]!));
      }
    }
  }
  function blockedFor(b: Bundle): Uint8Array {
    const out = new Uint8Array(N), l = b.lines[0]!, m = NODE_CLEAR + b.hw - 0.01;
    const fill = (o: Box) => { for (let j = lower(ys, o.y - m); j < H && ys[j]! < o.y + o.h + m; j++) out.fill(1, j * W + lower(xs, o.x - m), j * W + Math.max(lower(xs, o.x - m), lower(xs, o.x + o.w + m))); };
    inp.obstacles.forEach((o, i) => { if (!l.free.has(i)) fill(o); });
    fill(l.src.box); fill(l.tgt.box);
    const e = inp.extent, f = l.within ?? { x: e.x - OUTSIDE_MAX, y: e.y - OUTSIDE_MAX, w: e.w + 2 * OUTSIDE_MAX, h: e.h + 2 * OUTSIDE_MAX };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (xs[i]! < f.x + b.hw || xs[i]! > f.x + f.w - b.hw || ys[j]! < f.y + b.hw || ys[j]! > f.y + f.h - b.hw) out[j * W + i] = 1;
    return out;
  }

  // ---- One route ---------------------------------------------------------------------------------------------------------------
  const dist = new Int32Array(N * 4), prev = new Int32Array(N * 4), stamp = new Uint32Array(N * 4);
  let run = 0, steps = 0;
  const heap = new Heap();
  /** The grid points where a bundle may leave (or reach) a node: past the straight stretch at the end, with the cost up to there. */
  const gates = (b: Bundle, e: RouterEnd): { cell: number; side: Side; from: Pt; cost: number }[] => {
    const c = classes[b.cls]!, res: { cell: number; side: Side; from: Pt; cost: number }[] = [];
    for (const s of e.sides) {
      const hz = horizontal(s.side), along = hz ? ys : xs, across = hz ? xs : ys;
      const len = hz ? e.box.h : e.box.w, start = hz ? e.box.y : e.box.x, mid = start + len / 2;
      const lo = Math.min(mid, s.lo + b.hw), hi = Math.max(mid, s.hi - b.hw);
      const edge = s.side === "L" ? e.box.x : s.side === "R" ? e.box.x + e.box.w : s.side === "U" ? e.box.y : e.box.y + e.box.h;
      const outward = s.side === "R" || s.side === "D" ? 1 : -1;
      for (let a = lower(along, lo - 0.6); a < along.length && along[a]! <= hi + 0.6; a++) {
        const v = along[a]!;
        if (s.at && !s.at.some((x) => Math.abs(x - v) < 0.6)) continue;
        if (!s.at && hz && e.avoid?.some((y) => Math.abs(y - v) < 4 + b.hw) && Math.abs(v - mid) > 0.6) continue;
        if (s.off?.some((y) => Math.abs(y - v) < PIN_CLEAR + b.hw)) continue;
        const at = (d: number) => (outward > 0 ? lower(across, edge + d - 0.01) : lower(across, edge - d + 0.01) - 1);
        const cellAt = (x: number) => (hz ? a * W + x : x * W + a);
        let x = at(SETBACK + b.hw), extra = 0;
        if (x < 0 || x >= across.length || b.blocked[cellAt(x)]) { x = at(NODE_CLEAR + b.hw); extra = SHORT_STUB; }
        if (x < 0 || x >= across.length || b.blocked[cellAt(x)]) continue;
        let cost = 10 * (Math.abs(across[x]! - edge) + extra + (s.at ? 0 : OFF_CENTRE * Math.abs(v - mid)));
        for (let y = at(0.02); y !== x && y >= 0 && y < across.length; y += outward) { const k = cellAt(outward > 0 ? y : y - 1); cost += (hz ? c.h : c.v)[k]! - 10 * Math.abs(across[y + outward]! - across[y]!); }
        res.push({ cell: cellAt(x), side: s.side, from: hz ? { x: edge, y: v } : { x: v, y: edge }, cost: Math.round(cost) });
      }
    }
    return res;
  };
  const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  function search(b: Bundle): { path: Pt[]; cost: number } | undefined {
    const c = classes[b.cls]!, l = b.lines[0]!, t = l.tgt.box;
    const starts = gates(b, l.src), goals = gates(b, l.tgt);
    let best = straight(b);
    let bound = best ? best.cost : 0x7fffffff;
    if (!starts.length || !goals.length) return best;
    run++;
    heap.clear();
    const goalAt = new Map<number, (typeof goals)[number]>();
    // The last stretch runs toward the node, against the side's outward direction: a route that comes from the side bends at the gate.
    for (const g of goals) for (let d = 0; d < 4; d++) {
      if (d === OUT[g.side]) continue;
      const s = g.cell * 4 + d, cost = g.cost + (d === (OUT[g.side] ^ 1) ? 0 : 10 * BEND), had = goalAt.get(s);
      if (!had || cost < had.cost) goalAt.set(s, { ...g, cost });
    }
    const least = Math.min(...goals.map((g) => g.cost));
    const est = (k: number) => { const x = xs[k % W]!, y = ys[(k / W) | 0]!; return Math.round(10 * Math.max(0, Math.max(t.x - x, 0, x - t.x - t.w) + Math.max(t.y - y, 0, y - t.y - t.h) - 2 * SETBACK - 2 * b.hw - 20)); };
    const seen = (s: number) => stamp[s] === run;
    const from = new Map<number, Pt>();
    for (const s of starts) {
      const st = s.cell * 4 + OUT[s.side];
      if (seen(st) && dist[st]! <= s.cost) continue;
      stamp[st] = run; dist[st] = s.cost; prev[st] = -1; from.set(st, s.from);
      heap.push(s.cost + est(s.cell), st);
    }
    let end = -1;
    while (heap.size) {
      const f = heap.topKey(), s = heap.pop();
      if (f + least >= bound) break;
      const k = s >> 2, d = s & 3, g0 = dist[s]!;
      if (f > g0 + est(k)) continue;
      steps++;
      const goal = goalAt.get(s);
      if (goal && g0 + goal.cost < bound) { bound = g0 + goal.cost; end = s; }
      const i = k % W, j = (k / W) | 0;
      for (let nd = 0; nd < 4; nd++) {
        if (nd === (d ^ 1)) continue;
        const ni = i + DX[nd]!, nj = j + DY[nd]!;
        if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
        const nk = nj * W + ni;
        if (b.blocked[nk]) continue;
        const step = nd === 0 ? c.h[k]! : nd === 1 ? c.h[nk]! : nd === 2 ? c.v[k]! : c.v[nk]!;
        const g = g0 + step + (nd !== d ? 10 * BEND : 0), ns = nk * 4 + nd;
        if (g + least >= bound || (seen(ns) && dist[ns]! <= g)) continue;
        stamp[ns] = run; dist[ns] = g; prev[ns] = s;
        heap.push(g + est(nk), ns);
      }
    }
    if (end < 0) return best;
    const pts: Pt[] = [goalAt.get(end)!.from];
    let s = end;
    for (;;) { const k = s >> 2; pts.push({ x: xs[k % W]!, y: ys[(k / W) | 0]! }); if (prev[s]! < 0) break; s = prev[s]!; }
    pts.push(from.get(s)!);
    return { path: clean(pts.reverse()), cost: bound };
  }
  /** The straight line between two nodes that face each other, when nothing is between them: it needs no room to bend. */
  function straight(b: Bundle): { path: Pt[]; cost: number } | undefined {
    const c = classes[b.cls]!, l = b.lines[0]!, a = l.src.box, t = l.tgt.box;
    let best: { path: Pt[]; cost: number } | undefined;
    for (const s of l.src.sides) for (const g of l.tgt.sides) {
      if (OUT[g.side] !== (OUT[s.side] ^ 1)) continue;
      const hz = horizontal(s.side), along = hz ? ys : xs, across = hz ? xs : ys;
      const p = s.side === "L" ? a.x : s.side === "R" ? a.x + a.w : s.side === "U" ? a.y : a.y + a.h, q = g.side === "L" ? t.x : g.side === "R" ? t.x + t.w : g.side === "U" ? t.y : t.y + t.h;
      if ((s.side === "R" || s.side === "D") !== q > p) continue;
      const range = (e: RouterEnd, x: EndSide) => { const mid = hz ? e.box.y + e.box.h / 2 : e.box.x + e.box.w / 2; return [Math.min(mid, x.lo + b.hw), Math.max(mid, x.hi - b.hw), mid] as const; };
      const [l0, h0, m0] = range(l.src, s), [l1, h1, m1] = range(l.tgt, g);
      const lo = Math.max(l0, l1), hi = Math.min(h0, h1), from = Math.min(p, q), to = Math.max(p, q), m = NODE_CLEAR + b.hw - 0.01;
      for (let i = lower(along, lo - 0.6); i < along.length && along[i]! <= hi + 0.6; i++) {
        const v = along[i]!;
        if ((s.at && !s.at.some((x) => Math.abs(x - v) < 0.6)) || (g.at && !g.at.some((x) => Math.abs(x - v) < 0.6))) continue;
        if ([s, g].some((e) => e.off?.some((y) => Math.abs(y - v) < PIN_CLEAR + b.hw))) continue;
        if (hz && [l.src, l.tgt].some((e) => e.avoid?.some((y) => Math.abs(y - v) < 4 + b.hw))) continue;
        if (inp.obstacles.some((o, n) => !l.free.has(n) && (hz ? v > o.y - m && v < o.y + o.h + m && o.x < to && o.x + o.w > from : v > o.x - m && v < o.x + o.w + m && o.y < to && o.y + o.h > from) && !same(o, a) && !same(o, t))) continue;
        let cost = 10 * (to - from + (s.at ? 0 : OFF_CENTRE * Math.abs(v - m0)) + (g.at ? 0 : OFF_CENTRE * Math.abs(v - m1)));
        for (let x = Math.max(0, lower(across, from + 0.01) - 1); x + 1 < across.length && across[x]! < to; x++) { const k = hz ? i * W + x : x * W + i; cost += Math.max(0, (hz ? c.h : c.v)[k]! - 10 * (across[x + 1]! - across[x]!)); }
        if (!best || cost < best.cost) best = { cost: Math.round(cost), path: hz ? [{ x: p, y: v }, { x: q, y: v }] : [{ x: v, y: p }, { x: v, y: q }] };
      }
    }
    return best;
  }
  /** What a route costs among the lines that are there now (the same sum as the search makes). */
  function costOf(b: Bundle, r: readonly Pt[]): number {
    const c = classes[b.cls]!;
    let cost = 10 * BEND * Math.max(0, r.length - 2);
    for (let m = 1; m < r.length; m++) {
      const p = r[m - 1]!, q = r[m]!, hz = Math.abs(p.y - q.y) < 0.01, across = hz ? xs : ys, at = lower(hz ? ys : xs, (hz ? p.y : p.x) - 0.3);
      const lo = hz ? Math.min(p.x, q.x) : Math.min(p.y, q.y), hi = hz ? Math.max(p.x, q.x) : Math.max(p.y, q.y);
      cost += 10 * (hi - lo);
      for (let x = Math.max(0, lower(across, lo + 0.01) - 1); x + 1 < across.length && across[x]! < hi - 0.01; x++) cost += Math.max(0, (hz ? c.h : c.v)[hz ? at * W + x : x * W + at]! - Math.round(10 * (across[x + 1]! - across[x]!)));
    }
    return cost;
  }

  // ---- All routes --------------------------------------------------------------------------------------------------------------
  const lineLabels = (): Box[] => bundles.flatMap((b) => b.labels);
  function lift(b: Bundle): void { for (const r of b.drawn) mark(r, -1); for (const l of b.labels) markLabel(l, -1); b.drawn = []; b.labels = []; }
  function lay(b: Bundle, path: Pt[] | undefined, labels?: Box[]): void {
    if (path) b.path = path; else delete b.path;
    b.drawn = path ? lanes(b, path) : [];
    b.labels = labels ?? (path ? placeLabels(b) : []);
    for (const r of b.drawn) mark(r, 1);
    for (const l of b.labels) markLabel(l, 1);
  }
  function lanes(b: Bundle, path: Pt[]): Pt[][] {
    return b.lines.map((l, i) => {
      const o = i * b.gap - b.hw, r = offsetRoute(path, o) ?? path.map((p) => ({ ...p }));
      return l.src.id === b.lines[0]!.src.id ? r : r.reverse();
    });
  }
  /**
   * A place for the label of each line of the bundle where it is clearly nearer to its own line than to any other. When other lines
   * leave none, the first place free of nodes and labels: the lines there then make way for it.
   */
  function placeLabels(b: Bundle): Box[] {
    const res: Box[] = [];
    b.unclear = false;
    b.lines.forEach((l, i) => {
      if (!l.label) return;
      const own = b.drawn[i]!, mates = b.drawn.filter((_, k) => k !== i), movable = bundles.flatMap((x) => (x === b ? [] : x.drawn));
      const placed = [...lineLabels(), ...res];
      const clear = (s: Box, among: readonly (readonly Pt[])[]) => { const d = boxRouteDist(s, own) + LABEL_MARGIN; return among.every((r) => boxRouteDist(s, r) >= d); };
      const spots = labelSpots(own, l.label.w, l.label.h).filter((s) => inside(l.within ?? inp.extent, s) && !inp.obstacles.some((o, n) => !l.free.has(n) && meets(o, s, 4)) && !meets(l.src.box, s, 4) && !meets(l.tgt.box, s, 4)
        && !inp.labelsOff?.some((o) => meets(o, s, 4)) && !placed.some((o) => meets(o, s, 6)) && boxRouteDist(s, own) > 0 && clear(s, mates) && clear(s, inp.fixed));
      const spot = spots.find((s) => clear(s, movable));
      if (!spot) b.unclear = true;
      if (spot ?? spots[0]) res.push(spot ?? spots[0]!);
    });
    return res;
  }
  /** Lines first pack tightly, so that all find a place; the last round spreads them where there is room. */
  let near = 0;
  for (const r of inp.fixed) mark(r, 1);

  // The short lines first: they have the fewest ways to go.
  const reach = (b: Bundle) => { const s = b.lines[0]!.src.box, t = b.lines[0]!.tgt.box; return Math.max(0, t.x - s.x - s.w, s.x - t.x - t.w) + Math.max(0, t.y - s.y - s.h, s.y - t.y - t.h); };
  const order = bundles.map((b, i) => ({ b, i, d: reach(b) })).sort((p, q) => p.d - q.d || p.i - q.i).map((x) => x.b);
  for (const b of order) lay(b, search(b)?.path);
  const limit = steps + MAX_STEPS;
  const again = (rounds = ROUNDS): void => {
    for (let round = 0, moved = true; round < rounds && moved && steps < limit; round++) {
      moved = false;
      for (const b of order) {
        if (!b.path || steps >= limit) continue;
        const was = b.path, labels = b.labels;
        lift(b);
        const now = costOf(b, was), next = search(b);
        if (next && next.cost < now - 5) { lay(b, next.path); moved = true; }
        else { lay(b, was, b.unclear ? undefined : labels); }
      }
    }
  };
  again();
  // A line that crosses others: it is taken out with one of them, or with all of them, and goes first; the others go round it.
  const crossing = (a: Bundle) => order.filter((b) => b !== a && b.path && a.drawn.some((r) => b.drawn.some((q) => routesCross(r, q))));
  const retry = (a: Bundle, others: Bundle[]): boolean => {
    const all = [a, ...others], old = all.map((b) => ({ path: b.path!, labels: b.labels }));
    for (const b of all) lift(b);
    // The cost of all of them together: each among those before it.
    let was = 0;
    all.forEach((b, i) => { was += costOf(b, old[i]!.path); lay(b, old[i]!.path, old[i]!.labels); });
    for (const b of all) lift(b);
    let now = 0;
    for (const b of all) { const r = now < was ? search(b) : undefined; if (!r) { now = Infinity; break; } now += r.cost; lay(b, r.path); }
    if (now < was - 5) return true;
    for (const b of all) if (b.drawn.length) lift(b);
    all.forEach((b, i) => lay(b, old[i]!.path, old[i]!.labels));
    return false;
  };
  for (let round = 0, better = true; round < 4 && better && steps < limit; round++) {
    better = false;
    for (const a of order) {
      if (!a.path) continue;
      const them = crossing(a);
      if (them.length > 1 && steps < limit && retry(a, them)) { better = true; continue; }
      for (const b of them) if (steps < limit && retry(a, [b])) { better = true; break; }
    }
    if (better) again();
  }
  const last = bundles.map((b) => ({ b, path: b.path, labels: b.labels }));
  for (const b of bundles) lift(b);
  for (const r of inp.fixed) mark(r, -1);
  near = NEAR;
  for (const r of inp.fixed) mark(r, 1);
  for (const { b, path, labels } of last) lay(b, path, labels);
  again();
  for (const b of bundles) b.drawn.forEach((r, i) => out.set(b.lines[i]!.id, r.map((p) => ({ x: Math.round(p.x * 2) / 2, y: Math.round(p.y * 2) / 2 }))));
  return out;
}

const same = (a: Box, b: Box) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const edgesOf = (b: Box): [Pt, Pt][] => { const p = { x: b.x, y: b.y }, q = { x: b.x + b.w, y: b.y }, r = { x: b.x + b.w, y: b.y + b.h }, s = { x: b.x, y: b.y + b.h }; return [[p, q], [q, r], [s, r], [p, s]]; };

/** Whether two orthogonal routes cross. */
export function routesCross(a: readonly Pt[], b: readonly Pt[]): boolean {
  for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) {
    const p = a[i - 1]!, q = a[i]!, r = b[j - 1]!, t = b[j]!, flat = Math.abs(p.y - q.y) < 0.01;
    if (flat === Math.abs(r.y - t.y) < 0.01) continue;
    const [h0, h1, v0, v1] = flat ? [p, q, r, t] : [r, t, p, q];
    if (v0.x > Math.min(h0.x, h1.x) && v0.x < Math.max(h0.x, h1.x) && h0.y > Math.min(v0.y, v1.y) && h0.y < Math.max(v0.y, v1.y)) return true;
  }
  return false;
}

/** The grid: evenly spaced lines over the drawing, and one at every place a line end should take (middles of sides, ports, rows). */
function grid(inp: RouterInput): { xs: number[]; ys: number[] } {
  const all = [inp.extent, ...inp.lines.flatMap((l) => (l.within ? [l.within] : []))], M = OUTSIDE_MAX;
  const x0 = Math.min(...all.map((b) => b.x)) - M, y0 = Math.min(...all.map((b) => b.y)) - M, x1 = Math.max(...all.map((b) => b.x + b.w)) + M, y1 = Math.max(...all.map((b) => b.y + b.h)) + M;
  const wantX = new Set<number>(), wantY = new Set<number>();
  for (const l of inp.lines) for (const e of [l.src, l.tgt]) for (const s of e.sides) {
    const set = horizontal(s.side) ? wantY : wantX;
    if (s.at) for (const v of s.at) set.add(v);
    else set.add(horizontal(s.side) ? e.box.y + e.box.h / 2 : e.box.x + e.box.w / 2);
  }
  const axis = (lo: number, hi: number, want: Set<number>, p: number) => {
    const exact = [...want].sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1]! > 0.5), out = [...exact];
    for (let v = lo; v <= hi + 0.01; v += p) { const i = lower(exact, v - p * 0.4); if (i >= exact.length || exact[i]! > v + p * 0.4) out.push(v); }
    return out.sort((a, b) => a - b);
  };
  for (let p = LINE_PITCH / 2; ; p += 2) {
    const xs = axis(x0, x1, wantX, p), ys = axis(y0, y1, wantY, p);
    if (xs.length * ys.length <= MAX_CELLS || p >= 2 * LINE_PITCH) return { xs, ys };
  }
}

/** A binary heap of (key, value) pairs; equal keys come out by value, so the order never depends on how they went in. */
class Heap {
  private keys = new Int32Array(1024);
  private vals = new Int32Array(1024);
  size = 0;
  clear(): void { this.size = 0; }
  topKey(): number { return this.keys[0]!; }
  push(key: number, val: number): void {
    if (this.size === this.keys.length) { const k = new Int32Array(2 * this.size), v = new Int32Array(2 * this.size); k.set(this.keys); v.set(this.vals); this.keys = k; this.vals = v; }
    const { keys, vals } = this;
    let i = this.size++;
    while (i > 0) { const p = (i - 1) >> 1; if (keys[p]! < key || (keys[p] === key && vals[p]! <= val)) break; keys[i] = keys[p]!; vals[i] = vals[p]!; i = p; }
    keys[i] = key; vals[i] = val;
  }
  pop(): number {
    const { keys, vals } = this, top = vals[0]!, n = --this.size, key = keys[n]!, val = vals[n]!;
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= n) break;
      if (c + 1 < n && (keys[c + 1]! < keys[c]! || (keys[c + 1] === keys[c] && vals[c + 1]! < vals[c]!))) c++;
      if (keys[c]! > key || (keys[c] === key && vals[c]! >= val)) break;
      keys[i] = keys[c]!; vals[i] = vals[c]!; i = c;
    }
    keys[i] = key; vals[i] = val;
    return top;
  }
}
