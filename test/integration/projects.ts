import * as assert from "node:assert";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import type { ModelNode, TestApi } from "./index.js";
import { elementRoots } from "./tree-util.js";
import { projectsViews } from "./projects-views.js";

/**
 * A window with several projects (add-project-servers): `app` depends on `lib`, and `other` is a copy of `lib`
 * with the same names and element IDs; `solo` stands alone. An edit reaches its own project and the open dependents, never the copy.
 */
interface Element { uri: string; qualifiedName?: string }
interface Reader { findByQualifiedName(qn: string): readonly Element[]; textOf(uri: string): string | undefined }
interface Api {
  agent: { call(name: string, input: object): Promise<{ text: string; isError?: boolean }> };
  serverIndex: Reader & { ready: Promise<void>; projectCount: number; readerFor(uri: string): Reader; settled(): Promise<void> };
  edit: Record<string, (...a: unknown[]) => Promise<{ ok: boolean; reason?: string }>>;
  diagram: {
    open(uri: vscode.Uri): Promise<void>;
    intent(uri: vscode.Uri, intent: unknown): Promise<void>;
    setUi(ui: object | undefined): void;
    state(uri: vscode.Uri): { doc?: { nodes: { id: string; ref?: string }[] } };
    closeAll(): Promise<void>;
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(what: string, f: () => boolean, detail: () => string = () => ""): Promise<void> {
  const end = Date.now() + 30000;
  while (Date.now() < end && !f()) await sleep(100);
  assert.ok(f(), `timeout waiting for ${what} ${detail()}`);
}

export async function run(): Promise<void> {
  const ext = vscode.extensions.all.find((e) => e.id.toLowerCase().includes("sysml"));
  assert.ok(ext, "extension found");
  const api = (await ext.activate()) as Api;
  const folder = vscode.workspace.workspaceFolders![0]!.uri.fsPath;
  const uri = (f: string) => vscode.Uri.file(path.join(folder, f));
  const disk = (f: string) => readFileSync(uri(f).fsPath, "utf8");
  const refs = (f: string) => (JSON.parse(disk(f)) as { nodes: { ref?: string }[] }).nodes.map((n) => n.ref);
  const shown = (f: string) => api.diagram.state(uri(f)).doc?.nodes.map((n) => n.ref) ?? [];
  await api.serverIndex.ready;
  await projectsViews();
  await until("four projects", () => api.serverIndex.projectCount === 4, () => `(${api.serverIndex.projectCount})`);
  const el = (project: string, qn: string): Element => {
    const e = api.serverIndex.readerFor(uri(`${project}/x.sysml`).toString()).findByQualifiedName(qn)[0];
    assert.ok(e, `${qn} is in the model of ${project}`);
    return e;
  };
  assert.strictEqual(api.serverIndex.findByQualifiedName("Vehicle::Engine").length, 2, "one element for lib and one for its copy");
  const start = { lib: disk("lib/lib.sysml"), app: disk("app/app.sysml"), other: disk("other/lib.sysml"), otherRefs: refs("other/d.sysmld") };
  const copyUntouched = (after: string) => {
    assert.strictEqual(disk("other/lib.sysml"), start.other, `the copy's text after ${after}`);
    assert.deepStrictEqual(refs("other/d.sysmld"), start.otherRefs, `the copy's diagram file after ${after}`);
  };
  console.log("ok - projects: each project has its own model");

  // Rename on the diagram of lib, with the diagrams of all three open and unsaved text in the dependent.
  const app = await vscode.workspace.openTextDocument(uri("app/app.sysml"));
  const typing = new vscode.WorkspaceEdit();
  typing.insert(app.uri, new vscode.Position(0, 0), "// not saved yet\n");
  await vscode.workspace.applyEdit(typing);
  for (const p of ["app", "other", "lib"]) await api.diagram.open(uri(`${p}/d.sysmld`));
  await api.diagram.intent(uri("lib/d.sysmld"), { kind: "rename", id: "n0", name: "Motor" });
  await until("the rename in lib and app", () => disk("lib/lib.sysml").includes("part def Motor") && disk("app/app.sysml").includes("spare : Motor"), () => disk("app/app.sysml"));
  assert.ok(app.getText().startsWith("// not saved yet\n"), "the unsaved text of the dependent is kept");
  await until("the open diagrams follow", () => shown("lib/d.sysmld").includes("Vehicle::Motor") && shown("app/d.sysmld").includes("Vehicle::Motor"), () => JSON.stringify([shown("lib/d.sysmld"), shown("app/d.sysmld")]));
  assert.deepStrictEqual(shown("other/d.sysmld"), start.otherRefs, "the open diagram of the copy is unchanged");
  copyUntouched("the rename");
  console.log("ok - projects: a rename on a diagram follows into the dependent, its unsaved text and its open diagram, not into a copy");

  await vscode.commands.executeCommand("undo");
  await until("one undo in both projects", () => disk("lib/lib.sysml") === start.lib && disk("app/app.sysml") === `// not saved yet\n${start.app}`, () => disk("app/app.sysml"));
  await until("the diagrams after the undo", () => shown("lib/d.sysmld").includes("Vehicle::Engine") && shown("app/d.sysmld").includes("Vehicle::Engine"), () => JSON.stringify([shown("lib/d.sysmld"), shown("app/d.sysmld")]));
  await vscode.commands.executeCommand("redo");
  await until("one redo in both projects", () => disk("lib/lib.sysml").includes("part def Motor") && disk("app/app.sysml").includes("spare : Motor"));
  await vscode.commands.executeCommand("undo");
  await until("the undo of the redo", () => disk("lib/lib.sysml") === start.lib && !disk("app/app.sysml").includes("Motor"));
  copyUntouched("undo and redo");
  console.log("ok - projects: one undo and one redo cover both projects");

  // Delete from the diagram of lib: the confirmation names the dependent.
  const asked: string[] = [];
  let answer = false;
  api.diagram.setUi({ confirm: async (_m: string, detail: string) => { asked.push(detail); return answer; }, fail: async (f: { reason: string }) => { asked.push(`refused: ${f.reason}`); } });
  await until("the element on the diagram", () => shown("lib/d.sysmld").includes("Vehicle::Wheel"));
  await api.diagram.intent(uri("lib/d.sysmld"), { kind: "deleteFromModel", ids: ["n1"] });
  await until("the confirmation", () => asked.length === 1);
  assert.match(asked[0]!, /Other projects use it: app \(1 use/);
  assert.ok(!/\bother \(\d/.test(asked[0]!), `the copy (the project "other") is not counted: ${asked[0]}`);
  assert.strictEqual(disk("lib/lib.sysml"), start.lib, "declined: nothing is deleted");
  answer = true;
  await api.diagram.intent(uri("lib/d.sysmld"), { kind: "deleteFromModel", ids: ["n1"] });
  await until("the delete", () => !disk("lib/lib.sysml").includes("part def Wheel"), () => asked.join(" | "));
  await until("the node goes from the diagram of lib", () => !shown("lib/d.sysmld").includes("Vehicle::Wheel"));
  assert.ok(disk("app/app.sysml").includes("Wheel"), "the use in the dependent stays");
  assert.deepStrictEqual(shown("other/d.sysmld"), start.otherRefs, "the node of the copy stays on its open diagram");
  copyUntouched("the delete");
  await vscode.commands.executeCommand("undo");
  await until("the undo of the delete", () => disk("lib/lib.sysml") === start.lib && shown("lib/d.sysmld").includes("Vehicle::Wheel"));
  api.diagram.setUi(undefined);
  await api.diagram.closeAll();
  console.log("ok - projects: the delete confirmation names the dependent, and the delete stays in its project");

  // The same with closed diagrams, on the copy: the element is told from its twin by its project.
  await api.serverIndex.settled();
  const r = await api.edit.rename!({ element: el("other", "Vehicle::Engine") }, "Motor");
  assert.ok(r.ok, r.reason ?? "");
  assert.ok(disk("other/lib.sysml").includes("part def Motor"), "the copy is renamed");
  assert.ok(refs("other/d.sysmld").includes("Vehicle::Motor"), "and its closed diagram");
  assert.strictEqual(disk("lib/lib.sysml"), start.lib, "its twin is not");
  assert.ok(!disk("app/app.sysml").includes("Motor") && refs("app/d.sysmld").includes("Vehicle::Engine") && refs("lib/d.sysmld").includes("Vehicle::Engine"), "nor what uses the twin");
  console.log("ok - projects: an edit of an element whose ID exists in two copies changes the copy it was made in");

  // Agent tools (add-project-servers 10): a call that names no project is refused, in the server and in the extension.
  await api.serverIndex.settled();
  const ambiguous = await api.agent.call("sysml_get_element", { qualifiedName: "Vehicle::Wheel" });
  assert.ok(ambiguous.isError && /project-ambiguous/.test(ambiguous.text) && ambiguous.text.includes("lib") && ambiguous.text.includes("other"), `a server tool: ${ambiguous.text}`);
  const build = await api.agent.call("sysml_build_diagrams", {});
  assert.ok(build.isError && /project-ambiguous/.test(build.text), `a tool that runs in the extension: ${build.text}`);
  const named = await api.agent.call("sysml_get_element", { qualifiedName: "Vehicle::Wheel", project: "lib" });
  assert.ok(!named.isError, `with project: ${named.text.slice(0, 200)}`);
  console.log("ok - projects: an agent call that names no project is refused as project-ambiguous");

  // A diagram tool names its project by the path and finds the root there, though the copy has the same name.
  const made = await api.agent.call("sysml_create_diagram", { path: "lib/wheel.sysmld", root: "Vehicle::Wheel", kind: "general" });
  assert.ok(!made.isError, `create diagram: ${made.text.slice(0, 300)}`);
  assert.ok(disk("lib/wheel.sysmld").includes("Vehicle::Wheel"), "the diagram is in lib");
  console.log("ok - projects: a diagram tool works in the project of its path");

  // Every kind of agent write, on names that lib and the copy share: only the copy changes.
  const call = async (name: string, input: object): Promise<string> => {
    const r = await api.agent.call(name, input);
    assert.ok(!r.isError, `${name} ${JSON.stringify(input)}: ${r.text.slice(0, 300)}`);
    return r.text;
  };
  const refused = async (name: string, input: object): Promise<void> => {
    const r = await api.agent.call(name, input);
    assert.ok(r.isError && r.text.includes("project-ambiguous"), `${name} ${JSON.stringify(input)} is refused: ${r.text.slice(0, 300)}`);
  };
  // An element of a dependency in a diagram: `sources` names it by its project, never by a path of this machine (#996).
  await call("sysml_create_element", { owner: "Vehicle", kind: "part def", name: "Brake", project: "lib" });
  await api.serverIndex.settled();
  await call("sysml_add_to_diagram", { path: "app/d.sysmld", elements: ["Vehicle::Brake"], project: "app" });
  await until("the node on the diagram of app", () => refs("app/d.sysmld").includes("Vehicle::Brake"), () => disk("app/d.sysmld"));
  const sources = (JSON.parse(disk("app/d.sysmld")) as { sources: string[] }).sources;
  assert.ok(sources.includes("lib/lib.sysml"), `the dependency is named by its project: ${sources.join(", ")}`);
  assert.ok(sources.every((x) => x !== "" && !path.isAbsolute(x) && !x.includes(folder)), `no path of this machine: ${sources.join(", ")}`);
  await api.diagram.closeAll();
  console.log("ok - projects: a diagram of app names the file of lib by its project in sources");

  const libText = disk("lib/lib.sysml"), libRefs = refs("lib/d.sysmld");
  const libUntouched = (after: string) => {
    assert.strictEqual(disk("lib/lib.sysml"), libText, `lib after ${after}`);
    assert.deepStrictEqual(refs("lib/d.sysmld"), libRefs, `the diagram of lib after ${after}`);
  };
  const listed = JSON.parse(await call("sysml_list_files", {})) as { projects: { project: { name: string }; result: { files: { path: string }[] } }[] };
  assert.deepStrictEqual(listed.projects.map((p) => p.project.name).sort(), ["app", "lib", "other", "solo"]);
  assert.ok(listed.projects.find((p) => p.project.name === "other")!.result.files.some((f) => f.path === "lib.sysml"), "the list shows paths below the project");
  await refused("sysml_create_element", { owner: "Vehicle", kind: "part def", name: "Rim" });
  await call("sysml_create_element", { owner: "Vehicle", kind: "part def", name: "Rim", project: "other" });
  await until("the new element in the copy", () => disk("other/lib.sysml").includes("part def Rim"));
  libUntouched("creating an element in the copy");
  await api.serverIndex.settled();
  // `d.sysmld`, as the list shows it, is a file of all three projects.
  await refused("sysml_add_to_diagram", { path: "d.sysmld", elements: ["Vehicle::Wheel"] });
  await call("sysml_add_to_diagram", { path: "d.sysmld", elements: ["Vehicle::Rim"], project: "other" });
  const onCopy = () => refs("other/d.sysmld").includes("Vehicle::Rim") || shown("other/d.sysmld").includes("Vehicle::Rim");
  await until("the node on the diagram of the copy", onCopy);
  libUntouched("adding to the diagram of the copy");
  await api.diagram.closeAll();
  const kinds = await api.agent.call("sysml_relationship_kinds", { source: "Vehicle::Wheel", target: "Vehicle::Rim", project: "lib" });
  assert.ok(kinds.isError, `lib has no Rim: ${kinds.text.slice(0, 200)}`);
  assert.match(await call("sysml_relationship_kinds", { source: "Vehicle::Wheel", target: "Vehicle::Rim", project: "other" }), /dependency/);
  await call("sysml_create_relationship", { kind: "dependency", source: "Vehicle::Wheel", target: "Vehicle::Rim", project: "other" });
  await until("the relationship in the copy", () => /dependency .*Wheel.*Rim/.test(disk("other/lib.sysml")), () => disk("other/lib.sysml"));
  libUntouched("a relationship in the copy");
  await refused("sysml_find_replace", { find: "Wheel", replace: "Tyre", apply: true });
  libUntouched("a refused find and replace");
  console.log("ok - projects: agent writes on equal names change the project they name, and are refused without one");

  // The list of diagrams of the copy is built in the copy.
  writeFileSync(uri("other/diagrams.toml").fsPath, '[[diagram]]\npath = "built.sysmld"\nkind = "general"\nroot = "Vehicle::Wheel"\n');
  assert.match(await call("sysml_build_diagrams", { project: "other" }), /other\/built\.sysmld|1 ok/);
  assert.ok(existsSync(uri("other/built.sysmld").fsPath), "the diagram is beside the list");
  assert.ok(!existsSync(uri("built.sysmld").fsPath) && !existsSync(uri("lib/built.sysmld").fsPath), "and nowhere else");
  await api.diagram.closeAll();
  console.log("ok - projects: Build Diagrams works on the list of the project it is given");

  // A move by drag and drop in the tree, onto an element that lib has too.
  await call("sysml_create_element", { owner: "Vehicle", kind: "part", name: "Hub", project: "other" });
  await api.serverIndex.settled();
  const tree = api as unknown as TestApi;
  const label = (n: ModelNode) => String(tree.provider.getTreeItem(n).label);
  let kids: ModelNode[] = [];
  for (const end = Date.now() + 30000; Date.now() < end && !kids.some((n) => label(n) === "Hub"); await sleep(150)) {
    const top = (await elementRoots(tree)).find((n) => n.uri === uri("other/lib.sysml").toString() && label(n) === "Vehicle");
    kids = top ? await tree.provider.getChildren(top) : [];
  }
  const kid = (n: string) => { const k = kids.find((x) => label(x) === n); assert.ok(k, `${n} in the tree of the copy: ${kids.map(label).join(", ")}`); return k; };
  const dt = new vscode.DataTransfer();
  tree.dnd.handleDrag([kid("Hub")], dt);
  await tree.dnd.handleDrop(kid("Wheel"), dt);
  await until("the move in the copy", () => /part def Wheel \{[^}]*part Hub/.test(disk("other/lib.sysml")), () => disk("other/lib.sysml"));
  libUntouched("a move in the copy");
  await api.serverIndex.settled();
  console.log("ok - projects: a drop in the tree moves the element of the project it was dragged in");

  // Find and Replace with a project changes that project only.
  const found = await (api.edit.findReplace as unknown as (o: object, only?: undefined, origin?: undefined, project?: string) => Promise<{ ok: boolean; reason?: string }>)({ find: "Wheel", replace: "Tyre" }, undefined, undefined, path.join(folder, "lib"));
  assert.ok(found.ok, found.reason ?? "");
  assert.ok(disk("lib/lib.sysml").includes("part def Tyre"), "lib is changed");
  assert.ok(!disk("other/lib.sysml").includes("Tyre"), "the copy is not");
  console.log("ok - projects: find and replace with a project changes that project only");
}
