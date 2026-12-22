/**
 * Numbers for the places of labels (#1014): run with `LABEL_BENCH=<project folder or folders> [LABEL_MODE=stored|again|both] npx vitest run test/benchmark/labels-1014.test.ts`.
 * Draws every `.sysmld` below the folder (the model is the `.sysml` files there) and counts what the report of #1014 lists. Not part of `npm test`.
 */
import { appendFileSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, it } from "vitest";
import { parseDiagram } from "../../src/shared/diagram-format.js";
import { resolveDiagram } from "../../src/diagram/resolve.js";
import { buildViewModel } from "../../src/diagram/view-model.js";
import { arialMeasure as measure } from "../../src/webview/diagram/arial-measure.js";
import { drawnCrossings } from "../../src/webview/diagram/crossings.js";
import { layoutDiagram, type ElkLike } from "../../src/webview/diagram/layout.js";
import { buildSvg, LIGHT_PALETTE } from "../../src/webview/diagram/svg.js";
import { modelOf } from "../support/model.js";
import { labelsNearerToOtherLine } from "../support/label-near.js";
import { labelsOnNodes, textBoxes, textOnText } from "../support/text-fit.js";

const dirs = (process.env["LABEL_BENCH"] ?? "").split(",").filter(Boolean);
const modes = process.env["LABEL_MODE"] === "stored" ? ["stored"] : process.env["LABEL_MODE"] === "again" ? ["again"] : ["stored", "again"];
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { if (n === ".sysml" || n === "node_modules") return []; const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const elk = new ELK() as unknown as ElkLike;

describe.skipIf(!dirs.length)("label places (#1014)", () => {
  for (const dir of dirs) for (const mode of modes) {
    it(`${dir} ${mode}`, async () => {
      const files = walk(dir), model: Record<string, string> = {};
      for (const f of files) if (f.endsWith(".sysml")) model["file://" + f] = readFileSync(f, "utf8");
      const ix = await modelOf(model);
      const t = { diagrams: 0, nearer: 0, onNodes: 0, textOnText: 0, crossings: 0, area: 0, ms: 0, outside: 0, fail: 0 };
      const bad: string[] = [];
      for (const f of files.filter((x) => x.endsWith(".sysmld"))) {
        const r = parseDiagram(readFileSync(f, "utf8"));
        if (!r.ok) { t.fail++; continue; }
        try {
          let vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
          if (mode === "again") vm = { ...vm, nodes: vm.nodes.map(({ geometry: _g, ...n }) => n), edges: vm.edges.map(({ points: _p, labelLayout: _l, ...e }) => e) } as typeof vm;
          const t0 = performance.now();
          const lay = await layoutDiagram(vm, elk, measure);
          const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
          t.ms += performance.now() - t0;
          const texts = textBoxes(svg.content, measure), near = labelsNearerToOtherLine(svg.labels, svg.routes);
          t.diagrams++; t.nearer += near.length;
          const on = labelsOnNodes(vm, lay.boxes, texts); t.onNodes += on.length; for (const o of on.slice(0, 2)) bad.push(`ONNODE ${f.split("/").slice(-1)[0]} ${o.label.text} on ${o.node}`); t.textOnText += textOnText(texts).length;
          t.crossings += drawnCrossings(svg.routes, vm.edges.map((e) => e.id)).length; t.area += svg.bounds.w * svg.bounds.h;
          const b = svg.bounds;
          if ([...svg.routes.values()].some((p) => p.some((q) => q.x < b.x - 0.5 || q.y < b.y - 0.5 || q.x > b.x + b.w + 0.5 || q.y > b.y + b.h + 0.5)) || [...svg.labels.values()].some((l) => l.x < b.x - 0.5 || l.y < b.y - 0.5 || l.x + l.w > b.x + b.w + 0.5 || l.y + l.h > b.y + b.h + 0.5)) t.outside++;
          for (const n of near) bad.push(`${f.split("/").slice(-2).join("/")} ${n.edge} -> ${n.other} (own ${n.own.toFixed(0)}, other ${n.near.toFixed(0)})` + (process.env["LABEL_DEBUG"] ? ` label=${JSON.stringify(svg.labels.get(n.edge))} ${vm.edges.find((e) => e.id === n.edge)?.label} own=${JSON.stringify(svg.routes.get(n.edge))} other=${JSON.stringify(svg.routes.get(n.other))}` : ""));
        } catch (e) { t.fail++; bad.push(`FAIL ${f}: ${(e as Error).message}`); }
      }
      const out = process.env["LABEL_OUT"] ?? "/dev/stdout";
      appendFileSync(out, `LABELBENCH ${dir} ${mode} ${JSON.stringify({ ...t, area: Math.round(t.area), msPer: Math.round(t.ms / Math.max(1, t.diagrams)) })}\n`);
      if (process.env["LABEL_LIST"]) appendFileSync(out, bad.join("\n") + "\n");
    }, 3_000_000);
  }
});
