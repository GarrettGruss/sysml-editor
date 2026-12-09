import * as assert from "node:assert";
import { spawn } from "node:child_process";
import { readFileSync, readlinkSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

interface Rc {
  ready(): Promise<void>;
  pid(): number | undefined;
  state(): string;
  restarts(): number;
}

interface DiagramApi {
  open(uri: vscode.Uri): Promise<void>;
  edit(uri: vscode.Uri, moves: { id: string; x: number; y: number }[]): void;
  state(uri: vscode.Uri): { dirty: boolean; doc?: { nodes: { id: string; ref?: string; x?: number; y?: number }[] } };
}

interface Tree {
  refreshes: number;
  rootLabels(): Promise<string[]>;
  getChildren(node?: { id: string }): Promise<{ id: string; label: string }[]>;
}

/** Runs with `sysml.core: rust` in the user settings (see runTest.ts): the Rust server must publish the diagnostics and survive crashes (D127). */
export async function run(): Promise<void> {
  const ext = vscode.extensions.all.find((e) => e.id.toLowerCase().includes("sysml"));
  assert.ok(ext, "extension found");
  const api = (await ext.activate()) as { rustClient?: Rc; rustTree?: Tree; diagram: DiagramApi };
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

  // The Model view lists the root packages from model/tree and follows edits (model/changed).
  const tree = api.rustTree;
  assert.ok(tree, "the Model view is served by the Rust server");
  const roots = async (): Promise<string[]> => (await tree.rootLabels()).sort();
  const untilRoots = async (what: string, want: string[]): Promise<void> => {
    const end = Date.now() + 20000;
    while (Date.now() < end && JSON.stringify(await roots()) !== JSON.stringify(want)) await new Promise((r) => setTimeout(r, 100));
    assert.deepStrictEqual(await roots(), want, what);
  };
  await untilRoots("root packages", ["P", "Vehicle"]);
  const top = await tree.getChildren();
  const vehicle = top.find((n) => n.label === "Vehicle")!;
  assert.deepStrictEqual((await tree.getChildren(vehicle)).map((n) => n.label), ["Car", "Wheel"]);
  const before = tree.refreshes;
  // An unsaved buffer edit (no file write) reaches the server: the Model view and the diagnostics follow.
  const vdoc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(folder, "vehicle.sysml")));
  const add = new vscode.WorkspaceEdit();
  add.insert(vdoc.uri, vdoc.lineAt(vdoc.lineCount - 1).range.end, "package Extra { part def Z :> Missing3; }\n");
  assert.ok(await vscode.workspace.applyEdit(add), "edit applied");
  assert.ok(vdoc.isDirty, "the buffer is unsaved");
  await untilRoots("root packages after an edit", ["Extra", "P", "Vehicle"]);
  assert.ok(tree.refreshes > before, "the view refreshed on model/changed");
  await until("diagnostic of the unsaved buffer", () => vscode.languages.getDiagnostics(vdoc.uri).some((d) => d.code === "unresolved-name"));
  assert.ok(vdoc.isDirty, "still unsaved");
  console.log("ok - rust core Model view shows the root packages and updates after an edit");

  // `sysml mcp` as a separate process reaches this window's server over its socket (D128): the rename is planned on the
  // server, applied by this editor through the reverse request `sysml/applyPlan`, and saved.
  // An open diagram with an unsaved layout change: the rename must keep the layout and follow the reference.
  const dUri = vscode.Uri.file(path.join(folder, "vehicle.sysmld"));
  await api.diagram.open(dUri);
  await until("the diagram is loaded", () => !!api.diagram.state(dUri).doc);
  api.diagram.edit(dUri, [{ id: "n2", x: 333, y: 277 }]);
  await until("the diagram layout is unsaved", () => api.diagram.state(dUri).dirty);
  const exe = process.platform === "linux" ? readlinkSync(`/proc/${rc.pid()!}/exe`) : path.join(ext.extensionPath, "target", "release", "sysml");
  const mcp = spawn(exe, ["mcp", "--workspace", folder], { stdio: ["pipe", "pipe", "inherit"] });
  const lines: string[] = [];
  let buf = "";
  mcp.stdout.on("data", (b: Buffer) => {
    buf += b.toString();
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      lines.push(buf.slice(0, i));
      buf = buf.slice(i + 1);
    }
  });
  const call = async (id: number, method: string, params: object): Promise<{ result?: { content?: { text: string }[]; isError?: boolean } }> => {
    mcp.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    const end = Date.now() + 30000;
    while (Date.now() < end) {
      const hit = lines.find((l) => (JSON.parse(l) as { id?: number }).id === id);
      if (hit) return JSON.parse(hit) as { result?: { content?: { text: string }[]; isError?: boolean } };
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error(`no MCP answer to ${method}`);
  };
  try {
    await call(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "it", version: "0" } });
    const r = await call(2, "tools/call", { name: "sysml_rename_element", arguments: { element: "Vehicle::Wheel", newName: "Tire" } });
    assert.ok(!r.result?.isError, `rename via sysml mcp: ${JSON.stringify(r)}`);
  } finally {
    mcp.kill();
  }
  await until("the renamed text in the open editor", () => vdoc.getText().includes("part def Tire;") && vdoc.getText().includes("part wheel : Tire[4];"));
  await until("the rename saved", () => !vdoc.isDirty);
  assert.ok(readFileSync(vdoc.uri.fsPath, "utf8").includes("part def Tire;"), "saved to disk");
  console.log("ok - rust core: sysml mcp renames through the server and the open editor saves it");
  const node = () => api.diagram.state(dUri).doc?.nodes.find((n) => n.id === "n2");
  await until("the open diagram follows the rename", () => node()?.ref === "Vehicle::Tire").catch((e: unknown) => {
    throw new Error(`${String(e)}; n2=${JSON.stringify(node())}`);
  });
  assert.ok(api.diagram.state(dUri).dirty, "the diagram keeps its unsaved layout");
  assert.deepStrictEqual([node()?.x, node()?.y], [333, 277], "the moved node keeps its position");
  assert.ok(readFileSync(dUri.fsPath, "utf8").includes("Vehicle::Wheel"), "the open diagram's file was not rewritten under the editor");
  console.log("ok - rust core: an open diagram keeps its unsaved layout and follows an agent rename");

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
