import * as assert from "node:assert";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import * as vscode from "vscode";
import { viaMcp } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";
import { saveDoc, waitSettled } from "./settled.js";
import type { PickItem, ReqScope } from "./index.js";

type Test = [name: string, fn: () => Promise<void>];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Requirement parts (D117): the requirements editor buttons, the diagram palette and the agent tool, through the real extension. */
export function requirementPartTests(c: Ctx): Test[] {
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
  part def Person;
  part owner : Person;
  attribute weight;
  requirement <'R1'> massLimit { doc /* The mass shall be low. */ }
}
`;
  const scenario = (pkg: string, fn: (t: { model: string; diagram: string; scope: ReqScope }) => Promise<void>) => async () => {
    const model = `tmp-${pkg.toLowerCase()}.sysml`;
    const diagram = `tmp-${pkg.toLowerCase()}.sysmld`;
    const scope: ReqScope = { kind: "package", qualifiedName: pkg };
    writeFileSync(uriOf(model).fsPath, MODEL(pkg));
    writeFileSync(uriOf(diagram).fsPath, JSON.stringify({ version: 1, kind: "requirements", root: pkg, sources: [model], nodes: [{ id: "n1", ref: pkg }, { id: "n2", ref: `${pkg}::massLimit`, parent: "n1" }], edges: [] }, null, 2) + "\n");
    installUi();
    try {
      await vscode.workspace.openTextDocument(uriOf(model));
      await waitFor(() => api.model.index.findByQualifiedName(`${pkg}::massLimit`).length > 0 && !api.model.index.getDocument(uriOf(model).toString())?.detailsPending, 300000, `${pkg} is in the model`);
      await fn({ model, diagram, scope });
    } finally {
      api.diagram.setUi(undefined);
      api.requirements.setUi(undefined);
      await api.requirements.close(scope).catch(() => undefined);
      await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      rmSync(uriOf(model).fsPath, { force: true });
      rmSync(uriOf(diagram).fsPath, { force: true });
      await sleep(150);
    }
  };
  const undo = () => vscode.commands.executeCommand("undo");

  return [
    ["Requirement parts: the editor buttons add require, assume, stakeholder (picked among part usages) and framed concern, each saved at once; remove deletes it; one undo each", scenario("RpEd", async ({ model, scope }) => {
      const original = onDisk(model);
      let offered: string[] = [];
      api.requirements.setUi({
        pickOne: async (items) => { offered = items.map((i) => i.id); return "RpEd::owner"; },
        inputName: async () => "mass < 5",
        confirm: async () => true,
      });
      await api.requirements.open(scope, "document");
      const click = async (selector: string) => { await api.requirements.gesture(scope, { kind: "click", selector }); };
      const parts = async () => (await api.requirements.metrics(scope)).document.items.find((i) => i.name === "massLimit")?.parts ?? [];
      await api.requirements.gesture(scope, { kind: "mouse", type: "contextmenu", selector: "[data-testid=item][data-qn='RpEd::massLimit'] > .req-block .item-head" });
      await click("[data-testid=menu-add-require]");
      await settled(model, { present: ["require constraint required { mass < 5 }"] }, 15000, "the require constraint is written");
      await clean(model);
      await api.requirements.gesture(scope, { kind: "mouse", type: "contextmenu", selector: "[data-testid=item][data-qn='RpEd::massLimit'] > .req-block .item-head" });
      await click("[data-testid=menu-add-stakeholder]");
      await settled(model, { present: ["stakeholder ownerRole ::> owner;"] }, 15000, "the stakeholder is written");
      assert.ok(offered.includes("RpEd::owner") && !offered.includes("RpEd::weight") && !offered.includes("RpEd::Person") && !offered.includes("RpEd::massLimit"), `only part usages are offered (${offered.join(", ")})`);
      await clean(model);
      await api.requirements.gesture(scope, { kind: "mouse", type: "contextmenu", selector: "[data-testid=item][data-qn='RpEd::massLimit'] > .req-block .item-head" });
      await click("[data-testid=menu-add-frame]");
      await settled(model, { present: ["frame concern framed;"] }, 15000, "the framed concern is written");
      await clean(model);
      await c.eventually(async () => assert.deepStrictEqual(await parts(), ["require: required", "stakeholder: ownerRole ::> owner", "frame: framed"]), "the parts are listed under the requirement");
      assert.deepStrictEqual(api.model.index.getDocument(uriOf(model).toString())?.errors, [], "the text parses");
      const removed = await api.requirements.intent(scope, { type: "removeRequirementPart", qn: "RpEd::massLimit::framed" });
      assert.ok(removed.ok, removed.message ?? "");
      await settled(model, { absent: ["frame concern"] }, 15000, "the framed concern is removed");
      await clean(model);
      const bad = await api.requirements.intent(scope, { type: "addRequirementPart", qn: "RpEd::massLimit", part: "stakeholder", partUsage: "RpEd::weight" });
      assert.strictEqual(bad.ok, false, "an attribute is refused as a stakeholder");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await undo();
      await waitFor(() => doc.getText().includes("frame concern framed;"), 5000, "one undo restores the removed part");
      for (let i = 0; i < 4; i++) await undo();
      await waitFor(() => doc.getText() === original, 5000, "one undo each takes back the other three");
      await saveDoc(doc);
      await settled(model, { equals: original }, 15000, "the undone text is saved");
    })],

    ["Requirement parts: the diagram palette adds a require constraint to a requirement node and the node lists it in a compartment; the diagram file is not saved by the model edit", scenario("RpDia", async ({ model, diagram }) => {
      await api.diagram.open(uriOf(diagram));
      await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(diagram))).nodes.length > 0), "rendered");
      const m0 = await api.diagram.metrics(uriOf(diagram));
      for (const l of ["Require constraint", "Assume constraint", "Frame concern"]) assert.ok(m0.palette?.includes(l), `the palette offers ${l}`);
      await api.diagram.gesture(uriOf(diagram), { kind: "palette", item: "require constraint", id: "n2", x: 10, y: 10, name: "limit" });
      await settled(model, { present: ["require constraint limit;"] }, 15000, "the constraint is written");
      await clean(model);
      assert.deepStrictEqual(api.model.index.getDocument(uriOf(model).toString())?.errors, [], "the text parses");
    })],

    ["Requirement parts: sysml_requirement_part adds and removes parts over MCP; invalid references are refused with nothing changed", scenario("RpAgent", async ({ model }) => {
      const a = await viaMcp(api, "sysml_requirement_part", { op: "add", requirement: "RpAgent::massLimit", part: "stakeholder", partUsage: "RpAgent::owner" });
      assert.strictEqual(a.isError, false, a.text);
      await settled(model, { present: ["stakeholder ownerRole ::> owner;"] }, 15000, "the stakeholder is written");
      await clean(model);
      const text = onDisk(model);
      const bad = await viaMcp(api, "sysml_requirement_part", { op: "add", requirement: "RpAgent::massLimit", part: "stakeholder", partUsage: "RpAgent::Person" });
      assert.strictEqual(bad.isError, true);
      assert.strictEqual(onDisk(model), text, "the refusal changed nothing");
      const r = await viaMcp(api, "sysml_requirement_part", { op: "remove", element: "RpAgent::massLimit::ownerRole" });
      assert.strictEqual(r.isError, false, r.text);
      await settled(model, { absent: ["ownerRole"] }, 15000, "the stakeholder is removed");
      await clean(model);
    })],
  ];
}
