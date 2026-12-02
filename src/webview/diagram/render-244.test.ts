/**
 * #244: the run 16 diagrams through the DoDAF image export path (as in render-238.test.ts), on the real files.
 * Text is measured with Arial glyph widths: with a flat width per character the descriptions wrapped differently, the
 * boxes had other sizes and the layout under test was not the one the real export drew. With this measure the
 * boxes and routes match run 16's exported SVGs (docs/dodaf/images) to a few px.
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
import { buildSvg } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run16/", import.meta.url);

async function render(name: string) {
  const ix = new ModelIndex();
  for (const f of ["model.sysml", "DoDAF.sysml"]) ix.setDocument(`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8"));
  const r = parseDiagram(readFileSync(new URL(`Model-${name}.sysmld`, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg };
}

const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const sideOfPt = (p: Pt, b: Box): string | undefined => (near(p.x, b.x) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "L" : near(p.x, b.x + b.w) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "R" : near(p.y, b.y) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "U" : near(p.y, b.y + b.h) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "D" : undefined);
const boxPtDist = (b: Box, p: Pt) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h));

describe("harness matches the real run 16 export (#244)", () => {
  it("SV-1-Structure node boxes and routes are those of docs/dodaf/images/SV-1-Structure.svg", async () => {
    const { abs, svg } = await render("SV-1-Structure");
    // From the exported SVG: translate(x y) and rect width/height of each node, and the radio line before the fix.
    expect(abs.get("n7")).toEqual({ x: 20, y: 20, w: 249, h: 208 });
    expect(abs.get("n4")).toEqual({ x: 470, y: 144, w: 255, h: 84 });
    expect(abs.get("n5")).toEqual({ x: 470, y: 20, w: 245, h: 84 });
    expect(abs.get("n2")).toEqual({ x: 795, y: 158, w: 236, h: 84 });
    expect(svg.routes.get("d:specialization:n4:n2")).toEqual([{ x: 725, y: 186 }, { x: 795, y: 186 }]);
  });
});

describe("run 16 SV-1-Structure (#244)", () => {
  const decorated = async () => {
    const { vm, abs, svg } = await render("SV-1-Structure");
    const out: { e: string; node: string; other: string; pt: Pt; far: Pt; side: string; pts: Pt[] }[] = [];
    for (const e of vm.edges) {
      const p = svg.routes.get(e.id);
      if (!p || (e.style !== "composition" && e.style !== "specialization")) continue;
      const [node, other, pt, far] = e.style === "composition" ? [e.source, e.target, p[0]!, p[p.length - 1]!] : [e.target, e.source, p[p.length - 1]!, p[0]!];
      const side = sideOfPt(pt, abs.get(node)!);
      if (side) out.push({ e: e.id, node, other, pt, far, side, pts: p });
    }
    return { abs, svg, vm, out };
  };

  it("spreads decorated ends over a node side: at least min(32, side / (n + 1)) apart", async () => {
    const { abs, out } = await decorated();
    for (const a of out) {
      const same = out.filter((b) => b.node === a.node && b.side === a.side);
      const box = abs.get(a.node)!, len = a.side === "L" || a.side === "R" ? box.h : box.w;
      const want = Math.min(32, len / (same.length + 1)) - 0.5;
      for (const b of same) if (b !== a) expect(Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y), `${a.e} vs ${b.e} on ${a.node}`).toBeGreaterThanOrEqual(want);
    }
  });

  it("has no kink: a line whose decorated end lies across from the other box runs straight", async () => {
    const { abs, out } = await decorated();
    for (const a of out) {
      const o = abs.get(a.other)!;
      const across = a.side === "L" || a.side === "R" ? a.pt.y > o.y + 4 && a.pt.y < o.y + o.h - 4 : a.pt.x > o.x + 4 && a.pt.x < o.x + o.w - 4;
      if (across) expect(a.pts.length, `${a.e} ${JSON.stringify(a.pts)}`).toBe(2);
    }
  });

  it("decorated lines leaving one side do not cross each other", async () => {
    const { out } = await decorated();
    for (const a of out) for (const b of out) {
      if (a === b || a.node !== b.node || a.side !== b.side) continue;
      const h = a.side === "L" || a.side === "R";
      const [pa, pb, fa, fb] = h ? [a.pt.y, b.pt.y, a.far.y, b.far.y] : [a.pt.x, b.pt.x, a.far.x, b.far.x];
      if (pa < pb) expect(fa, `${a.e} vs ${b.e}`).toBeLessThanOrEqual(fb);
    }
  });

  it("each role label lies within 24 px of the part end of its line", async () => {
    const { vm, svg } = await render("SV-1-Structure");
    for (const e of vm.edges.filter((x) => x.style === "composition")) {
      const l = svg.labels.get(e.id), p = svg.routes.get(e.id)!;
      if (!l) continue;
      expect(boxPtDist(l, p[p.length - 1]!), `${e.id} ${JSON.stringify(l)} ${JSON.stringify(p)}`).toBeLessThanOrEqual(24);
    }
  });
});

describe("run 16 SV-4 (#244)", () => {
  it("no route point lies more than 40 px outside the union of its two end boxes", async () => {
    const { vm, abs, svg } = await render("SV-4");
    for (const e of vm.edges) {
      const pts = svg.routes.get(e.id), s = abs.get(e.source), t = abs.get(e.target);
      if (!pts || !s || !t) continue;
      const u = { x: Math.min(s.x, t.x), y: Math.min(s.y, t.y), r: Math.max(s.x + s.w, t.x + t.w), b: Math.max(s.y + s.h, t.y + t.h) };
      for (const q of pts) expect(q.x >= u.x - 40 && q.x <= u.r + 40 && q.y >= u.y - 40 && q.y <= u.b + 40, `${e.id} ${JSON.stringify(q)} ${JSON.stringify(u)}`).toBe(true);
    }
  });

  it("has an aspect ratio of at most 2:1 either way", async () => {
    const { svg } = await render("SV-4");
    const r = svg.bounds.w / svg.bounds.h;
    expect(r, `${svg.bounds.w}x${svg.bounds.h}`).toBeLessThanOrEqual(2);
    expect(r, `${svg.bounds.w}x${svg.bounds.h}`).toBeGreaterThanOrEqual(0.5);
  });

  it("leaves no empty band wider than 100 px between top-level boxes", async () => {
    const { vm, abs } = await render("SV-4");
    const tops = vm.nodes.filter((n) => !n.parent && abs.has(n.id)).map((n) => abs.get(n.id)!);
    for (const [lo, len] of [["y", "h"], ["x", "w"]] as const) {
      const sorted = [...tops].sort((a, b) => a[lo] - b[lo]);
      for (let i = 1; i < sorted.length; i++) {
        const gap = sorted[i]![lo] - Math.max(...sorted.slice(0, i).map((b) => b[lo] + b[len]));
        expect(gap, `${lo} ${JSON.stringify(tops)}`).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe.each(["OV-1", "OV-2", "SV-1", "SV-2"])("run 16 %s (#244)", (view) => {
  it("exports with an aspect ratio of at most 3:1", async () => {
    const { svg } = await render(view);
    const r = svg.bounds.w / svg.bounds.h;
    expect(Math.max(r, 1 / r), `${svg.bounds.w}x${svg.bounds.h}`).toBeLessThanOrEqual(3);
  });
});
