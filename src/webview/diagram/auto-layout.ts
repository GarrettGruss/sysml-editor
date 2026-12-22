import type { EdgePoints, NodeBox } from "../../diagram/protocol.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { barProblems, type BarResult } from "./bar.js";
import { absoluteBoxes, type Box, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, mergeCandidates } from "./svg.js";
import { namedCandidate, strategyCandidates } from "./layout-strategies.js";

export interface WholeLayout {
  boxes: NodeBox[];
  /** The route of every line as drawn (D214), but for a flow drawn on its succession's line, which stores none (issue 248). */
  edges: EdgePoints[];
  bar: BarResult;
  /** The strategy of the layout that was kept: `layered` is today's layout; the others are those of D216. Told, not stored. */
  strategy: string;
  /** Every layout that was tried and measured, the kept one among them (D217). */
  candidates: { strategy: string; crossings: number; problems: number; width: number; height: number }[];
}

/** Time after which no further candidate is started and the best so far is used (D219, TBR). */
export const LAYOUT_BUDGET_MS = 5000;
/** A diagram that meets the bar with at most this many crossings is left as the first layout made it (TBR). */
const GOOD_ENOUGH = 2;
/** When both meet the bar and the crossings differ by this much or less, the layout with the clearly smaller area wins (D216, TBR). */
const SAME_CROSSINGS = 2, CLEARLY_SMALLER = 0.85;

const otherProblems = (b: BarResult): number => b.problems.filter((p) => p.code !== "crossings").reduce((t, p) => t + p.count, 0);
/** Whether the layout measured `x` is better than `y` by the order of D216 step 4, with a margin so that a layout that meets the bar changes only for a clearly better one. */
export function isBetter(x: BarResult, y: BarResult): boolean {
  const px = otherProblems(x), py = otherProblems(y);
  if (px !== py) return px < py;
  if (x.meetsBar !== y.meetsBar) return x.meetsBar;
  if (x.meetsBar) {
    const d = y.crossings - x.crossings;
    if (Math.abs(d) > SAME_CROSSINGS) return d > 0;
    return x.width * x.height < CLEARLY_SMALLER * y.width * y.height;
  }
  return x.crossings !== y.crossings ? x.crossings < y.crossings : x.width * x.height < y.width * y.height;
}

/**
 * Lay the whole diagram out again around the nodes in `keep`, which stay where they are (pinned, or placed by hand, D217). `rel` holds
 * the boxes as drawn now, relative to the parent. A kept container never grows over its neighbours: when its contents, laid out anew,
 * would no longer fit in it, they stay as they are too.
 */
export async function wholeLayout(vm: ViewModel, rel: ReadonlyMap<string, Box>, keep: ReadonlySet<string>, elk: ElkLike, measure: Measure, opts: { budgetMs?: number; strategy?: string } = {}): Promise<WholeLayout> {
  const t0 = Date.now(), budget = opts.budgetMs ?? LAYOUT_BUDGET_MS;
  const stored = opts.strategy ?? vm.layoutStrategy;
  const named = namedCandidate(vm, stored);
  // Hand-placed and pinned nodes stay, and a strategy is the arrangement of the whole level: with kept nodes only today's layout runs.
  const tried: { strategy: string; layout: WholeLayout; ms: number }[] = [];
  const attempt = async (strategy: string, v: ViewModel): Promise<void> => {
    const at = Date.now();
    const layout = await layoutOne(v, rel, keep, elk, measure, v !== vm && v.groups !== vm.groups);
    tried.push({ strategy, layout: { ...layout, strategy, candidates: [] }, ms: Date.now() - at });
  };
  const within = (): boolean => Date.now() - t0 + Math.max(0, ...tried.map((t) => t.ms)) < budget;
  if (named && keep.size === 0) await attempt(named.strategy, named.vm);
  else {
    await attempt("layered", vm);
    const first = tried[0]!.layout.bar;
    const auto = stored === undefined || stored === "auto";
    if (auto && keep.size === 0 && !(first.meetsBar && first.crossings <= GOOD_ENOUGH)) {
      for (const c of strategyCandidates(vm)) if (within()) await attempt(c.strategy, c.vm);
      // Nothing meets the bar: the same arrangements in the other directions, also when one is stored (the boxes are saved, so the direction need not be).
      if (!tried.some((t) => t.layout.bar.meetsBar) && vm.kind !== "sequence") {
        const cur = vm.layoutDirection ?? (vm.kind === "actionFlow" || vm.kind === "stateTransition" ? "down" : "right");
        const others = (["down", "right", "up", "left"] as const).filter((d) => d !== cur);
        const bases = tried.filter((t) => t.strategy !== "layered").map((t) => t.strategy);
        for (const d of others) {
          if (tried.some((t) => t.layout.bar.meetsBar)) break;
          if (within()) await attempt(`layered:${d}`, { ...vm, layoutDirection: d });
        }
        for (const c of strategyCandidates(vm)) for (const d of others.slice(0, 2)) {
          if (tried.some((t) => t.layout.bar.meetsBar)) break;
          if (within()) await attempt(`${c.strategy}:${d}`, { ...c.vm, layoutDirection: d });
        }
        void bases;
      }
    }
  }
  let best = tried[0]!;
  for (const t of tried.slice(1)) if (isBetter(t.layout.bar, best.layout.bar)) best = t;
  return { ...best.layout, candidates: tried.map((t) => ({ strategy: t.strategy, crossings: t.layout.bar.crossings, problems: otherProblems(t.layout.bar), width: t.layout.bar.width, height: t.layout.bar.height })) };
}

/** One layout of the whole diagram, measured. */
async function layoutOne(vm: ViewModel, rel: ReadonlyMap<string, Box>, keep: ReadonlySet<string>, elk: ElkLike, measure: Measure, reload = false): Promise<WholeLayout> {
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
  const svg = buildSvg(stripped, layout.boxes, measure, {}, { routes: layout.routes });
  const merged = mergeCandidates(stripped);
  const boxes = vm.nodes.flatMap((n) => { const now = layout.boxes.get(n.id), was = keep.has(n.id) ? rel.get(n.id) : undefined; const b = now && was && Math.abs(now.w - was.w) <= 1 && Math.abs(now.h - was.h) <= 1 ? { ...now, w: was.w, h: was.h } : now; return b ? [{ id: n.id, x: b.x, y: b.y, w: b.w, h: b.h }] : []; });
  const edges = vm.edges.flatMap((e) => { const p = merged.has(e.id) ? undefined : svg.routes.get(e.id); return p && p.length >= 2 ? [{ id: e.id, points: p.map((q) => ({ x: q.x, y: q.y })) }] : []; });
  const sequence = vm.kind === "sequence";
  if (!reload) return { boxes, edges, bar: barProblems(stripped, absoluteBoxes(stripped, layout.boxes), svg.routes, svg.labels, { sequence }), strategy: "layered", candidates: [] };
  // A strategy is not stored, so the file is drawn again without its groups, from the boxes and routes saved: that is what is measured.
  const { groups: _g, ...plain } = stripped;
  const byBox = new Map(boxes.map((b) => [b.id, b] as const)), byRoute = new Map(edges.map((e) => [e.id, e.points] as const));
  const again: ViewModel = {
    ...plain,
    nodes: plain.nodes.map((n) => { const b = byBox.get(n.id); return b ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }),
    edges: plain.edges.map((e) => { const p = byRoute.get(e.id); return p ? { ...e, points: p } : e; }),
  };
  const drawn = await layoutDiagram(again, elk, measure);
  const svg2 = buildSvg(again, drawn.boxes, measure, {}, { routes: drawn.routes });
  return { boxes, edges, bar: barProblems(again, absoluteBoxes(again, drawn.boxes), svg2.routes, svg2.labels, { sequence }), strategy: "layered", candidates: [] };
}
