import * as assert from "node:assert";
import { readFileSync, writeFileSync } from "node:fs";
import * as vscode from "vscode";
import { viaLm } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";

type Test = [name: string, fn: () => Promise<void>];

/** Less detail when zoomed out (#883) and focus on the selected element (#884): view state only, through the real editor. */
export function viewOptionTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const run = (name: string) => vscode.commands.executeCommand(`sysml.diagram.${name}`);
  const opts = async (uri: vscode.Uri) => (await api.diagram.metrics(uri)).viewOptions!;
  return [
    ["The toggles, the zoom threshold and the focus change the view only: the diagram file stays byte for byte the same after Save, and the tab is never marked unsaved", async () => {
      const model = "tmp-viewopts.sysml", diagram = uriOf("tmp-viewopts.sysmld");
      writeFileSync(uriOf(model).fsPath, "package ViewOpts {\n  part def Alpha { attribute mass : Real; }\n  part def Beta;\n  part def Gamma;\n  part def Delta;\n  part def Hub { part a : Alpha { doc /* The first part. */ } part b : Beta; part c : Gamma; part d : Delta; connection l1 connect a to b; connection l2 connect c to d; }\n}\n");
      await api.model.ready;
      await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName("ViewOpts::Hub").length > 0), "the model is read", 60000);
      const made = await viaLm("sysml_create_diagram", { root: "ViewOpts::Hub", kind: "interconnection", path: "tmp-viewopts.sysmld" });
      assert.ok(JSON.parse(made.text).created, made.text);
      await api.diagram.open(diagram);
      await c.eventually(async () => assert.ok((await api.diagram.metrics(diagram)).nodes.length >= 4), "the diagram is drawn", 30000);
      // The first Save writes the positions that the layout gave the new diagram; what the options do is measured from there.
      const save = async () => { await vscode.commands.executeCommand("workbench.action.files.save"); await new Promise((r) => setTimeout(r, 500)); };
      await save();
      const before = readFileSync(diagram.fsPath, "utf8");
      assert.strictEqual((await opts(diagram)).zoomDetail, true, "less detail is on by default");
      assert.strictEqual((await opts(diagram)).focus, false, "focus is off by default");

      // The threshold: zoomed out far enough, details go and the names are drawn larger; zoomed back in, they return.
      for (let i = 0; i < 12 && (await api.diagram.metrics(diagram)).zoom > 0.3; i++) await api.diagram.gesture(diagram, { kind: "key", key: "-" });
      await c.eventually(async () => { const o = await opts(diagram); assert.ok(o.lowDetail && o.bigNames > 0 && o.detailHidden > 0, JSON.stringify(o)); }, "zoomed out: compartments are hidden and the names are larger");
      await run("toggleZoomDetail");
      await c.eventually(async () => { const o = await opts(diagram); assert.ok(!o.zoomDetail && !o.lowDetail && o.bigNames === 0 && o.detailHidden === 0, JSON.stringify(o)); }, "with the option off the drawing keeps its detail at any zoom");
      await run("toggleZoomDetail");
      await c.eventually(async () => assert.ok((await opts(diagram)).lowDetail), "on again: less detail");
      for (let i = 0; i < 12 && (await api.diagram.metrics(diagram)).zoom < 0.9; i++) await api.diagram.gesture(diagram, { kind: "key", key: "+" });
      await c.eventually(async () => { const o = await opts(diagram); assert.ok(!o.lowDetail && o.bigNames === 0, JSON.stringify(o)); }, "zoomed in: the full drawing is back");

      // Focus: nothing dimmed with nothing selected; with a node selected its lines and other ends stay.
      await run("toggleFocus");
      await c.eventually(async () => { const o = await opts(diagram); assert.ok(o.focus && o.dimmed === 0, JSON.stringify(o)); }, "focus on, nothing selected: nothing is dimmed");
      const m = await api.diagram.metrics(diagram);
      const node = m.nodes.find((n) => (n.text ?? "").includes("Alpha"))!;
      await api.diagram.gesture(diagram, { kind: "select", id: node.id });
      await c.eventually(async () => { const o = await opts(diagram); assert.ok(o.kept >= 3 && o.dimmed >= 2, JSON.stringify(o)); }, "the selected node, its line and the other end are kept; the rest is dimmed");
      await run("toggleFocus");
      await c.eventually(async () => assert.strictEqual((await opts(diagram)).dimmed, 0), "focus off: nothing is dimmed");

      // Neither option wrote anything or marked the tab; saving leaves the file as it was.
      assert.notStrictEqual(c.tabDirty(diagram), true, "the tab is not marked unsaved");
      assert.strictEqual(readFileSync(diagram.fsPath, "utf8"), before, "nothing was written");
      await save();
      assert.strictEqual(readFileSync(diagram.fsPath, "utf8"), before, "the diagram file is byte for byte the same");
    }],
  ];
}
