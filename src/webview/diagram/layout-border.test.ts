/**
 * Automatic lines do not lie on the border of a box (issue 1085): not on those of their own two ends, nor on a third box's.
 */
import { writeFileSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { beforeAll, describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { idResolverFromSidecar } from "../../diagram/allocation-lines.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { absoluteBoxes } from "./geometry.js";
import type { ElkLike } from "./layout.js";
import { arialMeasure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import { alongBorder, contains, routeOrthogonal, routeThroughBox } from "./routing.js";

const root = join(__dirname, "../../../architecture");
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" || n === "diagrams" ? [] : walk(p)) : [p]; });

describe("units: a line meets no border", () => {
  const a = { x: 0, y: 0, w: 100, h: 50 };
  it("source bottom level with target top", () => {
    const b = { x: 150, y: 50, w: 100, h: 50 };
    const r = routeOrthogonal(a, b);
    expect(alongBorder(r, a, 2) || alongBorder(r, b, 2)).toBe(false);
    console.log(JSON.stringify(r));
  });
  it("a third box level with the line", () => {
    const b = { x: 300, y: 0, w: 100, h: 50 }, t = { x: 150, y: 0, w: 100, h: 50 };
    const r = routeOrthogonal(a, b, undefined, undefined, [t], [], []);
    console.log(JSON.stringify(r));
    expect(alongBorder(r, t, 2) || alongBorder(r, a, 2) || alongBorder(r, b, 2)).toBe(false);
  });
  it("the same turned by 90 degrees", () => {
    const b = { x: 100, y: 80, w: 50, h: 100 };
    const r = routeOrthogonal(a, b);
    expect(alongBorder(r, a, 2) || alongBorder(r, b, 2)).toBe(false);
  });
});

describe("real diagrams: lines on borders", () => {
  let ix!: Awaited<ReturnType<typeof modelOf>>;
  let ids!: ReturnType<typeof idResolverFromSidecar>;
  beforeAll(async () => {
    ix = await modelOf(Object.fromEntries(walk(root).filter((p) => p.endsWith(".sysml")).map((f) => ["file://" + f, readFileSync(f, "utf8")])));
    ids = idResolverFromSidecar(readFileSync(join(root, ".sysml/ids.json"), "utf8"), ix);
  }, 120_000);
  const elk = new ELK() as unknown as ElkLike;
  it("the diagrams of the issue and all others", async () => {
    const files = walk(root).filter((p) => p.endsWith(".sysmld"));
    const hits: string[] = [];
    let turns = 0, crossings = 0, through = 0;
    for (const f of files) {
      if (process.env.ONLY && !f.includes(process.env.ONLY)) continue;
      const r = parseDiagram(readFileSync(f, "utf8"));
      if (!r.ok) continue;
      const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      const vm: ViewModel = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
      if (!vm.edges.length) continue;
      const saved = !!process.env.SAVED;
      const l = saved
        ? { bar: { turns: 0, crossings: 0 }, boxes: vm0.nodes.flatMap((n) => (n.geometry?.x !== undefined ? [{ id: n.id, x: n.geometry.x, y: n.geometry.y ?? 0, w: n.geometry.w ?? 0, h: n.geometry.h ?? 0 }] : [])), edges: vm0.edges.flatMap((e) => (e.points?.length ? [{ id: e.id, points: e.points }] : [])) }
        : await wholeLayout(vm, new Map(), new Set(), elk, arialMeasure);
      turns += l.bar.turns; crossings += l.bar.crossings;
      const abs = absoluteBoxes(vm, new Map(l.boxes.map((b) => [b.id, b])));
      const parents = new Set(vm.nodes.map((n) => n.parent));
      for (const e of vm.edges) {
        const pts = l.edges.find((x) => x.id === e.id)?.points;
        if (!pts || e.source === e.target) continue;
        for (const n of vm.nodes) {
          const bx = abs.get(n.id);
          if (!bx || n.shape === "port" || n.attachedTo !== undefined) continue;
          const own = n.id === e.source || n.id === e.target;
          if (parents.has(n.id) && !own) continue;
          const sa = abs.get(e.source), sb = abs.get(e.target);
          if (own && sa && sb && (contains(sa, sb) || contains(sb, sa))) continue;
          if (!own && !parents.has(n.id) && routeThroughBox(pts, bx)) through++;
          if (alongBorder(pts, bx, 2)) hits.push(`${f.slice(root.length + 1)} ${e.id} ${n.id} ${JSON.stringify(pts)} box ${JSON.stringify(bx)} src ${JSON.stringify(abs.get(e.source))} tgt ${JSON.stringify(abs.get(e.target))}`);
        }
      }
    }
    if (process.env.OUT) writeFileSync(process.env.OUT, `hits=${hits.length} turns=${turns} crossings=${crossings} through=${through}\n${hits.join("\n")}`);
    expect(hits).toEqual([]);
  }, 900_000);
});
