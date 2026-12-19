/**
 * #281: the run 23 views through the DoDAF image export path, on the real files, with the Arial measure.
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
import { absoluteBoxes, describeBox } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { routeThroughBox } from "./routing.js";
import { buildSvg, LIGHT_PALETTE, wrapStandalone } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run23/", import.meta.url);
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
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg, page: wrapStandalone(svg, { palette: LIGHT_PALETTE }) };
}

const realBoxes = (svg: string) => [...svg.matchAll(/<g data-node="([^"]+)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"><title>[^<]*<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)]
  .map((m) => ({ id: m[1]!, b: [m[2], m[3], m[4], m[5]].map(Number) }));
const realRoutes = (svg: string) => [...svg.matchAll(/<g data-edge="([^"]+)"[^>]*><polyline points="([^"]+)"/g)]
  .map((m) => ({ id: m[1]!, pts: m[2]!.split(" ").map((p) => p.split(",").map(Number)) }));

/** Before this fix every node box and route matched run 23's exported SVGs to 4 px (Arial measure); SV-4, which this fix lays out anew, is left out. */
const CHANGED = new Set(["SV-4", "CV-2", "SV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1"]); // #289: CV-2 parent centred, SV-2 ends kept 16 px from corners. #299: OV-1, OV-2, OV-5b and SV-1 columns read top to bottom (no snake).
// #566: SV-1-Structure specialisation routes are drawn with separate heads, so only those are not compared.
describe("harness matches the real run 23 export (#281)", () => {
  it.each(VIEWS.filter((v) => !CHANGED.has(v)))("%s boxes and routes are those of images/", async (view) => {
    const real = readFileSync(new URL(`images/${view}.svg`, dir), "utf8");
    const { abs, svg } = await render(view);
    const boxes = realBoxes(real);
    expect(boxes.length).toBeGreaterThan(0);
    for (const { id, b: want } of boxes) {
      const b = abs.get(id)!;
      [b.x, b.y, b.w, b.h].forEach((v, i) => expect(Math.abs(v - want[i]!), `${id} ${JSON.stringify(b)} vs ${want}`).toBeLessThanOrEqual(4));
    }
    for (const { id, pts } of realRoutes(real)) {
      const r = svg.routes.get(id);
      if (!r || (view === "SV-1-Structure" && id.startsWith("d:specialization:"))) continue; // #566: separate heads and lanes
      expect(r.length, `${id} ${JSON.stringify(r)} vs ${JSON.stringify(pts)}`).toBe(pts.length);
      r.forEach((p, i) => expect(Math.abs(p.x - pts[i]![0]!) + Math.abs(p.y - pts[i]![1]!), `${id} ${JSON.stringify(r)} vs ${JSON.stringify(pts)}`).toBeLessThanOrEqual(4));
    }
  });
});

describe("run 23 SV-4 (#281)", () => {
  it("sizes each container to its contents: no gap between nested nodes wider than the label it holds needs", async () => {
    const { vm, abs } = await render("SV-4");
    for (const f of vm.nodes.filter((n) => vm.nodes.some((c) => c.parent === n.id))) {
      const kids = vm.nodes.filter((n) => n.parent === f.id).map((n) => abs.get(n.id)!).sort((a, b) => a.x - b.x);
      const fb = abs.get(f.id)!;
      // Laid side by side, the nodes plus one label gap (at most 230 px) plus the side padding.
      const need = kids.reduce((t, b) => t + b.w, 0) + (kids.length - 1) * 230 + 2 * 30;
      expect(fb.w, `${f.id} ${JSON.stringify(fb)} holds ${JSON.stringify(kids)}`).toBeLessThanOrEqual(Math.max(need, ...kids.map((b) => b.w + 60)));
    }
  });
  it("keeps every line within 40 px of the bounding box of the containers it joins", async () => {
    const { vm, abs, svg } = await render("SV-4");
    const top = (id: string): string => { let c = id; while (vm.nodes.find((n) => n.id === c)?.parent) c = vm.nodes.find((n) => n.id === c)!.parent!; return c; };
    for (const e of vm.edges) {
      const a = abs.get(top(e.source))!, b = abs.get(top(e.target))!;
      const x0 = Math.min(a.x, b.x) - 40, x1 = Math.max(a.x + a.w, b.x + b.w) + 40, y0 = Math.min(a.y, b.y) - 40, y1 = Math.max(a.y + a.h, b.y + b.h) + 40;
      for (const p of svg.routes.get(e.id)!) expect(p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1, `${e.id} ${JSON.stringify(svg.routes.get(e.id))} vs ${JSON.stringify([x0, y0, x1, y1])}`).toBe(true);
    }
  });
});

describe("run 23 SV-2 (#281)", () => {
  it("keeps the labels of opposite flows between the same two systems apart", async () => {
    const { vm, svg } = await render("SV-2");
    const pair = (id: string) => { const e = vm.edges.find((x) => x.id === id)!; return [e.source, e.target].sort().join(); };
    const ls = [...svg.labels];
    let pairs = 0;
    for (const [i, [a, la]] of ls.entries()) for (const [b, lb] of ls.slice(i + 1)) {
      if (pair(a) !== pair(b)) continue;
      pairs++;
      // The gap between the two label boxes, on whichever axis they are apart.
      const gap = Math.max(lb.y - (la.y + la.h), la.y - (lb.y + lb.h), lb.x - (la.x + la.w), la.x - (lb.x + lb.w));
      expect(gap, `${a} ${JSON.stringify(la)} vs ${b} ${JSON.stringify(lb)}`).toBeGreaterThanOrEqual(16);
    }
    expect(pairs).toBeGreaterThan(0);
  });
});
