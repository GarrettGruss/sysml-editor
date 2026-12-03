/**
 * #258: the run 19 diagrams through the DoDAF image export path (as in render-248.test.ts), on the real files, with the
 * Arial measure. The harness is first checked against run 19's exported SVGs (test/fixtures/run19/images).
 */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../diagram/format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";
import { pickEdge } from "./routing.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run19/", import.meta.url);
const GRAPH_VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];

async function render(name: string, selected?: ReadonlySet<string>) {
  const ix = new ModelIndex();
  for (const f of ["model.sysml", "DoDAF.sysml"]) ix.setDocument(`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8"));
  const r = parseDiagram(readFileSync(new URL(`Model-${name}.sysmld`, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes, ...(selected ? { selected } : {}) });
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg };
}

function boxSegDist(b: Box, p: Pt, q: Pt): number {
  let best = Infinity;
  const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y)));
  for (let i = 0; i <= n; i++) {
    const x = p.x + ((q.x - p.x) * i) / n, y = p.y + ((q.y - p.y) * i) / n;
    best = Math.min(best, Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)));
  }
  return best;
}
const routeDist = (b: Box, pts: readonly Pt[]) => Math.min(...pts.slice(1).map((q, i) => boxSegDist(b, pts[i]!, q)));
const sameRoute = (a: readonly Pt[], b: readonly Pt[]) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i]!.x) < 0.5 && Math.abs(p.y - b[i]!.y) < 0.5);

/** The y offsets (relative to the node) of the horizontal compartment dividers drawn in each node. */
function dividers(content: string): Map<string, number[]> {
  const out = new Map<string, number[]>();
  let cur: string | undefined;
  for (const m of content.matchAll(/<g data-node="([^"]+)"|<line x1="0" y1="([\d.]+)" x2="[\d.]+" y2="([\d.]+)"/g)) {
    if (m[1]) { cur = m[1]; continue; }
    if (cur && m[2] === m[3]) out.set(cur, [...(out.get(cur) ?? []), Number(m[2])]);
  }
  return out;
}

/**
 * Before this fix every node box and every route of the eight views matched run 19's exported SVGs to 2 px (checked
 * with the Arial measure). This fix lays out CV-2, OV-1, OV-2, OV-5b, SV-1, SV-2 and SV-4 anew and draws the
 * SV-1-Structure specialisations as a tree, and #260 then dropped the standard-reference nodes from SV-1-Structure, so no
 * view still matches the export: their node boxes are pinned to the new layout below instead.
 */

/** Whether a route runs a long vertical segment in a container's side margin (outside every child's x range). */
function inMargin(pts: readonly Pt[], frame: Box, kids: Box[]): boolean {
  const left = Math.min(...kids.map((k) => k.x)), right = Math.max(...kids.map((k) => k.x + k.w));
  return pts.slice(1).some((q, i) => {
    const p = pts[i]!;
    return Math.abs(p.x - q.x) < 0.5 && Math.abs(p.y - q.y) > 40 && (p.x < left - 1 || p.x > right + 1) && p.x > frame.x && p.x < frame.x + frame.w;
  });
}
/** Whether a border line of b runs through the inside of l. */
function straddles(l: Box, b: Box): boolean {
  const inX = (x: number) => x > l.x + 1 && x < l.x + l.w - 1, inY = (y: number) => y > l.y + 1 && y < l.y + l.h - 1;
  const spanY = l.y + l.h > b.y && l.y < b.y + b.h, spanX = l.x + l.w > b.x && l.x < b.x + b.w;
  return (spanY && (inX(b.x) || inX(b.x + b.w))) || (spanX && (inY(b.y) || inY(b.y + b.h)));
}

describe("run 19 generalization tree (#258)", () => {
  it.each([["SV-1-Structure", "n2"], ["CV-2", "n2"]])("%s: specialisations into %s share one trunk and one hollow head", async (view, parent) => {
    const { vm, svg } = await render(view);
    const specs = vm.edges.filter((e) => e.style === "specialization" && e.target === parent);
    expect(specs.length).toBeGreaterThan(1);
    const rs = specs.map((e) => svg.routes.get(e.id)!);
    // One end point, and a last segment that every line runs along: the trunk (the shortest last segment, at least a head long).
    const end = rs[0]!.at(-1)!;
    const len = (r: Pt[]) => Math.hypot(end.x - r.at(-2)!.x, end.y - r.at(-2)!.y);
    const trunk = Math.min(...rs.map(len));
    expect(trunk, JSON.stringify(rs)).toBeGreaterThanOrEqual(14);
    for (const r of rs) {
      expect(r.at(-1), JSON.stringify(rs)).toEqual(end);
      const b = r.at(-2)!, a = rs.find((x) => len(x) === trunk)!.at(-2)!;
      expect(Math.abs(b.x - end.x) < 0.5 ? Math.abs(a.x - end.x) < 0.5 : Math.abs(b.y - end.y) < 0.5 && Math.abs(a.y - end.y) < 0.5, JSON.stringify(rs)).toBe(true);
    }
    // No line owns a head: the one shared head is a separate element that is not hit by the pointer.
    const heads = specs.filter((e) => (svg.content.match(new RegExp(`<g data-edge="${e.id}"[^]*?</g>`))?.[0] ?? "").includes("<polygon"));
    expect(heads.length).toBe(0);
    expect(svg.content.match(new RegExp(`<polygon data-tree-head="${parent}" pointer-events="none"`, "g"))?.length).toBe(1);
    expect(svg.content.match(/<polygon/g)?.length ?? 0, "polygons of the whole drawing").toBe((svg.content.match(/data-style="composition"/g)?.length ?? 0) + 1);
  });

  it("CV-2 places the parent capability above its children", async () => {
    const { abs } = await render("CV-2");
    const p = abs.get("n2")!;
    for (const c of ["n3", "n4"]) expect(p.y + p.h, `${c} ${JSON.stringify(abs.get(c))}`).toBeLessThan(abs.get(c)!.y);
  });
});

describe("run 19 OV-5b (#258)", () => {
  it("wraps into balanced columns with every succession short", async () => {
    const { abs, svg } = await render("OV-5b-HandleEmergency");
    const steps = ["n2", "n3", "n4", "n5", "n6"].map((id) => abs.get(id)!);
    const cols = new Map<number, number>();
    for (const s of steps) { const k = Math.round((s.x + s.w / 2) / 150); cols.set(k, (cols.get(k) ?? 0) + 1); }
    expect(Math.max(...cols.values()) - Math.min(...cols.values()), JSON.stringify(steps)).toBeLessThanOrEqual(1);
    // Since issue 299 every column reads top to bottom (this issue had a snake): the succession from the bottom of the first
    // column (e3, selectUnits) to the top of the next is the one longer line; the others stay short.
    for (const id of ["e1", "e2", "e3", "e4"]) {
      const r = svg.routes.get(id)!;
      const len = r.slice(1).reduce((t, q, i) => t + Math.abs(q.x - r[i]!.x) + Math.abs(q.y - r[i]!.y), 0);
      expect(len, `${id} ${JSON.stringify(r)}`).toBeLessThanOrEqual(id === "e3" ? 600 : 220);
    }
  });
});

describe.each(["SV-1", "SV-2"])("run 19 %s (#258)", (view) => {
  it("runs no line down the container's side margin", async () => {
    const { vm, abs, svg } = await render(view);
    const kids = vm.nodes.filter((n) => n.parent === "n1").map((n) => abs.get(n.id)!);
    for (const e of vm.edges) expect(inMargin(svg.routes.get(e.id)!, abs.get("n1")!, kids), `${e.id} ${JSON.stringify(svg.routes.get(e.id))}`).toBe(false);
  });
});

describe("run 19 OV-2 (#258)", () => {
  it("draws the lines between dispatcher and responder straight, without a detour into a side", async () => {
    const { svg } = await render("OV-2");
    for (const id of ["e3", "e6", "e7"]) expect(svg.routes.get(id)!.length, `${id} ${JSON.stringify(svg.routes.get(id))}`).toBe(2);
  });

  it("places each node next to its neighbours in the chain caller, callTaker, dispatcher, responder", async () => {
    const { abs } = await render("OV-2");
    const c = (id: string) => { const b = abs.get(id)!; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
    const chain = ["n2", "n3", "n4", "n5"];
    // Each next node is below the one before it in its column, or (since issue 299, which replaced the snake of this issue)
    // at the top of the next column after the bottom of the one before; no other node sits between the two.
    const xs = chain.map((id) => c(id).x), ys = chain.map((id) => c(id).y);
    chain.slice(1).forEach((id, i) => {
      const a = c(chain[i]!), b = c(id);
      const sameCol = Math.abs(a.x - b.x) < 2 && b.y > a.y;
      const nextCol = b.x > a.x + 2 && chain.every((_, k) => Math.abs(xs[k]! - a.x) >= 2 || ys[k]! <= a.y) && chain.every((_, k) => Math.abs(xs[k]! - b.x) >= 2 || ys[k]! >= b.y);
      expect(sameCol || nextCol, `${chain[i]} ${id} ${JSON.stringify([a, b])}`).toBe(true);
      if (!sameCol) return;
      for (const o of chain) {
        if (o === id || o === chain[i]) continue;
        const m = c(o);
        const between = Math.abs(a.x - b.x) < 2 ? Math.abs(m.x - a.x) < 2 && (m.y - a.y) * (m.y - b.y) < 0 : Math.abs(m.y - a.y) < 2 && (m.x - a.x) * (m.x - b.x) < 0;
        expect(between, `${o} between ${chain[i]} and ${id}`).toBe(false);
      }
    });
  });
});

describe("run 19 SV-4 (#258)", () => {
  it("lets no label straddle a container border", async () => {
    const { vm, abs, svg } = await render("SV-4");
    const containers = vm.nodes.filter((n) => vm.nodes.some((k) => k.parent === n.id)).map((n) => abs.get(n.id)!);
    for (const [id, l] of svg.labels) for (const b of containers) expect(straddles(l, b), `${id} ${JSON.stringify(l)} on ${JSON.stringify(b)}`).toBe(false);
  });
});


describe("run 19 generalization tree selection (#258)", () => {
  it("picks and highlights a non-first specialisation by its own branch, never by the shared trunk", async () => {
    const { vm, svg } = await render("SV-1-Structure");
    const specs = vm.edges.filter((e) => e.style === "specialization" && e.target === "n2");
    const e = specs.find((x, i) => i > 0 && svg.routes.get(x.id)!.length > 2)!;
    const branch = svg.hitRoutes.get(e.id)!, full = svg.routes.get(e.id)!;
    expect(branch).toEqual(full.slice(0, -1));
    // On its branch (the middle of its first segment): this line.
    const p = { x: (branch[0]!.x + branch[1]!.x) / 2, y: (branch[0]!.y + branch[1]!.y) / 2 };
    expect(pickEdge(svg.hitRoutes, p, 3)).toBe(e.id);
    // On the trunk: no line.
    const end = full.at(-1)!, join = full.at(-2)!;
    expect(pickEdge(svg.hitRoutes, { x: (end.x + join.x) / 2 + (end.x > join.x ? 4 : 0), y: (end.y + join.y) / 2 }, 2)).toBeUndefined();
    // Selected, only the branch is highlighted.
    const sel = await render("SV-1-Structure", new Set([e.id]));
    const hl = sel.svg.content.match(new RegExp(`<g data-edge="${e.id}"[^>]*><polyline data-highlight="true" points="([^"]+)"`))![1]!;
    expect(hl).toBe(branch.map((q) => `${q.x},${q.y}`).join(" "));
  });
});

/** Node boxes of the views this fix lays out anew, pinned to the new layout so they keep coverage. */
describe("run 19 layouts after the fix (#258)", () => {
  it.each(["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1-Structure", "SV-1", "SV-2", "SV-4"])("%s node boxes", async (view) => {
    const { vm, abs } = await render(view);
    expect(Object.fromEntries(vm.nodes.filter((n) => abs.has(n.id)).map((n) => [n.id, abs.get(n.id)]))).toMatchSnapshot();
  });

  it("OV-1 is a 2x2 grid in chain order whose lines are straight and do not overlap", async () => {
    const { vm, abs, svg } = await render("OV-1");
    const c = (id: string) => { const b = abs.get(id)!; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
    // Since issue 299 both columns read top to bottom (issue 258 had responder above dispatcher, a snake): caller above
    // callTaker; dispatcher in the next column level with caller, responder below it.
    expect(Math.abs(c("n2").x - c("n3").x)).toBeLessThan(2);
    expect(c("n2").y).toBeLessThan(c("n3").y);
    expect(Math.abs(c("n2").y - c("n4").y)).toBeLessThan(2);
    expect(c("n3").x).toBeLessThan(c("n4").x);
    expect(Math.abs(c("n4").x - c("n5").x)).toBeLessThan(2);
    expect(c("n4").y).toBeLessThan(c("n5").y);
    const es = vm.edges.filter((e) => svg.routes.has(e.id));
    // The lines down a column are straight; the one line from the bottom of the first column to the top of the next has two bends.
    for (const e of es) expect(svg.routes.get(e.id)!.length, e.id).toBe(e.source === "n3" && e.target === "n4" ? 4 : 2);
    for (const a of es) for (const b of es) {
      if (a.id >= b.id) continue;
      const [p, q] = svg.routes.get(a.id)!, [r, t] = svg.routes.get(b.id)!;
      const vert = Math.abs(p!.x - q!.x) < 0.5 && Math.abs(r!.x - t!.x) < 0.5 && Math.abs(p!.x - r!.x) < 6;
      const hor = Math.abs(p!.y - q!.y) < 0.5 && Math.abs(r!.y - t!.y) < 0.5 && Math.abs(p!.y - r!.y) < 6;
      const over = vert ? Math.min(Math.max(p!.y, q!.y), Math.max(r!.y, t!.y)) - Math.max(Math.min(p!.y, q!.y), Math.min(r!.y, t!.y))
        : hor ? Math.min(Math.max(p!.x, q!.x), Math.max(r!.x, t!.x)) - Math.max(Math.min(p!.x, q!.x), Math.min(r!.x, t!.x)) : 0;
      expect(over, `${a.id} ${b.id}`).toBeLessThanOrEqual(1);
    }
  });
});
