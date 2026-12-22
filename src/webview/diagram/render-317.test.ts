/**
 * #317: every edge label of the graph views of runs 19 to 32, through the DoDAF image export path with the Arial measure,
 * lies off every node box (a container it lies inside counts only by its header), is crossed by no other line, and lies
 * within a short distance of its own line.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, describeBox, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { boxRouteDist } from "./routing.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dirOf = (run: string) => new URL(`../../../test/fixtures/${run}/`, import.meta.url);

async function render(run: string, file: string) {
  const dir = dirOf(run);
  const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8")])));
  const r = parseDiagram(readFileSync(new URL(file, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  return { vm, lay, svg: buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes }) };
}

const RUNS = ["run19", "run20", "run21", "run22", "run23", "run24", "run25", "run26", "run27", "run28", "run29", "run30", "run32"];
const VIEW = /^[A-Za-z]+-(.+)\.sysmld$/;
const cases = RUNS.filter((run) => existsSync(dirOf(run))).flatMap((run) => readdirSync(dirOf(run))
  .flatMap((f) => { const m = VIEW.exec(f)?.[1]; return m ? [[m, f] as const] : []; })
  .filter(([v]) => v !== "OV-6c" && v !== "SV-10c").sort().map(([v, f]) => [run, v, f] as const));

/** How far a label may sit from its own line. */
const NEAR = 48;
/** A viewer font this much wider than the Arial measure (the run 32 export drew the OV-2 label about 1.2 times as wide). */
const WIDER = 1.25;
const overlaps = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5;
const inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const same = (a: readonly Pt[], b: readonly Pt[]) => a.length === b.length && a.every((p, i) => p.x === b[i]!.x && p.y === b[i]!.y);
/** Whether a segment runs through the inside of a box (grazing its border does not count). */
const crosses = (b: Box, p: Pt, q: Pt) => boxRouteDist({ x: b.x + 0.5, y: b.y + 0.5, w: b.w - 1, h: b.h - 1 }, [p, q]) === 0;

describe("edge labels sit off boxes and other lines, near their own (#317)", () => {
  it.each(cases)("%s %s", async (run, _view, file) => {
    const { vm, lay, svg } = await render(run, file);
    const skip = new Set(vm.edges.filter((e) => e.fixed || e.source === e.target).map((e) => e.id));
    const ls = [...svg.labels].filter(([id]) => !skip.has(id) && svg.routes.has(id));
    const abs = absoluteBoxes(vm, lay.boxes);
    for (const [id, l] of ls) {
      const own = svg.routes.get(id)!;
      // Drawn in a viewer font wider than the measure (the run 32 export), the text grows from its anchor: its own line
      // must still not run through it (OV-2 of run 32).
      const t = new RegExp(`data-edge-label="${id}"><text x="([-\\d.]+)"[^>]*text-anchor="(\\w+)"`).exec(svg.content);
      // A label that stands on its line (#1014) interrupts it by its ground.
      if (t && l.h <= 14 && boxRouteDist(l, own) > 0) {
        const x = Number(t[1]), tw = (l.w - 4) * WIDER, x0 = t[2] === "start" ? x : t[2] === "end" ? x - tw : x - tw / 2;
        const drawn = { x: x0, y: l.y, w: tw, h: l.h };
        for (let i = 1; i < own.length; i++) expect(crosses(drawn, own[i - 1]!, own[i]!), `${id} text ${JSON.stringify(drawn)} is crossed by its own line ${JSON.stringify(own)}`).toBe(false);
      }
      expect(boxRouteDist(l, own), `${id} label ${JSON.stringify(l)} is far from its line ${JSON.stringify(own)}`).toBeLessThanOrEqual(NEAR);
      for (const [oid, r] of svg.routes) {
        if (oid === id || same(r, own)) continue;
        for (let i = 1; i < r.length; i++) expect(crosses(l, r[i - 1]!, r[i]!), `${id} label ${JSON.stringify(l)} is crossed by ${oid} ${JSON.stringify(r)}`).toBe(false);
      }
      for (const n of vm.nodes) {
        const b = abs.get(n.id);
        if (!b) continue;
        const box = inside(l, b) ? { ...b, h: Math.min(b.h, describeBox(n, measure, b.w).bodyTop) } : b;
        expect(overlaps(l, box), `${id} label ${JSON.stringify(l)} overlaps ${n.id} ${JSON.stringify(box)}`).toBe(false);
      }
    }
  });
});
