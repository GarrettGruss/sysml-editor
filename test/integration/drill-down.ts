import * as assert from "node:assert";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as vscode from "vscode";
import { viaLm } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";
import type { DiagramDoc, Failure, PickItem } from "./index.js";

type Test = [name: string, fn: () => Promise<void>];

/** Open Inside and Go Up (drill-down, #877) through the real editor: what opens, what is selected, what is marked changed, and that no file is written. */
export function drillDownTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const text = (name: string) => readFileSync(uriOf(name).fsPath, "utf8");
  const mem = (uri: vscode.Uri) => api.diagram.state(uri).doc as DiagramDoc;
  const files = () => readdirSync(folder.fsPath).filter((f) => f.endsWith(".sysmld")).sort();
  const active = () => vscode.Uri.parse(api.diagram.activeUri() ?? "none:/");
  const nodeOf = (uri: vscode.Uri, ref: string): string => {
    const n = mem(uri).nodes.find((x) => x.ref === ref);
    assert.ok(n, `a node for ${ref}; nodes: ${mem(uri).nodes.map((x) => x.ref).join(", ")}`);
    return n.id;
  };
  const closeAll = async () => {
    for (let i = 0; i < 20 && vscode.window.tabGroups.all.some((g) => g.tabs.length); i++) await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  };

  /** The shown diagram has the node selected and inside the visible canvas. */
  const selectedInView = (uri: vscode.Uri, id: string) => c.eventually(async () => {
    assert.strictEqual(active().toString(), uri.toString(), "the parent diagram is active");
    const m = await api.diagram.metrics(uri);
    assert.deepStrictEqual(m.selected, [id], "the element the user came from is selected");
    const n = m.nodes.find((x) => x.id === id)!;
    const left = n.x * m.view.k + m.view.x, top = n.y * m.view.k + m.view.y;
    assert.ok(left >= -1 && top >= -1 && left + n.w * m.view.k <= m.canvas.w + 1 && top + n.h * m.view.k <= m.canvas.h + 1, `node at ${left},${top} on a canvas of ${m.canvas.w}x${m.canvas.h}`);
  }, "the parent shows the element, selected and in view");

  const openInside = async (uri: vscode.Uri, id: string) => {
    await api.diagram.gesture(uri, { kind: "select", id });
    await c.eventually(async () => assert.deepStrictEqual((await api.diagram.metrics(uri)).selected, [id]), "the node is selected");
    await vscode.commands.executeCommand("sysml.diagram.openInside");
  };

  /** `pkg` with a part `calls` of a definition that has contents, and a saved diagram of the part definition around it. */
  const BASIC = (pkg: string) => `package ${pkg} {\n  part def CallHandling {\n    part queue;\n    part recorder;\n    connection audio connect queue to recorder;\n  }\n  part def Centre {\n    part calls : CallHandling;\n    part map;\n  }\n}\n`;
  const scenario = (pkg: string, fn: (s: { model: string; parent: vscode.Uri; calls: string; notes: string[]; fails: Failure[] }) => Promise<void>, text: (pkg: string) => string = BASIC) => async () => {
    const model = `tmp-${pkg.toLowerCase()}.sysml`, parent = uriOf(`tmp-${pkg.toLowerCase()}-parent.sysmld`);
    const before = files();
    const notes: string[] = [], fails: Failure[] = [];
    writeFileSync(uriOf(model).fsPath, text(pkg));
    api.diagram.setUi({ notify: (m: string) => { notes.push(m); }, fail: async (f) => { fails.push(f); }, pick: async () => { throw new Error("no question was expected"); } });
    try {
      await api.model.ready;
      await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName(`${pkg}::Centre::calls`).length > 0), `${pkg} is in the model`, 60000);
      const made = await viaLm("sysml_create_diagram", { root: `${pkg}::Centre`, kind: "interconnection", path: parent.path.split("/").pop() });
      assert.ok(JSON.parse(made.text).created, made.text);
      await api.diagram.open(parent);
      await c.eventually(async () => assert.ok((await api.diagram.metrics(parent)).nodes.length >= 3), "the parent diagram is drawn");
      await fn({ model, parent, calls: nodeOf(parent, `${pkg}::Centre::calls`), notes, fails });
    } finally {
      api.diagram.setUi(undefined);
      await closeAll();
      for (const f of files()) if (!before.includes(f)) rmSync(uriOf(f).fsPath, { force: true });
      rmSync(uriOf(model).fsPath, { force: true });
    }
  };

  return [
    ["Open Inside a usage without a diagram: new unsaved diagram with the inherited members; adds go to the usage, inherited lines refuse; Go Up selects the usage; no file is written", scenario("DrOne", async ({ model, parent, calls, notes, fails }) => {
      const disk = files(), parentText = text(parent.path.split("/").pop()!);
      await openInside(parent, calls);
      const inside = active();
      assert.notStrictEqual(inside.toString(), parent.toString(), "another diagram is active");
      assert.strictEqual(mem(inside).root, "DrOne::Centre::calls", "rooted at the usage");
      assert.strictEqual(mem(inside).kind, "interconnection");
      assert.strictEqual(api.diagram.state(inside).pending, true);
      await c.eventually(async () => assert.strictEqual(c.tabDirty(inside), true), "the tab is marked unsaved");
      await c.eventually(async () => {
        const m = await api.diagram.metrics(inside);
        assert.strictEqual(m.inheritedNodes, 2, "queue and recorder are drawn as inherited");
        assert.strictEqual(m.edges.length, 1, "with the connection between them");
      }, "the inherited members are drawn");
      assert.deepStrictEqual(files(), disk, "looking inside wrote no diagram");

      // An inherited line and an inherited part cannot be changed here.
      const before = text(model);
      await api.diagram.gesture(inside, { kind: "inlineRename", id: nodeOf(inside, "DrOne::CallHandling::queue"), text: "line", commit: true }).catch(() => undefined);
      assert.strictEqual((await api.diagram.metrics(inside)).inlineEditor, false, "the name of an inherited part does not open for editing");
      await api.diagram.gesture(inside, { kind: "menu", id: nodeOf(inside, "DrOne::CallHandling::queue"), action: "deleteModel" });
      await c.eventually(async () => assert.strictEqual(fails.length, 1), "deleting the inherited part is refused");
      assert.match(fails[0]!.reason, /inherited from CallHandling/);
      assert.ok(fails[0]!.goToDefinition, "the refusal offers Go to Definition");
      const audio = mem(inside).edges[0]!.id;
      await api.diagram.gesture(inside, { kind: "selectEdge", id: audio });
      await vscode.commands.executeCommand("sysml.diagram.deleteFromModel");
      await c.eventually(async () => assert.strictEqual(fails.length, 2), "deleting the inherited line is refused");
      assert.match(fails[1]!.reason, /inherited from CallHandling/);
      assert.strictEqual(text(model), before, "the model is unchanged");

      // A new member goes into the usage.
      await api.diagram.gesture(inside, { kind: "palette", item: "part", id: nodeOf(inside, "DrOne::Centre::calls"), x: 12, y: 40, name: "logger" });
      await c.eventually(async () => assert.match(text(model), /part calls : CallHandling \{\s*part logger;\s*\}/), "the part is written in the body of the usage", 20000);
      assert.ok(text(model).includes(before.slice(before.indexOf("part def CallHandling"), before.indexOf("part def Centre"))), "the definition is unchanged");

      await vscode.commands.executeCommand("sysml.diagram.goUp");
      await selectedInView(parent, calls);
      assert.strictEqual(c.tabDirty(parent), false, "the parent is not marked changed");
      assert.strictEqual(text(parent.path.split("/").pop()!), parentText, "nor is its file written");

      // Opened again before saving: the same diagram, not a second one.
      await openInside(parent, calls);
      assert.strictEqual(active().toString(), inside.toString());
      await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
      assert.deepStrictEqual(files(), disk, "closing it without saving leaves no file");

      // Nothing inside: a message, and the diagram stays.
      await api.diagram.open(parent);
      const map = nodeOf(parent, "DrOne::Centre::map");
      await openInside(parent, map);
      assert.deepStrictEqual(notes, ["Nothing is inside map"]);
      assert.strictEqual(active().toString(), parent.toString());
    })],

    ["Open Inside with several diagrams of the definition: the chooser, cancel, New diagram… rooted at the usage; Go Up from a tab moved to another group", scenario("DrTwo", async ({ parent, calls }) => {
      const defs = ["tmp-drtwo-a.sysmld", "tmp-drtwo-b.sysmld"];
      for (const [i, kind] of ["interconnection", "general"].entries()) {
        const made = await viaLm("sysml_create_diagram", { root: "DrTwo::CallHandling", kind, path: defs[i] });
        assert.ok(JSON.parse(made.text).created, made.text);
      }
      const disk = files();
      const asked: PickItem[][] = [];
      let answer: (items: PickItem[]) => PickItem | undefined = () => undefined;
      api.diagram.setUi({ pick: async (items: PickItem[]) => { asked.push([...items]); return answer(items); } });
      const last = () => asked[asked.length - 1] ?? [];

      // The new files reach the index a moment after they were written; until then fewer than two are candidates, so a diagram opens instead of the list.
      await c.eventually(async () => {
        await api.diagram.open(parent);
        await openInside(parent, calls);
        if (active().toString() !== parent.toString()) await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
        assert.strictEqual(last().length, 3, `asked: ${JSON.stringify(last())}`);
      }, "the chooser lists both diagrams", 30000);
      assert.deepStrictEqual(last().map((i) => [i.label.split("/").pop(), i.description]), [[defs[0], "Interconnection View"], [defs[1], "General View"], ["New diagram…", ""]]);
      assert.strictEqual(active().toString(), parent.toString(), "cancelling stays on the diagram");
      await selectedInView(parent, calls);

      answer = (items) => items.find((i) => i.label.endsWith(defs[0]!));
      await openInside(parent, calls);
      assert.strictEqual(active().path.split("/").pop(), defs[0]);
      // No owner of the definition has a diagram: only the remembered origin leads back, also from another group.
      await vscode.commands.executeCommand("workbench.action.moveEditorToNextGroup");
      await c.eventually(async () => assert.strictEqual(vscode.window.tabGroups.all.length, 2), "the tab is in a second group");
      const column = vscode.window.tabGroups.activeTabGroup.viewColumn;
      assert.strictEqual(active().path.split("/").pop(), defs[0]);
      await vscode.commands.executeCommand("sysml.diagram.goUp");
      await c.eventually(async () => assert.strictEqual(active().toString(), parent.toString()), "Go Up opens the diagram the user came from");
      assert.strictEqual(vscode.window.tabGroups.activeTabGroup.viewColumn, column, "in the group the user is in");

      answer = (items) => items.find((i) => i.label === "New diagram…") ?? items.find((i) => i.label === "Interconnection View");
      await openInside(parent, calls);
      const made = active();
      assert.strictEqual(mem(made).root, "DrTwo::Centre::calls", "the new diagram is rooted at the usage, not at its definition");
      assert.strictEqual(api.diagram.state(made).pending, true);
      assert.deepStrictEqual(files(), disk, "no file is written");
      for (const f of defs) assert.notStrictEqual(c.tabDirty(uriOf(f)), true, `${f} is not marked changed`);
      assert.strictEqual(c.tabDirty(parent), false);
    })],

    ["The agent steps: open inside, further inside and up twice with the gestures; the path and Go Up in the state; a path level; Properties lists what lies outside and nothing is drawn for it", scenario("DrThree", async ({ parent, calls }) => {
      const disk = files();
      const step = async (uri: vscode.Uri, gesture: Parameters<typeof api.diagram.gesture>[1]) => { await api.diagram.gesture(uri, gesture); };
      const becomes = (uri: vscode.Uri, what: string) => c.eventually(async () => assert.strictEqual(active().toString(), uri.toString(), what), what);
      const labels = (uri: vscode.Uri) => c.eventually(async () => assert.ok(api.diagram.inside(uri) !== undefined, "the page has the path"), "the path was sent").then(() => api.diagram.inside(uri)!.path.map((l) => l.label));

      // Properties: the selected part lists what it connects to and flows, and says where the other end is.
      const listed = async (uri: vscode.Uri) => (await api.diagram.metrics(uri)).properties.relations ?? [];
      await step(parent, { kind: "select", id: calls });
      await c.eventually(async () => {
        const groups = await listed(parent);
        assert.deepStrictEqual(groups.find((g) => g.title === "Connected to")?.rows, ["hq via reportLink"], `Connected to lists hq, which is drawn: ${JSON.stringify(groups)}`);
        assert.ok(groups.some((g) => g.title === "Inside"), "Properties says what is inside");
      }, "Properties lists the connection of the selected part");

      await step(parent, { kind: "openInside", id: calls });
      await c.eventually(async () => assert.notStrictEqual(active().toString(), parent.toString()), "a diagram opened inside calls");
      const one = active();
      assert.strictEqual(mem(one).root, "DrThree::Centre::calls");
      assert.strictEqual(api.diagram.state(one).pending, true, "it is new and unsaved");
      assert.ok((await labels(one)).length >= 2, "the path names the levels");
      assert.strictEqual(api.diagram.inside(one)!.canGoUp, true);
      assert.strictEqual(api.diagram.inside(one)!.unsaved, true);
      // Nothing selected: what the opened usage connects to outside this diagram, listed and not drawn.
      await step(one, { kind: "select", id: nodeOf(one, "DrThree::CallHandling::queue") });
      await step(one, { kind: "key", key: "Escape" });
      await c.eventually(async () => assert.deepStrictEqual((await listed(one)).find((g) => g.title === "Connected to, outside this diagram")?.rows, ["hq via reportLink (outside this diagram)"], JSON.stringify(await listed(one))), "Properties lists the outside connection of the usage");
      assert.ok(!(await api.diagram.metrics(one)).nodes.some((n) => n.text?.startsWith("hq")), "no symbol is drawn for it");

      // Further inside: the inherited queue has parts of its own.
      await c.eventually(async () => assert.ok((await api.diagram.metrics(one)).nodes.length >= 2), "the inside is drawn");
      await step(one, { kind: "openInside", id: nodeOf(one, "DrThree::CallHandling::queue") });
      await c.eventually(async () => assert.notStrictEqual(active().toString(), one.toString()), "a diagram opened inside queue");
      const two = active();
      assert.strictEqual(mem(two).root, "DrThree::CallHandling::queue");
      assert.ok((await labels(two)).length >= 3, "the path has one level more");

      // Up twice: each time the element the user came from is selected and in view.
      await step(two, { kind: "goUp" });
      await selectedInView(one, nodeOf(one, "DrThree::CallHandling::queue"));
      await step(one, { kind: "goUp" });
      await selectedInView(parent, calls);

      // Down again, then straight to the first level through the path.
      await step(parent, { kind: "openInside", id: calls });
      await becomes(one, "the same unsaved diagram opens again, not a second one");
      await step(one, { kind: "openInside", id: nodeOf(one, "DrThree::CallHandling::queue") });
      await becomes(two, "and the same one inside it");
      await labels(two);
      const top = api.diagram.inside(two)!.path.find((l) => l.button)!.label; // the packages above have no diagram: they are text
      assert.strictEqual(top, "Centre");
      await step(two, { kind: "breadcrumb", label: top });
      await becomes(parent, "the path level opens the first diagram");

      // Nothing was written, and closing the new diagrams leaves no file.
      assert.deepStrictEqual(files(), disk, "looking inside wrote no diagram");
      assert.strictEqual(c.tabDirty(parent), false);
    }, (pkg) => `package ${pkg} {\n  part def Queue { part slot; }\n  part def CallHandling {\n    part queue : Queue;\n    part recorder;\n  }\n  part def Centre {\n    part calls : CallHandling;\n    part map;\n    part hq;\n    connection reportLink connect calls to hq;\n  }\n}\n`)],

    ["Enter, Shift+Enter, the marker and a Properties row do what Open Inside and Go Up do; Enter does nothing in the find box or with a tool active; the marker follows the files; Save clears the unsaved state", scenario("DrFour", async ({ parent, calls, notes }) => {
      const def = uriOf("tmp-drfour-def.sysmld");
      const press = (uri: vscode.Uri, shift = false) => api.diagram.gesture(uri, { kind: "key", key: "Enter", ...(shift ? { shift } : {}) });
      const is = (uri: vscode.Uri, what: string) => c.eventually(async () => assert.strictEqual(active().toString(), uri.toString(), what), what, 20000);
      const markers = (want: string[], what: string) => c.eventually(async () => assert.deepStrictEqual(api.diagram.inside(parent)?.markers, want, what), what, 20000);
      const rows = async (uri: vscode.Uri) => ((await api.diagram.metrics(uri)).properties.relations ?? []).flatMap((g) => (g.title === "Inside" ? [] : g.rows));
      const has = (uri: vscode.Uri, row: string) => c.eventually(async () => assert.ok((await rows(uri)).includes(row), `rows: ${JSON.stringify(await rows(uri))}`), `Properties lists ${row}`, 20000);
      const select = async (uri: vscode.Uri, id: string) => {
        await api.diagram.gesture(uri, { kind: "select", id });
        await c.eventually(async () => assert.deepStrictEqual((await api.diagram.metrics(uri)).selected, [id]), "the node is selected");
      };

      // The marker follows the files while the diagram stays open.
      await markers([], "no marker before the definition has a diagram");
      const create = async () => { const r = await viaLm("sysml_create_diagram", { root: "DrFour::CallHandling", kind: "interconnection", path: "tmp-drfour-def.sysmld" }); assert.ok(JSON.parse(r.text).created, r.text); };
      await create();
      await markers([calls], "the marker appears");
      rmSync(def.fsPath);
      await markers([], "the marker disappears");
      await create();
      await markers([calls], "and appears again");
      // The tool may have opened what it made: the steps start from the parent.
      await api.diagram.open(parent);
      await is(parent, "the parent is shown");

      // A double-click on the name of a node with a marker renames it; the node menu lists where the element is shown.
      await api.diagram.gesture(parent, { kind: "dblclick", id: calls, area: "name" });
      await c.eventually(async () => assert.strictEqual((await api.diagram.metrics(parent)).inlineEditor, true), "the inline rename opens");
      assert.strictEqual(active().toString(), parent.toString(), "and no diagram");
      await api.diagram.gesture(parent, { kind: "inline", end: "escape" });
      const listed: string[][] = [];
      const notify = (m: string) => { notes.push(m); };
      api.diagram.setUi({ notify, pick: async (items: PickItem[]) => { listed.push(items.map((i) => i.label)); return undefined; } });
      await api.diagram.gesture(parent, { kind: "contextmenu", id: calls });
      await api.diagram.gesture(parent, { kind: "menuItem", label: "Shown In…" });
      await c.eventually(async () => assert.ok(listed[0]?.includes("tmp-drfour-parent.sysmld"), JSON.stringify(listed)), "Shown In lists the diagrams of the element");
      api.diagram.setUi({ notify, pick: async () => { throw new Error("no question was expected"); } });

      // Not in the find box, and not while a tool is active.
      await select(parent, calls);
      await api.diagram.gesture(parent, { kind: "find", query: "map", presses: 1 });
      await new Promise((r) => setTimeout(r, 500));
      assert.strictEqual(active().toString(), parent.toString(), "Enter in the find box opens nothing");
      await api.diagram.gesture(parent, { kind: "key", key: "Escape" });
      await select(parent, calls);
      await api.diagram.gesture(parent, { kind: "palette", item: "connection" });
      await press(parent);
      await new Promise((r) => setTimeout(r, 500));
      assert.strictEqual(active().toString(), parent.toString(), "Enter with the connection tool opens nothing");
      // Enter chose the source of a line: the first Escape cancels the line, the second the tool.
      await api.diagram.gesture(parent, { kind: "key", key: "Escape" });
      await api.diagram.gesture(parent, { kind: "key", key: "Escape" });

      // Enter and Shift+Enter, then the marker.
      await select(parent, calls);
      await press(parent);
      await is(def, "Enter opens the definition's diagram");
      await c.eventually(async () => assert.strictEqual(api.diagram.inside(def)?.path.at(-1)?.label, "calls : CallHandling"), "the path names the usage it was opened for", 20000);
      await press(def, true);
      await selectedInView(parent, calls);
      await api.diagram.gesture(parent, { kind: "marker", id: calls });
      await is(def, "the marker opens the same diagram");

      // A row whose other end is on the diagram the user came from opens that one; one that is on this diagram is selected here.
      await select(def, nodeOf(def, "DrFour::CallHandling::queue"));
      await api.diagram.gesture(def, { kind: "key", key: "Escape" });
      await has(def, "hq via reportLink (outside this diagram)");
      await api.diagram.gesture(def, { kind: "relationRow", text: "hq via reportLink (outside this diagram)" });
      const hq = nodeOf(parent, "DrFour::Centre::hq");
      await selectedInView(parent, hq);
      await has(parent, "calls via reportLink");
      await api.diagram.gesture(parent, { kind: "relationRow", text: "calls via reportLink" });
      await selectedInView(parent, calls);

      // The other end of `far` is on no diagram: a message, and nothing opens.
      await has(parent, "remote via far (outside this diagram)");
      await api.diagram.gesture(parent, { kind: "relationRow", text: "remote via far (outside this diagram)" });
      await c.eventually(async () => assert.deepStrictEqual(notes, ["No diagram shows DrFour::remote."]), "the message says that no diagram shows it");
      assert.strictEqual(active().toString(), parent.toString());

      // A new diagram is unsaved until it is saved.
      await openInside(parent, hq);
      const made = active();
      await c.eventually(async () => assert.strictEqual(api.diagram.inside(made)?.unsaved, true), "the new diagram is unsaved", 20000);
      await vscode.commands.executeCommand("workbench.action.files.save");
      await c.eventually(async () => assert.strictEqual(api.diagram.inside(made)?.unsaved, false), "saving takes the notice away", 20000);
      assert.ok(files().includes(made.path.split("/").pop()!), "the file is written");
    }, (pkg) => `package ${pkg} {\n  part def CallHandling {\n    part queue;\n    part recorder;\n  }\n  part def Centre {\n    part calls : CallHandling;\n    part map;\n    part hq { part desk; }\n    connection reportLink connect calls to hq;\n    connection far connect calls to remote;\n  }\n  part remote;\n}\n`)],
  ];
}
