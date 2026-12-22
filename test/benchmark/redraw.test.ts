/**
 * Numbers for the drawing of many diagrams (#1014, #1016), to compare two versions of the layout or the renderer. Not part of `npm test`.
 *   REDRAW=<project folder>[,<folder>] [REDRAW_MODE=stored|again] [REDRAW_ONLY=<text,text>] [REDRAW_OUT=<file.json>] [REDRAW_SVG=<folder>] \
 *     npx vitest run test/benchmark/redraw.test.ts
 * `stored` draws every `.sysmld` below the folder as it is saved; `again` lays it out anew as the editor's Auto-layout does and draws the result as it
 * is opened after the save. The model is the `.sysml` files of the folder. OUT holds one row for each diagram, with its lines as drawn.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, it } from "vitest";
import { parseDiagram } from "../../src/shared/diagram-format.js";
import { idResolverFromSidecar } from "../../src/diagram/allocation-lines.js";
import { resolveDiagram } from "../../src/diagram/resolve.js";
import { buildViewModel, type ViewModel } from "../../src/diagram/view-model.js";
import { arialMeasure as measure } from "../../src/webview/diagram/arial-measure.js";
import { wholeLayout } from "../../src/webview/diagram/auto-layout.js";
import { barProblems } from "../../src/webview/diagram/bar.js";
import { absoluteBoxes } from "../../src/webview/diagram/geometry.js";
import { layoutDiagram, type ElkLike } from "../../src/webview/diagram/layout.js";
import { labelOnRoute } from "../../src/webview/diagram/routing.js";
import { buildSvg, LIGHT_PALETTE, wrapStandalone } from "../../src/webview/diagram/svg.js";
import { modelOf } from "../support/model.js";
import { labelsNearerToOtherLine } from "../support/label-near.js";
import { nearStretches, overlappingStretches } from "../support/line-overlap.js";
import { labelsOnNodes, textBoxes, textOnText } from "../support/text-fit.js";

const env = process.env, dirs = (env["REDRAW"] ?? "").split(",").filter(Boolean);
const modes = env["REDRAW_MODE"] ? [env["REDRAW_MODE"]] : ["stored", "again"], only = (env["REDRAW_ONLY"] ?? "").split(",").filter(Boolean);
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { if (n === ".sysml" || n === "node_modules") return []; const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const elk = new ELK() as unknown as ElkLike;
const rows: Record<string, unknown>[] = [];

describe.skipIf(!dirs.length)("diagrams drawn again", () => {
  for (const dir of dirs) for (const mode of modes) {
    it(`${dir} ${mode}`, async () => {
      const files = walk(dir).sort();
      const ix = await modelOf(Object.fromEntries(files.filter((f) => f.endsWith(".sysml")).map((f) => ["file://" + f, readFileSync(f, "utf8")])));
      const sidecar = join(dir, ".sysml/ids.json"), ids = existsSync(sidecar) ? idResolverFromSidecar(readFileSync(sidecar, "utf8"), ix) : undefined;
      const sum: Record<string, number> = { diagrams: 0, failed: 0 };
      const add = (k: string, n: number) => { sum[k] = (sum[k] ?? 0) + n; };
      for (const f of files.filter((x) => x.endsWith(".sysmld") && (!only.length || only.some((o) => x.includes(o))))) {
        const name = relative(dir, f).replace(/\.sysmld$/, ""), r = parseDiagram(readFileSync(f, "utf8"));
        if (!r.ok) { add("failed", 1); continue; }
        try {
          let vm: ViewModel = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids), ms = 0, strategy = "", said: boolean | undefined;
          const stored = new Map(vm.edges.flatMap((e) => (e.points?.length ? [[e.id, e.points] as const] : [])));
          if (mode === "again") {
            vm = { ...vm, nodes: vm.nodes.map(({ geometry: _g, ...n }) => n), edges: vm.edges.map(({ points: _p, labelLayout: _l, ...e }) => e) };
            const t0 = performance.now(), l = await wholeLayout(vm, new Map(), new Set(), elk, measure);
            ms = performance.now() - t0; strategy = l.strategy; said = l.bar.meetsBar;
            const box = new Map(l.boxes.map((b) => [b.id, b] as const));
            stored.clear();
            for (const e of l.edges) stored.set(e.id, e.points);
            vm = { ...vm, nodes: vm.nodes.map((n) => { const b = box.get(n.id); return b ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }), edges: vm.edges.map((e) => { const p = stored.get(e.id); return p && vm.kind !== "sequence" ? { ...e, points: p.map((q) => ({ ...q })) } : e; }) };
          }
          const lay = await layoutDiagram(vm, elk, measure), t1 = performance.now();
          const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes }), drawMs = performance.now() - t1;
          const bar = barProblems(vm, absoluteBoxes(vm, lay.boxes), svg.routes, svg.labels, { sequence: vm.kind === "sequence" });
          const texts = textBoxes(svg.content, measure), b = svg.bounds;
          const key = (id: string) => svg.routes.get(id)?.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ");
          const edge = new Map(vm.edges.map((e) => [e.id, e] as const));
          // Not the branches of one tree, nor a flow drawn on the line of its succession.
          const apart = (o: { a: string; b: string }) => { const p = edge.get(o.a), q = edge.get(o.b); return key(o.a) !== key(o.b) && !(p?.style === "specialization" && q?.style === "specialization" && p.target === q.target); };
          const over = overlappingStretches(svg.routes).filter(apart), saved = vm.kind === "sequence" ? [] : overlappingStretches(stored).filter(apart);
          const near4 = nearStretches(svg.routes, 4, 24).filter(apart), near8 = nearStretches(svg.routes, 8, 12).filter(apart);
          const near = labelsNearerToOtherLine(svg.labels, svg.routes), on = labelsOnNodes(vm, lay.boxes, texts, measure), clash = textOnText(texts);
          const crossed = [...svg.labels].filter(([id, l]) => [...svg.routes].some(([k, p]) => k !== id && key(k) !== key(id) && labelOnRoute(l, p)));
          const out = (x: number, y: number) => x < b.x - 0.5 || y < b.y - 0.5 || x > b.x + b.w + 0.5 || y > b.y + b.h + 0.5;
          const outside = [...svg.routes.values()].some((p) => p.some((q) => out(q.x, q.y))) || [...svg.labels.values()].some((l) => out(l.x, l.y) || out(l.x + l.w, l.y + l.h));
          const moved = [...stored].filter(([id, p]) => svg.routes.has(id) && JSON.stringify(p.map((q) => [q.x, q.y])) !== JSON.stringify(svg.routes.get(id)!.map((q) => [q.x, q.y]))).map(([id]) => id);
          rows.push({
            dir, mode, name, kind: vm.kind, strategy, meets: bar.meetsBar, ...(said !== undefined && said !== bar.meetsBar ? { said } : {}), problems: bar.problems.map((p) => `${p.code}:${p.count} ${p.items.join("; ")}`),
            overlaps: over.map((o) => `${o.a}/${o.b}:${o.len}`), near4: near4.map((o) => `${o.a}/${o.b}:${o.len}`), near8: near8.map((o) => `${o.a}/${o.b}:${o.len}`), savedOverlaps: saved.map((o) => `${o.a}/${o.b}:${o.len}`), crossings: bar.crossings, labels: svg.labels.size, nearer: near.map((n) => `${n.edge}->${n.other}`), crossed: crossed.map(([id]) => id), onNodes: on.map((o) => `${o.label.text} on ${o.node}`), textOnText: clash.map(([a, c]) => `${a.text} / ${c.text}`),
            outside, w: Math.round(b.w), h: Math.round(b.h), ms: Math.round(ms), notAsStored: moved, routes: Object.fromEntries([...svg.routes.keys()].map((id) => [id, key(id)])),
          });
          add("diagrams", 1); add("meetsBar", Number(bar.meetsBar)); add("overlaps", over.length); add("near4", near4.length); add("near8", near8.length); add("savedOverlaps", saved.length); add("crossings", bar.crossings); add("labels", svg.labels.size); add("nearer", near.length); add("crossed", crossed.length); add("onNodes", on.length); add("textOnText", clash.length); add("outside", Number(outside)); add("notAsStored", moved.length); add("area", b.w * b.h); add("layoutMs", ms); add("drawMs", drawMs);
          if (env["REDRAW_SVG"]) { mkdirSync(env["REDRAW_SVG"], { recursive: true }); writeFileSync(join(env["REDRAW_SVG"], `${name.replaceAll("/", "__")}.${mode}.svg`), wrapStandalone(svg, { palette: LIGHT_PALETTE }).svg); }
        } catch (e) { add("failed", 1); rows.push({ dir, mode, name, error: (e as Error).message }); }
      }
      process.stdout.write(`REDRAW ${dir} ${mode} ${JSON.stringify(Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, Math.round(v)])))}\n`);
      if (env["REDRAW_OUT"]) writeFileSync(env["REDRAW_OUT"], JSON.stringify(rows, null, 1));
    }, 3_000_000);
  }
});
