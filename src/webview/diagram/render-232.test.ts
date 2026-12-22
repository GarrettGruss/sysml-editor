/**
 * #232: the run 14 diagrams through the exact path the DoDAF image export takes (sysml_dodaf_generate ->
 * renderImage -> webview `render` -> layoutDiagram -> SvgRenderer.toSvgString -> buildSvg), on the real files.
 * The host loads every .sysml file of the workspace (model.sysml and DoDAF.sysml) and the generated diagram no longer
 * has a package frame, so the fixtures are read the same way.
 */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { absoluteBoxes, describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { collinearOverlap, contains, routeThroughBox } from "./routing.js";
import { buildSvg } from "./svg.js";

/** Two specialisations into one parent: since issue 258 they share a trunk and its head (the generalization tree). */
const inTree = (a: string, b: string, routes: ReadonlyMap<string, readonly { x: number; y: number }[]>) => /^d:specialization:/.test(a) && /^d:specialization:/.test(b) && a.split(":")[3] === b.split(":")[3] && sameEnd(routes.get(a), routes.get(b));
const sameEnd = (p?: readonly { x: number; y: number }[], q?: readonly { x: number; y: number }[]) => !!p && !!q && Math.abs(p.at(-1)!.x - q.at(-1)!.x) < 0.5 && Math.abs(p.at(-1)!.y - q.at(-1)!.y) < 0.5;

// Close to the webview's canvas measure of 12 px / 10 px Arial (average glyph widths).
const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run14/", import.meta.url);

async function render(name: string) {
  const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8")])));
  const r = parseDiagram(readFileSync(new URL(`Model-${name}.sysmld`, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg };
}

const views = ["OV-2", "SV-1-Structure", "SV-2", "SV-4", "CV-2"];
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const sideOfPt = (p: Pt, b: Box): string | undefined => (near(p.x, b.x) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "L" : near(p.x, b.x + b.w) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "R" : near(p.y, b.y) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "U" : near(p.y, b.y + b.h) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "D" : undefined);
/** Distance from a box to a segment (0 when they touch). */
function boxSegDist(b: Box, p: Pt, q: Pt): number {
  let best = Infinity;
  for (let i = 0; i <= 20; i++) {
    const x = p.x + ((q.x - p.x) * i) / 20, y = p.y + ((q.y - p.y) * i) / 20;
    const dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.y - y, 0, y - b.y - b.h);
    best = Math.min(best, Math.hypot(dx, dy));
  }
  return best;
}
const routeDist = (b: Box, pts: readonly Pt[]) => Math.min(...pts.slice(1).map((q, i) => boxSegDist(b, pts[i]!, q)));

describe.each(views)("run 14 %s as exported (#232)", (view) => {
  it("every label lies within 24 px of its own edge", async () => {
    const { svg } = await render(view);
    for (const [id, l] of svg.labels) expect(routeDist(l, svg.routes.get(id)!), `${id} ${JSON.stringify(l)} ${JSON.stringify(svg.routes.get(id))}`).toBeLessThanOrEqual(24);
  });

  it("no two labels overlap and no label sits on a box border", async () => {
    const { vm, abs, svg } = await render(view);
    const ls = [...svg.labels.entries()];
    for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) expect(hit(ls[i]![1], ls[j]![1]), `${ls[i]![0]} vs ${ls[j]![0]}`).toBe(false);
    const parents = new Set(vm.nodes.map((n) => n.parent));
    for (const [id, l] of ls) for (const n of vm.nodes) {
      const b = abs.get(n.id);
      if (!b || !hit(l, b)) continue;
      expect(parents.has(n.id) && contains(b, l), `label ${id} on ${n.id} ${JSON.stringify([l, b])}`).toBe(true);
    }
  });

  it("ends of different edges on one node side are at least 12 px apart", async () => {
    const { vm, abs, svg } = await render(view);
    const ends: { node: string; pt: Pt; e: string; side: string }[] = [];
    for (const e of vm.edges) {
      const p = svg.routes.get(e.id);
      if (!p || e.source === e.target) continue;
      for (const [node, pt] of [[e.source, p[0]!], [e.target, p[p.length - 1]!]] as const) {
        const box = abs.get(node), side = box && sideOfPt(pt, box);
        if (side) ends.push({ node, pt, e: e.id, side });
      }
    }
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const a = ends[i]!, b = ends[j]!;
      if (a.node !== b.node || a.e === b.e || a.side !== b.side || inTree(a.e, b.e, svg.routes)) continue;
      expect(Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y), `${a.e} vs ${b.e} on ${a.node}`).toBeGreaterThanOrEqual(12);
    }
  });

  it("edges between different pairs share no collinear segment", async () => {
    const { vm, svg } = await render(view);
    const es = vm.edges.filter((e) => e.source !== e.target && svg.routes.has(e.id));
    const pair = (e: { source: string; target: string }) => [e.source, e.target].sort().join("|");
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i]!, b = es[j]!;
      if (pair(a) === pair(b) || inTree(a.id, b.id, svg.routes)) continue;
      const p = svg.routes.get(a.id)!, q = svg.routes.get(b.id)!;
      let o = 0;
      for (let x = 1; x < p.length; x++) for (let y = 1; y < q.length; y++) o += collinearOverlap(p[x - 1]!, p[x]!, q[y - 1]!, q[y]!);
      expect(o, `${a.id} vs ${b.id}`).toBeLessThanOrEqual(4);
    }
  });

  it("no line or label enters a container's header or doc band", async () => {
    const { vm, abs, svg } = await render(view);
    const parents = new Set(vm.nodes.map((n) => n.parent));
    for (const n of vm.nodes.filter((m) => parents.has(m.id) && abs.has(m.id))) {
      const b = abs.get(n.id)!;
      const band = { x: b.x, y: b.y, w: b.w, h: Math.min(b.h, describeBox(n, measure, b.w).bodyTop) };
      for (const e of vm.edges) {
        const pts = svg.routes.get(e.id);
        if (pts && e.source !== n.id && e.target !== n.id) expect(routeThroughBox(pts, band), `${e.id} through header of ${n.id}`).toBe(false);
        const l = svg.labels.get(e.id);
        if (l) expect(hit(l, band), `label ${e.id} in header of ${n.id}`).toBe(false);
      }
    }
  });

  it("generalization and composition lines end on the outer border", async () => {
    const { vm, abs, svg } = await render(view);
    for (const e of vm.edges) {
      if (e.style !== "specialization" && e.style !== "composition") continue;
      const p = svg.routes.get(e.id);
      if (!p) continue;
      expect(sideOfPt(p[0]!, abs.get(e.source)!), `${e.id} start`).toBeDefined();
      expect(sideOfPt(p[p.length - 1]!, abs.get(e.target)!), `${e.id} end ${JSON.stringify(p)} ${JSON.stringify(abs.get(e.target))}`).toBeDefined();
    }
  });
});

describe("run 14 SV-4 (#232)", () => {
  it("wraps into a drawing no wider than 2.5 times its height", async () => {
    const { svg } = await render("SV-4");
    expect(svg.bounds.w / svg.bounds.h).toBeLessThanOrEqual(2.5);
  });
});

describe("DoDAF package frame (#232)", () => {
  it("is dropped when it only wraps the diagram, and kept for a part root", () => {
    const doc = { version: 1, kind: "general", root: "P", sources: [], nodes: [{ id: "n1", ref: "P" }, { id: "n2", ref: "P::A", parent: "n1" }], edges: [] } as never;
    expect(dropPackageFrame(doc, { kind: "package", qualifiedName: "P" }).nodes).toEqual([{ id: "n2", ref: "P::A" }]);
    expect(dropPackageFrame(doc, { kind: "part def", qualifiedName: "P" })).toBe(doc);
  });
});
