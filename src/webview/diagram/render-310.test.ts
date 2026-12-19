/**
 * #310: on every graph view of runs 19 to 30, through the DoDAF image export path with the Arial measure, no line
 * passes through the inside of a node box other than its ends and their containers, and no line runs along the border
 * of a container that is not one of its ends.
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
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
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
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg: buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes }) };
}

const RUNS = ["run19", "run20", "run21", "run22", "run23", "run24", "run25", "run26", "run27", "run28", "run29", "run30", "run32"];
const VIEW = /^[A-Za-z]+-(.+)\.sysmld$/;
const cases = RUNS.filter((run) => existsSync(dirOf(run))).flatMap((run) => readdirSync(dirOf(run))
  .flatMap((f) => { const m = VIEW.exec(f)?.[1]; return m ? [[m, f] as const] : []; })
  .filter(([v]) => v !== "OV-6c" && v !== "SV-10c").sort().map(([v, f]) => [run, v, f] as const));

/** Nearer than this, a line along a border reads as the border itself. */
const HUG = 8;

/** Whether the segment p-q passes through the inside of b (more than a pixel in from every side). */
const through = (p: Pt, q: Pt, b: Box) => {
  const x0 = b.x + 1, x1 = b.x + b.w - 1, y0 = b.y + 1, y1 = b.y + b.h - 1;
  return Math.max(p.x, q.x) > x0 && Math.min(p.x, q.x) < x1 && Math.max(p.y, q.y) > y0 && Math.min(p.y, q.y) < y1;
};

/** The length over which the segment p-q runs along a side of b nearer than HUG. */
const along = (p: Pt, q: Pt, b: Box) => {
  const run = (a0: number, a1: number, s0: number, s1: number) => Math.min(Math.max(a0, a1), s1) - Math.max(Math.min(a0, a1), s0);
  let best = 0;
  if (p.y === q.y) for (const y of [b.y, b.y + b.h]) if (Math.abs(p.y - y) < HUG) best = Math.max(best, run(p.x, q.x, b.x, b.x + b.w));
  if (p.x === q.x) for (const x of [b.x, b.x + b.w]) if (Math.abs(p.x - x) < HUG) best = Math.max(best, run(p.y, q.y, b.y, b.y + b.h));
  return best;
};

describe("lines keep off boxes and borders that are not their own (#310)", () => {
  it.each(cases)("%s %s", async (run, _view, file) => {
    const { vm, abs, svg } = await render(run, file);
    const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
    const up = (id: string) => { const out = new Set([id]); for (let p = byId.get(id)?.parent; p; p = byId.get(p)?.parent) out.add(p); return out; };
    const containers = new Set(vm.nodes.flatMap((n) => (n.parent ? [n.parent] : [])));
    const bad: string[] = [];
    for (const e of vm.edges) {
      const r = svg.routes.get(e.id);
      if (!r || e.fixed || e.source === e.target) continue;
      const own = new Set([...up(e.source), ...up(e.target)]);
      for (const n of vm.nodes) {
        const b = abs.get(n.id);
        if (!b) continue;
        for (let i = 1; i < r.length; i++) {
          const p = r[i - 1]!, q = r[i]!;
          if (!own.has(n.id) && through(p, q, b)) bad.push(`${e.id} ${JSON.stringify(r)} through ${n.id} ${JSON.stringify(b)}`);
          if (containers.has(n.id) && n.id !== e.source && n.id !== e.target && along(p, q, b) > HUG) bad.push(`${e.id} ${JSON.stringify(r)} along the border of ${n.id} ${JSON.stringify(b)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
