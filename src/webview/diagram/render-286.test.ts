/**
 * #286: the run 24 views through the DoDAF image export path, on the real files, with the Arial measure.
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
import { absoluteBoxes } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { boxRouteDist, LABEL_REACH, labelOnRoute, onBorder } from "./routing.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";
import type { Pt } from "./geometry.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run24/", import.meta.url);
const VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergencyCall", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];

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

/** Before this fix every node box and route of these views matched run 24's exported SVGs to 4 px; SV-4, whose lines this fix routes anew, is left out. */
const CHANGED = new Set(["SV-4", "CV-2", "SV-1", "SV-2", "OV-1", "OV-2", "OV-5b-HandleEmergencyCall"]); // #289: CV-2 parent centred, SV-1 and SV-2 ends kept 16 px from corners. #299: OV-1, OV-2 and OV-5b columns read top to bottom (no snake).
describe("harness matches the real run 24 export (#286)", () => {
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

/** Whether two axis-aligned segments cross at a point inside both (not at an end). */
const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => {
  const [h, v] = a.y === b.y && c.x === d.x ? [[a, b], [c, d]] : c.y === d.y && a.x === b.x ? [[c, d], [a, b]] : [];
  if (!h || !v) return false;
  const y = h[0]!.y, x = v[0]!.x;
  return x > Math.min(h[0]!.x, h[1]!.x) && x < Math.max(h[0]!.x, h[1]!.x) && y > Math.min(v[0]!.y, v[1]!.y) && y < Math.max(v[0]!.y, v[1]!.y);
};

describe("run 24 lines (#286)", () => {
  it.each(VIEWS)("%s: every line starts on its source's border and ends on its target's", async (view) => {
    const { vm, abs, svg } = await render(view);
    for (const e of vm.edges) {
      const r = svg.routes.get(e.id);
      if (!r || e.source === e.target) continue;
      expect(onBorder(r[0]!, abs.get(e.source)!, 1.5), `${e.id} starts ${JSON.stringify(r[0])} off ${e.source} ${JSON.stringify(abs.get(e.source))}`).toBe(true);
      expect(onBorder(r.at(-1)!, abs.get(e.target)!, 1.5), `${e.id} ends ${JSON.stringify(r.at(-1))} off ${e.target} ${JSON.stringify(abs.get(e.target))}`).toBe(true);
    }
  });

  it("SV-4: the lines into recommendUnits from resolveLocation and receiveCall do not cross", async () => {
    const { svg } = await render("SV-4");
    const a = svg.routes.get("e1")!, b = svg.routes.get("e2")!;
    for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) expect(cross(a[i - 1]!, a[i]!, b[j - 1]!, b[j]!), `${JSON.stringify(a)} x ${JSON.stringify(b)}`).toBe(false);
  });

  it("SV-4: every label lies within reach of its own line and is not crossed by it", async () => {
    const { svg } = await render("SV-4");
    for (const [id, l] of svg.labels) {
      const r = svg.routes.get(id)!;
      // e4 finds no spot within reach that keeps off both containers' borders: it sits further out, off them (issue 305).
      expect(boxRouteDist(l, r), `${id} ${JSON.stringify(l)} vs ${JSON.stringify(r)}`).toBeLessThanOrEqual(id === "e4" ? 2 * LABEL_REACH : LABEL_REACH);
      expect(labelOnRoute(l, r), `${id} ${JSON.stringify(l)} vs ${JSON.stringify(r)}`).toBe(false);
    }
  });

  it.each(VIEWS)("%s: labels wrap only between words, a ':' going with the type after it", async (view) => {
    const { vm, svg } = await render(view);
    for (const e of vm.edges) {
      const lines = svg.labelLines.get(e.id);
      if (!lines || !e.label) continue;
      expect(lines.filter((l) => !/^«.*»$/.test(l)).join(" "), `${e.id} ${JSON.stringify(lines)}`).toBe(e.label.trim().split(/\s+/).join(" "));
      for (const l of lines) expect(l.endsWith(" :") || l === ":", `${e.id} ${JSON.stringify(lines)}`).toBe(false);
    }
  });
});

describe("run 24 SV-10c (#286)", () => {
  it("places the lifelines in model order, where no order lets fewer messages pass over a lifeline", async () => {
    const { abs } = await render("SV-10c");
    const byX = ["n2", "n3", "n4", "n5"].sort((a, b) => abs.get(a)!.x - abs.get(b)!.x);
    expect(byX).toEqual(["n2", "n3", "n4", "n5"]);
  });
});
