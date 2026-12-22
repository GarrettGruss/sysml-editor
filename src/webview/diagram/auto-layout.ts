import type { EdgePoints, NodeBox } from "../../diagram/protocol.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { barProblems, type BarResult } from "./bar.js";
import { absoluteBoxes, type Box, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, mergeCandidates } from "./svg.js";

export interface WholeLayout {
  boxes: NodeBox[];
  /** The route of every line as drawn (D214), but for a flow drawn on its succession's line, which stores none (issue 248). */
  edges: EdgePoints[];
  bar: BarResult;
}

/**
 * Lay the whole diagram out again around the nodes in `keep`, which stay where they are (pinned, or placed by hand, D217). `rel` holds
 * the boxes as drawn now, relative to the parent. A kept container never grows over its neighbours: when its contents, laid out anew,
 * would no longer fit in it, they stay as they are too.
 */
export async function wholeLayout(vm: ViewModel, rel: ReadonlyMap<string, Box>, keep: ReadonlySet<string>, elk: ElkLike, measure: Measure): Promise<WholeLayout> {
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
  return {
    // A kept container measured a pixel wider (rounding) keeps the size it had.
    boxes: vm.nodes.flatMap((n) => { const now = layout.boxes.get(n.id), was = keep.has(n.id) ? rel.get(n.id) : undefined; const b = now && was && Math.abs(now.w - was.w) <= 1 && Math.abs(now.h - was.h) <= 1 ? { ...now, w: was.w, h: was.h } : now; return b ? [{ id: n.id, x: b.x, y: b.y, w: b.w, h: b.h }] : []; }),
    edges: vm.edges.flatMap((e) => { const p = merged.has(e.id) ? undefined : svg.routes.get(e.id); return p && p.length >= 2 ? [{ id: e.id, points: p.map((q) => ({ x: q.x, y: q.y })) }] : []; }),
    bar: barProblems(stripped, absoluteBoxes(stripped, layout.boxes), svg.routes, svg.labels, { sequence: vm.kind === "sequence" }),
  };
}
