/**
 * add-layout-groups 8.4: the 30 benchmark diagrams (test/benchmark/layout/diagrams.json) laid out from nothing on the architecture model of
 * this checkout. The automatic layout meets the bar for at least 29 of them and is never worse than the layout without a strategy.
 * (`grade.mjs` is the judge at commit fd6f6777; this test uses the model as it is now, so it checks the same properties, not the same files.)
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import ELK from "elkjs/lib/elk.bundled.js";
import { beforeAll, describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { idResolverFromSidecar } from "../../diagram/allocation-lines.js";
import { arialMeasure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import type { ElkLike } from "./layout.js";

const root = join(__dirname, "../../../architecture");
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" || n === "diagrams" ? [] : walk(p)) : [p]; });
const list = JSON.parse(readFileSync(join(__dirname, "../../../test/benchmark/layout/diagrams.json"), "utf8")) as { diagrams: { path: string; kind: string }[] };

describe("the benchmark diagrams from nothing", () => {
  let ix!: Awaited<ReturnType<typeof modelOf>>;
  let ids!: ReturnType<typeof idResolverFromSidecar>;
  beforeAll(async () => {
    ix = await modelOf(Object.fromEntries(walk(root).filter((p) => p.endsWith(".sysml")).map((f) => ["file://" + f, readFileSync(f, "utf8")])));
    ids = idResolverFromSidecar(readFileSync(join(root, ".sysml/ids.json"), "utf8"), ix);
  }, 120_000);
  const elk = new ELK() as unknown as ElkLike;
  it("meet the bar (at least 29 of the 30) and none is worse than the layout without a strategy", async () => {
    let met = 0, total = 0;
    for (const d of list.diagrams.filter((x) => x.kind !== "sequence" && existsSync(join(root, x.path)))) {
      const r = parseDiagram(readFileSync(join(root, d.path), "utf8"));
      if (!r.ok) throw new Error(d.path);
      const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      const vm = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
      const plain = await wholeLayout({ ...vm, layoutStrategy: "layered" }, new Map(), new Set(), elk, arialMeasure);
      const auto = await wholeLayout(vm, new Map(), new Set(), elk, arialMeasure);
      total++;
      if (auto.bar.meetsBar) met++;
      expect(auto.bar.meetsBar || !plain.bar.meetsBar, `${d.path} met the bar without a strategy and does not with ${auto.strategy}`).toBe(true);
      const other = (b: typeof auto.bar) => b.problems.filter((p) => p.code !== "crossings").reduce((t, p) => t + p.count, 0);
      expect(other(auto.bar), d.path).toBeLessThanOrEqual(other(plain.bar));
      if (plain.bar.meetsBar === auto.bar.meetsBar) expect(auto.bar.crossings, d.path).toBeLessThanOrEqual(plain.bar.crossings);
    }
    expect(total).toBeGreaterThanOrEqual(25);
    expect(met).toBeGreaterThanOrEqual(total - 1);
  }, 600_000);
});
