import * as assert from "node:assert";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { viaLm } from "./diagram-agent.js";
import type { ModelNode, ReqScope, TestApi } from "./index.js";
import { elementRoots } from "./tree-util.js";

/**
 * The views in the window of `projects.ts` (add-project-servers 8 and 9), before its edits: every view shows and selects the element of the right project.
 */
type Element = { uri: string; qualifiedName?: string };
type Scope = ReqScope & { project?: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function eventually(what: string, f: () => Promise<void> | void, ms = 30000): Promise<void> {
  const end = Date.now() + ms;
  for (;;) {
    try { return await f(); } catch (e) {
      if (Date.now() > end) throw new Error(`timeout waiting for ${what}: ${e instanceof Error ? e.message : String(e)}`);
    }
    await sleep(150);
  }
}

export async function projectsViews(): Promise<void> {
  const ext = vscode.extensions.all.find((e) => e.id.toLowerCase().includes("sysml"));
  assert.ok(ext, "extension found");
  const api = (await ext.activate()) as TestApi & {
    serverIndex: { ready: Promise<void>; projectCount: number; projectOf(uri: string): string | undefined; readerFor(uri: string): { findByQualifiedName(qn: string): readonly Element[] } };
    diagram: { intent(uri: vscode.Uri, intent: unknown): Promise<void> };
  };
  const folder = vscode.workspace.workspaceFolders![0]!.uri;
  const uri = (f: string) => vscode.Uri.joinPath(folder, ...f.split("/"));
  const disk = (f: string) => readFileSync(uri(f).fsPath, "utf8");
  const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
  const refs = (f: string) => (api.diagram.state(uri(f)).doc as { nodes: { id: string; ref?: string }[] }).nodes;
  const idOf = (f: string, ref: string) => { const n = refs(f).find((x) => x.ref === ref); assert.ok(n, `${ref} on ${f}: ${refs(f).map((x) => x.ref).join(", ")}`); return n.id; };
  /** Closes every tab without saving: the edits that follow in this window start from the files. */
  const closeAll = async () => {
    for (let i = 0; i < 30 && vscode.window.tabGroups.all.some((g) => g.tabs.length); i++) await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  };
  const active = () => vscode.Uri.parse(api.diagram.activeUri() ?? "none:/").path;
  const project = (p: string) => api.serverIndex.projectOf(uri(`${p}/x.sysml`).toString())!;
  await api.serverIndex.ready;
  await eventually("four projects", () => assert.strictEqual(api.serverIndex.projectCount, 4));

  // ---- the Model view
  let roots: ModelNode[] = [];
  await eventually("a tree node for each project", async () => {
    roots = await api.provider.getChildren();
    assert.deepStrictEqual(roots.map(label).sort(), ["app", "lib", "other", "solo"]);
  });
  const tops = await elementRoots(api);
  const vehicles = tops.filter((n) => label(n) === "Vehicle");
  assert.deepStrictEqual(vehicles.map((n) => n.uri).sort(), [uri("lib/lib.sysml").toString(), uri("other/lib.sysml").toString()]);
  const top = (p: string) => vehicles.find((n) => n.uri === uri(`${p}/lib.sysml`).toString())!;
  const member = async (p: string, name: string) => { const n = (await api.provider.getChildren(top(p))).find((x) => label(x) === name); assert.ok(n, `${name} in ${p}`); return n; };
  assert.ok((await api.provider.getChildren(top("other"))).some((n) => label(n) === "Rudder"), "the copy lists its own content");
  assert.ok(!(await api.provider.getChildren(top("lib"))).some((n) => label(n) === "Rudder"));
  console.log("ok - project views: one tree node for each project, each with its own package of the same name");

  // ---- text, tree and diagram select in the right project
  await api.provider.reveal(await member("lib", "Wheel"));
  const doc = await vscode.workspace.openTextDocument(uri("other/lib.sysml"));
  const editor = await vscode.window.showTextDocument(doc);
  const at = doc.positionAt(doc.getText().indexOf("Wheel") + 1);
  editor.selection = new vscode.Selection(at, at);
  await vscode.commands.executeCommand("sysml.goToDefinition", await member("other", "Wheel"));
  assert.strictEqual(vscode.window.activeTextEditor?.document.uri.toString(), uri("other/lib.sysml").toString(), "Go to Definition opens the file of the copy");
  for (const f of ["lib/d.sysmld", "other/d.sysmld", "app/d.sysmld"]) await api.diagram.open(uri(f));
  const selectedNode = () => api.view.selection[0];
  for (const [f, owner] of [["other/d.sysmld", "other"], ["lib/d.sysmld", "lib"], ["app/d.sysmld", "lib"]] as const) {
    await api.diagram.open(uri(f));
    await api.diagram.gesture(uri(f), { kind: "select", id: idOf(f, "Vehicle::Wheel") });
    await eventually(`the tree follows ${f}`, () => {
      assert.strictEqual(selectedNode()?.uri, uri(`${owner}/lib.sysml`).toString());
      assert.strictEqual(label(selectedNode()!), "Wheel");
    });
    await api.diagram.gesture(uri(f), { kind: "select", id: idOf(f, f.startsWith("app") ? "App::Car" : "Vehicle::Engine") });
    await eventually("the tree follows the next node", () => assert.notStrictEqual(selectedNode() && label(selectedNode()!), "Wheel"));
  }
  const selectedOn = async (f: string) => (await api.diagram.metrics(uri(f))).selected;
  await sleep(1500); // the tree ignores for a moment what a diagram selected itself
  await api.provider.reveal(await member("lib", "Wheel"));
  await eventually("lib's diagram and its dependent's follow the tree", async () => {
    assert.deepStrictEqual(await selectedOn("lib/d.sysmld"), [idOf("lib/d.sysmld", "Vehicle::Wheel")]);
    assert.deepStrictEqual(await selectedOn("app/d.sysmld"), [idOf("app/d.sysmld", "Vehicle::Wheel")]);
  });
  assert.deepStrictEqual(await selectedOn("other/d.sysmld"), [idOf("other/d.sysmld", "Vehicle::Engine")], "the copy's diagram keeps its selection");
  console.log("ok - project views: tree, text and diagram selection stay in the project, and a dependent follows its dependency");

  // ---- drag from the tree
  const payload = async (n: ModelNode) => {
    const dt = new vscode.DataTransfer();
    api.dnd.handleDrag([n], dt);
    return JSON.parse(await dt.get("application/vnd.sysml-editor.elements")!.asString()) as string[];
  };
  const sail = (await api.provider.getChildren(tops.find((n) => label(n) === "Solo")!)).find((n) => label(n) === "Sail")!;
  const drop = async (f: string, n: ModelNode) => { await api.diagram.open(uri(f)); await api.diagram.gesture(uri(f), { kind: "drop", names: await payload(n), x: 300, y: 300 }); };
  const has = (f: string, ref: string) => refs(f).some((n) => n.ref === ref);
  await drop("lib/d.sysmld", await member("lib", "Axle"));
  await eventually("the element of the same project", () => assert.ok(has("lib/d.sysmld", "Vehicle::Axle")));
  await drop("app/d.sysmld", await member("lib", "Axle"));
  await eventually("the element of a dependency", () => assert.ok(has("app/d.sysmld", "Vehicle::Axle")));
  const notice = async (f: string) => String((await api.diagram.metrics(uri(f)) as { announcement?: string }).announcement ?? "");
  const before = refs("app/d.sysmld").length;
  await drop("app/d.sysmld", sail);
  await eventually("the refusal with what to do", async () => assert.match(await notice("app/d.sysmld"), /Solo::Sail belongs to project solo, which is not a dependency of app\. To use it, run `sysml add solo --path \.\.\/solo`/));
  await drop("app/d.sysmld", await member("other", "Engine"));
  await eventually("the copy is not taken for the dependency", async () => assert.match(await notice("app/d.sysmld"), /Vehicle::Engine belongs to project other/));
  assert.strictEqual(refs("app/d.sysmld").length, before, "nothing was added");
  // Moving in the tree between the projects.
  const fails: string[] = [];
  api.diagram.setUi({ fail: async (r: { reason: string }) => { fails.push(r.reason); } });
  const text = [disk("lib/lib.sysml"), disk("other/lib.sysml")];
  const dt = new vscode.DataTransfer();
  api.dnd.handleDrag([await member("other", "Wheel")], dt);
  await api.dnd.handleDrop(await member("lib", "Engine"), dt);
  assert.match(fails[0] ?? "", /'Wheel' is in project other and 'Engine' in project lib/);
  assert.deepStrictEqual([disk("lib/lib.sysml"), disk("other/lib.sysml")], text, "neither project changed");
  console.log("ok - project views: a drop adds what the diagram's project can name, and says why it refuses the rest");

  // ---- new diagram, Open Inside, Go Up
  api.diagram.setUi({ pick: async (items: { label: string; diagramKind?: string }[]) => items.find((i) => i.diagramKind === "general") ?? items[0], notify: (m: string) => { fails.push(m); } } as never);
  const made = await vscode.commands.executeCommand<vscode.Uri>("sysml.newDiagram", await member("other", "Engine"));
  assert.ok(made.path.startsWith(uri("other").path + "/"), `beside the element's file: ${made.path}`);
  await eventually("the new diagram shows the element", async () => assert.ok((await api.diagram.metrics(made)).nodes.length > 0));
  assert.ok(!(await api.diagram.metrics(made)).nodes.some((n) => (n as { shape?: string }).shape === "unresolved"));
  await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
  const refused = await viaLm("sysml_create_diagram", { root: "Solo::Sail", kind: "general", path: "app/sail.sysmld" }).then((r) => r.text, (e: Error) => e.message);
  assert.match(refused, /belongs to project solo|project-ambiguous|more than one project/, "a diagram of an unrelated element is refused");
  assert.ok(!existsSync(uri("app/sail.sysmld").fsPath));
  await api.diagram.open(uri("app/car.sysmld"));
  const engine = idOf("app/car.sysmld", "App::Car::engine");
  await api.diagram.gesture(uri("app/car.sysmld"), { kind: "select", id: engine });
  await eventually("the engine is selected", async () => assert.deepStrictEqual(await selectedOn("app/car.sysmld"), [engine]));
  await vscode.commands.executeCommand("sysml.diagram.openInside");
  await eventually("the dependency's diagram, not the copy's", () => assert.strictEqual(active(), uri("lib/engine.sysmld").path));
  await eventually("the path from the dependent", () => assert.deepStrictEqual((api.diagram.inside(uri("lib/engine.sysmld")) as { path: { label: string }[] } | undefined)?.path.map((l) => l.label), ["App", "Car", "engine : Engine"]));
  await vscode.commands.executeCommand("sysml.diagram.goUp");
  await eventually("Go Up leads back with the part selected", async () => {
    assert.strictEqual(active(), uri("app/car.sysmld").path);
    assert.deepStrictEqual(await selectedOn("app/car.sysmld"), [engine]);
  });
  api.diagram.setUi(undefined);
  await closeAll();
  console.log("ok - project views: new diagrams are made in the element's project; Open Inside and Go Up cross a dependency");

  // ---- an undo in the text editor, with the diagrams of both copies open
  for (const f of ["lib/d.sysmld", "other/d.sysmld"]) await api.diagram.open(uri(f));
  api.diagram.setUi({ fail: async (r: { reason: string }) => { fails.push(r.reason); } } as never);
  await api.diagram.intent(uri("lib/d.sysmld"), { kind: "rename", id: idOf("lib/d.sysmld", "Vehicle::Engine"), name: "Motor" });
  await eventually("the rename", () => assert.ok(has("lib/d.sysmld", "Vehicle::Motor") && disk("lib/lib.sysml").includes("part def Motor")));
  const libDoc = await vscode.workspace.openTextDocument(uri("lib/lib.sysml"));
  await vscode.window.showTextDocument(libDoc);
  await vscode.commands.executeCommand("undo");
  await eventually("the open diagram follows the undo", () => assert.ok(libDoc.getText().includes("part def Engine") && has("lib/d.sysmld", "Vehicle::Engine")));
  assert.ok(has("other/d.sysmld", "Vehicle::Engine"), "the copy never changed");
  // An undo in the text editor leaves the files it changed unsaved, as VS Code does; the dependent's is one of them.
  const appDoc = await vscode.workspace.openTextDocument(uri("app/app.sysml"));
  await eventually("the undo in the dependent", () => assert.ok(!appDoc.getText().includes("Motor"), appDoc.getText()));
  await libDoc.save();
  await appDoc.save();
  await eventually("both files as before", () => {
    assert.strictEqual(disk("lib/lib.sysml"), text[0]);
    assert.ok(!disk("app/app.sysml").includes("Motor"), disk("app/app.sysml"));
  });
  api.diagram.setUi(undefined);
  await closeAll();
  console.log("ok - project views: an open diagram follows an undo in the text editor, though a copy has the old name");

  // ---- requirements and DoDAF
  for (const [p, id, no] of [["lib", "L-1", "O-1"], ["other", "O-1", "L-1"]] as const) {
    const scope: Scope = { kind: "package", qualifiedName: "Vehicle", project: project(p) };
    await vscode.commands.executeCommand("sysml.openRequirementsEditor", top(p));
    await api.requirements.open(scope, "document");
    await eventually(`the document of ${p}`, async () => assert.deepStrictEqual((await api.requirements.metrics(scope)).document.items.map((i) => i.id), [id]));
    const csv = await api.requirements.exportMatrix(scope, "csv", path.join(folder.fsPath, `${p}.csv`));
    assert.ok(csv.includes(id) && !csv.includes(no), `the matrix of ${p}: ${csv}`);
    assert.ok(vscode.window.tabGroups.all.flatMap((g) => g.tabs).some((t) => t.label === `Requirements: Vehicle (${p})`), "the tab names the project");
    if (p === "other") {
      const libText = disk("lib/lib.sysml");
      const r = await api.requirements.intent(scope, { type: "setCell", qn: "Vehicle::speed", field: "text", value: "It shall be slow.", expected: "It shall be fast." });
      assert.ok(r.ok, r.message ?? "");
      await eventually("the edit in the copy", () => assert.ok(disk("other/lib.sysml").includes("It shall be slow.")));
      assert.strictEqual(disk("lib/lib.sysml"), libText, "the requirement of the same name in lib is unchanged");
    }
    await api.requirements.close(scope);
  }
  for (const p of ["lib", "other"]) {
    const added = await vscode.commands.executeCommand<{ path: string }>("sysml.dodaf.addLibrary", project(p));
    assert.strictEqual(vscode.Uri.file(added.path).path, uri(`${p}/DoDAF.sysml`).path);
    await eventually("the library is in the model", () => assert.ok(api.serverIndex.readerFor(uri(`${p}/x.sysml`).toString()).findByQualifiedName("DoDAF").length > 0));
    const r = JSON.parse((await viaLm("sysml_dodaf_generate", { root: "Vehicle", project: project(p), views: ["AV-1", "StdV-1"] })).text) as { document: string };
    assert.strictEqual(r.document, `${p}/docs/dodaf/Vehicle.md`);
    assert.ok(existsSync(uri(r.document).fsPath));
  }
  assert.ok(!readdirSync(folder.fsPath).includes("docs"), "nothing is written outside the projects");
  console.log("ok - project views: requirements document, matrix and DoDAF document of each project");

  // ---- outline and Markdown preview
  const symbols = async (p: string) => {
    const s = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>("vscode.executeDocumentSymbolProvider", uri(`${p}/lib.sysml`));
    return (s?.[0]?.children ?? []).map((c) => c.name);
  };
  await eventually("the outline of the copy", async () => assert.ok((await symbols("other")).includes("Rudder")));
  assert.ok(!(await symbols("lib")).includes("Rudder"), "the outline of lib is its own");
  writeFileSync(uri("solo/notes.md").fsPath, "# Notes\n\n[Copy](../other/d.sysmld)\n\n[App](../app/car.sysmld)\n");
  const html = String(await vscode.commands.executeCommand("markdown.api.render", await vscode.workspace.openTextDocument(uri("solo/notes.md"))));
  assert.strictEqual(html.match(/data-sysml-vm=/g)?.length, 2, html.slice(0, 500));
  assert.ok(!html.includes("Diagram not shown") && !/unresolvedRef/.test(html), "the diagrams of other projects resolve in their own");
  assert.ok(html.includes("copied piston"), "with the content of the copy");
  await closeAll();
  console.log("ok - project views: the outline is the file's, and a preview draws a diagram of another project with that project's model");
}
