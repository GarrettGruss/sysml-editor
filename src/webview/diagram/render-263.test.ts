/**
 * #263: the run 20 SV-4 and SV-1-Structure through the DoDAF image export path, on the real files, with the Arial measure.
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
const dir = new URL("../../../test/fixtures/run20/", import.meta.url);
const VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];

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

const realBoxes = (svg: string) => [...svg.matchAll(/<g data-node="([^"]+)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"><title>[^<]*<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)]
  .map((m) => ({ id: m[1]!, b: [m[2], m[3], m[4], m[5]].map(Number) }));
const realRoutes = (svg: string) => [...svg.matchAll(/<g data-edge="([^"]+)"[^>]*><polyline points="([^"]+)"/g)]
  .map((m) => ({ id: m[1]!, pts: m[2]!.split(" ").map((p) => p.split(",").map(Number)) }));

/**
 * Before this fix every node box and route of the eight views matched run 20's exported SVGs to 2 px (Arial measure).
 * This fix lays out SV-4 and orders the SV-1-Structure composition diamonds anew, so those two are left out here.
 */
// #289 centres a generalization parent over its children in model order (CV-2), the last view left here: the suite now has none.
const SAME = VIEWS.filter((v) => !["SV-4", "SV-1-Structure", "OV-1", "OV-2", "SV-1", "SV-2", "OV-5b-HandleEmergency", "CV-2"].includes(v));
describe.skipIf(SAME.length === 0)("harness matches the real run 20 export (#263)", () => {
  // #270 stacks the three nodes of a lone container (OV-1, OV-2, SV-1, SV-2) and labels item flows of OV-5b beside their lines.
  it.each(SAME)("%s boxes and routes are those of images/", async (view) => {
    const real = readFileSync(new URL(`images/${view}.svg`, dir), "utf8");
    const { abs, svg } = await render(view);
    const boxes = realBoxes(real);
    expect(boxes.length).toBeGreaterThan(0);
    for (const { id, b: want } of boxes) {
      const b = abs.get(id)!;
      [b.x, b.y, b.w, b.h].forEach((v, i) => expect(Math.abs(v - want[i]!), `${id} ${JSON.stringify(b)} vs ${want}`).toBeLessThanOrEqual(2));
    }
    for (const { id, pts } of realRoutes(real)) {
      const r = svg.routes.get(id);
      if (!r) continue;
      expect(r.length, `${id} ${JSON.stringify(r)} vs ${JSON.stringify(pts)}`).toBe(pts.length);
      r.forEach((p, i) => expect(Math.abs(p.x - pts[i]![0]!) + Math.abs(p.y - pts[i]![1]!), `${id} ${JSON.stringify(r)} vs ${JSON.stringify(pts)}`).toBeLessThanOrEqual(4));
    }
  });
});

const union = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};

/** Whether the route crosses the gap between two separate boxes inside the span both boxes share. */
function throughGap(pts: readonly Pt[], a: Box, b: Box): boolean {
  const vert = a.y + a.h <= b.y || b.y + b.h <= a.y;
  const ax = vert ? "y" : "x", cx = vert ? "x" : "y", len = vert ? "h" : "w", wid = vert ? "w" : "h";
  const [lo, hi] = a[ax] < b[ax] ? [a, b] : [b, a];
  const g = (lo[ax] + lo[len] + hi[ax]) / 2, c0 = Math.max(a[cx], b[cx]), c1 = Math.min(a[cx] + a[wid], b[cx] + b[wid]);
  return pts.slice(1).some((q, i) => {
    const p = pts[i]!;
    if ((p[ax] - g) * (q[ax] - g) > 0 || p[ax] === q[ax]) return false;
    const c = p[cx] + ((q[cx] - p[cx]) * (g - p[ax])) / (q[ax] - p[ax]);
    return c >= c0 && c <= c1;
  });
}

describe("run 20 SV-4 (#263)", () => {
  it("routes each flow between containers through the gap between them, never along the canvas margin", async () => {
    const { vm, abs, svg } = await render("SV-4");
    const all = vm.nodes.filter((n) => !n.parent).map((n) => abs.get(n.id)!).reduce(union);
    const parentOf = (id: string) => vm.nodes.find((n) => n.id === id)!.parent!;
    let crossing = 0;
    for (const e of vm.edges) {
      const r = svg.routes.get(e.id)!;
      const msg = `${e.id} ${JSON.stringify(r)}`;
      for (const p of r) expect(p.x >= all.x && p.x <= all.x + all.w && p.y >= all.y && p.y <= all.y + all.h, `margin: ${msg}`).toBe(true);
      const a = parentOf(e.source), b = parentOf(e.target);
      if (a === b) continue;
      crossing++;
      const A = abs.get(a)!, B = abs.get(b)!, U = union(A, B);
      for (const p of r) expect(p.x >= U.x - 40 && p.x <= U.x + U.w + 40 && p.y >= U.y - 40 && p.y <= U.y + U.h + 40, `union: ${msg}`).toBe(true);
      expect(throughGap(r, A, B), `gap: ${msg} ${JSON.stringify([A, B])}`).toBe(true);
    }
    expect(crossing).toBe(2);
  });
});

describe("run 20 SV-1-Structure (#263)", () => {
  it("orders the composition diamonds on a side by the whole's part order, at least 16 px apart", async () => {
    const { abs, svg } = await render("SV-1-Structure");
    const whole = abs.get("n6")!;
    const ends = ["n3", "n4", "n5"].map((p) => svg.routes.get(`d:composition:n6:${p}`)![0]!); // callSystem, cadSystem, mobileTerminal
    const side = (p: Pt) => (Math.abs(p.x - whole.x - whole.w) < 1 ? "r" : Math.abs(p.x - whole.x) < 1 ? "l" : Math.abs(p.y - whole.y) < 1 ? "t" : "b");
    const bySide = new Map<string, Pt[]>();
    for (const p of ends) bySide.set(side(p), [...(bySide.get(side(p)) ?? []), p]);
    for (const [s, ps] of bySide) {
      const k = (p: Pt) => (s === "l" || s === "r" ? p.y : p.x);
      for (let i = 1; i < ps.length; i++) expect(k(ps[i]!) - k(ps[i - 1]!), `${s} ${JSON.stringify(ends)}`).toBeGreaterThanOrEqual(16);
    }
  });
});
