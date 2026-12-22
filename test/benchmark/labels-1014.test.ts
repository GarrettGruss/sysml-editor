/**
 * Numbers for the places of labels (#1014): run with `LABEL_BENCH=<project folder or folders> [LABEL_MODE=stored|again] npx vitest run test/benchmark/labels-1014.test.ts`.
 * Draws every `.sysmld` below the folder (the model is the `.sysml` files there) and counts what the report of #1014 lists. Not part of `npm test`.
 * `LABEL_OUT` is the file for the numbers, `LABEL_LIST=1` names the places, `LABEL_ONLY=<text,text>` takes only the files whose path has one of
 * these texts, `LABEL_SVG=<folder>` writes the pictures.
 */
import { appendFileSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, it } from "vitest";
import { parseDiagram } from "../../src/shared/diagram-format.js";
import { resolveDiagram } from "../../src/diagram/resolve.js";
import { buildViewModel } from "../../src/diagram/view-model.js";
import { arialMeasure as measure } from "../../src/webview/diagram/arial-measure.js";
import { drawnCrossings } from "../../src/webview/diagram/crossings.js";
import { layoutDiagram, type ElkLike } from "../../src/webview/diagram/layout.js";
import { labelOnRoute } from "../../src/webview/diagram/routing.js";
import { buildSvg, LIGHT_PALETTE, wrapStandalone } from "../../src/webview/diagram/svg.js";
import { modelOf } from "../support/model.js";
import { labelsNearerToOtherLine } from "../support/label-near.js";
import { labelsOnNodes, textBoxes, textOnText } from "../support/text-fit.js";

const env = process.env, dirs = (env["LABEL_BENCH"] ?? "").split(",").filter(Boolean);
const modes = env["LABEL_MODE"] ? [env["LABEL_MODE"]] : ["stored", "again"], only = (env["LABEL_ONLY"] ?? "").split(",").filter(Boolean);
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { if (n === ".sysml" || n === "node_modules") return []; const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const elk = new ELK() as unknown as ElkLike;

describe.skipIf(!dirs.length)("label places (#1014)", () => {
  for (const dir of dirs) for (const mode of modes) {
    it(`${dir} ${mode}`, async () => {
      const files = walk(dir).sort(), model: Record<string, string> = {};
      for (const f of files) if (f.endsWith(".sysml")) model["file://" + f] = readFileSync(f, "utf8");
      const ix = await modelOf(model);
      const t = { diagrams: 0, labels: 0, nearer: 0, crossed: 0, onNodes: 0, textOnText: 0, crossings: 0, area: 0, layoutMs: 0, drawMs: 0, outside: 0, fail: 0 };
      const said: string[] = [];
      for (const f of files.filter((x) => x.endsWith(".sysmld") && (!only.length || only.some((o) => x.includes(o))))) {
        const name = relative(dir, f).replace(/\.sysmld$/, ""), r = parseDiagram(readFileSync(f, "utf8"));
        if (!r.ok) { t.fail++; continue; }
        try {
          let vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
          if (mode === "again") vm = { ...vm, nodes: vm.nodes.map(({ geometry: _g, ...n }) => n), edges: vm.edges.map(({ points: _p, labelLayout: _l, ...e }) => e) } as typeof vm;
          const t0 = performance.now(), lay = await layoutDiagram(vm, elk, measure), t1 = performance.now();
          const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
          t.layoutMs += t1 - t0; t.drawMs += performance.now() - t1;
          const texts = textBoxes(svg.content, measure), b = svg.bounds, near = labelsNearerToOtherLine(svg.labels, svg.routes), on = labelsOnNodes(vm, lay.boxes, texts, measure), over = textOnText(texts);
          const mine = (id: string) => svg.routes.get(id)?.map((p) => `${Math.round(p.x)},${Math.round(p.y)}`).join(" ");
          const crossed = [...svg.labels].filter(([id, l]) => [...svg.routes].some(([k, p]) => k !== id && mine(k) !== mine(id) && labelOnRoute(l, p)));
          const crossings = drawnCrossings(svg.routes, vm.edges.map((e) => e.id)).length, area = svg.bounds.w * svg.bounds.h;
          const out = (x: number, y: number) => x < b.x - 0.5 || y < b.y - 0.5 || x > b.x + b.w + 0.5 || y > b.y + b.h + 0.5;
          const outside = [...svg.routes.values()].some((p) => p.some((q) => out(q.x, q.y))) || [...svg.labels.values()].some((l) => out(l.x, l.y) || out(l.x + l.w, l.y + l.h));
          t.diagrams++; t.labels += svg.labels.size; t.nearer += near.length; t.crossed += crossed.length; t.onNodes += on.length; t.textOnText += over.length; t.crossings += crossings; t.area += area; if (outside) t.outside++;
          const label = (id: string) => `${id} "${vm.edges.find((e) => e.id === id)?.label}"${svg.laidOut.has(id) ? " (user)" : ""}`;
          said.push(`AREA ${name} ${Math.round(area)} ${crossings}`, ...near.map((n) => `NEAR ${name} ${label(n.edge)} -> ${n.other} own ${n.own.toFixed(0)} other ${n.near.toFixed(0)} ${JSON.stringify(svg.labels.get(n.edge))} ${mine(n.edge)}`),
            ...crossed.map(([id]) => `CROSSED ${name} ${label(id)}`), ...on.map((o) => `ONNODE ${name} ${o.label.text} on ${o.node}`), ...over.map(([a, c]) => `TEXT ${name} ${a.text} / ${c.text}`), ...(outside ? [`OUTSIDE ${name}`] : []));
          if (env["LABEL_SVG"]) { mkdirSync(env["LABEL_SVG"], { recursive: true }); writeFileSync(join(env["LABEL_SVG"], `${name.replaceAll("/", "__")}.${mode}.svg`), wrapStandalone(svg, { palette: LIGHT_PALETTE }).svg); }
        } catch (e) { t.fail++; said.push(`FAIL ${name}: ${(e as Error).message}`); }
      }
      const n = Math.max(1, t.diagrams), text = `LABELBENCH ${dir} ${mode} ${JSON.stringify({ ...t, area: Math.round(t.area), layoutMs: +(t.layoutMs / n).toFixed(1), drawMs: +(t.drawMs / n).toFixed(1) })}\n${env["LABEL_LIST"] ? said.join("\n") + "\n" : ""}`;
      if (env["LABEL_OUT"]) appendFileSync(env["LABEL_OUT"], text); else process.stdout.write(text);
    }, 3_000_000);
  }
});
