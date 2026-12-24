import type { EdgePoints, NodeBox } from "../../diagram/protocol.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { barProblems, type BarResult } from "./bar.js";
import { absoluteBoxes, type Box, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, mergeCandidates } from "./svg.js";
import { boxRouteDist } from "./routing.js";
import { keepRoutes } from "./keep-routes.js";
import { HARD_FAULT, labelFaults, MANY_LINES, simplifySteps } from "./route-simplify.js";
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
  /** The lines routed by hand whose route this layout kept (they keep their mark), and how many had to be drawn again (#1073). */
  keptRoutes: string[];
  redrawnRoutes: number;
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
const SAME_CROSSINGS = 3, MUCH_SMALLER = 0.65, MANY_TURNS = 4;
/** A diagram of more lines keeps the layout engine's: the search takes as long as the layout itself and seldom finds a drawing that is no worse (issue 1037, TBR). */
const MOST_LINES = 120;
/** A crossing less is worth at most this many turns more (issue 1037, TBR): a reader follows a few bends more easily than a crossing, not many. */
const TURNS_PER_CROSSING = 4;
/** How often the search for fewer turns is made again without the lines that left a label worse off (issue 1037, TBR). */
const LABEL_ROUNDS = 6, TURNS_PER_LABEL = 4;

const otherProblems = (b: BarResult): number => b.problems.filter((p) => p.code !== "crossings").reduce((t, p) => t + p.count, 0);
/** Whether the layout measured `x` is better than `y` by the order of D216 step 4, with a margin so that a layout that meets the bar changes only for a clearly better one. */
export function isBetter(x: BarResult, y: BarResult): boolean {
  const px = otherProblems(x), py = otherProblems(y);
  if (px !== py) return px < py;
  if (x.meetsBar !== y.meetsBar) return x.meetsBar;
  if (x.meetsBar) {
    const d = y.crossings - x.crossings;
    // Fewer crossings win, but not at any price in turns (issue 1037).
    if (Math.abs(d) > SAME_CROSSINGS) return (d > 0) === (Math.sign(d) * (x.turns - y.turns) <= TURNS_PER_CROSSING * Math.abs(d));
    // Clearly fewer turns win over a smaller drawing (issue 1037, TBR): at least MANY_TURNS fewer, and a fifth of the turns of the other.
    if (Math.abs(x.turns - y.turns) >= MANY_TURNS && Math.abs(x.turns - y.turns) >= 0.2 * Math.max(x.turns, y.turns) && d * (y.turns - x.turns) >= 0) return x.turns < y.turns;
    return x.width * x.height < MUCH_SMALLER * y.width * y.height;
  }
  return x.crossings !== y.crossings ? x.crossings < y.crossings : x.width * x.height < y.width * y.height;
}

/**
 * Lay the whole diagram out again around the nodes in `keep`, which stay where they are (pinned, or placed by hand, D217). `rel` holds
 * the boxes as drawn now, relative to the parent. A kept container never grows over its neighbours: when its contents, laid out anew,
 * would no longer fit in it, they stay as they are too. `turn`: a stored direction may be changed when nothing meets the bar in it.
 */
export async function wholeLayout(vm: ViewModel, rel: ReadonlyMap<string, Box>, keep: ReadonlySet<string>, elk: ElkLike, measure: Measure, opts: { max?: number; turn?: boolean; /** Look for routes of fewer turns after the layout (issue 1037); on unless false. */ fewerTurns?: boolean } = {}): Promise<WholeLayout> {
  const max = opts.max ?? maxCandidates(vm);
  const tried: (Omit<WholeLayout, "candidates"> & { finish?: Finish })[] = [];
  // The search ends with a layout that has hardly a crossing, or an arrangement that meets the bar and beats the first layout.
  const good = (l: Omit<WholeLayout, "candidates">, i: number): boolean => l.bar.meetsBar && (l.bar.crossings <= GOOD_ENOUGH || (i > 0 && isBetter(l.bar, tried[0]!.bar)));
  /** Tries one layout, unless the search is over. */
  const attempt = async (strategy: string, v: ViewModel, direction?: Direction): Promise<void> => {
    if (tried.length && (tried.length >= max || tried.some(good))) return;
    // Between two layouts the view answers the user.
    if (tried.length) await rest();
    const l = await layoutOne(direction ? { ...v, layoutDirection: direction } : v, rel, keep, elk, measure, opts.fewerTurns !== false);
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
  // The layouts were compared after a quick search for fewer turns; the one that is kept gets the thorough one.
  const { finish, ...quick } = best;
  return { ...quick, ...(finish ? await finish() : {}), candidates: tried.map((t) => ({ strategy: t.direction ? `${t.strategy}:${t.direction}` : t.strategy, crossings: t.bar.crossings, problems: otherProblems(t.bar), width: t.bar.width, height: t.bar.height })) };
}

/** Lets the page answer the user before the next piece of work. */
const rest = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

type Finish = () => Promise<Pick<WholeLayout, "boxes" | "edges" | "bar">>;

/** One layout of the whole diagram, measured; `finish` searches its lines thoroughly for fewer turns. */
async function layoutOne(vm: ViewModel, rel: ReadonlyMap<string, Box>, keep: ReadonlySet<string>, elk: ElkLike, measure: Measure, fewerTurns = true): Promise<Omit<WholeLayout, "strategy" | "candidates"> & { finish?: Finish }> {
  const run = async (kept: ReadonlySet<string>) => {
    const stripped: ViewModel = {
      ...vm,
      // A kept node goes into the layout with its box, so the rest is laid out around it.
      nodes: vm.nodes.map(({ geometry: _g, ...n }) => { const k = kept.has(n.id) ? rel.get(n.id) : undefined; return k ? { ...n, geometry: { x: k.x, y: k.y, w: k.w, h: k.h } } : n; }),
      edges: vm.edges.map(({ points: _p, byHand: _h, ...e }) => e),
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
  const merged = mergeCandidates(stripped);
  // The lines the user routed by hand stay where both ends keep their place to each other (#1073); they are drawn first, so the others keep off them.
  const { kept, redrawn } = keepRoutes(vm, absoluteBoxes(vm, rel), absoluteBoxes(stripped, layout.boxes), new Set(merged.keys()));
  const withKept = (v: ViewModel): ViewModel => (kept.size ? { ...v, edges: v.edges.map((e) => { const p = kept.get(e.id); return p ? { ...e, points: p, byHand: true } : e; }) } : v);
  const svg = buildSvg(withKept(stripped), layout.boxes, measure, {}, { routes: layout.routes, routesOnly: !sequence });
  const boxes = vm.nodes.flatMap((n) => { const now = layout.boxes.get(n.id), was = keep.has(n.id) ? rel.get(n.id) : undefined; const b = now && was && Math.abs(now.w - was.w) <= 1 && Math.abs(now.h - was.h) <= 1 ? { ...now, w: was.w, h: was.h } : now; return b ? [{ id: n.id, x: b.x, y: b.y, w: b.w, h: b.h }] : []; });
  const toStore = (routes: ReadonlyMap<string, readonly { x: number; y: number }[]>): EdgePoints[] => vm.edges.flatMap((e) => { const p = merged.has(e.id) ? undefined : kept.get(e.id) ?? routes.get(e.id); return p && p.length >= 2 ? [{ id: e.id, points: p.map((q) => ({ x: q.x, y: q.y })) }] : []; });
  const edges = toStore(svg.routes);
  const tally = { keptRoutes: [...kept.keys()], redrawnRoutes: redrawn.length };
  if (sequence) return { ...tally, boxes, edges, bar: barProblems(stripped, absoluteBoxes(stripped, layout.boxes), svg.routes, svg.labels, { sequence }) };
  // Measured as the saved file is drawn again, from its boxes and routes and without the groups of a strategy, which are not stored.
  const { groups, autoGroups, ...plain } = stripped;
  const byBox = new Map(boxes.map((b) => [b.id, b] as const));
  const saved = (lines: readonly EdgePoints[]): ViewModel => {
    const byRoute = new Map(lines.map((e) => [e.id, e.points] as const));
    return {
      ...plain,
      ...(groups && !autoGroups ? { groups } : {}),
      nodes: plain.nodes.map((n) => { const b = byBox.get(n.id); return b ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }),
      edges: plain.edges.map((e) => { const p = byRoute.get(e.id); return p ? { ...e, points: p, ...(kept.has(e.id) ? { byHand: true } : {}) } : e; }),
    };
  };
  // The routes are stored as they are drawn again (the passes of the drawing may still move a line of the file), until they stay.
  const settle = async (start: EdgePoints[]): Promise<{ edges: EdgePoints[]; again: ViewModel; drawn: Awaited<ReturnType<typeof layoutDiagram>> }> => {
    let es = start, vmAgain = saved(es);
    const lay = await layoutDiagram(vmAgain, elk, measure);
    for (let i = 0; i < 4; i++) {
      const next = toStore(buildSvg(vmAgain, lay.boxes, measure, {}, { routes: lay.routes, routesOnly: true }).routes);
      if (JSON.stringify(next) === JSON.stringify(es)) break;
      es = next;
      vmAgain = saved(es);
    }
    return { edges: es, again: vmAgain, drawn: lay };
  };
  const measureOf = (r: { again: ViewModel; drawn: Awaited<ReturnType<typeof layoutDiagram>> }) => {
    const s = buildSvg(r.again, r.drawn.boxes, measure, {}, { routes: r.drawn.routes });
    return { svg: s, bar: barProblems(r.again, absoluteBoxes(r.again, r.drawn.boxes), s.routes, s.labels, { sequence }) };
  };
  const base = await settle(edges);
  if (!fewerTurns || vm.edges.length > MOST_LINES) return { ...tally, boxes, edges: base.edges, bar: measureOf(base).bar };
  const baseM = measureOf(base);
  // Each line that the layout engine drew is compared with routes of fewer turns (issue 1037); the result stands when it is no worse in anything else.
  const abs2 = absoluteBoxes(base.again, base.drawn.boxes), faults = labelFaults(base.again, abs2, baseM.svg.routes, baseM.svg.labels, merged);
  const straighter = async (quick: boolean, from: Awaited<ReturnType<Finish>>): ReturnType<Finish> => {
    let best = from;
    // The quick search is all there is for a diagram of many lines: only the other way to place labels is left to try.
    const many = vm.edges.length > MANY_LINES;
    const loops = new Set(vm.edges.filter((e) => e.source === e.target).map((e) => e.id));
    const hard = (m: ReadonlyMap<string, number>): number => [...m.values()].filter((f) => f >= HARD_FAULT).length;
    // Twice: with room for each label beside its line, and with labels on their lines allowed; the drawing with fewer turns is kept.
    for (const beside of quick ? [true] : many ? [false] : [true, false]) for (let round = 0, stay = new Set<string>(); round < LABEL_ROUNDS; round++) {
      // The view answers the user between two tries.
      await rest();
      const steps = simplifySteps({ vm: base.again, abs: abs2, routes: baseM.svg.routes, labels: baseM.svg.labels, context: svg.routeContext, merged, measure, keep: stay, beside, quick });
      let step = steps.next();
      while (!step.done) { await rest(); step = steps.next(); }
      const fewer = step.value;
      await rest();
      if (fewer.size === 0) break;
      const trial = await settle(toStore(new Map([...baseM.svg.routes, ...fewer])));
      await rest();
      const trialM = measureOf(trial);
      if (trialM.bar.turns > best.bar.turns || (trialM.bar.turns === best.bar.turns && trialM.bar.crossings >= best.bar.crossings)) break;
      // Labels are placed after the lines and may move. No more of them than before may touch another line or a node, a self loop keeps its label
      // beside it, and more labels than before stand on their own line only for the turns that this saves. Where that fails, the new route
      // nearest to each worse label is given up and the rest is tried again.
      const now = labelFaults(trial.again, abs2, trialM.svg.routes, trialM.svg.labels, merged);
      const more = hard(now) > hard(faults), onLine = now.size - faults.size > (baseM.bar.turns - trialM.bar.turns) / TURNS_PER_LABEL;
      const worse = [...now].filter(([id, f]) => f > (faults.get(id) ?? 0) && (loops.has(id) || (more && f >= HARD_FAULT) || onLine)).map(([id]) => id).sort((p, q) => Number(fewer.has(q)) - Number(fewer.has(p)));
      if (worse.length === 0) {
        if (trialM.bar.crossings <= baseM.bar.crossings && otherProblems(trialM.bar) <= otherProblems(baseM.bar) && (trialM.bar.meetsBar || !baseM.bar.meetsBar)) best = { boxes, edges: trial.edges, bar: trialM.bar };
        break;
      }
      const before = stay.size;
      for (const id of worse) {
        // What took the place the label had.
        const l = baseM.svg.labels.get(id) ?? trialM.svg.labels.get(id)!, away = (k: string): number => boxRouteDist(l, trialM.svg.routes.get(k)!);
        const near = fewer.has(id) ? id : [...fewer.keys()].filter((k) => !stay.has(k)).sort((p, q) => away(p) - away(q))[0];
        if (near !== undefined) { stay.add(near); break; }
      }
      if (stay.size === before) break;
    }
    return best;
  };
  const first = await straighter(true, { boxes, edges: base.edges, bar: baseM.bar });
  return { ...first, ...tally, finish: () => straighter(false, first) };
}
