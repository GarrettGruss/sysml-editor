/**
 * #238: the run 15 diagrams through the exact path the DoDAF image export takes (sysml_dodaf_generate ->
 * renderImage -> webview `render` -> layoutDiagram -> SvgRenderer.toSvgString -> buildSvg), on the real files.
 * The host loads every .sysml file of the workspace (model.sysml and DoDAF.sysml) and the generated diagram no longer
 * has a package frame, so the fixtures are read the same way.
 */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../diagram/format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { absoluteBoxes, describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { collinearOverlap, routeThroughBox } from "./routing.js";
import { buildSvg } from "./svg.js";

/** Two specialisations into one parent: since issue 258 they share a trunk and its head (the generalization tree). */
const inTree = (a: string, b: string, routes: ReadonlyMap<string, readonly { x: number; y: number }[]>) => /^d:specialization:/.test(a) && /^d:specialization:/.test(b) && a.split(":")[3] === b.split(":")[3] && sameEnd(routes.get(a), routes.get(b));
const sameEnd = (p?: readonly { x: number; y: number }[], q?: readonly { x: number; y: number }[]) => !!p && !!q && Math.abs(p.at(-1)!.x - q.at(-1)!.x) < 0.5 && Math.abs(p.at(-1)!.y - q.at(-1)!.y) < 0.5;

// Close to the webview's canvas measure of 12 px / 10 px Segoe UI / Arial (average glyph widths).
const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run15/", import.meta.url);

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

/** Two segments on one vertical or horizontal line whose ranges meet or come within 4 px. */
function touchesOnLine(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const v = (p: Pt, q: Pt) => Math.abs(p.x - q.x) < 0.5 && Math.abs(p.y - q.y) > 0.5, h = (p: Pt, q: Pt) => Math.abs(p.y - q.y) < 0.5 && Math.abs(p.x - q.x) > 0.5;
  const rng = (u: number, w: number, s: number, t: number) => Math.max(Math.min(u, w), Math.min(s, t)) - Math.min(Math.max(u, w), Math.max(s, t)) <= 4;
  if (v(a, b) && v(c, d) && Math.abs(a.x - c.x) < 0.5) return rng(a.y, b.y, c.y, d.y);
  if (h(a, b) && h(c, d) && Math.abs(a.y - c.y) < 0.5) return rng(a.x, b.x, c.x, d.x);
  return false;
}

const ends = (vm: Awaited<ReturnType<typeof render>>["vm"], abs: Map<string, Box>, routes: Map<string, Pt[]>, styles: string[]) => {
  const out: { node: string; pt: Pt; e: string; side: string }[] = [];
  for (const e of vm.edges) {
    const p = routes.get(e.id);
    if (!p || e.source === e.target || !styles.includes(e.style ?? "")) continue;
    // The decorated end: the diamond at the whole (source) of a composition, the arrowhead at the general (target) of a specialization.
    const [node, pt] = e.style === "composition" ? [e.source, p[0]!] : [e.target, p[p.length - 1]!];
    const box = abs.get(node), side = box && sideOfPt(pt, box);
    if (side) out.push({ node, pt, e: e.id, side });
  }
  return out;
};

describe("run 15 SV-4 (#238)", () => {
  it("leaves no empty band taller than 100 px between stacked boxes", async () => {
    const { vm, abs } = await render("SV-4");
    const tops = vm.nodes.filter((n) => !n.parent && abs.has(n.id)).map((n) => abs.get(n.id)!).sort((a, b) => a.y - b.y);
    for (let i = 1; i < tops.length; i++) {
      const gap = tops[i]!.y - Math.max(...tops.slice(0, i).map((b) => b.y + b.h));
      expect(gap, JSON.stringify(tops)).toBeLessThanOrEqual(100);
    }
  });

  it("has an aspect ratio between 1:2.5 and 2.5:1", async () => {
    const { svg } = await render("SV-4");
    const r = svg.bounds.w / svg.bounds.h;
    expect(r, `${svg.bounds.w}x${svg.bounds.h}`).toBeLessThanOrEqual(2.5);
    expect(r, `${svg.bounds.w}x${svg.bounds.h}`).toBeGreaterThanOrEqual(1 / 2.5);
  });
});

describe.each(["OV-2", "SV-1-Structure", "SV-2", "SV-4", "CV-2"])("run 15 %s (#238)", (view) => {
  it("no edge crosses the border of a box it does not end at", async () => {
    const { vm, abs, svg } = await render(view);
    const byId = new Map(vm.nodes.map((n) => [n.id, n]));
    const up = (id: string) => { const s = new Set<string>(); for (let c: string | undefined = id; c; c = byId.get(c)?.attachedTo ?? byId.get(c)?.parent) s.add(c); return s; };
    for (const e of vm.edges) {
      const pts = svg.routes.get(e.id);
      if (!pts || e.source === e.target) continue;
      const own = new Set([...up(e.source), ...up(e.target)]);
      for (const n of vm.nodes) {
        const b = abs.get(n.id);
        if (!b || own.has(n.id) || n.shape === "port") continue;
        expect(routeThroughBox(pts, b), `${e.id} crosses ${n.id}`).toBe(false);
      }
    }
  });

  it("composition diamonds and specialization arrowheads on one node side are at least 16 px apart", async () => {
    const { vm, abs, svg } = await render(view);
    const es = ends(vm, abs, svg.routes, ["composition", "specialization"]);
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i]!, b = es[j]!;
      if (a.node !== b.node || a.side !== b.side || inTree(a.e, b.e, svg.routes)) continue;
      expect(Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y), `${a.e} vs ${b.e} on ${a.node}`).toBeGreaterThanOrEqual(16);
    }
  });

  it("no two different edges share a collinear segment", async () => {
    const { vm, svg } = await render(view);
    const es = vm.edges.filter((e) => e.source !== e.target && svg.routes.has(e.id));
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      if (inTree(es[i]!.id, es[j]!.id, svg.routes)) continue;
      const p = svg.routes.get(es[i]!.id)!, q = svg.routes.get(es[j]!.id)!;
      let o = 0;
      for (let x = 1; x < p.length; x++) for (let y = 1; y < q.length; y++) o += collinearOverlap(p[x - 1]!, p[x]!, q[y - 1]!, q[y]!);
      expect(o, `${es[i]!.id} vs ${es[j]!.id}`).toBeLessThanOrEqual(4);
      // Nor do two of them continue each other on one line (a shared jog reads as one line).
      for (let x = 1; x < p.length; x++) for (let y = 1; y < q.length; y++) expect(touchesOnLine(p[x - 1]!, p[x]!, q[y - 1]!, q[y]!), `${es[i]!.id} vs ${es[j]!.id} jog`).toBe(false);
    }
  });
});

describe.each(["OV-2", "SV-2"])("run 15 %s flow direction (#238)", (view) => {
  it("between two nodes, the main direction of their lines runs left to right", async () => {
    const { vm, abs } = await render(view);
    // Per pair: the direction most of its lines take, ties going to the first line drawn.
    const net = new Map<string, { s: string; t: string; n: number }>();
    for (const e of vm.edges) {
      if (e.source === e.target || !abs.has(e.source) || !abs.has(e.target)) continue;
      const k = [e.source, e.target].sort().join("|");
      const cur = net.get(k) ?? { s: e.source, t: e.target, n: 0 };
      cur.n += cur.s === e.source ? 1 : -1;
      net.set(k, cur);
    }
    for (const { s, t, n } of net.values()) {
      const [src, tgt] = n >= 0 ? [s, t] : [t, s];
      const a = abs.get(src)!, b = abs.get(tgt)!;
      expect(b.x + b.w / 2, `${src} -> ${tgt}`).toBeGreaterThanOrEqual(a.x + a.w / 2);
    }
  });
});

describe("run 15 SV-10c (#238)", () => {
  it("no message label is crossed by a lifeline", async () => {
    const { vm, abs, svg } = await render("SV-10c");
    const lifelines = vm.nodes.filter((n) => n.shape === "lifeline").map((n) => abs.get(n.id)!).filter(Boolean);
    expect(lifelines.length).toBeGreaterThan(1);
    for (const [id, l] of svg.labels) for (const b of lifelines) {
      const x = b.x + b.w / 2;
      const crossed = x > l.x && x < l.x + l.w && l.y + l.h > b.y && l.y < b.y + b.h;
      expect(crossed, `${id} ${JSON.stringify(l)} crossed by lifeline at ${x}`).toBe(false);
    }
  });
});

describe("run 15 SV-1-Structure ends and labels (#238)", () => {
  it("spreads decorated ends over a node side: at least min(32, side / (n + 1)) apart", async () => {
    const { vm, abs, svg } = await render("SV-1-Structure");
    const es = ends(vm, abs, svg.routes, ["composition", "specialization"]);
    for (const a of es) {
      const same = es.filter((b) => b.node === a.node && b.side === a.side);
      const box = abs.get(a.node)!, len = a.side === "L" || a.side === "R" ? box.h : box.w;
      const want = Math.min(32, len / (same.length + 1)) - 0.5;
      // Since #270 composition diamonds start at their parts' rows of the whole, one row (16 px) apart.
      const rows = (b: { e: string }) => a.e.startsWith("d:composition") && b.e.startsWith("d:composition");
      for (const b of same) if (b !== a && !inTree(a.e, b.e, svg.routes)) expect(Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y), `${a.e} vs ${b.e} on ${a.node}`).toBeGreaterThanOrEqual(rows(b) ? 15.5 : want);
    }
  });

  it("composition and specialization lines share no trunk", async () => {
    const { vm, svg } = await render("SV-1-Structure");
    const comp = vm.edges.filter((e) => e.style === "composition"), spec = vm.edges.filter((e) => e.style === "specialization");
    for (const a of comp) for (const b of spec) {
      const p = svg.routes.get(a.id)!, q = svg.routes.get(b.id)!;
      for (let x = 1; x < p.length; x++) for (let y = 1; y < q.length; y++) {
        const near = (o: Pt) => ({ x: o.x + 3, y: o.y + 3 });
        const o = collinearOverlap(p[x - 1]!, p[x]!, q[y - 1]!, q[y]!) + collinearOverlap(near(p[x - 1]!), near(p[x]!), q[y - 1]!, q[y]!);
        expect(o, `${a.id} vs ${b.id}`).toBeLessThanOrEqual(4);
      }
    }
  });

  it("each role label lies within 24 px of its own line, nearer the part end", async () => {
    const { vm, svg } = await render("SV-1-Structure");
    for (const e of vm.edges.filter((x) => x.style === "composition")) {
      const l = svg.labels.get(e.id);
      if (!l) continue;
      const p = svg.routes.get(e.id)!;
      expect(routeDist(l, p), e.id).toBeLessThanOrEqual(24);
      const c = { x: l.x + l.w / 2, y: l.y + l.h / 2 }, s = p[0]!, t = p[p.length - 1]!;
      expect(Math.hypot(c.x - t.x, c.y - t.y), `${e.id} ${JSON.stringify(l)} ${JSON.stringify(p)}`).toBeLessThanOrEqual(Math.hypot(c.x - s.x, c.y - s.y));
    }
  });
});

describe("run 15 SV-4 routes (#238)", () => {
  it("no route goes more than 40 px outside its ends' nearest common container, or the node area", async () => {
    const { vm, abs, svg } = await render("SV-4");
    const byId = new Map(vm.nodes.map((n) => [n.id, n]));
    const chain = (id: string) => { const out: string[] = []; for (let c = byId.get(id)?.parent; c; c = byId.get(c)?.parent) out.push(c); return out; };
    const all = [...abs.values()];
    const area = { x: Math.min(...all.map((b) => b.x)), y: Math.min(...all.map((b) => b.y)), r: Math.max(...all.map((b) => b.x + b.w)), b: Math.max(...all.map((b) => b.y + b.h)) };
    for (const e of vm.edges) {
      const pts = svg.routes.get(e.id);
      if (!pts) continue;
      const up = chain(e.target), common = chain(e.source).find((c) => up.includes(c));
      const cb = common ? abs.get(common)! : undefined;
      const r = cb ? { x: cb.x, y: cb.y, r: cb.x + cb.w, b: cb.y + cb.h } : area;
      for (const q of pts) expect(q.x >= r.x - 40 && q.x <= r.r + 40 && q.y >= r.y - 40 && q.y <= r.b + 40, `${e.id} ${JSON.stringify(q)}`).toBe(true);
    }
  });
});

describe("spreadEnds with two groups on one side (#238)", () => {
  it("keeps the second group clear of the ends the first group placed", async () => {
    const { spreadEnds } = await import("./routing.js");
    const src = { x: 0, y: 0, w: 100, h: 300 }, tgt = { x: 300, y: 0, w: 100, h: 300 };
    const line = (y: number, ty: number) => [{ x: 100, y }, { x: 200, y }, { x: 200, y: ty }, { x: 300, y: ty }];
    // Two packed groups 40 px apart: spread with a larger gap each would run into the other.
    const routes = [line(100, 20), line(100, 60), line(140, 200), line(140, 240)];
    spreadEnds(routes.map((pts) => ({ pts, src, tgt })));
    const ys = routes.map((r) => r[0]!.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!, JSON.stringify(ys)).toBeGreaterThanOrEqual(16);
  });
});
