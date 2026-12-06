import * as assert from "node:assert";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import * as vscode from "vscode";
import { viaMcp } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";
import type { DiagramDoc, ModelNode, PickItem, ReqScope } from "./index.js";
import { elementRoots } from "./tree-util.js";
import { waitSettled } from "./settled.js";

type Test = [name: string, fn: () => Promise<void>];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Occurrences and variability (D113, D116): palette tools, tree Add Child, the configurations table and the agent tools, through the real extension. */
export function occurrencesTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const settled = (name: string, want: Parameters<typeof waitSettled>[1], ms: number, what: string) => waitSettled(uriOf(name), want, ms, what);
  const onDisk = (name: string) => readFileSync(uriOf(name).fsPath, "utf8");
  const textDoc = (name: string) => vscode.workspace.textDocuments.find((d) => d.uri.fsPath === uriOf(name).fsPath);
  const waitFor = async (cond: () => boolean | Promise<boolean>, ms: number, what: string) => {
    const end = performance.now() + ms;
    while (!(await cond())) {
      if (performance.now() > end) assert.fail(`timed out waiting for: ${what}`);
      await sleep(25);
    }
  };
  /** Saved and settled: not dirty, and the bytes on disk equal the document text. */
  const clean = (name: string) => c.eventually(async () => {
    const d = textDoc(name);
    assert.ok(d, `${name} is open`);
    assert.strictEqual(d.isDirty, false, `${name} is not dirty`);
    assert.strictEqual(onDisk(name), d.getText(), `${name}: the bytes on disk equal the document text`);
  }, `${name} is saved and equal to its buffer`);
  const script: { input?: string; pick?: string } = {};
  const installUi = () => {
    script.input = undefined;
    script.pick = undefined;
    api.diagram.setUi({
      input: async () => script.input,
      pick: async (items: PickItem[]) => items.find((i) => i.label === script.pick),
      confirm: async () => true,
      pickMany: async (items: PickItem[]) => items,
    });
  };
  const MODEL = (pkg: string) => `package ${pkg} {
  part def Engine;
  part def Vehicle {
    part engine : Engine;
  }
  variation part def Choices :> Engine { variant part four; variant part six; }
  abstract part family : Vehicle { variation part :>> engine : Choices; }
  part def Fleet { variation part gear : Engine { variant part low; variant part high; } }
  part config :> family;
}
`;
  const scenario = (pkg: string, fn: (t: { model: string; diagram: string }) => Promise<void>) => async () => {
    const model = `tmp-${pkg.toLowerCase()}.sysml`;
    const diagram = `tmp-${pkg.toLowerCase()}.sysmld`;
    writeFileSync(uriOf(model).fsPath, MODEL(pkg));
    writeFileSync(uriOf(diagram).fsPath, JSON.stringify({ version: 1, kind: "general", root: pkg, sources: [model], nodes: [{ id: "n1", ref: pkg }, { id: "n2", ref: `${pkg}::Vehicle`, parent: "n1" }, { id: "n3", ref: `${pkg}::config`, parent: "n1" }], edges: [] }, null, 2) + "\n");
    installUi();
    try {
      await vscode.workspace.openTextDocument(uriOf(model));
      await waitFor(() => api.model.index.findByQualifiedName(`${pkg}::config`).length > 0 && !api.model.index.getDocument(uriOf(model).toString())?.detailsPending, 300000, `${pkg} is in the model`);
      await fn({ model, diagram });
    } finally {
      api.diagram.setUi(undefined);
      api.requirements.setUi(undefined);
      await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      rmSync(uriOf(model).fsPath, { force: true });
      rmSync(uriOf(diagram).fsPath, { force: true });
      await sleep(150);
    }
  };
  const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
  const undo = () => vscode.commands.executeCommand("undo");

  return [
    ["Diagram: the Timeslice and Snapshot palette tools add members to a part node, saved at once, drawn dashed with a keyword, one undo each", scenario("OcPal", async ({ model, diagram }) => {
      const original = onDisk(model);
      await api.diagram.open(uriOf(diagram));
      await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(diagram))).nodes.length > 0), "rendered");
      const m0 = await api.diagram.metrics(uriOf(diagram));
      assert.ok(m0.palette?.includes("Timeslice") && m0.palette?.includes("Snapshot"), "the palette offers both");
      script.input = "t1";
      await api.diagram.gesture(uriOf(diagram), { kind: "palette", item: "timeslice", id: "n2", x: 10, y: 10, name: "t1" });
      await settled(model, { present: ["timeslice t1;"] }, 15000, "the timeslice is on disk");
      await clean(model);
      script.input = "s1";
      await api.diagram.gesture(uriOf(diagram), { kind: "palette", item: "snapshot", id: "n2", x: 10, y: 10, name: "s1" });
      await settled(model, { present: ["snapshot s1;"] }, 15000, "the snapshot is on disk");
      await clean(model);
      await c.eventually(async () => {
        const texts = (await api.diagram.metrics(uriOf(diagram))).nodes.map((n) => n.text ?? "");
        assert.ok(texts.some((t) => t.includes("«timeslice»") && t.includes("t1")), `a dashed timeslice node is drawn (${JSON.stringify(texts)})`);
        assert.ok(texts.some((t) => t.includes("«snapshot»") && t.includes("s1")), "a snapshot node is drawn");
      }, "the nodes are drawn with their keyword");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await undo();
      await waitFor(() => !doc.getText().includes("snapshot s1;") && doc.getText().includes("timeslice t1;"), 5000, "one undo removes the snapshot only");
      await undo();
      await waitFor(() => doc.getText() === original, 5000, "a second undo removes the timeslice");
      await vscode.commands.executeCommand("workbench.action.files.save");
      await settled(model, { equals: original }, 15000, "the undone text is saved");
      const disk = JSON.parse(onDisk(diagram)) as DiagramDoc;
      assert.ok(Array.isArray(disk.nodes), "the diagram file is still valid");
    })],

    ["Tree: Add Child offers Timeslice and Snapshot on a part and on a part", scenario("OcTree", async ({ model }) => {
      let root: ModelNode | undefined;
      await waitFor(async () => !!(root = (await elementRoots(api)).find((r) => label(r) === "OcTree")), 10000, "the tree has the package");
      const config = api.provider.getChildren(root).find((n) => label(n).startsWith("config"))!;
      const offered: string[] = [];
      api.diagram.setUi({ pick: async (items: PickItem[]) => { offered.push(...items.map((i) => i.label)); return items.find((i) => i.label === "Timeslice"); }, input: async () => "slice1" });
      await vscode.commands.executeCommand("sysml.tree.addChild", config);
      assert.ok(offered.includes("Timeslice") && offered.includes("Snapshot"), `Add Child lists both (${offered.join(", ")})`);
      await settled(model, { present: ["timeslice slice1;"] }, 15000, "the timeslice is written");
      await clean(model);
    })],

    ["Configurations table: opens from the tree, lists one row per feature path, and choosing a variant is a saved, one-step model edit that never writes the diagram", scenario("OcCfg", async ({ model, diagram }) => {
      let root: ModelNode | undefined;
      await waitFor(async () => !!(root = (await elementRoots(api)).find((r) => label(r) === "OcCfg")), 10000, "the tree has the package");
      const config = api.provider.getChildren(root).find((n) => label(n).startsWith("config"))!;
      const diagramBefore = onDisk(diagram);
      await vscode.commands.executeCommand("sysml.openConfigurationsTable", config);
      const scope: ReqScope = { kind: "configurations", qualifiedName: "OcCfg::config" };
      await waitFor(async () => (await api.requirements.metrics(scope).catch(() => undefined))?.configurations.rows.length ? true : false, 30000, "the table lists rows");
      let m = await api.requirements.metrics(scope);
      assert.strictEqual(m.view, "configurations");
      assert.ok(m.configurations.rows.some((r) => r.path === "engine" && r.variation && r.variants.join() === "four,six" && r.canChoose), JSON.stringify(m.configurations.rows));
      const original = onDisk(model);
      await api.requirements.gesture(scope, { kind: "input", selector: "[data-path=engine] select", value: "six" });
      await settled(model, { present: [":>> engine = engine::six"] }, 15000, "the choice is written");
      await clean(model);
      await c.eventually(async () => assert.strictEqual((await api.requirements.metrics(scope)).configurations.rows.find((r) => r.path === "engine")?.choice, "six"), "the table shows the choice");
      assert.strictEqual(onDisk(diagram), diagramBefore, "the diagram file is not written by a model edit");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await undo();
      await waitFor(() => doc.getText() === original, 5000, "one undo removes the choice");
      await vscode.commands.executeCommand("workbench.action.files.save");
      await settled(model, { equals: original }, 15000, "the undone text is saved");
      assert.deepStrictEqual(api.requirements.errors(), [], "no webview errors");
      // A definition lists its variation points but offers no choice.
      const defScope: ReqScope = { kind: "configurations", qualifiedName: "OcCfg::Fleet" };
      await api.requirements.open(defScope, "configurations");
      const def = await api.requirements.metrics(defScope);
      const gear = def.configurations.rows.find((r) => r.path === "gear");
      assert.ok(gear?.variation && gear.variants.join() === "low,high", "Fleet lists its variation point");
      assert.strictEqual(gear.canChoose, false, "a definition offers no choice");
      await api.requirements.close(scope);
      await api.requirements.close(defScope);
    })],

    ["Agent tools: sysml_create_variation and sysml_set_variant write saved, valid text; a library element and a foreign variant are refused", scenario("OcAgent", async ({ model }) => {
      const a = await viaMcp(api, "sysml_create_variation", { owner: "OcAgent", name: "Colors", definition: true, variants: ["red", "blue"] });
      assert.strictEqual(a.isError, false, a.text);
      await settled(model, { present: ["variation part def Colors {", "variant part blue;"] }, 15000, "the variation is written");
      await clean(model);
      const b = await viaMcp(api, "sysml_set_variant", { usage: "OcAgent::config", point: "engine", variant: "four" });
      assert.strictEqual(b.isError, false, b.text);
      await settled(model, { present: [":>> engine = engine::four"] }, 15000, "the choice is written");
      await clean(model);
      const text = onDisk(model);
      const bad = await viaMcp(api, "sysml_set_variant", { usage: "OcAgent::config", point: "engine", variant: "nine" });
      assert.strictEqual(bad.isError, true);
      assert.match(bad.text, /four, six/);
      const lib = await viaMcp(api, "sysml_create_variation", { owner: "ScalarValues", name: "X", definition: true });
      assert.strictEqual(lib.isError, true, "a library owner is refused");
      assert.strictEqual(onDisk(model), text, "the refusals changed nothing");
      const st = api.model.index.getDocument(uriOf(model).toString());
      assert.deepStrictEqual(st?.errors, [], "the text still parses");
    })],
  ];
}
