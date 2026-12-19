import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { absoluteBoxes, describeBox, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { collinearOverlap, routeThroughBox } from "./routing.js";
import { buildSvg, fanRoute } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run12/", import.meta.url);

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

const related = (vm: { nodes: { id: string; parent?: string; attachedTo?: string }[] }, id: string) => {
  const set = new Set<string>();
  let x: string | undefined = id;
  for (let i = 0; x !== undefined && i < 100; i++) { set.add(x); const n = vm.nodes.find((m) => m.id === x); x = n ? (n.attachedTo ?? n.parent) : undefined; }
  for (let grew = true; grew; ) { grew = false; for (const n of vm.nodes) { const p = n.attachedTo ?? n.parent; if (p !== undefined && set.has(p) && !set.has(n.id)) { set.add(n.id); grew = true; } } }
  return set;
};

describe.each(["Model-OV-2.sysmld", "Model-SV-4.sysmld", "Model-OV-5b.sysmld"])("run 12 %s (#222)", (file) => {
  it("no edge crosses a node it does not end at", async () => {
    const { vm, abs, svg } = await render(file);
    for (const e of vm.edges) {
      const pts = svg.routes.get(e.id);
      if (!pts || e.fixed) continue;
      const skip = new Set([...related(vm, e.source), ...related(vm, e.target)]);
      for (const n of vm.nodes) {
        if (skip.has(n.id) || n.shape === "port" || !abs.has(n.id)) continue;
        expect(routeThroughBox(pts, abs.get(n.id)!), `${e.id} through ${n.id}`).toBe(false);
      }
    }
  });

  it("edges between the same pair do not overlap", async () => {
    const { vm, svg } = await render(file);
    const es = vm.edges.filter((e) => !e.fixed && e.source !== e.target && svg.routes.has(e.id));
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i]!, b = es[j]!;
      if (!((a.source === b.source && a.target === b.target) || (a.source === b.target && a.target === b.source))) continue;
      const p = svg.routes.get(a.id)!, q = svg.routes.get(b.id)!;
      let o = 0;
      for (let x = 1; x < p.length; x++) for (let y = 1; y < q.length; y++) o += collinearOverlap(p[x - 1]!, p[x]!, q[y - 1]!, q[y]!);
      expect(o, `${a.id} vs ${b.id}`).toBeLessThanOrEqual(4);
    }
  });
});

describe("OV-5b container gap (#222)", () => {
  it("the first child sits close under the container's doc text", async () => {
    const { vm, abs } = await render("Model-OV-5b.sysmld");
    const root = vm.nodes.find((n) => n.parent === undefined)!;
    const kids = vm.nodes.filter((n) => n.parent === root.id && abs.has(n.id));
    const top = Math.min(...kids.map((k) => abs.get(k.id)!.y));
    const body = abs.get(root.id)!.y + describeBox(root, measure).bodyTop;
    expect(top - body).toBeLessThanOrEqual(24);
  });
});

describe("container header bands (#222)", () => {
  it.each(["Model-SV-4.sysmld", "Model-OV-2.sysmld", "Model-OV-5b.sysmld"])("no edge or label enters a container's header or doc band in %s", async (file) => {
    const { vm, abs, svg } = await render(file);
    const ids = new Set(vm.nodes.map((n) => n.parent).filter((x): x is string => x !== undefined));
    for (const n of vm.nodes.filter((m) => ids.has(m.id) && abs.has(m.id))) {
      const b = abs.get(n.id)!;
      const band = { x: b.x, y: b.y, w: b.w, h: Math.min(b.h, describeBox(n, measure).bodyTop) };
      for (const e of vm.edges) {
        const pts = svg.routes.get(e.id);
        if (pts && !e.fixed) expect(routeThroughBox(pts, band), `${e.id} through header of ${n.id}`).toBe(false);
        const l = svg.labels.get(e.id);
        if (l && !e.fixed) expect(l.x < band.x + band.w && band.x < l.x + l.w && l.y < band.y + band.h && band.y < l.y + l.h, `label ${e.id} in header of ${n.id}`).toBe(false);
      }
    }
  });
});

describe("fanRoute (#222)", () => {
  const a = { x: 0, y: 0, w: 100, h: 60 }, b = { x: 200, y: 100, w: 100, h: 60 };
  const base = [{ x: 100, y: 30 }, { x: 150, y: 30 }, { x: 150, y: 130 }, { x: 200, y: 130 }];
  it("moves the middle segment as well, so the twin does not run on the base route", () => {
    const f = fanRoute(base, 1, a, b);
    let o = 0;
    for (let i = 1; i < f.length; i++) for (let j = 1; j < base.length; j++) o += collinearOverlap(f[i - 1]!, f[i]!, base[j - 1]!, base[j]!);
    expect(o).toBe(0);
    expect(f.every((p, i) => i === 0 || p.x === f[i - 1]!.x || p.y === f[i - 1]!.y)).toBe(true);
  });
});
