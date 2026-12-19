import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { OpenPhases } from "./open-phases.js";
import { DiagramState, refresh } from "./session.js";

/** D105: the host side of an open (resolve and build the view model) with the model already parsed. The webview's layout and ready are timed by the integration test `open budget`. */
const BUDGET_MS = 500;

async function open(nodes: number): Promise<{ ms: number; shown: number; fields: Record<string, unknown> }> {
  const body = Array.from({ length: nodes }, (_, i) => `  part def P${i} { part sub${i}; attribute a${i}; }`).join("\n");
  const ix = await modelOf({ ["file:///w/m.sysml"]: `package M {\n${body}\n}\n` }); // parsed before the open
  const doc: DiagramDocument = { version: 1, kind: "general", root: "M", sources: ["m.sysml"], nodes: Array.from({ length: nodes }, (_, i) => ({ id: `n${i}`, ref: `M::P${i}` })), edges: [] };
  const state = new DiagramState("");
  state.doc = doc;
  const phases = new OpenPhases();
  phases.mark("model");
  const r = refresh(state, ix, { diagramUri: "file:///w/d.sysmld" });
  phases.mark("resolved");
  phases.mark("posted");
  const fields = phases.fields() as Record<string, number>;
  return { ms: fields.total_ms as number, shown: r!.viewModel.nodes.length, fields };
}

describe("diagram open budget (host side)", () => {
  for (const n of [20, 100]) {
    it(`${n} nodes with a parsed model resolve and build within ${BUDGET_MS} ms (median of 3 after a warm-up)`, async () => {
      await open(n);
      const runs = [await open(n), await open(n), await open(n)].sort((a, b) => a.ms - b.ms);
      expect(runs[1]!.shown).toBe(n);
      expect(runs[1]!.ms, JSON.stringify(runs[1]!.fields)).toBeLessThanOrEqual(BUDGET_MS);
    });
  }
  it("the phase breakdown sums to total_ms", async () => {
    const f = (await open(20)).fields as Record<string, number>;
    expect(f.model_ms! + f.resolve_ms! + f.post_ms! + f.webview_ms!).toBe(f.total_ms);
  });
});
