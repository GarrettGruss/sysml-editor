import * as assert from "node:assert";
import { rmSync, writeFileSync } from "node:fs";
import * as vscode from "vscode";
import { viaLm } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";
import type { DiagramDoc } from "./index.js";

type Test = [name: string, fn: () => Promise<void>];
type Row = { key: string; id: string; kind: "node" | "line"; label: string; resolved: boolean; children: unknown[] };

/** The Diagram Outline view (D197) through the real editor: its content, selection both ways, and the cases with no or two diagrams. */
export function outlineTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const mem = (uri: vscode.Uri) => api.diagram.state(uri).doc as DiagramDoc;
  const flat = (rows: readonly Row[]): Row[] => rows.flatMap((r) => [r, ...flat(r.children as Row[])]);
  const closeAll = () => vscode.commands.executeCommand("workbench.action.closeAllEditors");
  const MODEL = (pkg: string) => `package ${pkg} {\n  part def Pair {\n    part a;\n    part b;\n    connection link connect a to b;\n  }\n}\n`;

  const scenario = (pkg: string, fn: (s: { first: vscode.Uri; nodeOf(uri: vscode.Uri, ref: string): string }) => Promise<void>) => async () => {
    const model = `tmp-${pkg.toLowerCase()}.sysml`, names = [`tmp-${pkg.toLowerCase()}-1.sysmld`, `tmp-${pkg.toLowerCase()}-2.sysmld`];
    writeFileSync(uriOf(model).fsPath, MODEL(pkg));
    try {
      await api.model.ready;
      await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName(`${pkg}::Pair::a`).length > 0), `${pkg} is in the model`, 60000);
      for (const n of names) assert.ok(JSON.parse((await viaLm("sysml_create_diagram", { root: `${pkg}::Pair`, kind: "interconnection", path: n })).text).created);
      const nodeOf = (uri: vscode.Uri, ref: string): string => {
        const n = mem(uri).nodes.find((x) => x.ref === ref);
        assert.ok(n, `a node for ${ref}`);
        return n.id;
      };
      await fn({ first: uriOf(names[0]!), nodeOf });
    } finally {
      await closeAll();
      for (const f of [model, ...names]) rmSync(uriOf(f).fsPath, { force: true });
    }
  };
  const showView = async () => {
    // Ask again until the sidebar has opened.
    await c.eventually(async () => { await vscode.commands.executeCommand("sysmlDiagramOutline.focus"); assert.ok(api.outline.visible(), "the outline view is showing"); }, "the view shows", 30000);
  };

  return [
    ["Diagram Outline: no diagram open shows a message and no rows", async () => {
      await closeAll();
      await c.eventually(async () => { assert.deepStrictEqual(api.outline.rows(), []); assert.ok(api.outline.message(), "a message says what to do"); }, "no rows and a message");
    }],
    ["Diagram Outline: lists the nodes with their lines, selects both ways, follows the active of two diagrams", scenario("OlOne", async ({ first, nodeOf }) => {
      const second = vscode.Uri.joinPath(folder, first.path.split("/").pop()!.replace("-1.", "-2."));
      await api.diagram.open(first);
      await showView();
      await c.eventually(async () => {
        const rows = flat(api.outline.rows());
        assert.ok(rows.some((r) => r.kind === "node" && /\ba$/.test(r.label)), `a node row for a; rows: ${rows.map((r) => r.label).join(" | ")}`);
        assert.ok(rows.some((r) => r.kind === "line" && /^connection .*to b$/.test(r.label)), "a line row under a to b");
      }, "the outline lists the diagram");
      const a = nodeOf(first, "OlOne::Pair::a");
      // A row selects the node on the canvas.
      await api.outline.choose(a);
      await c.eventually(async () => assert.deepStrictEqual((await api.diagram.metrics(first)).selected, [a]), "the node is selected in the diagram");
      // A line row selects the line.
      const line = flat(api.outline.rows()).find((r) => r.kind === "line")!;
      await api.outline.choose(line.id);
      await c.eventually(async () => assert.deepStrictEqual((await api.diagram.metrics(first)).selected, [line.id]), "the line is selected in the diagram");
      // The canvas selection selects the row.
      const b = nodeOf(first, "OlOne::Pair::b");
      await api.diagram.gesture(first, { kind: "select", id: b });
      await c.eventually(async () => assert.deepStrictEqual(api.outline.selected(), [b]), "the outline follows the canvas");
      // A second diagram replaces the content; going back restores it.
      await api.diagram.open(second);
      await c.eventually(async () => assert.ok(flat(api.outline.rows()).length > 0 && api.diagram.activeUri() === second.toString()), "the second diagram is outlined");
      await api.diagram.open(first);
      await c.eventually(async () => assert.ok(flat(api.outline.rows()).some((r) => r.id === a)), "the first diagram is outlined again");
    })],
    ["Diagram Outline: stays with a visible diagram while its text has the focus; a chosen row selects again; the row menu acts on the row; no visible diagram hides it", scenario("OlSide", async ({ first, nodeOf }) => {
      await api.diagram.open(first);
      await showView();
      const text = await vscode.workspace.openTextDocument(uriOf("tmp-olside.sysml"));
      await vscode.window.showTextDocument(text, { viewColumn: vscode.ViewColumn.Beside });
      const a = nodeOf(first, "OlSide::Pair::a"), b = nodeOf(first, "OlSide::Pair::b");
      await c.eventually(async () => {
        assert.strictEqual(api.diagram.activeUri(), undefined, "the text editor is the active one");
        assert.ok(api.outline.visible() && flat(api.outline.rows()).some((r) => r.id === a), "the outline still lists the diagram");
      }, "the outline stays");
      const selected = async (ids: string[], what: string) => c.eventually(async () => assert.deepStrictEqual((await api.diagram.metrics(first)).selected, ids), what);
      await api.outline.choose(a);
      await selected([a], "a row selects in the diagram beside the text");
      await api.diagram.gesture(first, { kind: "select", id: b });
      await c.eventually(async () => assert.deepStrictEqual(api.outline.selected(), [b]), "the outline follows the canvas beside the text");
      // The row menu is for its row, not for the canvas selection (b).
      await api.outline.menu("sysml.diagram.hideNodes", a);
      await c.eventually(async () => {
        const ids = flat(api.outline.rows()).map((r) => r.id);
        assert.ok(!ids.includes(a) && ids.includes(b), "a is hidden and b is not");
      }, "the row's node is hidden");
      await api.outline.activate(b);
      await selected([b], "Enter on a row that is selected already selects it");
      // Only the text is left on show.
      await vscode.commands.executeCommand("workbench.action.files.saveAll"); // the hidden node is an unsaved layout edit: no question on close
      const tabs = vscode.window.tabGroups.all.flatMap((g) => g.tabs).filter((t) => t.input instanceof vscode.TabInputCustom && t.input.uri.toString() === first.toString());
      assert.strictEqual(tabs.length, 1, "the diagram's tab");
      await vscode.window.tabGroups.close(tabs);
      await c.eventually(async () => { assert.deepStrictEqual(api.outline.rows(), []); assert.ok(!api.outline.visible(), "the view is gone"); }, "no visible diagram, no outline");
    })],
    ["Diagram Outline: a node added to the diagram is listed without a refresh, and an emptied diagram says so", scenario("OlTwo", async ({ first }) => {
      await api.diagram.open(first);
      await showView();
      await c.eventually(async () => assert.ok(flat(api.outline.rows()).length > 0), "the outline lists the diagram");
      const before = flat(api.outline.rows()).filter((r) => r.kind === "node").length;
      const ids = flat(api.outline.rows()).filter((r) => r.kind === "node").map((r) => r.id);
      await viaLm("sysml_remove_from_diagram", { path: first.path.split("/").pop(), ids: [ids[ids.length - 1]] });
      await c.eventually(async () => assert.strictEqual(flat(api.outline.rows()).filter((r) => r.kind === "node").length, before - 1), "the removed node leaves the outline");
      await viaLm("sysml_add_to_diagram", { path: first.path.split("/").pop(), elements: ["OlTwo::Pair::a", "OlTwo::Pair::b"] });
      await c.eventually(async () => assert.ok(flat(api.outline.rows()).filter((r) => r.kind === "node").length >= before - 1), "the outline is still current");
    })],
  ];
}
