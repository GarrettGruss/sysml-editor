/**
 * add-layout-groups 8.4: thirty diagrams of the architecture model of this checkout, taken evenly over all folders, laid out from nothing.
 * The automatic layout meets the bar for all but one of them at least and is never worse than the layout without a strategy.
 * (The benchmark itself, test/benchmark/layout, measures an agent on the model of commit fd6f6777; this test needs no list.)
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
import { arialMeasure } from "./arial-measure.js";
import { isBetter, wholeLayout } from "./auto-layout.js";
import type { ElkLike } from "./layout.js";

const root = join(__dirname, "../../../architecture");
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" || n === "diagrams" ? [] : walk(p)) : [p]; });
const kindOf = (f: string): string => (JSON.parse(readFileSync(f, "utf8")) as { kind: string }).kind;
const all = walk(root).filter((p) => p.endsWith(".sysmld") && kindOf(p) !== "sequence").sort();
const sample = all.filter((_, i) => Math.floor((i * 30) / all.length) !== Math.floor(((i - 1) * 30) / all.length));

describe("real diagrams from nothing", () => {
  let ix!: Awaited<ReturnType<typeof modelOf>>;
  let ids!: ReturnType<typeof idResolverFromSidecar>;
  beforeAll(async () => {
    ix = await modelOf(Object.fromEntries(walk(root).filter((p) => p.endsWith(".sysml")).map((f) => ["file://" + f, readFileSync(f, "utf8")])));
    ids = idResolverFromSidecar(readFileSync(join(root, ".sysml/ids.json"), "utf8"), ix);
  }, 120_000);
  const elk = new ELK() as unknown as ElkLike;
  it("meet the bar (all but one at least) and none is worse than the layout without a strategy", async () => {
    let met = 0, total = 0;
    for (const file of sample) {
      const path = file.slice(root.length + 1), r = parseDiagram(readFileSync(file, "utf8"));
      if (!r.ok) throw new Error(path);
      const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix, undefined, ids);
      const vm = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
      const plain = await wholeLayout({ ...vm, layoutStrategy: "layered" }, new Map(), new Set(), elk, arialMeasure);
      const auto = await wholeLayout(vm, new Map(), new Set(), elk, arialMeasure);
      total++;
      if (auto.bar.meetsBar) met++;
      expect(auto.bar.meetsBar || !plain.bar.meetsBar, `${path} met the bar without a strategy and does not with ${auto.strategy}`).toBe(true);
      // The order of the product (D216): problems, the bar, crossings; a layout with up to 3 more crossings only when it is much smaller.
      expect(isBetter(plain.bar, auto.bar), `${path}: the layout without a strategy is better than ${auto.strategy}`).toBe(false);
    }
    expect(total).toBeGreaterThanOrEqual(25);
    expect(met).toBeGreaterThanOrEqual(total - 1);
  }, 600_000);
});
