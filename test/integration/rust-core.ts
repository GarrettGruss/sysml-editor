import * as assert from "node:assert";
import * as path from "node:path";
import * as vscode from "vscode";

/** Runs with `sysml.core: rust` in the user settings (see runTest.ts): the Rust server must publish the diagnostics. */
export async function run(): Promise<void> {
  const ext = vscode.extensions.all.find((e) => e.id.toLowerCase().includes("sysml"));
  assert.ok(ext, "extension found");
  const api = (await ext.activate()) as { rustClient?: { ready(): Promise<void> } };
  assert.ok(api.rustClient, "rust client was started");
  await api.rustClient.ready();
  const folder = vscode.workspace.workspaceFolders![0]!.uri.fsPath;
  const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(folder, "unresolved.sysml")));
  await vscode.window.showTextDocument(doc);
  const deadline = Date.now() + 20000;
  let found: vscode.Diagnostic | undefined;
  while (Date.now() < deadline && !found) {
    found = vscode.languages.getDiagnostics(doc.uri).find((d) => d.source === "sysml" && d.code === "unresolved-name");
    if (!found) await new Promise((r) => setTimeout(r, 200));
  }
  assert.ok(found, `Rust server diagnostic (unresolved-name) not shown: ${JSON.stringify(vscode.languages.getDiagnostics(doc.uri))}`);
  console.log("ok - rust core shows an unresolved-name diagnostic from the server");
}
