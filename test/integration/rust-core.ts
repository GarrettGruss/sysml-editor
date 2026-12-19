import * as assert from "node:assert";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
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

interface EditApi {
  planCount(): number;
  diagram: {
    open(uri: vscode.Uri): Promise<void>;
    edit(uri: vscode.Uri, moves: { id: string; x: number; y: number }[]): void;
    intent(uri: vscode.Uri, intent: unknown): Promise<void>;
    state(uri: vscode.Uri): { dirty: boolean };
    closeAll(): Promise<void>;
  };
  requirements: { open(scope: unknown, view?: string): Promise<void>; intent(scope: unknown, intent: unknown): Promise<unknown> };
}

interface GroupApi {
  planCount(): number;
  localPlans(): string[];
  model: { index: { findByQualifiedName(qn: string): unknown[] } };
  edit: Record<string, (...a: unknown[]) => Promise<{ ok: boolean; reason?: string }>>;
}

/** One intent per group goes through the server (model/plan) and is applied; the TypeScript planner is never used with the Rust core. */
async function everyGroupThroughTheServer(api: GroupApi, folder: string): Promise<void> {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const file = path.join(folder, "groups.sysml");
  const uri = vscode.Uri.file(file);
  const doc = await vscode.workspace.openTextDocument(uri);
  const q = (qn: string): unknown => {
    const e = api.model.index.findByQualifiedName(qn)[0];
    assert.ok(e, `${qn} is in the model`);
    return e;
  };
  for (let i = 0; i < 100 && api.model.index.findByQualifiedName("G::Wheel").length === 0; i++) await sleep(200);
  const svc = api.edit;
  const t0 = api.planCount();
  const steps: [string, () => Promise<{ ok: boolean; reason?: string }>][] = [
    ["type change", () => svc.setProperties!({ element: q("G::v") }, { type: "G::Car" })],
    ["several properties", () => svc.setProperties!({ element: q("G::w") }, { multiplicity: "[2]", documentation: "two wheels" })],
    ["subsetting", () => svc.setProperties!({ element: q("G::w") }, { subsets: "v" })],
    ["value", () => svc.setProperties!({ element: q("G::Vehicle::mass") }, { value: 5 })],
    ["metadata-free add with documentation", () => svc.addElement!(q("G"), { kind: "part def", name: "Axle", documentation: "an axle" })],
    ["typed member from another package (adds the import)", async () => {
      const r = await svc.addElement!(q("G"), { kind: "part", name: "gear1", type: "T::Gear" });
      assert.ok(doc.getText().includes("import T::Gear") || doc.getText().includes("import T::*"), `the import was added: ${doc.getText()}`);
      return r;
    }],
    ["start node", () => svc.addElement!(q("G::S"), { kind: "start" })],
    ["connect", () => svc.connect!(q("G"), { element: q("G::v") }, { element: q("G::w") })],
    ["succession", () => svc.addSuccession!(q("G::A"), q("G::A::a1"), q("G::A::a2"))],
    ["specialize", () => svc.specialize!(q("G::Wheel"), q("G::Vehicle"))],
    ["satisfy", () => svc.satisfy!(q("G::R1"), q("G::v"))],
    ["state action", () => svc.stateAction!({ element: q("G::S") }, "add", "entry", "a1")],
    ["move", () => svc.moveMember!(q("G::w"), { owner: q("G::Car") })],
    ["duplicate", () => svc.duplicate!([q("G::Wheel")])],
    ["variation", () => svc.createVariation!(q("G"), { kind: "part", definition: true, name: "Var" })],
    ["requirement", () => svc.createRequirement!(q("G"), { name: "R2", documentation: "later" })],
    ["requirement part", () => svc.addRequirementPart!(q("G::R1"), { part: "require", name: "c1" })],
    ["section", () => svc.addSection!(q("G"), "Overview")],
    ["find and replace", () => svc.findReplace!({ find: "Axle", replace: "Shaft" })],
    ["delete an element without a qualified name", async () => {
      const a = q("G::A") as { members: { kind: string }[] };
      return svc.deleteElement!({ element: a.members.find((m) => m.kind === "succession") });
    }],
  ];
  for (const [name, f] of steps) {
    const r = await f();
    assert.ok(r.ok, `${name}: ${r.reason ?? "failed"}`);
    await sleep(700);
  }
  assert.ok(api.planCount() >= t0 + steps.length, "the server planned every step");
  const beforePreviews = api.planCount();
  const found = (await (svc.previewFindReplace as unknown as (o: unknown) => Promise<{ ok: boolean; items?: unknown[] }>)({ find: "Wheel", replace: "Tyre" }));
  assert.ok(found.ok && (found.items?.length ?? 0) > 0, "the server lists the find and replace");
  const impact = (await (svc.deleteImpact as unknown as (e: unknown) => Promise<{ direct: unknown }>)(q("G::Car")));
  assert.ok(impact.direct, "the server reports the delete impact");
  assert.strictEqual(api.planCount(), beforePreviews + 2, "both previews went to the server");
  assert.deepStrictEqual(api.localPlans(), [], "the TypeScript planner was never used");
  assert.ok(!doc.isDirty, "every edit was saved");
  console.log("ok - rust core: one intent per group is planned by the server and saved; no TypeScript planner");
}

/** Tasks 4.2, 4.2a: model edits from the diagram and the requirements editor are planned by the server, applied as one edit and saved; layout is not saved by them. */
async function editsThroughTheServer(api: EditApi, folder: string, rc: Rc): Promise<void> {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const until = async (what: string, f: () => boolean | Promise<boolean>): Promise<void> => {
    const end = Date.now() + 30000;
    while (Date.now() < end && !(await f())) await sleep(100);
    assert.ok(await f(), `timeout waiting for ${what}`);
  };
  // A step that never answers fails with its name instead of hanging the job.
  const within = <T>(what: string, p: Promise<T>, ms = 60000): Promise<T> => {
    let t: ReturnType<typeof setTimeout>;
    const stop = new Promise<never>((_, rej) => { t = setTimeout(() => rej(new Error(`timeout waiting for ${what}`)), ms); });
    return Promise.race([p, stop]).finally(() => clearTimeout(t));
  };
  const model = vscode.Uri.file(path.join(folder, "edits.sysml"));
  const diagramUri = vscode.Uri.file(path.join(folder, "edits.sysmld"));
  const disk = (u: vscode.Uri): string => readFileSync(u.fsPath, "utf8");
  assert.strictEqual(rc.state(), "running");
  const doc = await vscode.workspace.openTextDocument(model);
  // The model is indexed (both by the TypeScript model the editors read and by the server) before the first intent.
  await sleep(3000);
  const before = api.planCount();
  await within("the diagram to open", api.diagram.open(diagramUri));
  const layoutBefore = JSON.parse(disk(diagramUri)) as { nodes: { id: string; x: number }[] };
  // Move a node (layout stays in memory: the diagram is dirty), then rename the other node from the diagram.
  api.diagram.edit(diagramUri, [{ id: "n1", x: 500, y: 40 }]);
  assert.strictEqual(api.diagram.state(diagramUri).dirty, true, "the move is an unsaved change");
  const undoDepth = doc.version;
  await within("the diagram rename", api.diagram.intent(diagramUri, { kind: "rename", id: "n2", name: "Tire" }));
  await until("the rename is in the text", () => doc.getText().includes("part def Tire") && !doc.getText().includes("part def Wheel"));
  await until("the model file is saved", () => !doc.isDirty && disk(model).includes("part def Tire"));
  assert.ok(doc.getText().includes("part wheel : Tire"), "references follow the rename");
  assert.ok(api.planCount() > before, "the server planned the edit");
  assert.ok(doc.version >= undoDepth + 1, "the text changed");
  assert.strictEqual(api.diagram.state(diagramUri).dirty, true, "the model edit did not save the diagram");
  const layoutAfter = JSON.parse(disk(diagramUri)) as { nodes: { id: string; x: number }[] };
  assert.strictEqual(layoutAfter.nodes.find((n) => n.id === "n1")!.x, layoutBefore.nodes.find((n) => n.id === "n1")!.x, "the moved node's layout was not written");
  console.log("ok - rust core: a diagram rename changes the text and is saved; the layout stays unsaved");
  await within("the diagrams to close", api.diagram.closeAll());

  // One undo reverts the whole edit.
  await vscode.window.showTextDocument(doc);
  await vscode.commands.executeCommand("undo");
  await until("undo restores the text", () => doc.getText().includes("part def Wheel") && doc.getText().includes("part wheel : Wheel"));
  await vscode.commands.executeCommand("redo");
  await until("redo applies the rename again", () => doc.getText().includes("part def Tire") && doc.getText().includes("part wheel : Tire"));
  await doc.save();
  console.log("ok - rust core: undo reverts the planned edit in one step");

  // The requirements table edits a cell: planned by the server, saved at once.
  const scope = { kind: "package", qualifiedName: "Ed" };
  const planned = api.planCount();
  await within("the requirements table to open", api.requirements.open(scope, "table"));
  await within("the requirements edit", api.requirements.intent(scope, { type: "setCell", qn: "Ed::Braking", field: "text", value: "stop within 50 m", expected: "stop soon" }));
  await until("the requirement text is edited", () => doc.getText().includes("stop within 50 m"));
  await until("the requirement edit is saved", () => !doc.isDirty && disk(model).includes("stop within 50 m"));
  assert.ok(api.planCount() > planned, "the server planned the requirements edit");
  console.log("ok - rust core: a requirements table edit changes the text and is saved");

  // A refused edit changes nothing: renaming onto a name that exists.
  const text = doc.getText();
  const refusedAt = api.planCount();
  await api.requirements.intent(scope, { type: "setCell", qn: "Ed::Braking", field: "name", value: "Car", expected: "Braking" });
  await sleep(500);
  assert.strictEqual(doc.getText(), text, "a refused plan changes nothing");
  assert.ok(api.planCount() >= refusedAt);
  console.log("ok - rust core: a refusal changes nothing");
}

/** Runs with `sysml.core: rust` in the user settings (see runTest.ts): the Rust server must publish the diagnostics and survive crashes (D127). */
/** An edit, a relationship and a delete impact check go through the server and build no TypeScript ModelIndex (#617). */
async function editServiceBuildsNoIndex(api: { serverIndex: { findByQualifiedName(qn: string): unknown[] }; typescriptIndexBuilt(): boolean; edit: GroupApi["edit"]; agent: { call(name: string, input: object): Promise<{ text: string; isError?: boolean }> } }): Promise<void> {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 100 && api.serverIndex.findByQualifiedName("G::Wheel").length === 0; i++) await sleep(200);
  const q = (qn: string): unknown => {
    const e = api.serverIndex.findByQualifiedName(qn)[0];
    assert.ok(e, `${qn} is in the server's model`);
    return e;
  };
  const svc = api.edit;
  const edit = await svc.setProperties!({ element: q("G::Wheel") }, { documentation: "a wheel" });
  assert.ok(edit.ok, `edit: ${edit.reason ?? "failed"}`);
  await sleep(700);
  const rel = await svc.relate!(q("G::Wheel"), q("G::Car"), "dependency");
  assert.ok(rel.ok, `relationship: ${rel.reason ?? "failed"}`);
  await sleep(700);
  const impact = await (svc.deleteImpact as unknown as (e: unknown) => Promise<{ direct: unknown }>)(q("G::Vehicle"));
  assert.ok(impact.direct, "the server reports the delete impact");
  // DoDAF generation (an in-process tool) reads the server's model: a plan lists the views without building the TypeScript index.
  const plan = await api.agent.call("sysml_dodaf_generate", { root: "G", plan: true });
  // The workspace has no DoDAF library, so the generator refuses after it found the root in the server's model.
  assert.ok(plan.isError ? /DoDAF library package/.test(plan.text) : JSON.parse(plan.text) !== null, `dodaf plan: ${plan.text.slice(0, 300)}`);
  assert.ok(!/No element with qualified name/.test(plan.text), "the generator found G in the server's model");
  const write = await api.agent.call("sysml_dodaf_generate", { root: "G", plan: false });
  assert.ok(!/No element with qualified name/.test(write.text), `the non-plan generator found G in the server's model: ${write.text.slice(0, 200)}`);
  assert.strictEqual(api.typescriptIndexBuilt(), false, "an edit, a relationship, a delete impact check and a DoDAF plan built the TypeScript ModelIndex");
  console.log("ok - rust core: edit, relationship, delete impact and DoDAF plan build no TypeScript index");
}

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
  await untilRoots("root packages", ["Ed", "G", "P", "Seq", "T", "Vehicle"]);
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
  await untilRoots("root packages after an edit", ["Ed", "Extra", "G", "P", "Seq", "T", "Vehicle"]);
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
  // The CLI verb routes through the same live server (#508): the open editor gets the edit and saves it, then back.
  const steps: [string, string, string][] = [["Vehicle::Tire", "Wheel", "part def Wheel;"], ["Vehicle::Wheel", "Tire", "part def Tire;"]];
  for (const [from, to, text] of steps) {
    await promisify(execFile)(exe, ["rename", "--qualified-name", from, to, "--workspace", folder]);
    await until(`CLI rename to ${to} in the open editor`, () => vdoc.getText().includes(text) && !vdoc.isDirty);
  }
  console.log("ok - rust core: a CLI rename goes through the live server into the open editor");
  // CLI DoDAF generation reaches the editor's own handler (#668): it never answers with the headless "cannot draw images" notice.
  const gen = await promisify(execFile)(exe, ["tool", "sysml_dodaf_generate", "--args", JSON.stringify({ root: "Vehicle" }), "--workspace", folder]).then(
    (r) => `${r.stdout}${r.stderr}`,
    (e: { stdout?: string; stderr?: string }) => `${e.stdout ?? ""}${e.stderr ?? ""}`,
  );
  assert.ok(!/Only the diagram view in VS Code draws images|No VS Code window is attached/.test(gen), `CLI dodaf generate was not routed to the editor: ${gen.slice(0, 300)}`);
  console.log("ok - rust core: a CLI DoDAF generate runs in the live editor");
  await editServiceBuildsNoIndex(api as unknown as Parameters<typeof editServiceBuildsNoIndex>[0]);
  await editsThroughTheServer(api as unknown as EditApi, folder, rc);
  await everyGroupThroughTheServer(api as unknown as GroupApi, folder);

  // Diagram diagnostics (#619): the linter reads the server's index; the TypeScript index is never built in this window.
  const seqUri = vscode.Uri.file(path.join(folder, "seq.sysmld"));
  await until("the diagram problem in Problems", () => vscode.languages.getDiagnostics(seqUri).some((d) => d.source === "sysml" && d.code === "lifeline-without-messages"));
  assert.strictEqual((api as unknown as { typescriptIndexBuilt(): boolean }).typescriptIndexBuilt(), false, "the TypeScript index was not built for the diagram diagnostics");
  console.log("ok - rust core: a diagram problem reaches Problems with no TypeScript index build");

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
