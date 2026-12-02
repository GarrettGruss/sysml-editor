/**
 * #258: the run 19 diagrams through the DoDAF image export path (as in render-248.test.ts), on the real files, with the
 * Arial measure. The harness is first checked against run 19's exported SVGs (test/fixtures/run19/images).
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
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run19/", import.meta.url);
const GRAPH_VIEWS = ["CV-2", "OV-1", "OV-2", "OV-5b-HandleEmergency", "SV-1-Structure", "SV-1", "SV-2", "SV-4"];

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
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg };
}

function boxSegDist(b: Box, p: Pt, q: Pt): number {
  let best = Infinity;
  const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y)));
  for (let i = 0; i <= n; i++) {
    const x = p.x + ((q.x - p.x) * i) / n, y = p.y + ((q.y - p.y) * i) / n;
    best = Math.min(best, Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)));
  }
  return best;
}
const routeDist = (b: Box, pts: readonly Pt[]) => Math.min(...pts.slice(1).map((q, i) => boxSegDist(b, pts[i]!, q)));
const sameRoute = (a: readonly Pt[], b: readonly Pt[]) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i]!.x) < 0.5 && Math.abs(p.y - b[i]!.y) < 0.5);

/** The y offsets (relative to the node) of the horizontal compartment dividers drawn in each node. */
function dividers(content: string): Map<string, number[]> {
  const out = new Map<string, number[]>();
  let cur: string | undefined;
  for (const m of content.matchAll(/<g data-node="([^"]+)"|<line x1="0" y1="([\d.]+)" x2="[\d.]+" y2="([\d.]+)"/g)) {
    if (m[1]) { cur = m[1]; continue; }
    if (cur && m[2] === m[3]) out.set(cur, [...(out.get(cur) ?? []), Number(m[2])]);
  }
  return out;
}

/**
 * Before this fix every node box and every route of the eight views matched run 19's exported SVGs to 2 px. This fix
 * changes CV-2, OV-1, OV-2, OV-5b, SV-1, SV-2 and SV-4 on purpose, and the specialisation routes of SV-1-Structure (the
 * generalization tree); what it leaves alone is still checked against the export.
 */
const UNCHANGED = ["SV-1-Structure"];
const TOL: Record<string, number> = {};
describe("harness matches the real run 19 export (#258)", () => {
  it.each(UNCHANGED)("%s node boxes are those of docs/dodaf/images", async (view) => {
    const real = readFileSync(new URL(`images/${view}.svg`, dir), "utf8");
    const { abs } = await render(view);
    let n = 0;
    for (const m of real.matchAll(/<g data-node="([^"]+)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"><title>[^<]*<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)) {
      const b = abs.get(m[1]!)!, want = [m[2], m[3], m[4], m[5]].map(Number);
      [b.x, b.y, b.w, b.h].forEach((v, i) => expect(Math.abs(v - want[i]!), `${m[1]} ${JSON.stringify(b)} vs ${want}`).toBeLessThanOrEqual(TOL[view] ?? 2));
      n++;
    }
    expect(n).toBeGreaterThan(0);
  });

  it.each(UNCHANGED)("%s routes (but the generalization tree) are those of docs/dodaf/images", async (view) => {
    const real = readFileSync(new URL(`images/${view}.svg`, dir), "utf8");
    const { svg } = await render(view);
    let n = 0;
    for (const m of real.matchAll(/<g data-edge="([^"]+)"[^>]*><polyline points="([^"]+)"/g)) {
      if (m[1]!.startsWith("d:specialization:")) continue;
      const want = m[2]!.trim().split(/\s+/).map((s) => s.split(",").map(Number));
      const got = svg.routes.get(m[1]!)!;
      const msg = `${m[1]} ${JSON.stringify(got)} vs ${m[2]}`;
      expect(got.length, msg).toBe(want.length);
      got.forEach((p, i) => expect(Math.max(Math.abs(p.x - want[i]![0]!), Math.abs(p.y - want[i]![1]!)), msg).toBeLessThanOrEqual(2));
      n++;
    }
    expect(n).toBeGreaterThan(0);
  });
});

/** Whether a route runs a long vertical segment in a container's side margin (outside every child's x range). */
function inMargin(pts: readonly Pt[], frame: Box, kids: Box[]): boolean {
  const left = Math.min(...kids.map((k) => k.x)), right = Math.max(...kids.map((k) => k.x + k.w));
  return pts.slice(1).some((q, i) => {
    const p = pts[i]!;
    return Math.abs(p.x - q.x) < 0.5 && Math.abs(p.y - q.y) > 40 && (p.x < left - 1 || p.x > right + 1) && p.x > frame.x && p.x < frame.x + frame.w;
  });
}
/** Whether a border line of b runs through the inside of l. */
function straddles(l: Box, b: Box): boolean {
  const inX = (x: number) => x > l.x + 1 && x < l.x + l.w - 1, inY = (y: number) => y > l.y + 1 && y < l.y + l.h - 1;
  const spanY = l.y + l.h > b.y && l.y < b.y + b.h, spanX = l.x + l.w > b.x && l.x < b.x + b.w;
  return (spanY && (inX(b.x) || inX(b.x + b.w))) || (spanX && (inY(b.y) || inY(b.y + b.h)));
}

describe("run 19 generalization tree (#258)", () => {
  it.each([["SV-1-Structure", "n2"], ["CV-2", "n2"]])("%s: specialisations into %s share one trunk and one hollow head", async (view, parent) => {
    const { vm, svg } = await render(view);
    const specs = vm.edges.filter((e) => e.style === "specialization" && e.target === parent);
    expect(specs.length).toBeGreaterThan(1);
    const rs = specs.map((e) => svg.routes.get(e.id)!);
    // One end point, and a last segment that every line runs along: the trunk (the shortest last segment, at least a head long).
    const end = rs[0]!.at(-1)!;
    const len = (r: Pt[]) => Math.hypot(end.x - r.at(-2)!.x, end.y - r.at(-2)!.y);
    const trunk = Math.min(...rs.map(len));
    expect(trunk, JSON.stringify(rs)).toBeGreaterThanOrEqual(14);
    for (const r of rs) {
      expect(r.at(-1), JSON.stringify(rs)).toEqual(end);
      const b = r.at(-2)!, a = rs.find((x) => len(x) === trunk)!.at(-2)!;
      expect(Math.abs(b.x - end.x) < 0.5 ? Math.abs(a.x - end.x) < 0.5 : Math.abs(b.y - end.y) < 0.5 && Math.abs(a.y - end.y) < 0.5, JSON.stringify(rs)).toBe(true);
    }
    const heads = specs.filter((e) => (svg.content.match(new RegExp(`<g data-edge="${e.id}"[^]*?</g>`))?.[0] ?? "").includes("<polygon"));
    expect(heads.length).toBe(1);
  });

  it("CV-2 places the parent capability above its children", async () => {
    const { abs } = await render("CV-2");
    const p = abs.get("n2")!;
    for (const c of ["n3", "n4"]) expect(p.y + p.h, `${c} ${JSON.stringify(abs.get(c))}`).toBeLessThan(abs.get(c)!.y);
  });
});

describe("run 19 OV-5b (#258)", () => {
  it("wraps into balanced columns with every succession short", async () => {
    const { abs, svg } = await render("OV-5b-HandleEmergency");
    const steps = ["n2", "n3", "n4", "n5", "n6"].map((id) => abs.get(id)!);
    const cols = new Map<number, number>();
    for (const s of steps) { const k = Math.round((s.x + s.w / 2) / 150); cols.set(k, (cols.get(k) ?? 0) + 1); }
    expect(Math.max(...cols.values()) - Math.min(...cols.values()), JSON.stringify(steps)).toBeLessThanOrEqual(1);
    for (const id of ["e1", "e2", "e3", "e4"]) {
      const r = svg.routes.get(id)!;
      const len = r.slice(1).reduce((t, q, i) => t + Math.abs(q.x - r[i]!.x) + Math.abs(q.y - r[i]!.y), 0);
      expect(len, `${id} ${JSON.stringify(r)}`).toBeLessThanOrEqual(220);
    }
  });
});

describe.each(["SV-1", "SV-2"])("run 19 %s (#258)", (view) => {
  it("runs no line down the container's side margin", async () => {
    const { vm, abs, svg } = await render(view);
    const kids = vm.nodes.filter((n) => n.parent === "n1").map((n) => abs.get(n.id)!);
    for (const e of vm.edges) expect(inMargin(svg.routes.get(e.id)!, abs.get("n1")!, kids), `${e.id} ${JSON.stringify(svg.routes.get(e.id))}`).toBe(false);
  });
});

describe("run 19 OV-2 (#258)", () => {
  it("draws the lines between dispatcher and responder straight, without a detour into a side", async () => {
    const { svg } = await render("OV-2");
    for (const id of ["e3", "e6", "e7"]) expect(svg.routes.get(id)!.length, `${id} ${JSON.stringify(svg.routes.get(id))}`).toBe(2);
  });

  it("places each node next to its neighbours in the chain caller, callTaker, dispatcher, responder", async () => {
    const { abs } = await render("OV-2");
    const c = (id: string) => { const b = abs.get(id)!; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };
    const chain = ["n2", "n3", "n4", "n5"];
    // Each next node shares a row or a column with the one before it, and no other node sits between the two.
    chain.slice(1).forEach((id, i) => {
      const a = c(chain[i]!), b = c(id);
      expect(Math.abs(a.x - b.x) < 2 || Math.abs(a.y - b.y) < 2, `${chain[i]} ${id} ${JSON.stringify([a, b])}`).toBe(true);
      for (const o of chain) {
        if (o === id || o === chain[i]) continue;
        const m = c(o);
        const between = Math.abs(a.x - b.x) < 2 ? Math.abs(m.x - a.x) < 2 && (m.y - a.y) * (m.y - b.y) < 0 : Math.abs(m.y - a.y) < 2 && (m.x - a.x) * (m.x - b.x) < 0;
        expect(between, `${o} between ${chain[i]} and ${id}`).toBe(false);
      }
    });
  });
});

describe("run 19 SV-4 (#258)", () => {
  it("lets no label straddle a container border", async () => {
    const { vm, abs, svg } = await render("SV-4");
    const containers = vm.nodes.filter((n) => vm.nodes.some((k) => k.parent === n.id)).map((n) => abs.get(n.id)!);
    for (const [id, l] of svg.labels) for (const b of containers) expect(straddles(l, b), `${id} ${JSON.stringify(l)} on ${JSON.stringify(b)}`).toBe(false);
  });
});

