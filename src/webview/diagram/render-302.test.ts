/**
 * #302: every edge label of the graph views of runs 19 to 29, through the DoDAF image export path with the Arial measure,
 * is nearer its own line than any other line, no two labels of different lines stack edge to edge,
 * and no label overlaps a node box other than a container of one of its ends that it lies inside, whose header still counts (#305).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../diagram/format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, describeBox, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { boxRouteDist, LABEL_MIN_PAD, labelPad } from "./routing.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dirOf = (run: string) => new URL(`../../../test/fixtures/${run}/`, import.meta.url);

async function render(run: string, file: string) {
  const dir = dirOf(run);
  const ix = new ModelIndex();
  for (const f of ["model.sysml", "DoDAF.sysml"]) ix.setDocument(`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8"));
  const r = parseDiagram(readFileSync(new URL(file, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  return { vm, lay, svg: buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes }) };
}

const RUNS = ["run19", "run20", "run21", "run22", "run23", "run24", "run25", "run26", "run27", "run28", "run29"];
const VIEW = /^[A-Za-z]+-(.+)\.sysmld$/;
const cases = RUNS.filter((run) => existsSync(dirOf(run))).flatMap((run) => readdirSync(dirOf(run))
  .flatMap((f) => { const m = VIEW.exec(f)?.[1]; return m ? [[m, f] as const] : []; })
  .filter(([v]) => v !== "OV-6c" && v !== "SV-10c").sort().map(([v, f]) => [run, v, f] as const));

const TIGHT = new Set(["run26 SV-4 e1", "run28 SV-4 e1", "run28 SV-4 e4"]);
/** Closer than this, two labels read as one block. */
const STACK = 6;
/** Two boxes that touch or nearly touch along a side they share (stacked rows or side by side). */
const stacked = (a: Box, b: Box) => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  const gx = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), gy = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);
  return (ox > 0 && gy < STACK) || (oy > 0 && gx < STACK);
};
const overlaps = (a: Box, b: Box) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5;
const inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const same = (a: readonly Pt[], b: readonly Pt[]) => a.length === b.length && a.every((p, i) => p.x === b[i]!.x && p.y === b[i]!.y);

describe("edge labels belong to their own line (#302)", () => {
  it.each(cases)("%s %s", async (run, view, file) => {
    const { vm, lay, svg } = await render(run, file);
    const skip = new Set(vm.edges.filter((e) => e.fixed || e.source === e.target).map((e) => e.id));
    const ls = [...svg.labels].filter(([id]) => !skip.has(id) && svg.routes.has(id));
    for (const [id, l] of ls) {
      const own = svg.routes.get(id)!, d = boxRouteDist(l, own);
      for (const [oid, r] of svg.routes) {
        if (oid === id || same(r, own)) continue;
        expect(boxRouteDist(l, r), `${id} label ${JSON.stringify(l)} at ${d.toFixed(1)} from its line is as near ${oid}`).toBeGreaterThan(d);
      }
    }
    const abs = absoluteBoxes(vm, lay.boxes), byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
    const ancestors = (id: string) => { const out = new Set<string>(); for (let p = byId.get(id)?.parent; p; p = byId.get(p)?.parent) out.add(p); return out; };
    for (const [id, lm] of ls) {
      // The text in the SVG font stack may be wider than the Arial measure: the box it may cover (issue 305).
      // Where a gap between containers leaves no room for that, the least margin (run 26 and 28 SV-4, a single word between two containers).
      const p = TIGHT.has(`${run} ${view} ${id}`) ? LABEL_MIN_PAD : labelPad(lm.w), l = { ...lm, x: lm.x - p, w: lm.w + 2 * p };
      const e = vm.edges.find((x) => x.id === id)!, as = ancestors(e.source), at = ancestors(e.target);
      for (const n of vm.nodes) {
        const b = abs.get(n.id);
        if (!b) continue;
        // A container of either end: the label may lie wholly inside it, off its header.
        const around = (as.has(n.id) || at.has(n.id)) && inside(l, b);
        const box = around ? { ...b, h: Math.min(b.h, describeBox(n, measure).bodyTop) } : b;
        expect(overlaps(l, box), `${id} label ${JSON.stringify(l)} overlaps ${n.id} ${JSON.stringify(box)}`).toBe(false);
      }
    }
    for (const [i, [a, la]] of ls.entries()) for (const [b, lb] of ls.slice(i + 1)) expect(stacked(la, lb), `${a} ${JSON.stringify(la)} stacks on ${b} ${JSON.stringify(lb)}`).toBe(false);
  });
});
