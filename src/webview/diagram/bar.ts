import type { ViewModel } from "../../diagram/view-model.js";
import { drawnCrossings } from "./crossings.js";
import { absoluteBoxes, type Box, type Measure, type Pt } from "./geometry.js";
import { buildSvg } from "./svg.js";

/**
 * The readability bar of a drawn diagram (test/benchmark/layout/readability-bar.md, D217): the problems that make an agent look again,
 * counted on the lines as drawn (D214). The same rules as the benchmark grader; `crossings`, `line-through-node`, `node-overlap`,
 * `unresolved` are the codes of the CLI, `label-over-node` and `outside` need the drawn labels and so exist only here.
 */
export type BarCode = "crossings" | "line-through-node" | "node-overlap" | "label-over-node" | "outside" | "unresolved";
export interface BarProblem { code: BarCode; items: string[]; message: string }
export interface BarResult { meetsBar: boolean; problems: BarProblem[]; crossings: number; /** The area the nodes cover, for choosing between layouts (D216). */ width: number; height: number }
export interface BarOptions { maxCrossings?: number; sequence?: boolean }

const MARGIN = 40, SLACK = 5, MAX_ITEMS = 10;

function hit(p: Pt, q: Pt, r: Box): boolean {
  const x0 = r.x + SLACK, x1 = r.x + r.w - SLACK, y0 = r.y + SLACK, y1 = r.y + r.h - SLACK;
  if (x1 <= x0 || y1 <= y0) return false;
  let t0 = 0, t1 = 1;
  for (const [o, d, lo, hi] of [[p.x, q.x - p.x, x0, x1], [p.y, q.y - p.y, y0, y1]] as const) {
    if (d === 0) { if (o <= lo || o >= hi) return false; continue; }
    const a = (lo - o) / d, c = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  }
  return t0 < t1;
}
const meet = (a: Box, c: Box): boolean => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > SLACK && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > SLACK;

/** `abs`: absolute node boxes; `routes` and `labels`: as drawn (`drawnRoutes`, the renderer's `drawnRoute`, `buildSvg().labels`). */
export function barProblems(vm: ViewModel, abs: ReadonlyMap<string, Box>, routes: ReadonlyMap<string, readonly Pt[]>, labels: ReadonlyMap<string, Box>, opts: BarOptions = {}): BarResult {
  const max = opts.maxCrossings ?? 10, sequence = opts.sequence === true;
  const problems: BarProblem[] = [];
  const add = (code: BarCode, items: string[], message: string): void => { if (items.length) problems.push({ code, items: items.slice(0, MAX_ITEMS), message }); };
  const nodeName = new Map(vm.nodes.map((n) => [n.id, n.label ?? n.id] as const));
  const edgeName = (id: string): string => { const e = vm.edges.find((x) => x.id === id); return e ? `${nodeName.get(e.source) ?? e.source} -> ${nodeName.get(e.target) ?? e.target}` : id; };
  const node = new Map(vm.nodes.map((n) => [n.id, n]));
  const around = (id: string): Set<string> => { const s = new Set<string>(); for (let n = node.get(id); n && !s.has(n.id); n = node.get((n.parent ?? n.attachedTo) as string)) s.add(n.id); return s; };

  add("unresolved", [...vm.nodes, ...vm.edges].filter((x) => !x.resolved).map((x) => ("label" in x && x.label ? String(x.label) : x.id)), `${[...vm.nodes, ...vm.edges].filter((x) => !x.resolved).length} nodes or lines do not resolve to a model element`);

  const crossing = drawnCrossings(routes as Map<string, Pt[]>, vm.edges.map((e) => e.id));
  if (crossing.length > max) add("crossings", crossing.map((c) => `${edgeName(c.under)} x ${edgeName(c.over)}`), `${crossing.length} line crossings, at most ${max} allowed`);

  const bodies = vm.nodes.filter((n) => n.attachedTo === undefined && abs.has(n.id));
  const all = [...abs.values()];
  const through: string[] = [], outside: string[] = [], labelOver: string[] = [], overlaps: string[] = [];
  if (all.length) {
    const ext = { x0: Math.min(...all.map((q) => q.x)) - MARGIN, y0: Math.min(...all.map((q) => q.y)) - MARGIN, x1: Math.max(...all.map((q) => q.x + q.w)) + MARGIN, y1: Math.max(...all.map((q) => q.y + q.h)) + MARGIN };
    const inside = (x: number, y: number): boolean => x >= ext.x0 && x <= ext.x1 && y >= ext.y0 && y <= ext.y1;
    const parents = new Set(vm.nodes.map((n) => n.parent));
    for (const e of vm.edges) {
      const pts = routes.get(e.id), label = labels.get(e.id);
      if (!pts) continue;
      const own = new Set([...around(e.source), ...around(e.target)]);
      if (!sequence) for (const n of bodies) if (!own.has(n.id) && pts.some((p, i) => i > 0 && hit(pts[i - 1]!, p, abs.get(n.id)!))) through.push(`${edgeName(e.id)} through ${nodeName.get(n.id)}`);
      if (!pts.every((p) => inside(p.x, p.y)) || (label && !(inside(label.x, label.y) && inside(label.x + label.w, label.y + label.h)))) outside.push(edgeName(e.id));
      const holds = (o: Box): boolean => !!label && label.x >= o.x && label.y >= o.y && label.x + label.w <= o.x + o.w && label.y + label.h <= o.y + o.h;
      if (label && !sequence && bodies.some((n) => meet(label, abs.get(n.id)!) && !(parents.has(n.id) && holds(abs.get(n.id)!)))) labelOver.push(edgeName(e.id));
    }
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const p = bodies[i]!.id, q = bodies[j]!.id;
      if (!around(p).has(q) && !around(q).has(p) && meet(abs.get(p)!, abs.get(q)!)) overlaps.push(`${nodeName.get(p)} / ${nodeName.get(q)}`);
    }
  }
  add("line-through-node", through, `${through.length} lines run through a node they do not end on`);
  add("node-overlap", overlaps, `${overlaps.length} nodes overlap`);
  add("label-over-node", labelOver, `${labelOver.length} line labels lie over a node`);
  add("outside", outside, `${outside.length} lines or labels lie more than ${MARGIN} px outside the nodes`);
  const width = all.length ? Math.round(Math.max(...all.map((q) => q.x + q.w)) - Math.min(...all.map((q) => q.x))) : 0;
  const height = all.length ? Math.round(Math.max(...all.map((q) => q.y + q.h)) - Math.min(...all.map((q) => q.y))) : 0;
  return { meetsBar: problems.length === 0, problems, crossings: crossing.length, width, height };
}

/** One short line for an agent: "ok" or exactly what is wrong. */
export function barLine(r: BarResult): string {
  return r.meetsBar ? "ok" : r.problems.map((p) => `${p.code}: ${p.message}`).join("; ");
}

/** The bar of a layout (a closed diagram's, or a candidate's): draws it once and judges what is drawn. Never judge saved routes. */
export function barOfLayout(vm: ViewModel, layout: { boxes: ReadonlyMap<string, Box>; routes: ReadonlyMap<string, Pt[]> }, measure: Measure, opts: BarOptions = {}): BarResult {
  const svg = buildSvg(vm, layout.boxes, measure, {}, { routes: layout.routes });
  return barProblems(vm, absoluteBoxes(vm, layout.boxes), svg.routes, svg.labels, { sequence: vm.kind === "sequence", ...opts });
}
