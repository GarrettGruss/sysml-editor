/**
 * Measures Auto Layout over every diagram of architecture/ (issue 1037): turns, crossings, overlaps, lines through boxes, setback below
 * SETBACK, labels over boxes, time. Runs only with ROUTE_MEASURE=<output.json>; without it the file is skipped.
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { idResolverFromSidecar } from "../../diagram/allocation-lines.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE, wrapStandalone } from "./svg.js";
import { boxGap, CLOSE_GAP, setbackShortfall } from "./routing-intents.js";

const out = process.env.ROUTE_MEASURE;
const root = join(__dirname, "../../../architecture");
const walk = (d: string, ext: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" ? [] : walk(p, ext)) : p.endsWith(ext) ? [p] : []; });

describe.skipIf(!out)("measure Auto Layout over architecture/", () => {
  it("writes the table", async () => {
    const ix = await modelOf(Object.fromEntries(walk(root, ".sysml").map((f) => ["file://" + f, readFileSync(f, "utf8")])));
    const ids = idResolverFromSidecar(readFileSync(join(root, ".sysml/ids.json"), "utf8"), ix);
    const elk = new ELK() as unknown as ElkLike;
    const rows: Record<string, number | string>[] = [];
    const only = process.env.ROUTE_ONLY;
    for (const f of walk(root, ".sysmld").sort()) {
      const name = f.slice(root.length + 1);
      if (only && !name.includes(only)) continue;
      const r = parseDiagram(readFileSync(f, "utf8"));
      if (!r.ok) continue;
      const vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      const t0 = performance.now();
      const l = await wholeLayout({ ...vm, nodes: vm.nodes.map(({ geometry: _g, ...n }) => n), edges: vm.edges.map(({ points: _p, ...e }) => e) }, new Map(), new Set(), elk, measure);
      const ms = Math.round(performance.now() - t0);
      // ROUTE_PICTURES=<folder> ROUTE_ONLY=<name>: the diagram as laid out without and with the pass, as SVG (nothing in architecture/ is saved).
      const pics = process.env.ROUTE_PICTURES;
      if (pics) {
        mkdirSync(pics, { recursive: true });
        const bare = { ...vm, nodes: vm.nodes.map(({ geometry: _g, ...n }) => n), edges: vm.edges.map(({ points: _p, ...e }) => e) };
        for (const [tag, fewerTurns] of [["before", false], ["after", true]] as const) {
          const w = fewerTurns ? l : await wholeLayout(bare, new Map(), new Set(), elk, measure, { fewerTurns });
          const byId = new Map(w.boxes.map((b) => [b.id, b] as const)), pts = new Map(w.edges.map((e) => [e.id, e.points] as const));
          const drawn = { ...bare, nodes: bare.nodes.map((n) => { const b = byId.get(n.id); return b ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }), edges: bare.edges.map((e) => { const p = pts.get(e.id); return p ? { ...e, points: p } : e; }) };
          const lay = await layoutDiagram(drawn, elk, measure);
          writeFileSync(join(pics, `${name.replaceAll("/", "__").replace(".sysmld", "")}.${tag}.svg`), wrapStandalone(buildSvg(drawn, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes }), { palette: LIGHT_PALETTE }).svg);
        }
      }
      const box = new Map(l.boxes.map((b) => [b.id, b]));
      const count = (c: string) => l.bar.problems.find((p) => p.code === c)?.count ?? 0;
      let setback = 0;
      for (const e of l.edges) {
        const ed = vm.edges.find((x) => x.id === e.id)!, a = box.get(ed.source), b = box.get(ed.target);
        if (a && b && boxGap(a, b) >= CLOSE_GAP && setbackShortfall(e.points) > 0) setback++;
      }
      rows.push({ name, lines: vm.edges.length, nodes: vm.nodes.length, usecase: vm.nodes.filter((n) => n.shape === "usecase").length, turns: l.edges.reduce((n, e) => n + Math.max(0, e.points.length - 2), 0), crossings: l.bar.crossings, overlap: count("line-overlap"), through: count("line-through-node"), labelOver: count("label-over-node"), nodeOverlap: count("node-overlap"), setback, ms });
    }
    writeFileSync(out!, JSON.stringify(rows, null, 1));
    expect(rows.length).toBeGreaterThan(0);
  }, 3_000_000);
});
