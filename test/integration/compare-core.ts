import * as assert from "node:assert";
import * as path from "node:path";
import * as vscode from "vscode";

interface Pass {
  differences: { area: string; uri: string; detail: string }[];
  stats: { files: number; differences: number };
  lines: string[];
}
interface Cmp {
  run(): Promise<Pass>;
  passes: number;
}
interface Rc {
  ready(): Promise<void>;
  state(): string;
}

/** Runs with `sysml.core: compare` (D131): the TypeScript core is shown, the Rust server is only compared against. */
export async function run(): Promise<void> {
  const ext = vscode.extensions.all.find((e) => e.id.toLowerCase().includes("sysml"));
  assert.ok(ext, "extension found");
  const api = (await ext.activate()) as { rustClient?: Rc; rustTree?: unknown; compare?: Cmp };
  assert.ok(api.compare && api.rustClient, "compare mode started both cores");
  assert.strictEqual(api.rustTree, undefined, "the Model view stays on the TypeScript core");
  const startEnd = Date.now() + 20000;
  while (Date.now() < startEnd && api.rustClient.state() !== "running") await new Promise((r) => setTimeout(r, 100));
  await api.rustClient.ready();
  const folder = vscode.workspace.workspaceFolders![0]!.uri.fsPath;
  const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(folder, "unresolved.sysml")));
  await vscode.window.showTextDocument(doc);

  // The TypeScript diagnostic is shown once: the server's copy is swallowed.
  const unresolved = (): vscode.Diagnostic[] => vscode.languages.getDiagnostics(doc.uri).filter((d) => d.message.startsWith("Unresolved"));
  const end = Date.now() + 20000;
  while (Date.now() < end && unresolved().length === 0) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 1500));
  assert.strictEqual(unresolved().length, 1, JSON.stringify(vscode.languages.getDiagnostics(doc.uri)));
  console.log("ok - compare mode shows the TypeScript diagnostic once");

  // Both cores agree on the workspace: a pass reports zero differences (retry while the TypeScript index settles).
  let pass = await api.compare.run();
  for (let i = 0; i < 20 && (pass.stats.files < 2 || pass.stats.differences > 0); i++) {
    await new Promise((r) => setTimeout(r, 500));
    pass = await api.compare.run();
  }
  assert.ok(pass.stats.files >= 2, "both workspace files compared");
  assert.deepStrictEqual(pass.differences, [], pass.lines.join("\n"));
  assert.ok(pass.lines.at(-1)!.endsWith("0 differences (diagnostics 0, tree 0)"));
  console.log("ok - compare mode finds no differences between the cores");

  // An unsaved edit reaches both cores and they still agree.
  const e = new vscode.WorkspaceEdit();
  e.insert(doc.uri, doc.lineAt(doc.lineCount - 1).range.end, "package Extra { part def Z :> Missing3; }\n");
  assert.ok(await vscode.workspace.applyEdit(e));
  await new Promise((r) => setTimeout(r, 1500));
  pass = await api.compare.run();
  for (let i = 0; i < 20 && pass.stats.differences > 0; i++) {
    await new Promise((r) => setTimeout(r, 500));
    pass = await api.compare.run();
  }
  assert.deepStrictEqual(pass.differences, [], pass.lines.join("\n"));
  assert.ok(api.compare.passes >= 2);
  console.log("ok - compare mode follows an unsaved edit");
}
