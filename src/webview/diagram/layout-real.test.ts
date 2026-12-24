/**
 * Auto layout of real diagrams (the repo's architecture model), the state machines and the fullest system views: at most as many crossings
 * as when the model was drawn for v0.14.0 (issues 760, 773), and the same result on every run. A changed model may need new numbers.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { beforeAll, describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { idResolverFromSidecar } from "../../diagram/allocation-lines.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { absoluteBoxes, type Measure } from "./geometry.js";
import { routedCrossings } from "./layout-score.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { arialMeasure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import { loopSpace } from "./loops.js";
import { onBorders, routeThroughBox } from "./routing.js";

const root = join(__dirname, "../../../architecture");
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" || n === "diagrams" ? [] : walk(p)) : [p]; });
const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);

const most: Record<string, number> = {
  "states/diagram-document-lifecycle.sysmld": 6,
  "states/language-server-lifecycle.sysmld": 5,
  "states/mcp-bridge-connection.sysmld": 0,
  "system/s2-pages-that-draw.sysmld": 3,
  "system/s4-agent-tools-and-the-core.sysmld": 6,
  "system/s5-build-and-release.sysmld": 4,
};

describe("auto layout of the architecture diagrams", () => {
  let ix!: Awaited<ReturnType<typeof modelOf>>;
  let ids!: ReturnType<typeof idResolverFromSidecar>;
  beforeAll(async () => {
    ix = await modelOf(Object.fromEntries(walk(root).filter((p) => p.endsWith(".sysml")).map((f) => ["file://" + f, readFileSync(f, "utf8")])));
    ids = idResolverFromSidecar(readFileSync(join(root, ".sysml/ids.json"), "utf8"), ix);
  }, 120_000);
  const elk = new ELK() as unknown as ElkLike;
  for (const [file, max] of Object.entries(most)) {
    it(`${file}: at most ${max} crossings, the same on every run`, async () => {
      const r = parseDiagram(readFileSync(join(root, file), "utf8"));
      if (!r.ok) throw new Error(file);
      const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      // Auto Layout lays out from scratch: stored positions and line points are dropped.
      const vm: ViewModel = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
      const a = await layoutDiagram(vm, elk, measure);
      expect(routedCrossings(absoluteBoxes(vm, a.boxes), vm.edges, a.routes)).toBeLessThanOrEqual(max);
      const b = await layoutDiagram(vm, elk, measure);
      expect([...b.boxes]).toEqual([...a.boxes]);
    }, 60000);
  }

  it("states/language-server-lifecycle: Auto Layout has few turns, and no line ends in the self loop of `starting` or moves its label (issue 1037)", async () => {
    const r = parseDiagram(readFileSync(join(root, "states/language-server-lifecycle.sysmld"), "utf8"));
    if (!r.ok) throw new Error("unreadable");
    const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
    const vm: ViewModel = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
    const l = await wholeLayout(vm, new Map(), new Set(), elk, arialMeasure);
    // 38 turns and 10 crossings with the layout engine's lines.
    expect(l.bar.turns).toBeLessThanOrEqual(23);
    expect(l.bar.crossings).toBeLessThanOrEqual(6);
    const pts = new Map(l.edges.map((e) => [e.id, e.points]));
    for (const self of vm.edges.filter((e) => e.source === e.target)) for (const e of vm.edges) if (e.source !== e.target) expect(routeThroughBox([...pts.get(e.id)!], loopSpace(pts.get(self.id)!)), e.label).toBe(false);
  }, 60000);

  // ROUTE_MEASURE (route-measure.test.ts) counts over all of them.
  it("no line on the border of a box in the diagrams of issue 1085", async () => {
    for (const file of ["allocation/cli/tooling-commands", "allocation/sysml-physical/operations", "requirements/project-servers/one-model-per-project"]) {
      const r = parseDiagram(readFileSync(join(root, `${file}.sysmld`), "utf8"));
      if (!r.ok) throw new Error(file);
      const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      const vm: ViewModel = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
      const l = await wholeLayout(vm, new Map(), new Set(), elk, arialMeasure);
      const abs = absoluteBoxes(vm, new Map(l.boxes.map((b) => [b.id, b]))), parents = new Set(vm.nodes.map((n) => n.parent));
      const leaves = vm.nodes.filter((n) => n.shape !== "port" && n.attachedTo === undefined && !parents.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!);
      expect(l.edges.length).toBeGreaterThan(0);
      expect(l.edges.filter((e) => onBorders(e.points, leaves) > 0).map((e) => e.id), file).toEqual([]);
      // One new route that adds crossings is given up, not the search for fewer turns as a whole (42 turns then).
      if (file.endsWith("one-model-per-project")) { expect(l.bar.turns).toBeLessThanOrEqual(33); expect(l.bar.crossings).toBeLessThanOrEqual(4); }
    }
  }, 60000);
});
