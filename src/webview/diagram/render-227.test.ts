import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { absoluteBoxes, boundsOf, type Box, type Measure, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { collinearOverlap } from "./routing.js";
import { buildSvg } from "./svg.js";

/** Two specialisations into one parent: since issue 258 they share a trunk and its head (the generalization tree). */
const inTree = (a: string, b: string, routes: ReadonlyMap<string, readonly { x: number; y: number }[]>) => /^d:specialization:/.test(a) && /^d:specialization:/.test(b) && a.split(":")[3] === b.split(":")[3] && sameEnd(routes.get(a), routes.get(b));
const sameEnd = (p?: readonly { x: number; y: number }[], q?: readonly { x: number; y: number }[]) => !!p && !!q && Math.abs(p.at(-1)!.x - q.at(-1)!.x) < 0.5 && Math.abs(p.at(-1)!.y - q.at(-1)!.y) < 0.5;

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run13/", import.meta.url);

async function render(name: string) {
  const ix = new ModelIndex();
  ix.setDocument("file:///ws/model.sysml", readFileSync(new URL("model.sysml", dir), "utf8"));
  const r = parseDiagram(readFileSync(new URL(name, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg };
}

const files = ["Model-OV-2", "Model-SV-2", "Model-SV-1-Structure", "Model-SV-4", "Model-CV-2", "Model-OV-5b"].map((f) => f + ".sysmld");
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (o: Box, i: Box) => i.x >= o.x - 0.5 && i.y >= o.y - 0.5 && i.x + i.w <= o.x + o.w + 0.5 && i.y + i.h <= o.y + o.h + 0.5;
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const sideOfPt = (p: Pt, b: Box): string | undefined => (near(p.x, b.x) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "L" : near(p.x, b.x + b.w) && p.y >= b.y - 1 && p.y <= b.y + b.h + 1 ? "R" : near(p.y, b.y) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "U" : near(p.y, b.y + b.h) && p.x >= b.x - 1 && p.x <= b.x + b.w + 1 ? "D" : undefined);

describe.each(files)("run 13 %s (#227)", (file) => {
  it("no two edge labels overlap", async () => {
    const { svg } = await render(file);
    const ls = [...svg.labels.entries()];
    for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) expect(hit(ls[i]![1], ls[j]![1]), `${ls[i]![0]} vs ${ls[j]![0]} ${JSON.stringify([ls[i]![1], ls[j]![1], svg.labelLines.get(ls[i]![0]), svg.laidOut.has(ls[i]![0])])}`).toBe(false);
  });

  it("every label lies inside the frame", async () => {
    const { vm, abs, svg } = await render(file);
    const frame = boundsOf(vm.nodes.filter((n) => abs.has(n.id)).map((n) => abs.get(n.id)!), 0);
    for (const [id, l] of svg.labels) expect(inside(frame, l), `label ${id}`).toBe(true);
  });

  it("ends of different edges on one node side are at least 16 px apart", async () => {
    const { vm, abs, svg } = await render(file);
    const ends: { node: string; pt: Pt; e: string; side: string }[] = [];
    for (const e of vm.edges) {
      const p = svg.routes.get(e.id);
      if (!p || e.fixed || e.source === e.target) continue;
      for (const [node, pt] of [[e.source, p[0]!], [e.target, p[p.length - 1]!]] as const) {
        const box = abs.get(node), side = box && sideOfPt(pt, box);
        if (side) ends.push({ node, pt, e: e.id, side });
      }
    }
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const a = ends[i]!, b = ends[j]!;
      if (a.node !== b.node || a.e === b.e || a.side !== b.side || inTree(a.e, b.e, svg.routes)) continue;
      expect(Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y), `${a.e} vs ${b.e} on ${a.node} ${JSON.stringify(abs.get(a.node))} ${JSON.stringify([svg.routes.get(a.e), svg.routes.get(b.e)])}`).toBeGreaterThanOrEqual(16);
    }
  });

  it("edges between different pairs share no collinear segment", async () => {
    const { vm, svg } = await render(file);
    const es = vm.edges.filter((e) => !e.fixed && e.source !== e.target && svg.routes.has(e.id));
    const pair = (e: { source: string; target: string }) => [e.source, e.target].sort().join("|");
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i]!, b = es[j]!;
      if (pair(a) === pair(b) || inTree(a.id, b.id, svg.routes)) continue;
      const p = svg.routes.get(a.id)!, q = svg.routes.get(b.id)!;
      let o = 0;
      for (let x = 1; x < p.length; x++) for (let y = 1; y < q.length; y++) o += collinearOverlap(p[x - 1]!, p[x]!, q[y - 1]!, q[y]!);
      expect(o, `${a.id} vs ${b.id}`).toBeLessThanOrEqual(4);
    }
  });

  it("generalization arrows start on the child box's outer border", async () => {
    const { vm, abs, svg } = await render(file);
    for (const e of vm.edges) {
      if (!/general|special|subclass/i.test(e.style)) continue;
      const p = svg.routes.get(e.id), b = abs.get(e.source);
      if (!p || !b) continue;
      expect(sideOfPt(p[0]!, b), `${e.id} start ${JSON.stringify(p[0])} in ${JSON.stringify(b)}`).toBeDefined();
    }
  });
});

describe("routing helpers (#227 review)", () => {
  it("a label with no in-frame spot still stays off its own route", async () => {
    const { placeLabel, labelOnRoute } = await import("./routing.js");
    const route = [{ x: 0, y: 5 }, { x: 100, y: 5 }];
    const r = placeLabel(route, 40, 13, [], { frame: { x: -5, y: 0, w: 110, h: 10 } });
    expect(labelOnRoute(r, route)).toBe(false);
  });

  it("ends 25 px apart stay put", async () => {
    const { spreadEnds } = await import("./routing.js");
    const src = { x: 0, y: 0, w: 100, h: 200 }, tgt = { x: 300, y: 0, w: 100, h: 200 };
    const a = [{ x: 100, y: 50 }, { x: 300, y: 50 }], b = [{ x: 100, y: 75 }, { x: 300, y: 75 }];
    spreadEnds([{ pts: a, src, tgt }, { pts: b, src, tgt }]);
    expect(a[0]!.y).toBe(50);
    expect(b[0]!.y).toBe(75);
  });
});

describe("OV-5b final node (#227)", () => {
  it("is placed after (right of or below) its predecessor", async () => {
    const { vm, abs } = await render("Model-OV-5b.sysmld");
    let checked = 0;
    for (const e of vm.edges) {
      const t = vm.nodes.find((n) => n.id === e.target);
      if (!t || !/final|done/i.test(`${t.shape} ${t.id}`)) continue;
      const s = abs.get(e.source)!, f = abs.get(e.target)!;
      checked++;
      expect(f.x >= s.x + s.w - 1 || f.y >= s.y + s.h - 1, `${e.target} after ${e.source}`).toBe(true);
    }
    expect(checked).toBeGreaterThan(0);
  });
});
