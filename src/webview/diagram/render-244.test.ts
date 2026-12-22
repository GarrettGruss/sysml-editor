/**
 * #244: the run 16 diagrams through the DoDAF image export path (as in render-238.test.ts), on the real files.
 * Text is measured with Arial glyph widths: with a flat width per character the descriptions wrapped differently, the
 * boxes had other sizes and the layout under test was not the one the real export drew. With this measure the
 * boxes and routes match run 16's exported SVGs (docs/dodaf/images) to a few px.
 */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg } from "./svg.js";

/** Two specialisations into one parent: since issue 258 they share a trunk and its head (the generalization tree). */
const inTree = (a: string, b: string, routes: ReadonlyMap<string, readonly { x: number; y: number }[]>) => /^d:specialization:/.test(a) && /^d:specialization:/.test(b) && a.split(":")[3] === b.split(":")[3] && sameEnd(routes.get(a), routes.get(b));
const sameEnd = (p?: readonly { x: number; y: number }[], q?: readonly { x: number; y: number }[]) => !!p && !!q && Math.abs(p.at(-1)!.x - q.at(-1)!.x) < 0.5 && Math.abs(p.at(-1)!.y - q.at(-1)!.y) < 0.5;

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run16/", import.meta.url);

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

const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const sideOfPt = (p: Pt, b: Box): string | undefined => (near(p.x, b.x) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "L" : near(p.x, b.x + b.w) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "R" : near(p.y, b.y) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "U" : near(p.y, b.y + b.h) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "D" : undefined);
const boxPtDist = (b: Box, p: Pt) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h));

describe("harness matches the real run 16 export (#244)", () => {
  it("SV-1-Structure node boxes and routes are those of docs/dodaf/images/SV-1-Structure.svg", async () => {
    const { abs, svg } = await render("SV-1-Structure");
    // From the exported SVG: translate(x y) and rect width/height of each node, and the radio line before the fix.
    // Since issue 263 the parts stand in the whole's part order (callHandlingSystem first), so only the whole and the
    // part sizes are still those of the export.
    expect(abs.get("n7")).toEqual({ x: 20, y: 20, w: 249, h: 208 });
    expect({ ...abs.get("n4")!, y: 144 }).toEqual({ x: 470, y: 144, w: 255, h: 84 });
    expect({ ...abs.get("n5")!, y: 20 }).toEqual({ x: 470, y: 20, w: 245, h: 84 });
    // Run 16 drew it at y 186, on n4's header divider; since issue 253 the straight line moved up into n4's header, and
    // since issue 258 it is the straight branch of the generalization tree, still in n4's header.
    const r = svg.routes.get("d:specialization:n4:n2")!;
    // Since issue 263 n4 no longer stands across from n2, so its branch bends: it still leaves n4 in its header.
    const n4 = abs.get("n4")!;
    expect(r[0]!.y, JSON.stringify(r)).toBe(r[1]!.y);
    expect(r[0]!.y, JSON.stringify(r)).toBeGreaterThan(n4.y);
    expect(r[0]!.y, JSON.stringify(r)).toBeLessThan(n4.y + 42);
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
    const { abs, out, svg } = await decorated();
    for (const a of out) {
      const same = out.filter((b) => b.node === a.node && b.side === a.side);
      const box = abs.get(a.node)!, len = a.side === "L" || a.side === "R" ? box.h : box.w;
      const want = Math.min(32, len / (same.length + 1)) - 0.5;
      // Since #270 composition diamonds start at their parts' rows of the whole, one row (16 px) apart.
      const rows = (b: { e: string }) => a.e.startsWith("d:composition") && b.e.startsWith("d:composition");
      for (const b of same) if (b !== a && !inTree(a.e, b.e, svg.routes)) expect(Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y), `${a.e} vs ${b.e} on ${a.node}`).toBeGreaterThanOrEqual(rows(b) ? 15.5 : want);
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

  it("leaves no empty band wider than 100 px (or the widest label between them) between top-level boxes", async () => {
    const { vm, abs, svg } = await render("SV-4");
    // A column gap holds the labels of the lines that cross it (#245 made flow labels longer than 100 px).
    const limit = Math.max(100, ...[...svg.labels.values()].map((l) => l.w + 24));
    const tops = vm.nodes.filter((n) => !n.parent && abs.has(n.id)).map((n) => abs.get(n.id)!);
    for (const [lo, len] of [["y", "h"], ["x", "w"]] as const) {
      const sorted = [...tops].sort((a, b) => a[lo] - b[lo]);
      for (let i = 1; i < sorted.length; i++) {
        const gap = sorted[i]![lo] - Math.max(...sorted.slice(0, i).map((b) => b[lo] + b[len]));
        expect(gap, `${lo} ${JSON.stringify(tops)}`).toBeLessThanOrEqual(lo === "x" ? limit : 100);
      }
    }
  });
});

describe("run 16 SV-4 flow direction (#244)", () => {
  const topOf = (vm: Awaited<ReturnType<typeof render>>["vm"], id: string) => { let n = vm.nodes.find((x) => x.id === id); while (n?.parent) n = vm.nodes.find((x) => x.id === n!.parent); return n!; };

  it("containers follow the function flow left to right, row by row", async () => {
    const { vm, abs } = await render("SV-4");
    for (const e of vm.edges) {
      const a = abs.get(topOf(vm, e.source).id)!, b = abs.get(topOf(vm, e.target).id)!;
      if (a === b) continue;
      // Same row: target to the right; next row: target below.
      if (Math.abs(a.y - b.y) < 1) expect(b.x, e.id).toBeGreaterThan(a.x);
      else expect(b.y, e.id).toBeGreaterThan(a.y);
    }
  });

  it("a row-to-row line enters its container from a side, not across the header", async () => {
    const { vm, abs, svg } = await render("SV-4");
    for (const e of vm.edges) {
      const tc = topOf(vm, e.target), sc = topOf(vm, e.source), pts = svg.routes.get(e.id)!;
      if (tc.id === sc.id) continue;
      const b = abs.get(tc.id)!, inner = abs.get(e.target)!;
      // The header band: from the container top down to its first nested box.
      const band = { x: b.x + 1, y: b.y + 1, w: b.w - 2, h: inner.y - b.y - 2 };
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1]!, q = pts[i]!;
        const lx = Math.min(p.x, q.x), hx = Math.max(p.x, q.x), ly = Math.min(p.y, q.y), hy = Math.max(p.y, q.y);
        expect(hx > band.x && lx < band.x + band.w && hy > band.y && ly < band.y + band.h, `${e.id} ${JSON.stringify(pts)}`).toBe(false);
      }
    }
  });
});

describe("spreadEnds straightening (#244)", () => {
  it("does not straighten onto another end and needs an ok check", async () => {
    const { spreadEnds } = await import("./routing.js");
    const src = { x: 0, y: 0, w: 100, h: 200 }, tgt = { x: 300, y: 0, w: 100, h: 200 };
    const line = (y: number, ty: number) => [{ x: 100, y }, { x: 200, y }, { x: 200, y: ty }, { x: 300, y: ty }];
    // Two ends packed on src's right side, their lines going to 60 and 140 on tgt.
    const a = line(100, 60), b = line(108, 140);
    // Without an ok check the far ends never move.
    spreadEnds([{ pts: a, src, tgt }, { pts: b, src, tgt }]);
    expect([a[a.length - 1]!.y, b[b.length - 1]!.y]).toEqual([60, 140]);
    // With one, it runs straight, but not onto a third line's end at tgt.
    const a2 = line(100, 60), b2 = line(108, 140), c = [{ x: 300, y: 128 }, { x: 250, y: 128 }, { x: 250, y: 190 }, { x: 100, y: 190 }];
    const ok = () => true;
    spreadEnds([{ pts: a2, src, tgt, ok }, { pts: b2, src, tgt, ok }, { pts: c, src: tgt, tgt: src, ok }]);
    expect(a2.length).toBe(2);
    const atTgt = [a2[a2.length - 1]!, b2[b2.length - 1]!, c[0]!].filter((q) => Math.abs(q.x - 300) < 1).map((q) => q.y).sort((x, y) => x - y);
    for (let i = 1; i < atTgt.length; i++) expect(atTgt[i]! - atTgt[i - 1]!, JSON.stringify(atTgt)).toBeGreaterThanOrEqual(16);
  });
});

describe.each(["OV-1", "OV-2", "SV-1", "SV-2"])("run 16 %s (#244)", (view) => {
  it("exports with an aspect ratio of at most 3:1", async () => {
    const { svg } = await render(view);
    const r = svg.bounds.w / svg.bounds.h;
    expect(Math.max(r, 1 / r), `${svg.bounds.w}x${svg.bounds.h}`).toBeLessThanOrEqual(3);
  });
});
