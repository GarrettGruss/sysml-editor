import type { EdgePoints, NodeBox } from "../../diagram/protocol.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { barProblems, type BarResult } from "./bar.js";
import { absoluteBoxes, type Box, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, mergeCandidates } from "./svg.js";
import { jointLines, namedCandidate, strategyCandidates } from "./layout-strategies.js";

export interface WholeLayout {
  boxes: NodeBox[];
  /** The route of every line as drawn (D214), but for a flow drawn on its succession's line, which stores none (issue 248). */
  edges: EdgePoints[];
  bar: BarResult;
  /** The strategy of the layout that was kept: `layered` is today's layout; the others are those of D216. Told, not stored. */
  strategy: string;
  /** Set when the layout that was kept runs another way than the diagram says: stored with it, so that the direction shown is the one drawn. */
  direction?: Direction;
  /** Every layout that was tried and measured, the kept one among them (D217). */
  candidates: { strategy: string; crossings: number; problems: number; width: number; height: number }[];
}

type Direction = NonNullable<ViewModel["layoutDirection"]>;

/**
 * The most layouts that are tried, by the nodes plus lines of the diagram (D219, TBR). A count and not a time limit: the same diagram
 * gets the same layout on a slow machine too.
 */
export const maxCandidates = (vm: ViewModel): number => { const n = vm.nodes.length + vm.edges.length; return n <= 60 ? 10 : n <= 100 ? 4 : n <= 150 ? 2 : 1; };
/** A layout that meets the bar with at most this many crossings ends the search (TBR). */
const GOOD_ENOUGH = 2;
/** When both meet the bar and the crossings differ by this much or less, only a much smaller layout replaces an earlier one: a person keeps the look they know (D216, TBR). */
const SAME_CROSSINGS = 3, MUCH_SMALLER = 0.65;

const otherProblems = (b: BarResult): number => b.problems.filter((p) => p.code !== "crossings").reduce((t, p) => t + p.count, 0);
/** Whether the layout measured `x` is better than `y` by the order of D216 step 4, with a margin so that a layout that meets the bar changes only for a clearly better one. */
export function isBetter(x: BarResult, y: BarResult): boolean {
  const px = otherProblems(x), py = otherProblems(y);
  if (px !== py) return px < py;
  if (x.meetsBar !== y.meetsBar) return x.meetsBar;
  if (x.meetsBar) {
    const d = y.crossings - x.crossings;
    if (Math.abs(d) > SAME_CROSSINGS) return d > 0;
    return x.width * x.height < MUCH_SMALLER * y.width * y.height;
  }
  return x.crossings !== y.crossings ? x.crossings < y.crossings : x.width * x.height < y.width * y.height;
}

/**
 * Lay the whole diagram out again around the nodes in `keep`, which stay where they are (pinned, or placed by hand, D217). `rel` holds
 * the boxes as drawn now, relative to the parent. A kept container never grows over its neighbours: when its contents, laid out anew,
 * would no longer fit in it, they stay as they are too. `turn`: a stored direction may be changed when nothing meets the bar in it.
 */
export async function wholeLayout(vm: ViewModel, rel: ReadonlyMap<string, Box>, keep: ReadonlySet<string>, elk: ElkLike, measure: Measure, opts: { max?: number; turn?: boolean } = {}): Promise<WholeLayout> {
  const max = opts.max ?? maxCandidates(vm);
  const tried: Omit<WholeLayout, "candidates">[] = [];
  // The search ends with a layout that has hardly a crossing, or an arrangement that meets the bar and beats the first layout.
  const good = (l: Omit<WholeLayout, "candidates">, i: number): boolean => l.bar.meetsBar && (l.bar.crossings <= GOOD_ENOUGH || (i > 0 && isBetter(l.bar, tried[0]!.bar)));
  /** Tries one layout, unless the search is over. */
  const attempt = async (strategy: string, v: ViewModel, direction?: Direction): Promise<void> => {
    if (tried.length && (tried.length >= max || tried.some(good))) return;
    // Between two layouts the view answers the user.
    if (tried.length) await new Promise((r) => setTimeout(r, 0));
    const l = await layoutOne(direction ? { ...v, layoutDirection: direction } : v, rel, keep, elk, measure);
    tried.push({ ...l, strategy, ...(direction ? { direction } : {}) });
  };
  const named = keep.size === 0 ? namedCandidate(vm, vm.layoutStrategy) : undefined;
  if (named) await attempt(named.strategy, named.vm);
  else {
    await attempt("layered", vm);
    const first = tried[0]!.bar;
    // Hand-placed and pinned nodes stay, and a strategy is the arrangement of the whole level: with kept nodes only today's layout runs.
    if ((vm.layoutStrategy === undefined || vm.layoutStrategy === "auto") && keep.size === 0) {
      const more = strategyCandidates(vm);
      const joint = first.meetsBar ? undefined : jointLines(vm);
      if (joint) await attempt(joint.strategy, joint.vm);
      for (const c of more) await attempt(c.strategy, c.vm);
      // Nothing meets the bar: the same in the other direction (right for down). Never up or left: they only mirror, and a flow would start at the end.
      if (vm.kind !== "sequence" && (opts.turn === true || vm.layoutDirection === undefined) && !tried.some((t) => t.bar.meetsBar)) {
        const cur = vm.layoutDirection ?? (vm.kind === "actionFlow" || vm.kind === "stateTransition" ? "down" : "right");
        const other = cur === "down" || cur === "up" ? "right" : "down";
        // An arrangement whose groups all have a direction of their own would come out the same.
        for (const c of [{ strategy: "layered", vm }, ...more.filter((m) => m.vm.groups?.some((g) => g.layout?.direction === undefined))]) await attempt(c.strategy, c.vm, other);
      }
    }
  }
  let best = tried[0]!;
  for (const t of tried.slice(1)) if (isBetter(t.bar, best.bar)) best = t;
  return { ...best, candidates: tried.map((t) => ({ strategy: t.direction ? `${t.strategy}:${t.direction}` : t.strategy, crossings: t.bar.crossings, problems: otherProblems(t.bar), width: t.bar.width, height: t.bar.height })) };
}

/** One layout of the whole diagram, measured. */
async function layoutOne(vm: ViewModel, rel: ReadonlyMap<string, Box>, keep: ReadonlySet<string>, elk: ElkLike, measure: Measure): Promise<Omit<WholeLayout, "strategy" | "candidates">> {
  const run = async (kept: ReadonlySet<string>) => {
    const stripped: ViewModel = {
      ...vm,
      // A kept node goes into the layout with its box, so the rest is laid out around it.
      nodes: vm.nodes.map(({ geometry: _g, ...n }) => { const k = kept.has(n.id) ? rel.get(n.id) : undefined; return k ? { ...n, geometry: { x: k.x, y: k.y, w: k.w, h: k.h } } : n; }),
      edges: vm.edges.map(({ points: _p, ...e }) => e),
    };
    return { stripped, layout: await layoutDiagram(stripped, elk, measure) };
  };
  let r = await run(keep);
  const grown = new Set([...keep].filter((id) => { const was = rel.get(id), now = r.layout.boxes.get(id); return was && now && (now.w > was.w + 1 || now.h > was.h + 1); }));
  if (grown.size) {
    const all = new Set(keep);
    const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
    for (const n of vm.nodes) for (let cur = n.attachedTo ?? n.parent, i = 0; cur !== undefined && i < 100; i++) {
      if (grown.has(cur)) { all.add(n.id); break; }
      const up = byId.get(cur);
      cur = up?.attachedTo ?? up?.parent;
    }
    if (all.size > keep.size) r = await run(all);
  }
  const { stripped, layout } = r;
  const sequence = vm.kind === "sequence";
  const svg = buildSvg(stripped, layout.boxes, measure, {}, { routes: layout.routes, routesOnly: !sequence });
  const merged = mergeCandidates(stripped);
  const boxes = vm.nodes.flatMap((n) => { const now = layout.boxes.get(n.id), was = keep.has(n.id) ? rel.get(n.id) : undefined; const b = now && was && Math.abs(now.w - was.w) <= 1 && Math.abs(now.h - was.h) <= 1 ? { ...now, w: was.w, h: was.h } : now; return b ? [{ id: n.id, x: b.x, y: b.y, w: b.w, h: b.h }] : []; });
  const toStore = (routes: ReadonlyMap<string, readonly { x: number; y: number }[]>): EdgePoints[] => vm.edges.flatMap((e) => { const p = merged.has(e.id) ? undefined : routes.get(e.id); return p && p.length >= 2 ? [{ id: e.id, points: p.map((q) => ({ x: q.x, y: q.y })) }] : []; });
  let edges = toStore(svg.routes);
  if (sequence) return { boxes, edges, bar: barProblems(stripped, absoluteBoxes(stripped, layout.boxes), svg.routes, svg.labels, { sequence }) };
  // Measured as the saved file is drawn again, from its boxes and routes and without the groups of a strategy, which are not stored.
  const { groups, autoGroups, ...plain } = stripped;
  const byBox = new Map(boxes.map((b) => [b.id, b] as const));
  const saved = (lines: readonly EdgePoints[]): ViewModel => {
    const byRoute = new Map(lines.map((e) => [e.id, e.points] as const));
    return {
      ...plain,
      ...(groups && !autoGroups ? { groups } : {}),
      nodes: plain.nodes.map((n) => { const b = byBox.get(n.id); return b ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }),
      edges: plain.edges.map((e) => { const p = byRoute.get(e.id); return p ? { ...e, points: p } : e; }),
    };
  };
  let again = saved(edges);
  const drawn = await layoutDiagram(again, elk, measure);
  // The passes of the drawing may still move a line of the file: the routes stored are those that are drawn the same again.
  for (let i = 0; i < 4; i++) {
    const next = toStore(buildSvg(again, drawn.boxes, measure, {}, { routes: drawn.routes, routesOnly: true }).routes);
    if (JSON.stringify(next) === JSON.stringify(edges)) break;
    edges = next;
    again = saved(edges);
  }
  const svg2 = buildSvg(again, drawn.boxes, measure, {}, { routes: drawn.routes });
  return { boxes, edges, bar: barProblems(again, absoluteBoxes(again, drawn.boxes), svg2.routes, svg2.labels, { sequence }) };
}
