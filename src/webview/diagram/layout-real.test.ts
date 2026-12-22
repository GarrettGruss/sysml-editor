/**
 * Auto layout of real diagrams (the repo's architecture model) never draws more crossings than the default layout did
 * before the candidate search (issues 760, 773): the numbers are the crossings on deploy/v0.13.0 before the search.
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

const root = join(__dirname, "../../../architecture");
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" || n === "diagrams" ? [] : walk(p)) : [p]; });
const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);

const before: Record<string, number> = {
  "states/DiagramDocumentLifecycle.sysmld": 12,
  "states/LanguageServerLifecycle.sysmld": 28,
  "states/McpBridgeConnection.sysmld": 1,
  "structure/L1_System.sysmld": 9,
  "structure/L2_Core_Services_WorkspaceAndParser.sysmld": 1,
  "structure/L3_ExtensionHost_ExtensionHost.sysmld": 9,
};

describe("auto layout of the architecture diagrams", () => {
  let ix!: Awaited<ReturnType<typeof modelOf>>;
  let ids!: ReturnType<typeof idResolverFromSidecar>;
  beforeAll(async () => {
    ix = await modelOf(Object.fromEntries(walk(root).filter((p) => p.endsWith(".sysml")).map((f) => ["file://" + f, readFileSync(f, "utf8")])));
    ids = idResolverFromSidecar(readFileSync(join(root, ".sysml/ids.json"), "utf8"), ix);
  }, 120_000);
  const elk = new ELK() as unknown as ElkLike;
  for (const [file, max] of Object.entries(before)) {
    it(`${file}: no more crossings than the default layout (${max}), the same on every run`, async () => {
      const r = parseDiagram(readFileSync(join(root, "diagrams", file), "utf8"));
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
});
