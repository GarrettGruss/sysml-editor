/**
 * #270: the run 21 SV-2, OV-6c, OV-5b and SV-1-Structure through the DoDAF image export path, on the real files, with the Arial measure.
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
import { absoluteBoxes, describeBox } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE, wrapStandalone } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run21/", import.meta.url);
const VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "OV-6c", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];

async function render(name: string) {
  const ix = new ModelIndex();
  for (const f of ["model.sysml", "DoDAF.sysml"]) ix.setDocument(`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8"));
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

/**
 * Before this fix every node box and route matched run 21's exported SVGs to 4 px (Arial measure); views this fix lays out anew are left out.
 * SV-4 since issue 286: its lines join nested functions, whose containers' ELK routes no longer stand in for theirs, so a container moves 5 px.
 */
const CHANGED = new Set(["SV-1", "SV-2", "OV-6c", "OV-5b-HandleEmergency", "SV-1-Structure", "OV-2", "SV-4", "CV-2"]); // CV-2: #289 centres the parent over its children in model order.
describe("harness matches the real run 21 export (#270)", () => {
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

describe("run 21 wide views (#270)", () => {
  it("SV-2 (three parts in one container) is no longer a single wide row", async () => {
    const { page } = await render("SV-2");
    expect(page.width / page.height, `${page.width}x${page.height}`).toBeLessThanOrEqual(3);
  });
  it("OV-6c (four lifelines) is narrower than the 1094 px export", async () => {
    const { page } = await render("OV-6c");
    expect(page.width, `${page.width}x${page.height}`).toBeLessThanOrEqual(980);
  });
});

describe("run 21 OV-5b (#270)", () => {
  it("marks the arrow a succession and an item flow share, and is not overly tall", async () => {
    const { vm, svg, page } = await render("OV-5b-HandleEmergency");
    expect(page.height, `${page.width}x${page.height}`).toBeLessThanOrEqual(700);
    for (const f of vm.edges.filter((e) => e.style === "flow")) {
      const g = svg.content.match(new RegExp(`<g data-edge-label="${f.id}">(.*?)</g>`))![1]!;
      expect(g, f.id).toContain("«succession flow»");
    }
  });
});

describe("run 21 SV-1-Structure (#270)", () => {
  it("starts each composition line at the whole's row for that part, not at its header", async () => {
    const { vm, abs, svg } = await render("SV-1-Structure");
    const whole = vm.nodes.find((n) => n.id === "n6")!, wb = abs.get("n6")!;
    const rows = describeBox(whole, measure).rows;
    for (const [part, name] of [["n3", "callHandling"], ["n4", "dispatch"], ["n5", "terminal"]] as const) {
      const row = rows.find((r) => r.text.startsWith(`${name} :`))!;
      const p = svg.routes.get(`d:composition:n6:${part}`)![0]!;
      expect(Math.abs(p.y - (wb.y + row.y - 4)), `${name} ${JSON.stringify(p)} row ${wb.y + row.y}`).toBeLessThanOrEqual(6);
    }
  });
});
