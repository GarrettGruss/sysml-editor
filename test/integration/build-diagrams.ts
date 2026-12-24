import * as assert from "node:assert";
import { execFile } from "node:child_process";
import { chmodSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import { promisify } from "node:util";
import * as vscode from "vscode";
import { viaMcp } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";

type Test = [name: string, fn: () => Promise<void>];
interface Answer { ok: boolean; summary: string; lines: string[] }
interface FileDoc { nodes: { id: string; ref?: string; x?: number; y?: number }[] }

const FILES = ["tmp-build-general.sysmld", "tmp-build-ic.sysmld", "tmp-build-states.sysmld", "tmp-build-actions.sysmld", "tmp-build-req.sysmld", "tmp-build-seq.sysmld"];
const LIST = `[[diagram]]
path = "tmp-build-general.sysmld"
kind = "general"
root = "Ports"
elements = ["Ports::Battery", "Ports::Motor", "Ports::Power"]

[[diagram]]
path = "tmp-build-ic.sysmld"
kind = "interconnection"
root = "Ports::Drivetrain"

[[diagram]]
path = "tmp-build-states.sysmld"
kind = "stateTransition"
root = "Lamp::lamp"

[[diagram]]
path = "tmp-build-actions.sysmld"
kind = "actionFlow"
root = "Delivery::deliverOrder"

[[diagram]]
path = "tmp-build-req.sysmld"
kind = "requirements"
root = "Design"

[[diagram]]
path = "tmp-build-seq.sysmld"
kind = "sequence"
root = "Ordering::OrderInteraction"
`;

/** `sysml_build_diagrams` and `sysml diagrams build` with the editor open (add-layout-groups 3.1 to 3.3): the real panel, the real files. */
export function buildDiagramsTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const at = (f: string) => path.join(folder.fsPath, f);
  const text = (f: string) => readFileSync(at(f), "utf8");
  const doc = (f: string) => JSON.parse(text(f)) as FileDoc;
  const repo = path.join(__dirname, "..", "..", "..");
  const exe = [path.join(repo, "target", "debug", "sysml"), path.join(repo, "target", "release", "sysml")].find((p) => existsSync(p)) ?? "sysml";
  const build = async (input: object = {}): Promise<Answer> => {
    const r = await viaMcp(api, "sysml_build_diagrams", input);
    assert.strictEqual(r.isError, false, r.text);
    return JSON.parse(r.text) as Answer;
  };
  const snapshot = () => Object.fromEntries(FILES.filter((f) => existsSync(at(f))).map((f) => [f, text(f)]));
  const panelsGone = () => c.eventually(async () => assert.ok(!vscode.window.tabGroups.all.some((g) => g.tabs.some((t) => t.label === "SysML diagram (rendering)"))), "the temporary panel is gone", 10000);
  const modelSees = (qn: string, yes: boolean) => c.eventually(async () => {
    const r = await viaMcp(api, "sysml_get_element", { qualifiedName: qn });
    assert.strictEqual(!r.isError, yes, r.text.slice(0, 200));
  }, `the model ${yes ? "has" : "lacks"} ${qn}`, 20000);
  const brokenOff = at("tmp-broken.sysml.off");

  /** Runs `fn` with a list of the six diagrams and a model without syntax errors (a build refuses a project that has them). */
  const run = (fn: () => Promise<void>) => async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
    const ports = text("ports.sysml");
    renameSync(at("broken.sysml"), brokenOff);
    writeFileSync(at("diagrams.toml"), LIST);
    try {
      await c.eventually(async () => {
        const r = await viaMcp(api, "sysml_list_files", {});
        assert.ok(!/broken\.sysml/.test(r.text), "the model still holds the broken file");
      }, "the broken file is out of the model", 20000);
      await fn();
      await panelsGone();
      assert.deepStrictEqual(api.diagram.errors(), [], "no webview errors");
    } finally {
      await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      writeFileSync(at("ports.sysml"), ports);
      renameSync(brokenOff, at("broken.sysml"));
      for (const f of [...FILES, "diagrams.toml"]) rmSync(at(f), { force: true });
    }
  };

  return [
    ["Build: two calls at once agree, a read-only file is refused, and a syntax error names its file and line", run(async () => {
      const [a, b] = await Promise.all([build(), build()]);
      assert.ok(a.ok && b.ok, [...a.lines, ...b.lines].join("\n"));
      assert.match(b.summary, /6 unchanged/);
      const file = "tmp-build-general.sysmld";
      const disk = text(file);
      chmodSync(at(file), 0o444);
      writeFileSync(at("diagrams.toml"), LIST.replace('"Ports::Power"]', '"Ports::Power", "Ports::Drivetrain"]'));
      try {
        const ro = await build();
        assert.ok(ro.lines[0]!.includes(file) && /read-only/.test(ro.lines[0]!), ro.lines.join(" | "));
        assert.strictEqual(text(file), disk);
      } finally {
        chmodSync(at(file), 0o644);
      }
      renameSync(brokenOff, at("broken.sysml"));
      try {
        await c.eventually(async () => {
          const r = await viaMcp(api, "sysml_build_diagrams", {});
          assert.ok(r.isError && /broken\.sysml:\d+:\d+: /.test(r.text), r.text);
        }, "the refusal names the file and the line", 20000);
      } finally {
        renameSync(at("broken.sysml"), brokenOff);
      }
    })],

    ["Build: one call creates six diagrams of different kinds, lays them out and answers in one short line", run(async () => {
      const started = Date.now();
      const a = await build();
      console.log(`  (build of six new diagrams: ${Date.now() - started} ms)`);
      assert.strictEqual(a.ok, true, a.lines.join("\n"));
      assert.deepStrictEqual(a.lines, [a.summary, "No further check is needed."], "diagrams that are fine are summed up in one line");
      assert.match(a.summary, /^6 diagrams: 6 ok \(.*\), 0 FAIL$/);
      for (const f of FILES) assert.ok(existsSync(at(f)), `${f} was written`);
      for (const f of FILES.filter((x) => !x.includes("seq"))) {
        const d = doc(f);
        assert.ok(d.nodes.length > 0, `${f} has nodes`);
        assert.ok(d.nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)), `${f}: every node has a position`);
      }
      await panelsGone();
      assert.strictEqual(api.diagram.activeUri(), undefined, "no editor was opened");
    })],

    ["Build: a second call changes no file; a model change updates only the diagram it affects", run(async () => {
      await build();
      const first = snapshot();
      const again = await build();
      assert.strictEqual(again.ok, true, again.lines.join("\n"));
      assert.match(again.summary, /^6 diagrams: 6 ok \(6 unchanged\), 0 FAIL$/);
      assert.deepStrictEqual(snapshot(), first, "no file changed");
      // Drivetrain gets a part: only the interconnection diagram of Drivetrain draws it.
      const ports = text("ports.sysml");
      writeFileSync(at("ports.sysml"), ports.replace("port supply : Power;", "port supply : Power;\n    part spare : Motor;"));
      await modelSees("Ports::Drivetrain::spare", true);
      const changed = await build();
      assert.strictEqual(changed.ok, true, changed.lines.join("\n"));
      assert.match(changed.summary, /^6 diagrams: 6 ok \(5 unchanged, 1 updated\), 0 FAIL$/);
      const now = snapshot();
      for (const f of FILES) {
        if (f === "tmp-build-ic.sysmld") assert.notStrictEqual(now[f], first[f], "the affected diagram changed");
        else assert.strictEqual(now[f], first[f], `${f} is byte for byte as it was`);
      }
      assert.ok(doc("tmp-build-ic.sysmld").nodes.some((n) => n.ref?.endsWith("::spare")), "the new part is drawn");
      assert.ok(doc("tmp-build-ic.sysmld").nodes.every((n) => Number.isFinite(n.x)), "and placed");
      // The layout met the bar with the new part beside the others, so they stay where they were (D218 step 3).
      const inside = (t: string) => Object.fromEntries((JSON.parse(t) as FileDoc).nodes.filter((n) => /::(battery|motor)$/.test(n.ref ?? "")).map((n) => [n.ref, [n.x, n.y]]));
      assert.strictEqual(Object.keys(inside(now["tmp-build-ic.sysmld"]!)).length, 2);
      assert.deepStrictEqual(inside(now["tmp-build-ic.sysmld"]!), inside(first["tmp-build-ic.sysmld"]!), "the other parts did not move");
    })],

    ["Build: a diagram open with unsaved changes is skipped and named, the others are built, a failure in one does not stop the rest", run(async () => {
      await build({ paths: ["tmp-build-general.sysmld"] });
      const uri = vscode.Uri.file(at("tmp-build-general.sysmld"));
      await api.diagram.open(uri);
      await c.eventually(async () => assert.ok(api.diagram.state(uri).doc), "it opens");
      await api.diagram.gesture(uri, { kind: "drag", id: doc("tmp-build-general.sysmld").nodes[0]!.id, dx: 300, dy: 300 });
      assert.strictEqual(api.diagram.state(uri).dirty, true);
      const disk = text("tmp-build-general.sysmld");
      // An entry whose root does not exist fails alone.
      writeFileSync(at("diagrams.toml"), `${LIST}\n[[diagram]]\npath = "tmp-build-bad.sysmld"\nkind = "general"\nroot = "NoSuchPackage"\n`);
      const a = await build({ force: true });
      assert.strictEqual(a.ok, false);
      const skipped = a.lines.find((l) => l.includes("tmp-build-general.sysmld"));
      assert.ok(skipped?.startsWith("FAIL") && /skipped/.test(skipped), `the open diagram is named: ${a.lines.join(" | ")}`);
      const bad = a.lines.find((l) => l.includes("tmp-build-bad.sysmld"));
      assert.ok(bad?.startsWith("FAIL") && /NoSuchPackage/.test(bad), `the failing entry is named: ${a.lines.join(" | ")}`);
      assert.match(a.summary, /^7 diagrams: 5 ok /);
      const all = await build({ all: true, paths: ["tmp-build-*c.sysmld", "tmp-build-s*.sysmld"] });
      assert.ok(all.lines.length === 5 && all.lines[0]!.startsWith("ok "), all.lines.join(" | "));
      assert.strictEqual(text("tmp-build-general.sysmld"), disk, "the unsaved diagram's file was not touched");
      assert.strictEqual(api.diagram.state(uri).dirty, true, "and its editor still holds the change");
      for (const f of FILES.filter((x) => x !== "tmp-build-general.sysmld")) assert.ok(existsSync(at(f)), `${f} was built`);
    })],

    ["Build: a diagram open without unsaved changes is updated in its editor and saved", run(async () => {
      await build();
      const uri = vscode.Uri.file(at("tmp-build-ic.sysmld"));
      await api.diagram.open(uri);
      await c.eventually(async () => assert.ok(api.diagram.state(uri).doc), "it opens");
      const before = text("tmp-build-ic.sysmld");
      writeFileSync(at("ports.sysml"), text("ports.sysml").replace("port supply : Power;", "port supply : Power;\n    part spare : Motor;"));
      await modelSees("Ports::Drivetrain::spare", true);
      const a = await build();
      assert.strictEqual(a.ok, true, a.lines.join("\n"));
      assert.notStrictEqual(text("tmp-build-ic.sysmld"), before, "the file was saved");
      assert.ok(doc("tmp-build-ic.sysmld").nodes.some((n) => n.ref?.endsWith("::spare")));
      assert.strictEqual(api.diagram.state(uri).dirty, false, "nothing is left unsaved");
    })],

    ["Build: a file deleted while its editor is open is written again, and tools say nothing of it meanwhile", run(async () => {
      await build();
      const file = "tmp-build-ic.sysmld", uri = vscode.Uri.file(at(file));
      await api.diagram.open(uri);
      await c.eventually(async () => assert.ok(api.diagram.state(uri).doc), "it opens");
      rmSync(at(file));
      const r = await viaMcp(api, "sysml_read_diagram", { path: file });
      assert.ok(r.isError && /No diagram file/.test(r.text), r.text);
      const a = await build();
      assert.strictEqual(a.ok, true, a.lines.join("\n"));
      assert.match(a.summary, /1 created/);
      assert.ok(existsSync(at(file)), "the file is back");
    })],

    ["Build: `sysml diagrams build` in a shell reaches the open editor, prints the same short answer and exits 0", run(async () => {
      const out = await promisify(execFile)(exe, ["diagrams", "build", "--workspace", folder.fsPath]);
      const lines = out.stdout.trim().split("\n");
      assert.deepStrictEqual(lines.slice(1), ["No further check is needed."], out.stdout);
      assert.match(lines[0]!, /^6 diagrams: 6 ok \(.*\), 0 FAIL$/);
      for (const f of FILES) assert.ok(existsSync(at(f)), `${f} was written`);
      const first = snapshot();
      const again = await promisify(execFile)(exe, ["diagrams", "build", "--workspace", folder.fsPath]);
      assert.match(again.stdout.trim(), /^6 diagrams: 6 ok \(6 unchanged\), 0 FAIL$/m);
      assert.deepStrictEqual(snapshot(), first);
      const saved = await promisify(execFile)(exe, ["diagram", "check", ...FILES, "--workspace", folder.fsPath]);
      assert.match(saved.stdout, /6 diagrams, 0 errors, 0 warnings/, "the check has nothing a build could repair");
      const check = await promisify(execFile)(exe, ["diagrams", "check", "--workspace", folder.fsPath]);
      assert.match(check.stdout, /6 diagrams, 0 failing/);
    })],
  ];
}
