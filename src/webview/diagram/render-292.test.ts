/**
 * #292: the run 26 views through the DoDAF image export path, on the real files, with the Arial measure, and SV-4
 * properties checked on every SV-4 the acceptance runs produced (runs 21 to 26).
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
import { layoutDiagram, MAX_ASPECT, type ElkLike } from "./layout.js";
import { boxRouteDist } from "./routing.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;

async function render(run: string, name: string) {
  const dir = new URL(`../../../test/fixtures/${run}/`, import.meta.url);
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

const union = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
const outside = (p: Pt, b: Box) => Math.max(b.x - p.x, p.x - b.x - b.w, b.y - p.y, p.y - b.y - b.h, 0);

const SV4_RUNS = ["run21", "run22", "run23", "run24", "run25", "run26", "run30", "run32"];

describe("SV-4 on every acceptance run (#292)", () => {
  /** The top-level container of each end of every line. */
  const endBoxes = async (run: string) => {
    const { vm, abs, svg } = await render(run, "SV-4");
    const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
    const top = (id: string) => { let cur = id; while (byId.get(cur)?.parent !== undefined) cur = byId.get(cur)!.parent!; return cur; };
    return { vm, abs, svg, ends: (e: { source: string; target: string }) => union(abs.get(top(e.source))!, abs.get(top(e.target))!) };
  };

  it.each(SV4_RUNS)("%s: no line leaves the union of its two end containers by more than 40 px", async (run) => {
    const { vm, svg, ends } = await endBoxes(run);
    for (const e of vm.edges) {
      const r = svg.routes.get(e.id);
      if (!r || e.source === e.target) continue;
      const u = ends(e);
      for (const p of r) expect(outside(p, u), `${e.id} ${JSON.stringify(r)} vs ${JSON.stringify(u)}`).toBeLessThanOrEqual(40);
    }
  });

  it.each(SV4_RUNS)("%s: no label lies outside its line's containers", async (run) => {
    const { vm, svg, ends } = await endBoxes(run);
    for (const e of vm.edges) {
      const l = svg.labels.get(e.id);
      if (!l || e.source === e.target) continue;
      const u = ends(e);
      expect(l.x >= u.x - 0.5 && l.y >= u.y - 0.5 && l.x + l.w <= u.x + u.w + 0.5 && l.y + l.h <= u.y + u.h + 0.5, `${e.id} ${JSON.stringify(l)} vs ${JSON.stringify(u)}`).toBe(true);
    }
  });

  // The layout's own limit for a level (run 22 is 2.6 wide for tall, held by one container of three functions in a row).
  it.each(SV4_RUNS)("%s: the canvas is not far wider than tall", async (run) => {
    const { vm, abs } = await render(run, "SV-4");
    const tops = vm.nodes.filter((n) => n.parent === undefined && abs.has(n.id)).map((n) => abs.get(n.id)!);
    const w = Math.max(...tops.map((b) => b.x + b.w)) - Math.min(...tops.map((b) => b.x));
    const h = Math.max(...tops.map((b) => b.y + b.h)) - Math.min(...tops.map((b) => b.y));
    expect(Math.max(w / h, h / w), `${w}x${h}`).toBeLessThanOrEqual(MAX_ASPECT);
  });
});

const VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];
/** Views this fix lays out or routes anew; every other view matches run 26's exported SVGs to 4 px. */
// #299: OV-1 and SV-2 columns read top to bottom (no snake), so they no longer match run 26.
const CHANGED = new Set(["CV-2", "OV-2", "SV-4", "OV-1", "SV-2"]);
const realBoxes = (svg: string) => [...svg.matchAll(/<g data-node="([^"]+)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"><title>[^<]*<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)]
  .map((m) => ({ id: m[1]!, b: [m[2], m[3], m[4], m[5]].map(Number) }));
const realRoutes = (svg: string) => [...svg.matchAll(/<g data-edge="([^"]+)"[^>]*><polyline points="([^"]+)"/g)]
  .map((m) => ({ id: m[1]!, pts: m[2]!.split(" ").map((p) => p.split(",").map(Number)) }));

describe("harness matches the real run 26 export (#292)", () => {
  it.each(VIEWS.filter((v) => !CHANGED.has(v)))("%s boxes and routes are those of images/", async (view) => {
    const real = readFileSync(new URL(`../../../test/fixtures/run26/images/${view}.svg`, import.meta.url), "utf8");
    const { abs, svg } = await render("run26", view);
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

/** Whether two orthogonal routes cross (a horizontal segment of one through a vertical one of the other). */
const cross = (a: Pt[], b: Pt[]) => a.some((p, i) => i > 0 && b.some((r, j) => {
  if (j === 0) return false;
  const q = a[i - 1]!, t = b[j - 1]!;
  const [h1, h2, v1, v2] = p.y === q.y && r.x === t.x ? [p, q, r, t] : r.y === t.y && p.x === q.x ? [r, t, p, q] : [];
  return !!h1 && v1!.x > Math.min(h1.x, h2!.x) && v1!.x < Math.max(h1.x, h2!.x) && h1.y > Math.min(v1!.y, v2!.y) && h1.y < Math.max(v1!.y, v2!.y);
}));

describe("run 26 views (#292)", () => {
  it("OV-2: dispatchOrders and statusReports do not cross, and every label lies inside the container", async () => {
    const { vm, abs, svg } = await render("run26", "OV-2");
    const id = (label: string) => vm.edges.find((e) => e.label?.startsWith(label))!.id;
    const a = svg.routes.get(id("dispatchOrders"))!, b = svg.routes.get(id("statusReports"))!;
    expect(cross(a, b), `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(false);
    const frame = abs.get(vm.nodes.find((n) => n.parent === undefined)!.id)!;
    for (const [eid, l] of svg.labels) expect(l.x >= frame.x && l.x + l.w <= frame.x + frame.w && l.y >= frame.y && l.y + l.h <= frame.y + frame.h, `${eid} ${JSON.stringify(l)}`).toBe(true);
  });

  it("OV-2: no two lines cross", async () => {
    const { svg } = await render("run26", "OV-2");
    const rs = [...svg.routes.entries()];
    for (const [i, [p, a]] of rs.entries()) for (const [q, b] of rs.slice(i + 1)) expect(cross(a, b), `${p} ${q}`).toBe(false);
  });

  it("OV-5b: each label is nearer its own line than any other line", async () => {
    const { svg } = await render("run26", "OV-5b-HandleEmergency");
    for (const [id, l] of svg.labels) {
      const mine = svg.routes.get(id)!, own = boxRouteDist(l, mine);
      for (const [o, r] of svg.routes) if (JSON.stringify(r) !== JSON.stringify(mine)) expect(boxRouteDist(l, r), `${id} vs ${o}`).toBeGreaterThan(own);
    }
  });

  it("CV-2: the children of one parent stand on one top line", async () => {
    const { vm, abs } = await render("run26", "CV-2");
    const byParent = new Map<string, number[]>();
    for (const e of vm.edges) if (e.style === "specialization") byParent.set(e.target, [...(byParent.get(e.target) ?? []), abs.get(e.source)!.y]);
    for (const [p, ys] of byParent) expect(new Set(ys).size, `${p} ${ys}`).toBe(1);
  });
});

describe("SV-1-Structure specialisations (#566)", () => {
  it.each(["run21", "run25", "run27"])("%s: one distinct head per specialisation, and no two lines share a segment", async (run) => {
    const { vm, svg } = await render(run, "SV-1-Structure");
    const specs = vm.edges.filter((e) => e.style === "specialization");
    expect(specs.length).toBeGreaterThan(1);
    const routes = specs.map((e) => svg.routes.get(e.id)!);
    const heads = routes.map((r) => `${r.at(-1)!.x},${r.at(-1)!.y}`);
    expect(new Set(heads).size).toBe(heads.length);
    const segs = routes.flatMap((r, n) => r.slice(1).map((q, i) => ({ n, a: r[i]!, b: q })));
    for (const u of segs) for (const v of segs) {
      if (u.n >= v.n) continue;
      const ox = Math.min(Math.max(u.a.x, u.b.x), Math.max(v.a.x, v.b.x)) - Math.max(Math.min(u.a.x, u.b.x), Math.min(v.a.x, v.b.x));
      const oy = Math.min(Math.max(u.a.y, u.b.y), Math.max(v.a.y, v.b.y)) - Math.max(Math.min(u.a.y, u.b.y), Math.min(v.a.y, v.b.y));
      expect(ox >= 0 && oy >= 0 && (ox > 0 || oy > 0), `${JSON.stringify(u)} shares a segment with ${JSON.stringify(v)}`).toBe(false);
    }
  });
});
