#!/usr/bin/env node
/**
 * Grades saved diagrams against readability-bar.md. No VS Code: it draws each saved file in memory with the view model, router and
 * SVG code of the build under test, and counts with the crossing detector pinned to `modelCommit`, so both builds are measured alike.
 *
 *   node test/benchmark/layout/grade.mjs --build TREE --project architecture [--list FILE] [--sysml BIN] [--out FILE] [--dump]
 *
 * TREE is a source checkout of the build under test with `npm ci` done. `--dump` prints the drawn lines per diagram (how `lines` was made).
 * Exit code 0 when every diagram meets the bar, 1 when one does not, 2 on a usage or build error.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const here = import.meta.dirname;
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : process.argv[i + 1]; };
const usage = (m) => { console.error(m); process.exit(2); };
if (!arg("build") || !arg("project")) usage("usage: grade.mjs --build TREE --project DIR [--list FILE] [--sysml BIN] [--out FILE] [--dump]");
const build = path.resolve(arg("build")), project = path.resolve(arg("project"));
const list = JSON.parse(readFileSync(path.resolve(arg("list") ?? path.join(here, "diagrams.json")), "utf8"));
const bin = arg("sysml") ?? ["release", "debug"].map((p) => path.join(build, "target", p, "sysml")).find(existsSync);
if (!bin) usage("no sysml binary: pass --sysml");

// SLACK absorbs the few pixels by which text widths differ between the editor's font and the Arial measure used here.
const MAX_CROSSINGS = 10, MARGIN = 40, SLACK = 5;

const tmp = mkdtempSync(path.join(tmpdir(), "layout-grade-"));
process.on("exit", () => rmSync(tmp, { recursive: true, force: true }));
// The detector imports only types, so it stands alone.
writeFileSync(path.join(tmp, "crossings.ts"), execFileSync("git", ["-C", here, "show", `${list.modelCommit}:src/webview/diagram/crossings.ts`], { encoding: "utf8" }));
const src = (p) => JSON.stringify(path.join(build, "src", p));
writeFileSync(path.join(tmp, "entry.ts"), `
export { parseDiagram } from ${src("shared/diagram-format.ts")};
export { resolveDiagram } from ${src("diagram/resolve.ts")};
export { buildViewModel } from ${src("diagram/view-model.ts")};
export { idResolverFromSidecar } from ${src("diagram/allocation-lines.ts")};
export { ServerIndex } from ${src("client/server-index.ts")};
export { layoutDiagram } from ${src("webview/diagram/layout.ts")};
export { absoluteBoxes } from ${src("webview/diagram/geometry.ts")};
export { arialMeasure } from ${src("webview/diagram/arial-measure.ts")};
export { buildSvg } from ${src("webview/diagram/svg.ts")};
export { drawnCrossings } from "./crossings.ts";
export { default as ELK } from ${JSON.stringify(path.join(build, "node_modules/elkjs/lib/elk.bundled.js"))};
`);
const esbuild = createRequire(path.join(build, "package.json"))("esbuild");
await esbuild.build({ entryPoints: [path.join(tmp, "entry.ts")], outfile: path.join(tmp, "entry.cjs"), bundle: true, platform: "node", format: "cjs", logLevel: "error" });
const b = createRequire(import.meta.url)(path.join(tmp, "entry.cjs"));

const answer = JSON.parse(execFileSync(bin, ["model", "documents", "--library", "--format", "json", "--project", project], { encoding: "utf8", maxBuffer: 1 << 30 })).data;
const index = new b.ServerIndex({ request: async () => answer, onChanged: () => () => {} }, { key: (u) => u, include: (k) => /\.(sysml|kerml)$/.test(k), retries: 1 });
await index.ready;
const ids = b.idResolverFromSidecar(readFileSync(path.join(project, ".sysml/ids.json"), "utf8"), index);
const elk = new b.ELK();

const hit = (p, q, r) => { // the segment p-q enters the inside of box r
  const x0 = r.x + SLACK, x1 = r.x + r.w - SLACK, y0 = r.y + SLACK, y1 = r.y + r.h - SLACK;
  if (x1 <= x0 || y1 <= y0) return false;
  let t0 = 0, t1 = 1;
  for (const [o, d, lo, hi] of [[p.x, q.x - p.x, x0, x1], [p.y, q.y - p.y, y0, y1]]) {
    if (d === 0) { if (o <= lo || o >= hi) return false; continue; }
    const a = (lo - o) / d, c = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  }
  return t0 < t1;
};
const meet = (a, c) => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > SLACK && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > SLACK;

/** The file at `modelCommit`, to tell which diagrams the agent wrote. */
const committed = (p) => { try { return execFileSync("git", ["-C", here, "show", `${list.modelCommit}:${list.modelProject}/${p}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return undefined; } };

async function grade(entry) {
  const fail = [], file = path.join(project, entry.path);
  const row = { path: entry.path, kind: entry.kind, metBar: false, crossings: null, nodes: 0, fail };
  if (!existsSync(file)) { fail.push("missing file"); return row; }
  const text = readFileSync(file, "utf8");
  row.changed = text !== committed(entry.path);
  const r = b.parseDiagram(text);
  if (!r.ok) { fail.push("unreadable file"); return row; }
  const doc = r.doc;
  if (doc.kind !== entry.kind || doc.root !== entry.root) fail.push(`kind or root is ${doc.kind} ${doc.root}`);
  // A node without a qualified name (the start of a state machine) is named by its locator: "start of OWNER".
  const nameOf = (n) => n.ref ?? `${n.locator.kind} of ${n.locator.owner}`;
  const name = new Map(doc.nodes.map((n) => [n.id, nameOf(n)]));
  const drawn = new Set(name.values()), want = new Set(entry.elements);
  const missing = [...want].filter((e) => !drawn.has(e)), extra = [...drawn].filter((e) => !want.has(e) && e !== entry.root);
  if (missing.length) fail.push(`missing elements: ${missing.join(", ")}`);
  if (extra.length) fail.push(`extra elements: ${extra.join(", ")}`);
  // A sequence diagram stores no positions: they are computed from the order of its messages.
  const unplaced = entry.kind === "sequence" ? [] : doc.nodes.filter((n) => ![n.x, n.y, n.w, n.h].every(Number.isFinite));
  if (unplaced.length) fail.push(`${unplaced.length} nodes have no saved position`);

  const vm = b.buildViewModel(doc, b.resolveDiagram(doc, index), index, undefined, ids);
  const lay = await b.layoutDiagram(vm, elk, b.arialMeasure);
  const svg = b.buildSvg(vm, lay.boxes, b.arialMeasure, {}, { routes: lay.routes });
  const abs = b.absoluteBoxes(vm, lay.boxes), node = new Map(vm.nodes.map((n) => [n.id, n]));
  const bad = [...vm.nodes, ...vm.edges].filter((x) => !x.resolved).length;
  if (bad) fail.push(`${bad} unresolved nodes or lines`);
  const lines = vm.edges.filter((e) => svg.routes.has(e.id)).map((e) => `${e.style} ${name.get(e.source) ?? e.source} -> ${name.get(e.target) ?? e.target}`).sort();
  if (process.argv.includes("--dump")) row.lines = lines;
  const left = [...lines], lost = (entry.lines ?? []).filter((l) => { const i = left.indexOf(l); if (i >= 0) left.splice(i, 1); return i < 0; });
  if (lost.length) fail.push(`missing lines: ${lost.join("; ")}`);
  if (left.length && entry.lines) fail.push(`extra lines: ${left.join("; ")}`);

  row.nodes = doc.nodes.length;
  row.crossings = b.drawnCrossings(svg.routes, vm.edges.map((e) => e.id)).length;
  if (row.crossings > MAX_CROSSINGS) fail.push(`${row.crossings} crossings`);

  const around = (id) => { const s = new Set(); for (let n = node.get(id); n && !s.has(n.id); n = node.get(n.parent ?? n.attachedTo)) s.add(n.id); return s; };
  const bodies = vm.nodes.filter((n) => n.attachedTo === undefined && abs.has(n.id));
  const sequence = entry.kind === "sequence";
  const all = [...abs.values()];
  const ext = { x0: Math.min(...all.map((q) => q.x)) - MARGIN, y0: Math.min(...all.map((q) => q.y)) - MARGIN, x1: Math.max(...all.map((q) => q.x + q.w)) + MARGIN, y1: Math.max(...all.map((q) => q.y + q.h)) + MARGIN };
  const inside = (x, y) => x >= ext.x0 && x <= ext.x1 && y >= ext.y0 && y <= ext.y1;
  let through = 0, outside = 0, labelOver = 0, overlaps = 0;
  for (const e of vm.edges) {
    const pts = svg.routes.get(e.id), label = svg.labels.get(e.id);
    if (!pts) continue;
    const own = new Set([...around(e.source), ...around(e.target)]);
    if (!sequence) for (const n of bodies) if (!own.has(n.id) && pts.some((p, i) => i > 0 && hit(pts[i - 1], p, abs.get(n.id)))) through++;
    if (!pts.every((p) => inside(p.x, p.y)) || (label && !(inside(label.x, label.y) && inside(label.x + label.w, label.y + label.h)))) outside++;
    const holds = (o) => label.x >= o.x && label.y >= o.y && label.x + label.w <= o.x + o.w && label.y + label.h <= o.y + o.h;
    const parents = new Set(vm.nodes.map((n) => n.parent));
    if (label && !sequence && bodies.some((n) => meet(label, abs.get(n.id)) && !(parents.has(n.id) && holds(abs.get(n.id))))) labelOver++;
  }
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const p = bodies[i].id, q = bodies[j].id;
    if (!around(p).has(q) && !around(q).has(p) && meet(abs.get(p), abs.get(q))) overlaps++;
  }
  if (through) fail.push(`${through} lines through a node`);
  if (outside) fail.push(`${outside} lines or labels outside the drawing`);
  if (labelOver) fail.push(`${labelOver} labels over a node`);
  if (overlaps) fail.push(`${overlaps} node overlaps`);
  row.metBar = fail.length === 0;
  return row;
}

const rows = [];
for (const d of list.diagrams) rows.push(await grade(d));
const result = { metBar: rows.filter((r) => r.metBar).length, of: rows.length, overCap: rows.filter((r) => r.nodes > 20).length, crossings: rows.reduce((s, r) => s + (r.crossings ?? 0), 0), diagrams: rows };
if (arg("out")) writeFileSync(path.resolve(arg("out")), JSON.stringify(result, null, 2) + "\n");
for (const r of rows) console.log(`${r.metBar ? "ok  " : "FAIL"} ${r.path}  crossings ${r.crossings ?? "-"}  nodes ${r.nodes}${r.fail.length ? "  " + r.fail.join(" | ").slice(0, 600) : ""}`);
console.log(`${result.metBar} of ${result.of} meet the bar; ${result.overCap} over 20 nodes; ${result.crossings} crossings in all`);
process.exit(result.metBar === result.of ? 0 : 1);
