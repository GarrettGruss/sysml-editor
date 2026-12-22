/**
 * #586: a generated SV-1 (the run 24 DoDAF views, real files, Arial measure) laid out from nothing meets the bar (add-layout-groups 8.5).
 */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import type { ElkLike } from "./layout.js";

const elk = new ELK() as unknown as ElkLike;
const dir = new URL("../../../test/fixtures/run24/", import.meta.url);

async function laidOut(name: string) {
  const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8")])));
  const r = parseDiagram(readFileSync(new URL(`Model-${name}.sysmld`, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm0 = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const vm = { ...vm0, nodes: vm0.nodes.map(({ geometry: _g, ...n }) => n), edges: vm0.edges.map(({ points: _p, ...e }) => e) };
  return wholeLayout(vm, new Map(), new Set(), elk, measure);
}

describe("generated SV-1 views from nothing (#586)", () => {
  it.each(["SV-1", "SV-1-Structure"])("%s meets the bar and says which strategy it used", async (name) => {
    const w = await laidOut(name);
    console.log(name, w.strategy, JSON.stringify(w.candidates), JSON.stringify(w.bar.problems.map((p) => [p.code, p.count])));
    expect(w.bar.meetsBar, JSON.stringify(w.bar.problems)).toBe(true);
    expect(w.candidates.length).toBeGreaterThan(0);
  }, 60000);
});
