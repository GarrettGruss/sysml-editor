/**
 * #248: the run 17 diagrams through the DoDAF image export path (as in render-244.test.ts), on the real files, with the
 * Arial measure. The node boxes match run 17's exported SVGs (test/fixtures/run17/images) to 2 px, and so did every
 * route before this fix (the sequence views OV-6c and SV-10c are not checked here: their lifeline spacing differs by up to 7 px).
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
const dir = new URL("../../../test/fixtures/run17/", import.meta.url);
const VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];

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

/** Distance from a box to a segment (0 when they touch). */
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

describe("harness matches the real run 17 export (#248)", () => {
  it.each(VIEWS)("%s node boxes are those of docs/dodaf/images", async (view) => {
    const { abs } = await render(view);
    const real = readFileSync(new URL(`images/${view}.svg`, dir), "utf8");
    let n = 0;
    for (const m of real.matchAll(/<g data-node="([^"]+)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"><title>[^<]*<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)) {
      const b = abs.get(m[1]!)!, want = [m[2], m[3], m[4], m[5]].map(Number);
      [b.x, b.y, b.w, b.h].forEach((v, i) => expect(Math.abs(v - want[i]!), `${m[1]} ${JSON.stringify(b)} vs ${want}`).toBeLessThanOrEqual(2));
      n++;
    }
    expect(n).toBeGreaterThan(0);
  });
});

describe.each(VIEWS)("run 17 %s (#248)", (view) => {
  it("puts each label within 24 px of its own line and nearer to it than to any other line", async () => {
    const { vm, svg } = await render(view);
    for (const e of vm.edges) {
      const l = svg.labels.get(e.id), own = svg.routes.get(e.id);
      if (!l || !own) continue;
      const d = routeDist(l, own);
      expect(d, `${e.id} ${JSON.stringify(l)} ${JSON.stringify(own)}`).toBeLessThanOrEqual(24);
      for (const x of vm.edges) {
        const other = svg.routes.get(x.id);
        if (x === e || !other || sameRoute(other, own)) continue;
        expect(routeDist(l, other), `${e.id} label nearer to ${x.id}`).toBeGreaterThan(d);
      }
    }
  });

  it("runs no segment along a box border (within 6 px)", async () => {
    const { vm, abs, svg } = await render(view);
    for (const e of vm.edges) {
      const pts = svg.routes.get(e.id);
      if (!pts) continue;
      for (const n of vm.nodes) {
        const b = abs.get(n.id);
        if (!b || n.shape === "port") continue;
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i - 1]!, q = pts[i]!;
          const vert = Math.abs(p.x - q.x) < 0.5, lo = vert ? Math.min(p.y, q.y) : Math.min(p.x, q.x), hi = vert ? Math.max(p.y, q.y) : Math.max(p.x, q.x);
          const [a, z] = vert ? [b.y, b.y + b.h] : [b.x, b.x + b.w];
          if (Math.min(hi, z) - Math.max(lo, a) <= 1) continue;
          for (const side of vert ? [b.x, b.x + b.w] : [b.y, b.y + b.h]) {
            const c = vert ? p.x : p.y;
            expect(Math.abs(c - side) >= 6, `${e.id} segment ${i} ${JSON.stringify(pts)} along ${n.id} ${JSON.stringify(b)}`).toBe(true);
          }
        }
      }
    }
  });

  it("crosses a container border only where the line must enter or leave it", async () => {
    const { vm, abs, svg } = await render(view);
    const parents = new Set(vm.nodes.map((n) => n.parent).filter(Boolean));
    const inside = (id: string, c: string) => { for (let n = vm.nodes.find((x) => x.id === id); n; n = vm.nodes.find((x) => x.id === (n!.attachedTo ?? n!.parent))) if (n.id === c) return true; return false; };
    for (const e of vm.edges) {
      const pts = svg.routes.get(e.id);
      if (!pts) continue;
      for (const c of vm.nodes.filter((n) => parents.has(n.id) && n.id !== e.source && n.id !== e.target)) {
        const b = abs.get(c.id)!, inn = (x: number, y: number) => x > b.x + 0.5 && x < b.x + b.w - 0.5 && y > b.y + 0.5 && y < b.y + b.h - 0.5;
        let crossings = 0, prev: boolean | undefined;
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i - 1]!, q = pts[i]!, n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y)));
          for (let k = 0; k <= n; k++) {
            const s = inn(p.x + ((q.x - p.x) * k) / n, p.y + ((q.y - p.y) * k) / n);
            if (prev !== undefined && s !== prev) crossings++;
            prev = s;
          }
        }
        const want = Number(inside(e.source, c.id)) + Number(inside(e.target, c.id)) === 1 ? 1 : 0;
        expect(crossings, `${e.id} through ${c.id} ${JSON.stringify(pts)}`).toBe(want);
      }
    }
  });

  it("leaves room for a decoration before the first bend", async () => {
    const { vm, svg } = await render(view);
    for (const e of vm.edges) {
      const p = svg.routes.get(e.id);
      if (!p || p.length < 3) continue;
      const seg = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
      // A diamond is 16 px long, a hollow head 14 px, an open head 10 px: each with 8 px of line after it.
      if (e.style === "composition") expect(seg(p[0]!, p[1]!), `${e.id} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(24);
      else if (e.style === "specialization") expect(seg(p[p.length - 1]!, p[p.length - 2]!), `${e.id} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(22);
      else { expect(seg(p[0]!, p[1]!), `${e.id} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(10); expect(seg(p[p.length - 1]!, p[p.length - 2]!), `${e.id} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(10); }
    }
  });

  it("spreads decorated ends on a node side and keeps arrowheads at one node 16 px apart", async () => {
    const { vm, svg } = await render(view);
    const ends: { node: string; pt: Pt; e: string }[] = [];
    for (const e of vm.edges) {
      const p = svg.routes.get(e.id);
      if (!p || e.source === e.target) continue;
      if (e.style === "composition") ends.push({ node: e.source, pt: p[0]!, e: e.id });
      else if (e.style !== "connection") ends.push({ node: e.target, pt: p[p.length - 1]!, e: e.id });
    }
    for (const a of ends) for (const b of ends) {
      if (a === b || a.node !== b.node || sameRoute(svg.routes.get(a.e)!, svg.routes.get(b.e)!)) continue;
      expect(Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y), `${a.e} vs ${b.e} at ${a.node}`).toBeGreaterThanOrEqual(16);
    }
  });
});

describe("run 17 OV-5b (#248)", () => {
  it("draws a succession and the item flow between the same steps as one arrow labelled with the item", async () => {
    const { vm, svg } = await render("OV-5b-HandleEmergency");
    const flows = vm.edges.filter((e) => e.style === "flow");
    expect(flows.length).toBe(3);
    for (const f of flows) {
      const s = vm.edges.find((x) => x.style === "succession" && x.source === f.source && x.target === f.target)!;
      expect(sameRoute(svg.routes.get(f.id)!, svg.routes.get(s.id)!), `${f.id} ${s.id}`).toBe(true);
      // The flow's own dashed line and head are not drawn on top of the succession's.
      const g = svg.content.match(new RegExp(`<g data-edge="${f.id}"[^>]*>(.*?)</g>`))![1]!;
      expect(g, f.id).not.toContain("<polyline");
      expect(svg.labels.get(f.id), f.id).toBeDefined();
    }
  });
});
