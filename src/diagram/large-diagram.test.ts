import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";
import type { DiagramDocument } from "../shared/diagram-format.js";

/** A diagram of 1,000 elements (SR-PERF-02): the host side, resolve and view model, stays well inside the open budget. */
describe("a 1,000-element diagram", () => {
  it("resolves and builds its view model quickly", async () => {
    const N = 1000;
    const index = await modelOf({ ["file:///w/big.sysml"]: `package Big {\n${Array.from({ length: N }, (_, i) => `  part def P${i} { part sub${i}; }`).join("\n")}\n}\n` });
    const doc = { version: 1, kind: "general", root: "Big", sources: ["big.sysml"], nodes: Array.from({ length: N }, (_, i) => ({ id: `n${i}`, ref: `Big::P${i}`, x: (i % 40) * 200, y: Math.floor(i / 40) * 150 })), edges: [] } as unknown as DiagramDocument;
    const t0 = performance.now();
    const res = resolveDiagram(doc, index);
    const vm = buildViewModel(doc, res, index);
    const ms = performance.now() - t0;
    console.log(`1000-node diagram: resolve and view model in ${ms.toFixed(0)} ms`);
    expect(vm.nodes.length).toBeGreaterThanOrEqual(N);
    expect(ms).toBeLessThan(1500);
  });
});
