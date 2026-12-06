import * as assert from "node:assert";
import { rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import type { Ctx } from "./diagram-interaction.js";

type Test = [name: string, fn: () => Promise<void>];

/**
 * Open budget (D104-D106, #395): a diagram of up to 100 nodes whose model is already parsed is ready within 500 ms of
 * the open request, and drawn (layout and render in the webview included) within the same budget.
 * The limit is the spec's 500 ms; the median of three runs after a discarded warm-up cuts noise, and the phases are in the
 * assertion message so a CI failure says where the time went. Set SYSML_OPEN_BUDGET_MS to give a slow machine a margin.
 */
const BUDGET_MS = Number(process.env.SYSML_OPEN_BUDGET_MS ?? 500);
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

export function openBudgetTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const file = (n: string) => path.join(folder.fsPath, n);
  const run = async (nodes: number): Promise<void> => {
    const model = `tmp-open-${nodes}.sysml`, diagram = `tmp-open-${nodes}.sysmld`;
    const body = Array.from({ length: nodes }, (_, i) => `  part def P${i} { part sub${i}; attribute a${i}; }`).join("\n");
    writeFileSync(file(model), `package OpenBudget${nodes} {\n${body}\n}\n`);
    writeFileSync(file(diagram), JSON.stringify({ version: 1, kind: "general", root: `OpenBudget${nodes}`, sources: [model], nodes: Array.from({ length: nodes }, (_, i) => ({ id: `n${i}`, ref: `OpenBudget${nodes}::P${i}` })), edges: [] }, null, 2));
    try {
      const uri = vscode.Uri.joinPath(folder, diagram);
      // The model is parsed before the timed opens: wait until the index holds the new package.
      await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName(`OpenBudget${nodes}::P${nodes - 1}`).length > 0), "the model is indexed", 30_000);
      const ready: number[] = [], drawn: number[] = [];
      let last = "";
      for (let i = 0; i < 4; i++) {
        await api.diagram.closeAll();
        await api.diagram.open(uri);
        await c.eventually(async () => assert.ok(api.diagram.openTiming(uri)?.rendered, "drawn"), "the first drawing is reported", 30_000);
        const t = api.diagram.openTiming(uri)!;
        last = JSON.stringify(t);
        if (i > 0) { ready.push(t.ready.total_ms!); drawn.push(t.rendered!.total_ms); } // the first open is a warm-up
      }
      console.log(`open budget ${nodes} nodes: ready=${ready.join(",")} drawn=${drawn.join(",")} last=${last}`);
      assert.ok(median(ready) <= BUDGET_MS, `${nodes} nodes: ready median ${median(ready)} ms > ${BUDGET_MS} ms (${last})`);
      assert.ok(median(drawn) <= BUDGET_MS, `${nodes} nodes: drawn median ${median(drawn)} ms > ${BUDGET_MS} ms (${last})`);
    } finally {
      await api.diagram.closeAll();
      rmSync(file(model), { force: true });
      rmSync(file(diagram), { force: true });
    }
  };
  return [
    // A diagnostic for a real workspace (SYSML_TEST_WORKSPACE) and one diagram in it (SYSML_OPEN_DIAGRAM, relative): prints the phases, asserts nothing.
    ...(process.env.SYSML_OPEN_DIAGRAM ? [["open budget: diagnostic open of SYSML_OPEN_DIAGRAM", async () => {
      const uri = vscode.Uri.joinPath(folder, process.env.SYSML_OPEN_DIAGRAM!);
      for (let i = 0; i < 3; i++) {
        await api.diagram.closeAll();
        await api.diagram.open(uri);
        await c.eventually(async () => assert.ok(api.diagram.openTiming(uri)?.rendered), "drawn", 60_000);
        console.log(`open diagnostic run ${i}: ${JSON.stringify(api.diagram.openTiming(uri))}`);
      }
    }] as Test] : []),
    ["a 1,000-node diagram opens, culls the nodes outside the view when zoomed in, and draws them again when zoomed out", async () => {
      const N = 1000, model = "tmp-big.sysml", diagram = "tmp-big.sysmld";
      writeFileSync(file(model), `package BigDiagram {\n${Array.from({ length: N }, (_, i) => `  part def P${i};`).join("\n")}\n}\n`);
      writeFileSync(file(diagram), JSON.stringify({ version: 1, kind: "general", root: "BigDiagram", sources: [model], nodes: Array.from({ length: N }, (_, i) => ({ id: `n${i}`, ref: `BigDiagram::P${i}`, x: (i % 40) * 220, y: Math.floor(i / 40) * 120 })), edges: [] }));
      const uri = vscode.Uri.joinPath(folder, diagram);
      try {
        await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName(`BigDiagram::P${N - 1}`).length > 0), "the model is indexed", 60_000);
        await api.diagram.open(uri);
        await c.eventually(async () => assert.ok(api.diagram.openTiming(uri)?.rendered), "drawn", 60_000);
        const t = api.diagram.openTiming(uri)!;
        console.log(`open 1000 nodes: ${JSON.stringify(t)}`);
        assert.ok(t.rendered!.total_ms < 10_000, `1,000 nodes drawn in ${t.rendered!.total_ms} ms`);
        for (let i = 0; i < 12; i++) await api.diagram.gesture(uri, { kind: "wheel", deltaY: -400, ctrl: true });
        await c.eventually(async () => {
          const m = await api.diagram.metrics(uri);
          assert.ok(m.culled > 900, `culled ${m.culled} at zoom ${m.zoom}`);
        }, "nodes outside the view are not drawn", 30_000);
        for (let i = 0; i < 40; i++) await api.diagram.gesture(uri, { kind: "wheel", deltaY: 400, ctrl: true });
        await c.eventually(async () => assert.ok((await api.diagram.metrics(uri)).culled < 100, "zoomed out, they are drawn again"), "drawn again", 30_000);
      } finally {
        await api.diagram.closeAll();
        rmSync(file(model), { force: true });
        rmSync(file(diagram), { force: true });
      }
    }],
    ["open budget: 20 nodes, no stored positions", () => run(20)],
    ["open budget: 100 nodes, no stored positions", () => run(100)],
  ];
}
