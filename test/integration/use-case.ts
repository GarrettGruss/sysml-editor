import * as assert from "node:assert";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import * as vscode from "vscode";
import { pickItem, waitSettled, waitSettledText, saveDoc, type SettledWant } from "./settled.js";
import { viaMcp } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";
import type { PickItem } from "./index.js";

type Test = [name: string, fn: () => Promise<void>];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Use case construction (D121): palette items, the include tool and the agent tools, through the real extension. */
export function useCaseTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const onDisk = (name: string) => readFileSync(uriOf(name).fsPath, "utf8");
  const settled = (name: string, want: SettledWant, ms: number, what: string, detail?: () => string) => waitSettled(uriOf(name), want, ms, what, detail);
  const settledText = (name: string, where: (text: string) => boolean, ms: number, what: string, detail?: () => string) => waitSettledText(uriOf(name), where, ms, what, detail);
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
      pick: async (items: PickItem[]) => pickItem(items, script.pick),
      confirm: async () => true,
      pickMany: async (items: PickItem[]) => items,
    });
  };
  const MODEL = (pkg: string) => `package ${pkg} {
  part def Driver;
  part def Car;
  use case def Park;
  use case def Drive;
}
`;
  const scenario = (pkg: string, fn: (t: { model: string; diagram: string }) => Promise<void>) => async () => {
    const model = `tmp-${pkg.toLowerCase()}.sysml`;
    const diagram = `tmp-${pkg.toLowerCase()}.sysmld`;
    writeFileSync(uriOf(model).fsPath, MODEL(pkg));
    writeFileSync(uriOf(diagram).fsPath, JSON.stringify({ version: 1, kind: "general", root: pkg, sources: [model], nodes: [{ id: "n1", ref: pkg }, { id: "n2", ref: `${pkg}::Drive`, parent: "n1" }, { id: "n3", ref: `${pkg}::Park`, parent: "n1" }], edges: [] }, null, 2) + "\n");
    installUi();
    try {
      await vscode.workspace.openTextDocument(uriOf(model));
      await waitFor(() => api.model.index.findByQualifiedName(`${pkg}::Drive`).length > 0 && !api.model.index.getDocument(uriOf(model).toString())?.detailsPending, 300000, `${pkg} is in the model`);
      await fn({ model, diagram });
    } finally {
      api.diagram.setUi(undefined);
      await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      rmSync(uriOf(model).fsPath, { force: true });
      rmSync(uriOf(diagram).fsPath, { force: true });
      await sleep(150);
    }
  };
  const undo = () => vscode.commands.executeCommand("undo");

  return [
    ["Cross-file references survive a reload of the target's file: a use case diagram over two files keeps its actor and include lines after the other file changes (#886)", async () => {
      const a = "tmp-xa.sysml", b = "tmp-xb.sysml", diagram = "tmp-xb.sysmld";
      const model = (more = "", note = "") => `package XA {\n${more}  part def Driver;\n  part def Passenger;\n  part def Car;\n${note}}\n`;
      writeFileSync(uriOf(a).fsPath, model());
      writeFileSync(uriOf(b).fsPath, "package XB {\n  private import XA::*;\n  use case def Park;\n  use case def Drive {\n    subject car : Car;\n    actor driver : Driver;\n    actor passenger : Passenger;\n    include use case park : Park;\n  }\n}\n");
      // The ids name the elements, so the expected edges read as what they are.
      const refs = { Drive: "XB::Drive", Park: "XB::Park", Driver: "XA::Driver", Passenger: "XA::Passenger", Car: "XA::Car" };
      writeFileSync(uriOf(diagram).fsPath, JSON.stringify({ version: 1, kind: "general", root: "XB::Drive", sources: [a, b], nodes: Object.entries(refs).map(([id, ref]) => ({ id, ref })), edges: [] }, null, 2) + "\n");
      try {
        await vscode.workspace.openTextDocument(uriOf(a));
        await vscode.workspace.openTextDocument(uriOf(b));
        await waitFor(() => api.model.index.findByQualifiedName("XB::Drive").length > 0 && api.model.index.findByQualifiedName("XA::Driver").length > 0, 300000, "XA and XB are in the model");
        const read = async () => {
          const d = JSON.parse((await viaMcp(api, "sysml_read_diagram", { path: diagram })).text) as { edges: { relationship?: string; source: string; target: string }[]; unresolved: unknown[] };
          assert.deepStrictEqual(d.unresolved, []);
          return d.edges.map((e) => `${e.relationship} ${e.source} -> ${e.target}`).sort();
        };
        const expected = ["association Drive -> Car", "association Drive -> Driver", "association Drive -> Passenger", "include Drive -> Park"];
        const check = (when: string) => c.eventually(async () => assert.deepStrictEqual(await read(), expected), `the actor and include lines are drawn ${when}`);
        await check("at first");
        // Text only, then an element above the targets (they move), then back.
        for (const [when, text] of [["after a comment in the other file", model("", "  // note\n")], ["after the targets moved", model("  part def Extra;\n")], ["after the file is as it was", model()]] as const) {
          const doc = await vscode.workspace.openTextDocument(uriOf(a));
          const edit = new vscode.WorkspaceEdit();
          edit.replace(uriOf(a), new vscode.Range(0, 0, doc.lineCount, 0), text);
          const revision = api.model.index.revision;
          await vscode.workspace.applyEdit(edit);
          await doc.save();
          // The lines are read after the other file was reloaded, not before it.
          await waitFor(() => api.model.index.revision > revision, 60000, `the model is reloaded ${when}`);
          await check(when);
        }
      } finally {
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        for (const f of [a, b, diagram]) rmSync(uriOf(f).fsPath, { force: true });
        await sleep(150);
      }
    }],

    ["Use cases: the palette adds an actor to a use case node and the Include tool writes include use case, each saved at once with one undo", scenario("UcPal", async ({ model, diagram }) => {
      const original = onDisk(model);
      await api.diagram.open(uriOf(diagram));
      await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(diagram))).nodes.length > 0), "rendered");
      const m0 = await api.diagram.metrics(uriOf(diagram));
      for (const l of ["Use case def", "Use case", "Actor", "Include"]) assert.ok(m0.palette?.includes(l), `the palette offers ${l}`);
      await api.diagram.gesture(uriOf(diagram), { kind: "palette", item: "actor", id: "n2", x: 10, y: 10, name: "driver" });
      await settled(model, { present: ["actor driver;"] }, 15000, "the actor is on disk");
      await clean(model);
      await api.diagram.gesture(uriOf(diagram), { kind: "palette", item: "use case def", id: "n1", x: 300, y: 10, name: "Refuel" });
      await settled(model, { present: ["use case def Refuel;"] }, 15000, "the use case def is on disk");
      await clean(model);
      await api.diagram.gesture(uriOf(diagram), { kind: "connect", source: "n2", target: "n3", relation: "include" });
      await settled(model, { present: ["include use case park : Park;"] }, 15000, "the include is on disk");
      await clean(model);
      assert.deepStrictEqual(api.model.index.getDocument(uriOf(model).toString())?.errors, [], "the text parses");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      for (let i = 0; i < 3; i++) await undo();
      await waitFor(() => doc.getText() === original, 5000, "three undos remove the three edits, one each");
      await saveDoc(doc);
      await settled(model, { equals: original }, 15000, "the undone text is saved");
    })],

    ["Use cases: an actor is refused outside a use case, and sysml_add_case_member and the include relationship build a use case by agent", scenario("UcAgent", async ({ model }) => {
      const a = await viaMcp(api, "sysml_add_case_member", { owner: "UcAgent::Drive", kind: "actor", name: "driver", type: "Driver" });
      assert.strictEqual(a.isError, false, a.text);
      const s = await viaMcp(api, "sysml_add_case_member", { owner: "UcAgent::Drive", kind: "subject", name: "vehicle", type: "Car" });
      assert.strictEqual(s.isError, false, s.text);
      const i = await viaMcp(api, "sysml_create_relationship", { kind: "include", source: "UcAgent::Drive", target: "UcAgent::Park" });
      assert.strictEqual(i.isError, false, i.text);
      await settled(model, { present: ["subject vehicle : Car;", "actor driver : Driver;", "include use case park : Park;"] }, 15000, "all three are written");
      await clean(model);
      const text = onDisk(model);
      const bad = await viaMcp(api, "sysml_add_case_member", { owner: "UcAgent::Car", kind: "actor", name: "x" });
      assert.strictEqual(bad.isError, true);
      const again = await viaMcp(api, "sysml_add_case_member", { owner: "UcAgent::Drive", kind: "subject", name: "second" });
      assert.strictEqual(again.isError, true);
      assert.strictEqual(onDisk(model), text, "the refusals changed nothing");
      const kinds = await viaMcp(api, "sysml_relationship_kinds", { source: "UcAgent::Drive", target: "UcAgent::Park" });
      assert.ok(JSON.parse(kinds.text).valid.includes("include"));
      assert.deepStrictEqual(api.model.index.getDocument(uriOf(model).toString())?.errors, [], "the text parses");
    })],
  ];
}
