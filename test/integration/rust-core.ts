import * as assert from "node:assert";
import * as path from "node:path";
import * as vscode from "vscode";

interface Rc {
  ready(): Promise<void>;
  pid(): number | undefined;
  state(): string;
  restarts(): number;
}

/** Runs with `sysml.core: rust` in the user settings (see runTest.ts): the Rust server must publish the diagnostics and survive crashes (D127). */
export async function run(): Promise<void> {
  const ext = vscode.extensions.all.find((e) => e.id.toLowerCase().includes("sysml"));
  assert.ok(ext, "extension found");
  const api = (await ext.activate()) as { rustClient?: Rc };
  const rc = api.rustClient;
  assert.ok(rc, "rust client was started");
  // The client starts after an async version check; wait for it.
  const startEnd = Date.now() + 20000;
  while (Date.now() < startEnd && rc.state() !== "running") await new Promise((r) => setTimeout(r, 100));
  await rc.ready();
  const folder = vscode.workspace.workspaceFolders![0]!.uri.fsPath;
  const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(folder, "unresolved.sysml")));
  await vscode.window.showTextDocument(doc);
  const until = async (what: string, f: () => boolean): Promise<void> => {
    const end = Date.now() + 20000;
    while (Date.now() < end && !f()) await new Promise((r) => setTimeout(r, 100));
    assert.ok(f(), `timeout waiting for ${what}; state=${rc.state()}; diagnostics=${JSON.stringify(vscode.languages.getDiagnostics(doc.uri))}`);
  };
  const diag = (): boolean => vscode.languages.getDiagnostics(doc.uri).some((d) => d.source === "sysml" && d.code === "unresolved-name");
  const kill = (): void => void process.kill(rc.pid()!, "SIGKILL");

  await until("diagnostic", diag);
  console.log("ok - rust core shows an unresolved-name diagnostic from the server");

  // One crash: the server restarts, the open buffer is re-sent, diagnostics come back.
  kill();
  await until("restart", () => rc.restarts() === 1 && rc.state() === "running");
  const e = new vscode.WorkspaceEdit();
  e.replace(doc.uri, new vscode.Range(0, 0, doc.lineCount, 0), "package P {\n  part def B :> Missing2;\n}\n");
  await vscode.workspace.applyEdit(e);
  await until("diagnostic after restart", diag);
  console.log("ok - rust core recovers from a crash and re-sends open documents");

  // Crashes two and three restart; the fourth inside 60 s gives up (D127).
  for (let n = 2; n <= 3; n++) {
    kill();
    await until(`restart ${n}`, () => rc.restarts() === n && rc.state() === "running");
  }
  kill();
  await until("fourth crash gives up", () => rc.state() === "failed");
  assert.strictEqual(rc.restarts(), 3);
  console.log("ok - rust core stops restarting on the fourth crash");
}
