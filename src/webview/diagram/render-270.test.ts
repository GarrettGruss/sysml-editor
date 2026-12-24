/**
 * #270: the run 21 SV-2, OV-6c, OV-5b and SV-1-Structure through the DoDAF image export path, on the real files, with the Arial measure.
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
import { buildSvg, LIGHT_PALETTE, wrapStandalone } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run21/", import.meta.url);
const VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "OV-6c", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];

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
/*
 * Before this fix every node box and route matched run 21's exported SVGs to 4 px (Arial measure). Later fixes laid out
 * every view anew; OV-1, the last one that matched, wraps its chain top to bottom in every column since #299 (no snake),
 * so the check against images/ is gone and the property tests below keep the coverage.
 */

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
      expect(g, f.id).not.toContain("«succession flow»");
      expect(g, f.id).toContain("succession flow");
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
