/**
 * #275: the run 22 views through the DoDAF image export path, on the real files, with the Arial measure.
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
const dir = new URL("../../../test/fixtures/run22/", import.meta.url);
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

/** Before this fix every node box and route matched run 22's exported SVGs to 4 px (Arial measure); views this fix lays out anew are left out. */
const CHANGED = new Set(["SV-4", "SV-2", "OV-2", "SV-1-Structure", "CV-2", "OV-5b-HandleEmergency", "OV-1"]); // #289: CV-2 parent centred, OV-5b ends kept 16 px from corners. #299: OV-1 columns read top to bottom (no snake).
describe("harness matches the real run 22 export (#275)", () => {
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
      if (!r) continue;
      expect(r.length, `${id} ${JSON.stringify(r)} vs ${JSON.stringify(pts)}`).toBe(pts.length);
      r.forEach((p, i) => expect(Math.abs(p.x - pts[i]![0]!) + Math.abs(p.y - pts[i]![1]!), `${id} ${JSON.stringify(r)} vs ${JSON.stringify(pts)}`).toBeLessThanOrEqual(4));
    }
  });
});

/** Segments of a route that run along a border of `b` closer than `gap` px (parallel to it and overlapping it). */
const hugs = (pts: readonly { x: number; y: number }[], b: { x: number; y: number; w: number; h: number }, gap = 8) =>
  pts.slice(1).filter((q, i) => {
    const p = pts[i]!;
    if (p.y === q.y) {
      const lo = Math.min(p.x, q.x), hi = Math.max(p.x, q.x);
      return hi > b.x && lo < b.x + b.w && [b.y, b.y + b.h].some((y) => Math.abs(p.y - y) < gap);
    }
    const lo = Math.min(p.y, q.y), hi = Math.max(p.y, q.y);
    return hi > b.y && lo < b.y + b.h && [b.x, b.x + b.w].some((x) => Math.abs(p.x - x) < gap);
  });

describe("run 22 SV-4 (#275)", () => {
  it("keeps every line clear of frame borders and out of frames it does not end in", async () => {
    const { vm, abs, svg } = await render("SV-4");
    const frames = vm.nodes.filter((n) => vm.nodes.some((c) => c.parent === n.id));
    const inside = (id: string, f: string): boolean => {
      for (let c: string | undefined = id; c !== undefined; c = vm.nodes.find((n) => n.id === c)?.parent) if (c === f) return true;
      return false;
    };
    for (const e of vm.edges) {
      const r = svg.routes.get(e.id)!;
      for (const f of frames) {
        const b = abs.get(f.id)!;
        expect(hugs(r, b), `${e.id} ${JSON.stringify(r)} along ${f.id} ${JSON.stringify(b)}`).toEqual([]);
        if (!inside(e.source, f.id) && !inside(e.target, f.id)) expect(routeThroughBox(r, b), `${e.id} through ${f.id}`).toBe(false);
      }
    }
  });
});

describe("run 22 compact views (#275)", () => {
  it("SV-2 (three parts in a column) has short lines and is not overly tall", async () => {
    const { svg, page } = await render("SV-2");
    expect(page.height, `${page.width}x${page.height}`).toBeLessThanOrEqual(520);
    for (const [id, r] of svg.routes) {
      const len = r.slice(1).reduce((t, q, i) => t + Math.abs(q.x - r[i]!.x) + Math.abs(q.y - r[i]!.y), 0);
      expect(len, `${id} ${JSON.stringify(r)}`).toBeLessThanOrEqual(100);
    }
  });
  it("OV-2 (four performers in one container) leaves no quadrant of it empty", async () => {
    const { vm, abs } = await render("OV-2");
    const frame = vm.nodes.find((n) => n.parent === undefined)!, f = abs.get(frame.id)!;
    const kids = vm.nodes.filter((n) => n.parent === frame.id).map((n) => abs.get(n.id)!);
    const top = Math.min(...kids.map((b) => b.y)), bottom = Math.max(...kids.map((b) => b.y + b.h));
    const cx = f.x + f.w / 2, cy = (top + bottom) / 2;
    for (const [right, below] of [[false, false], [true, false], [false, true], [true, true]] as const) {
      const hit = kids.some((b) => (right ? b.x + b.w > cx : b.x < cx) && (below ? b.y + b.h > cy : b.y < cy));
      expect(hit, `${right ? "right" : "left"} ${below ? "bottom" : "top"} of ${JSON.stringify(kids)}`).toBe(true);
    }
  });
});

describe("run 22 SV-1-Structure (#275)", () => {
  it("keeps the risers of the compositions from one whole at least 16 px apart", async () => {
    const { svg } = await render("SV-1-Structure");
    const xs = [...svg.routes].filter(([id]) => id.startsWith("d:composition:n6:"))
      .flatMap(([, r]) => r.slice(1).filter((q, i) => q.x === r[i]!.x && q.y !== r[i]!.y).map((q) => q.x)).sort((a, b) => a - b);
    expect(xs.length).toBeGreaterThanOrEqual(2);
    xs.slice(1).forEach((x, i) => expect(x - xs[i]!, `risers at ${xs.join(",")}`).toBeGreaterThanOrEqual(16));
  });
});

