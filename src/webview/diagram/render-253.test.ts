/**
 * #253: the run 18 diagrams through the DoDAF image export path (as in render-248.test.ts), on the real files, with the
 * Arial measure. The harness is first checked against run 18's exported SVGs (test/fixtures/run18/images).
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
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run18/", import.meta.url);
// SV-1-Structure is left out: since #259 the standard citation compartment is dropped, so its boxes differ from the run 18 export on purpose.
const GRAPH_VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1", "SV-2", "SV-4"];

async function render(name: string) {
  const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8")])));
  const r = parseDiagram(readFileSync(new URL(`Model-${name}.sysmld`, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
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
 * Before this fix every node box and every route matched run 18's exported SVGs to 2 px, except SV-4, whose
 * DispatchSystem container comes out 4 px wider here (466 vs 462) and so shifts the right column by 6 px, with
 * the same routes otherwise. OV-5b and SV-10c are left out: this fix changes them on purpose.
 */
const TOL: Record<string, number> = { "SV-4": 6 };
describe("harness matches the real run 18 export (#253)", () => {
  // Since issue 258 CV-2, OV-1, OV-2, SV-1 and SV-2 are laid out differently on purpose (see render-258.test.ts).
  it.each(["SV-4"])("%s node boxes are those of docs/dodaf/images", async (view) => {
    const real = readFileSync(new URL(`images/${view}.svg`, dir), "utf8");
    const { abs } = await render(view);
    let n = 0;
    for (const m of real.matchAll(/<g data-node="([^"]+)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"><title>[^<]*<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)) {
      const b = abs.get(m[1]!)!, want = [m[2], m[3], m[4], m[5]].map(Number);
      // Since issue 298 the functions of a system are layered in flow order: RadioSystem (n5) stacks CollectStatus, a
      // source, above TransmitOrder one layer apart, which makes it 30 px taller.
      if (m[1] === "n5") { n++; continue; }
      // Since issue 292 the SV-4 containers are arranged so that joined functions sit near each other: only sizes still match.
      [b.x, b.y, b.w, b.h].forEach((v, i) => i < 2 || expect(Math.abs(v - want[i]!), `${m[1]} ${JSON.stringify(b)} vs ${want}`).toBeLessThanOrEqual(TOL[view] ?? 2));
      n++;
    }
    expect(n).toBeGreaterThan(0);
  });
});

describe("run 18 SV-4 (#253)", () => {
  it("puts each label within 24 px of its own line", async () => {
    const { vm, svg } = await render("SV-4");
    for (const e of vm.edges) {
      const l = svg.labels.get(e.id), own = svg.routes.get(e.id);
      if (!l || !own) continue;
      expect(routeDist(l, own), `${e.id} ${JSON.stringify(l)} ${JSON.stringify(own)}`).toBeLessThanOrEqual(24);
    }
  });
});

describe.each(GRAPH_VIEWS)("run 18 %s (#253)", (view) => {
  it("lets no two different lines share a collinear segment within 6 px, except a generalization tree", async () => {
    const { vm, svg } = await render(view);
    const es = vm.edges.filter((e) => svg.routes.has(e.id));
    for (const a of es) for (const b of es) {
      if (a.id >= b.id) continue;
      const pa = svg.routes.get(a.id)!, pb = svg.routes.get(b.id)!;
      if (sameRoute(pa, pb)) continue;
      if (a.style === "specialization" && b.style === "specialization" && a.target === b.target) continue;
      for (let i = 1; i < pa.length; i++) for (let j = 1; j < pb.length; j++) {
        const p = pa[i - 1]!, q = pa[i]!, r = pb[j - 1]!, t = pb[j]!;
        const va = Math.abs(p.x - q.x) < 0.5, vb = Math.abs(r.x - t.x) < 0.5, ha = Math.abs(p.y - q.y) < 0.5, hb = Math.abs(r.y - t.y) < 0.5;
        let over = 0, gap = Infinity;
        if (va && vb) { gap = Math.abs(p.x - r.x); over = Math.min(Math.max(p.y, q.y), Math.max(r.y, t.y)) - Math.max(Math.min(p.y, q.y), Math.min(r.y, t.y)); }
        else if (ha && hb) { gap = Math.abs(p.y - r.y); over = Math.min(Math.max(p.x, q.x), Math.max(r.x, t.x)) - Math.max(Math.min(p.x, q.x), Math.min(r.x, t.x)); }
        expect(gap < 6 && over > 1, `${a.id} seg ${i} and ${b.id} seg ${j}: ${JSON.stringify(pa)} ${JSON.stringify(pb)}`).toBe(false);
      }
    }
  });

  it("ends every line on a side of its box, never on a compartment divider", async () => {
    const { vm, abs, svg } = await render(view);
    const div = dividers(svg.content);
    for (const e of vm.edges) {
      const pts = svg.routes.get(e.id);
      if (!pts || e.source === e.target) continue;
      for (const [id, p] of [[e.source, pts[0]!], [e.target, pts[pts.length - 1]!]] as const) {
        const n = vm.nodes.find((x) => x.id === id), b = abs.get(id);
        if (!n || !b || n.shape === "port") continue;
        const onLR = (Math.abs(p.x - b.x) < 1.5 || Math.abs(p.x - b.x - b.w) < 1.5) && p.y >= b.y - 1.5 && p.y <= b.y + b.h + 1.5;
        const onTB = (Math.abs(p.y - b.y) < 1.5 || Math.abs(p.y - b.y - b.h) < 1.5) && p.x >= b.x - 1.5 && p.x <= b.x + b.w + 1.5;
        expect(onLR || onTB, `${e.id} end ${JSON.stringify(p)} not on ${id} ${JSON.stringify(b)}`).toBe(true);
        if (onLR && !onTB) for (const d of div.get(id) ?? []) expect(Math.abs(p.y - b.y - d), `${e.id} end ${JSON.stringify(p)} on divider ${d} of ${id}`).toBeGreaterThanOrEqual(4);
      }
    }
  });
});

describe("run 18 OV-2 (#253)", () => {
  it("keeps the parallel lines between one pair of nodes at least 16 px apart", async () => {
    const { vm, svg } = await render("OV-2");
    const key = (s: string, t: string) => [s, t].sort().join("|");
    const es = vm.edges.filter((e) => svg.routes.has(e.id));
    for (const a of es) for (const b of es) {
      if (a.id >= b.id || key(a.source, a.target) !== key(b.source, b.target)) continue;
      const pa = svg.routes.get(a.id)!, pb = svg.routes.get(b.id)!;
      if (sameRoute(pa, pb)) continue;
      for (let i = 1; i < pa.length; i++) for (let j = 1; j < pb.length; j++) {
        const p = pa[i - 1]!, q = pa[i]!, r = pb[j - 1]!, t = pb[j]!;
        const vert = Math.abs(p.x - q.x) < 0.5 && Math.abs(r.x - t.x) < 0.5, hor = Math.abs(p.y - q.y) < 0.5 && Math.abs(r.y - t.y) < 0.5;
        if (!vert && !hor) continue;
        const over = vert ? Math.min(Math.max(p.y, q.y), Math.max(r.y, t.y)) - Math.max(Math.min(p.y, q.y), Math.min(r.y, t.y))
          : Math.min(Math.max(p.x, q.x), Math.max(r.x, t.x)) - Math.max(Math.min(p.x, q.x), Math.min(r.x, t.x));
        if (over > 1) expect(vert ? Math.abs(p.x - r.x) : Math.abs(p.y - r.y), `${a.id} ${b.id}`).toBeGreaterThanOrEqual(16);
      }
    }
  });
});

describe("run 18 OV-5b (#253)", () => {
  it("keeps the drawing no more than 2.5 times as tall as wide (or wide as tall)", async () => {
    const { svg } = await render("OV-5b-HandleEmergency");
    const { w, h } = svg.bounds;
    expect(Math.max(w / h, h / w), `${w}x${h}`).toBeLessThanOrEqual(2.5);
  });
});

describe("run 18 SV-10c (#253)", () => {
  it("orders the lifelines by their first appearance in the messages", async () => {
    const { vm, abs } = await render("SV-10c");
    const msgs = vm.edges.filter((e) => e.order !== undefined).sort((a, b) => a.order! - b.order!);
    const seen: string[] = [];
    for (const m of msgs) for (const id of [m.source, m.target]) if (!seen.includes(id)) seen.push(id);
    const byX = [...seen].sort((a, b) => abs.get(a)!.x - abs.get(b)!.x);
    expect(byX).toEqual(seen);
  });
});

describe("run 18 layouts after the fix (#253)", () => {
  // Issue 258 made the second column run upwards (a snake). Since issue 299 every column reads top to bottom: the second
  // column starts with sendDispatch (n5) at the top, and one longer line joins selectResponder (n4) to it.
  it("OV-5b wraps its steps into columns", async () => {
    const { abs } = await render("OV-5b-HandleEmergency");
    expect(Object.fromEntries(["n1", "n2", "n3", "n4", "n5", "n6"].map((id) => [id, abs.get(id)]))).toEqual({
      n1: { x: 20, y: 20, w: 688, h: 456 },
      n2: { x: 52, y: 118, w: 249, h: 68 },
      n3: { x: 66, y: 254, w: 221, h: 84 },
      n4: { x: 50, y: 398, w: 253, h: 68 },
      n5: { x: 449, y: 110, w: 223, h: 84 },
      n6: { x: 444, y: 254, w: 234, h: 84 },
    });
  });

  it("SV-10c places the lifelines in message order", async () => {
    const { abs } = await render("SV-10c");
    // Spaced by the longest message label since #270 (was 20, 306, 592, 878).
    expect(["n5", "n2", "n3", "n4"].map((id) => abs.get(id)!.x)).toEqual([20, 260, 500, 740]);
  });
});
