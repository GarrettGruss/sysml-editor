/**
 * Not a test of its own: lays every stored diagram of a project out again with the webview's own code and writes what the layout did, for
 * comparing two versions of the layout (issue 1016). Skipped unless PILOT names a copy of a project folder:
 *   PILOT=/path/architecture OUT=/path/result.json [ONLY=part-of-a-path] [PICS=/path/prefix] [SYSML_BIN=...] npx vitest run scripts/relayout-pilot.test.ts
 * OUT is a list of { f, kind, ov (pairs on one track), crossings, meets (the bar), area, ms, strategy }. PICS writes SVG of four named diagrams.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { beforeAll, describe, it } from "vitest";
import { modelOf } from "../test/support/model.js";
import { overlappingStretches } from "../test/support/line-overlap.js";
import { parseDiagram } from "../src/shared/diagram-format.js";
import { resolveDiagram } from "../src/diagram/resolve.js";
import { buildViewModel } from "../src/diagram/view-model.js";
import { idResolverFromSidecar } from "../src/diagram/allocation-lines.js";
import { arialMeasure } from "../src/webview/diagram/arial-measure.js";
import { wholeLayout } from "../src/webview/diagram/auto-layout.js";
import type { ElkLike } from "../src/webview/diagram/layout.js";
import { buildSvg, LIGHT_PALETTE, wrapStandalone } from "../src/webview/diagram/svg.js";

const root = process.env["PILOT"] ?? "";
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" ? [] : walk(p)) : [p]; });
describe.skipIf(!root)("relayout of a project", () => {
  let ix!: Awaited<ReturnType<typeof modelOf>>;
  let ids!: ReturnType<typeof idResolverFromSidecar>;
  beforeAll(async () => {
    ix = await modelOf(Object.fromEntries(walk(root).filter((p) => p.endsWith(".sysml")).map((f) => ["file://" + f, readFileSync(f, "utf8")])));
    ids = idResolverFromSidecar(readFileSync(join(root, ".sysml/ids.json"), "utf8"), ix);
  }, 300_000);
  it("lays every diagram out again", async () => {
    const elk = new ELK() as unknown as ElkLike, rows: unknown[] = [];
    for (const f of walk(root).filter((p) => p.endsWith(".sysmld")).sort()) {
      const rel = f.slice(root.length + 1), only = process.env["ONLY"];
      if (only && !rel.includes(only)) continue;
      const r = parseDiagram(readFileSync(f, "utf8"));
      if (!r.ok) continue;
      const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      const vm = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
      const t0 = performance.now();
      const l = await wholeLayout(vm, new Map(), new Set(), elk, arialMeasure);
      const ms = performance.now() - t0;
      if (process.env["PICS"]) for (const k of ["system/s2", "system/s3", "system/s4", "rust-core/edit-planner"]) if (rel.includes(k)) {
        const bx = new Map(l.boxes.map((b) => [b.id, b] as const)), rt = new Map(l.edges.map((e) => [e.id, e.points.map((q) => ({ ...q }))] as const));
        const v2 = { ...vm, nodes: vm.nodes.map((n) => { const b = bx.get(n.id); return b ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }), edges: vm.edges.map((e) => ({ ...e, ...(rt.has(e.id) ? { points: rt.get(e.id)! } : {}) })) };
        writeFileSync(`${process.env["PICS"]}-${k.split("/").pop()}.svg`, wrapStandalone(buildSvg(v2, bx, arialMeasure, { palette: LIGHT_PALETTE }, { routes: rt }), { palette: LIGHT_PALETTE }).svg);
      }
      const ov = overlappingStretches(new Map(l.edges.map((e) => [e.id, e.points] as const)));
      rows.push({ f: rel, kind: vm.kind, ov: ov.map((o) => `${o.a}/${o.b}:${o.len}`), crossings: l.bar.crossings, meets: l.bar.meetsBar, area: l.bar.width * l.bar.height, ms: Math.round(ms), strategy: l.strategy });
    }
    writeFileSync(process.env["OUT"]!, JSON.stringify(rows, null, 1));
  }, 3_000_000);
});
