/**
 * Measures Auto Layout over every diagram of architecture/ (issue 1037): turns, crossings, overlaps, lines through boxes, setback below
 * SETBACK, labels over boxes, time, and what a reader notices besides: lines into the space of a self loop, labels on their own or another
 * line or against a box, ends at a corner or close together, lines along a container's border or on a node's (issue 1085). Runs only with ROUTE_MEASURE=<output.json>;
 * without it the file is skipped. ROUTE_BEFORE=1 measures the layout without the pass; ROUTE_ONLY=<part of a name> takes some diagrams.
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel, type ViewModel } from "../../diagram/view-model.js";
import { idResolverFromSidecar } from "../../diagram/allocation-lines.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { wholeLayout, type WholeLayout } from "./auto-layout.js";
import { absoluteBoxes, type Box } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { mergeCandidates } from "./svg.js";
import { alongBorder, boxRouteDist, contains, onBorders, routeThroughBox } from "./routing.js";
import { loopSpace } from "./loops.js";
import { hasFixedSnaps } from "./snap.js";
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
    /** The layout drawn again from what is stored, and what a reader sees in it. */
    const seen = async (vm: ViewModel, l: WholeLayout): Promise<Record<string, number>> => {
      const byId = new Map(l.boxes.map((b) => [b.id, b] as const)), pts = new Map(l.edges.map((e) => [e.id, e.points] as const));
      const drawn: ViewModel = { ...vm, nodes: vm.nodes.map(({ geometry: _g, ...n }) => { const b = byId.get(n.id); return b ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }), edges: vm.edges.map(({ points: _p, ...e }) => { const p = pts.get(e.id); return p ? { ...e, points: p } : e; }) };
      const lay = await layoutDiagram(drawn, elk, measure), svg = buildSvg(drawn, lay.boxes, measure, {}, { routes: lay.routes }), abs = absoluteBoxes(drawn, lay.boxes);
      const merged = mergeCandidates(drawn), edges = drawn.edges.filter((e) => svg.routes.has(e.id) && !merged.has(e.id)), route = (id: string) => svg.routes.get(id)!;
      const parents = new Set(drawn.nodes.map((n) => n.parent)), leaves = drawn.nodes.filter((n) => n.shape !== "port" && !parents.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!);
      const free = new Set(drawn.nodes.filter((n) => n.shape !== "port" && n.attachedTo === undefined && !hasFixedSnaps(n.shape)).map((n) => n.id));
      const r = { loopEnter: 0, labelOnOwn: 0, labelOnOther: 0, labelNearerOther: 0, labelAtBox: 0, corner: 0, nearEnds: 0, alongFrame: 0, onBorder: 0 };
      const ends: { node: string; side: string; at: number; tree: string }[] = [];
      for (const e of edges) {
        const p = route(e.id);
        if (e.source !== e.target) for (const s of edges) if (s.source === s.target && routeThroughBox([...p], loopSpace(route(s.id)))) r.loopEnter++;
        for (const n of drawn.nodes) if (parents.has(n.id) && abs.has(n.id) && alongBorder(p, abs.get(n.id)!)) r.alongFrame++;
        if (e.source !== e.target) r.onBorder += onBorders(p, leaves);
        if (e.source !== e.target) for (const [k, id] of [[0, e.source], [p.length - 1, e.target]] as const) {
          const b = abs.get(id);
          if (!b || !free.has(id)) continue;
          const q = p[k]!, side = Math.abs(q.x - b.x) < 1 ? "L" : Math.abs(q.x - b.x - b.w) < 1 ? "R" : Math.abs(q.y - b.y) < 1 ? "U" : "D", upright = side === "L" || side === "R";
          const at = upright ? q.y - b.y : q.x - b.x, len = upright ? b.h : b.w;
          if (len > 32 && Math.min(at, len - at) < 8) r.corner++;
          ends.push({ node: id, side, at, tree: e.style === "specialization" ? "t" + e.target : e.id });
        }
        const lb = svg.labels.get(e.id);
        if (!lb) continue;
        const own = boxRouteDist(lb, p), other = Math.min(Infinity, ...edges.filter((x) => x !== e).map((x) => boxRouteDist(lb, route(x.id))));
        if (own === 0) r.labelOnOwn++;
        if (other === 0) r.labelOnOther++;
        if (own > 0 && other <= own) r.labelNearerOther++;
        const t: Box = { x: lb.x - 1, y: lb.y - 1, w: lb.w + 2, h: lb.h + 2 };
        if (leaves.some((b) => t.x < b.x + b.w && b.x < t.x + t.w && t.y < b.y + b.h && b.y < t.y + t.h && !contains(b, lb))) r.labelAtBox++;
      }
      ends.forEach((x, i) => { for (const y of ends.slice(i + 1)) if (x.node === y.node && x.side === y.side && x.tree !== y.tree && Math.abs(x.at - y.at) < 8) r.nearEnds++; });
      return r;
    };
    const rows: Record<string, number | string>[] = [];
    const only = process.env.ROUTE_ONLY;
    for (const f of walk(root, ".sysmld").sort()) {
      const name = f.slice(root.length + 1);
      if (only && !name.includes(only)) continue;
      const r = parseDiagram(readFileSync(f, "utf8"));
      if (!r.ok) continue;
      const vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      const t0 = performance.now();
      const l = await wholeLayout({ ...vm, nodes: vm.nodes.map(({ geometry: _g, ...n }) => n), edges: vm.edges.map(({ points: _p, ...e }) => e) }, new Map(), new Set(), elk, measure, { fewerTurns: !process.env.ROUTE_BEFORE });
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
      rows.push({ ...await seen(vm, l), name, lines: vm.edges.length, nodes: vm.nodes.length, usecase: vm.nodes.filter((n) => n.shape === "usecase").length, turns: l.edges.reduce((n, e) => n + Math.max(0, e.points.length - 2), 0), crossings: l.bar.crossings, overlap: count("line-overlap"), through: count("line-through-node"), labelOver: count("label-over-node"), nodeOverlap: count("node-overlap"), setback, ms });
    }
    writeFileSync(out!, JSON.stringify(rows, null, 1));
    expect(rows.length).toBeGreaterThan(0);
  }, 3_000_000);
});
