import * as assert from "node:assert";
import { readFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

interface Api {
  rustClient?: { ready(): Promise<void>; state(): string };
  provider: { getChildren(n?: unknown): Promise<unknown[]> | unknown[]; getTreeItem(n: never): { label?: unknown } };
  agent: { call(name: string, input: object): Promise<{ text: string; isError?: boolean; structured?: Record<string, unknown> }> };
}

/**
 * add-project-servers 11.1, in a real multi-root window of three projects: `lib` and `other` have equal package names, and `app`
 * depends on `lib` (see runTest.ts, runMultiRoot). The tree shows one node per project; an agent call that does not say which
 * project is refused as ambiguous; a diagram is made in its project; a rename follows into the dependent and one undo takes it back.
 */
export async function run(): Promise<void> {
  const ext = vscode.extensions.all.find((e) => e.id.toLowerCase().includes("sysml"));
  assert.ok(ext, "extension found");
  const api = (await ext.activate()) as Api;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const until = async (what: string, f: () => boolean | Promise<boolean>, ms = 30000): Promise<void> => {
    const end = Date.now() + ms;
    while (Date.now() < end && !(await f())) await sleep(150);
    assert.ok(await f(), `timeout waiting for ${what}`);
  };
  const folders = vscode.workspace.workspaceFolders ?? [];
  assert.deepStrictEqual(folders.map((f) => f.name), ["app", "lib", "other"], "a multi-root window of three projects");
  const dir = (n: string) => folders.find((f) => f.name === n)!.uri.fsPath;
  const rc = api.rustClient;
  assert.ok(rc, "the Rust client was started");
  const startEnd = Date.now() + 30000;
  while (Date.now() < startEnd && rc.state() !== "running") await sleep(100);
  await rc.ready();
  const text = (n: string, f: string) => readFileSync(path.join(dir(n), f), "utf8");

  // Tree: one node per project, whatever the package names.
  const labels = async () => (await api.provider.getChildren()).map((n) => String(api.provider.getTreeItem(n as never).label)).sort();
  await until("one tree node per project", async () => JSON.stringify(await labels()) === JSON.stringify(["app", "lib", "other"]));
  console.log("ok - several projects: the Model view has one node per project");

  // An agent call that does not say which project: refused, with the projects.
  const call = (name: string, input: object) => api.agent.call(name, input);
  await until("both projects are loaded", async () => !(await call("sysml_get_element", { qualifiedName: "Core::Engine", project: "other" })).isError);
  const ambiguous = await call("sysml_get_element", { qualifiedName: "Core::Engine" });
  assert.ok(ambiguous.isError && /project-ambiguous/.test(ambiguous.text) && ambiguous.text.includes("lib") && ambiguous.text.includes("other"), `ambiguous: ${ambiguous.text}`);
  const build = await call("sysml_build_diagrams", {});
  assert.ok(build.isError && /project-ambiguous/.test(build.text), `a tool that runs in the extension is refused the same way: ${build.text}`);
  const asked = await call("sysml_get_element", { qualifiedName: "Core::Engine", project: "other" });
  assert.ok(!asked.isError && !/Motor/.test(asked.text), `with project: ${asked.text.slice(0, 200)}`);
  console.log("ok - several projects: a call that names no project is refused as project-ambiguous");

  // A diagram is made in the project of its path.
  const made = await call("sysml_create_diagram", { path: "lib/engine.sysmld", root: "Core::Engine", kind: "general" });
  assert.ok(!made.isError, `create diagram: ${made.text.slice(0, 300)}`);
  assert.ok(readFileSync(path.join(dir("lib"), "engine.sysmld"), "utf8").includes("Core::Engine"), "the diagram file is in the lib folder");
  console.log("ok - several projects: a diagram is made in its own project");

  // A rename in lib follows into the dependent app, not into other; one undo restores both.
  const libDoc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(dir("lib"), "core.sysml")));
  const appDoc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(dir("app"), "main.sysml")));
  await vscode.window.showTextDocument(libDoc);
  const renamed = await call("sysml_rename_element", { qualifiedName: "Core::Engine", newName: "Motor", project: "lib" });
  assert.ok(!renamed.isError, `rename: ${renamed.text.slice(0, 300)}`);
  await until("the rename reached both projects", () => libDoc.getText().includes("part def Motor") && appDoc.getText().includes("Core::Motor"));
  await until("the files are saved", () => !libDoc.isDirty && !appDoc.isDirty && text("app", "main.sysml").includes("Core::Motor"));
  assert.ok(text("other", "core.sysml").includes("part def Engine"), "the project with the same names was not renamed");
  console.log("ok - several projects: a rename follows into the dependent project only");
  await vscode.window.showTextDocument(libDoc);
  await vscode.commands.executeCommand("undo");
  await until("one undo restores both projects", () => libDoc.getText().includes("part def Engine") && appDoc.getText().includes("Core::Engine"));
  console.log("ok - several projects: one undo restores the rename in every project");
}
