import * as assert from "node:assert";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import type { DiagramDoc, PickItem } from "./index.js";
import { waitSettled } from "./settled.js";
import type { Ctx } from "./diagram-interaction.js";

type Test = [name: string, fn: () => Promise<void>];

const FLEET = `package Fleet {
  port def Radar;
  part def Engine;
  part def Ship { port beacon : Radar; }
  part def Frigate :> Ship {
    attribute mass;
    part engine : Engine;
    port radarPort : Radar;
  }
  part def Destroyer :> Frigate;
}
`;

/** Architecture tools: showing content (parts and ports, related elements, copy and paste) and layout and style (align, compartments, legend, aspects). */
let alignRun = 0;
export function architectureTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const doc = (name: string): DiagramDoc => api.diagram.state(uriOf(name)).doc as DiagramDoc;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (cond: () => boolean | Promise<boolean>, ms: number, what: string) => {
    const end = performance.now() + ms;
    while (!(await cond())) {
      if (performance.now() > end) assert.fail(`timed out waiting for: ${what}`);
      await sleep(25);
    }
  };
  const sysmlBytes = () => new Map(readdirSync(folder.fsPath).filter((f) => f.endsWith(".sysml") && f !== ".sysml" && !f.startsWith("tmp-")).map((f) => [f, readFileSync(path.join(folder.fsPath, f))] as const));
  const diagramText = (d: object) => JSON.stringify(d, null, 2) + "\n";
  const has = (f: string, ref: string) => doc(f).nodes.some((n) => n.ref === ref);
  const close = async () => {
    await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  };

  /** Run `fn` with a model file and the given diagrams written; everything is removed afterwards and the real model files must be unchanged. */
  const withFleet = (diagrams: Record<string, object>, fn: () => Promise<void>, opts: { model?: string; changesModel?: boolean } = {}) => async () => {
    const before = sysmlBytes();
    const model = "tmp-fleet.sysml";
    const text = opts.model ?? FLEET;
    writeFileSync(uriOf(model).fsPath, text);
    await vscode.workspace.openTextDocument(uriOf(model));
    // The previous test's Fleet::Frigate may still be indexed: wait for this test's own text.
    await waitFor(() => [...text.matchAll(/\bdef (\w+)/g)].every((m) => api.model.index.findByQualifiedName(`Fleet::${m[1]}`).length > 0), 30000, "every definition of this test's model is indexed");
    for (const [name, d] of Object.entries(diagrams)) writeFileSync(uriOf(name).fsPath, diagramText({ version: 1, sources: [model], edges: [], ...d }));
    try {
      await fn();
      assert.deepStrictEqual(api.diagram.errors(), [], "no webview errors");
      if (!opts.changesModel) assert.strictEqual(readFileSync(uriOf(model).fsPath, "utf8"), text, "the model text is unchanged");
    } finally {
      api.diagram.setUi(undefined);
      await close();
      for (const name of [...Object.keys(diagrams), model]) rmSync(uriOf(name).fsPath, { force: true });
      const now = sysmlBytes();
      assert.deepStrictEqual([...now.keys()], [...before.keys()]);
      // Wait until the workspace no longer lists the temp files, so they cannot leak into later tests.
      const names = new Set([...Object.keys(diagrams), model]);
      const listed = async () => {
        const r = await vscode.lm.invokeTool("sysml_list_diagrams", { toolInvocationToken: undefined, input: {} });
        const text = r.content.map((p) => (p instanceof vscode.LanguageModelTextPart ? p.value : "")).join("");
        return (JSON.parse(text) as { diagrams: { path: string }[] }).diagrams.some((d) => names.has(d.path));
      };
      for (let i = 0; i < 600 && (await listed()); i++) await new Promise((r) => setTimeout(r, 25));
    }
  };
  const open = async (f: string) => {
    await api.diagram.open(uriOf(f));
    await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(f))).nodes.length > 0), `${f} rendered`);
  };
  const dirty = (f: string) => api.diagram.state(uriOf(f)).dirty;
  const selectNodes = async (f: string, ids: string[]) => {
    await api.diagram.gesture(uriOf(f), { kind: "select", id: ids[0]! });
    for (const id of ids.slice(1)) await api.diagram.gesture(uriOf(f), { kind: "select", id, shift: true });
    await waitFor(() => doc(f) !== undefined, 1000, "doc");
  };
  const selectionKey = () => Promise.resolve(api.diagram.selectionKey());
  const nodeBox = async (f: string, id: string) => (await api.diagram.metrics(uriOf(f))).nodes.find((n) => n.id === id)!;
  const pngWidth = (b64: string) => Buffer.from(b64, "base64").readUInt32BE(16);

  return [
    ["Show/Hide Parts and Ports ticks a port onto the border of the node and unticking a part removes only its node, with the model text unchanged", withFleet({
      "tmp-fleet-ic.sysmld": { kind: "interconnection", root: "Fleet::Frigate", nodes: [{ id: "n1", ref: "Fleet::Frigate", x: 40, y: 40, w: 300, h: 220 }, { id: "n2", ref: "Fleet::Frigate::engine", parent: "n1", x: 20, y: 60, w: 120, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-ic.sysmld";
      await open(f);
      let offered: PickItem[] = [];
      let tick = ["engine", "radarPort"];
      api.diagram.setUi({ pickMany: async (items: PickItem[]) => { offered = items; return items.filter((i) => tick.includes(i.label)); } });
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n1" });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "showHideMembers" });
      await waitFor(() => has(f, "Fleet::Frigate::radarPort"), 10000, "radarPort is drawn");
      assert.deepStrictEqual(offered.map((i) => [i.label, (i as { picked?: boolean }).picked]), [["engine", true], ["radarPort", false], ["beacon", false]], "own and inherited ones are listed, the drawn one ticked");
      assert.match(offered[2]!.description ?? "", /inherited from Ship/);
      assert.strictEqual(doc(f).nodes.find((n) => n.ref === "Fleet::Frigate::radarPort")!.parent, "n1");
      assert.strictEqual(dirty(f), true, "a layout edit dirties the diagram");
      await c.eventually(async () => assert.strictEqual((await api.diagram.metrics(uriOf(f))).portsOffBorder, 0, "the port sits on the border"), "ports on the border");
      assert.ok((await api.diagram.metrics(uriOf(f))).nodes.some((n) => n.shape === "port"), "drawn as a port");
      // Hide a part: unticked.
      tick = ["radarPort"];
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "showHideMembers" });
      await waitFor(() => !has(f, "Fleet::Frigate::engine"), 10000, "engine leaves the diagram");
      assert.ok(has(f, "Fleet::Frigate::radarPort") && has(f, "Fleet::Frigate"));
      assert.strictEqual(api.model.index.findByQualifiedName("Fleet::Frigate::engine").length, 1, "engine stays in the model");
    })],

    ["Visibility: Hide, Fade and Pin from the node menu, the filter menu, Show Hidden, icons and inherited toggles and Expose Package change only the diagram file's unsaved state; a pinned node keeps its place on Auto-layout", withFleet({
      "tmp-fleet-vis.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Frigate", x: 300, y: 40, w: 160, h: 80 },
        { id: "n3", ref: "Fleet::Engine", x: 700, y: 500, w: 140, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-vis.sysmld";
      const onDisk = readFileSync(uriOf(f).fsPath, "utf8");
      await open(f);
      const style = (id: string) => (doc(f).nodes.find((n) => n.id === id) as { style?: Record<string, unknown> }).style ?? {};
      const messages: string[] = [];
      api.diagram.setUi({ notify: (m: string) => { messages.push(m); } });

      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n2" });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n2", action: "fade" });
      await waitFor(() => style("n2").faded === true, 10000, "n2 is faded");
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n3" });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n3", action: "pin" });
      await waitFor(() => style("n3").pinned === true, 10000, "n3 is pinned");
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n1" });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "hide" });
      await waitFor(() => style("n1").hidden === true, 10000, "n1 is hidden");
      await c.eventually(async () => assert.ok(!(await api.diagram.metrics(uriOf(f))).nodes.some((n) => n.id === "n1"), "a hidden node is not drawn"), "n1 not drawn");
      assert.strictEqual(dirty(f), true, "a view edit dirties the diagram");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk, "nothing is saved");

      // Auto-layout keeps the pinned node where it is.
      await vscode.commands.executeCommand("sysml.diagram.autoLayout");
      await waitFor(() => doc(f).nodes.find((n) => n.id === "n2")!.x !== 300 || doc(f).nodes.find((n) => n.id === "n2")!.y !== 40, 10000, "the others are laid out again");
      const n3 = doc(f).nodes.find((n) => n.id === "n3")!;
      assert.deepStrictEqual([n3.x, n3.y], [700, 500], "the pinned node did not move");

      // Show Hidden brings n1 back; Unpin and Unfade clear the flags.
      await vscode.commands.executeCommand("sysml.diagram.showHiddenNodes");
      await waitFor(() => style("n1").hidden === undefined, 10000, "n1 is shown");
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n3" });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n3", action: "unpin" });
      await waitFor(() => style("n3").pinned === undefined, 10000, "n3 is unpinned");

      // Filter menu: every "part def" node is faded.
      api.diagram.setUi({ notify: (m: string) => { messages.push(m); }, pick: async (items: PickItem[]) => items.find((i) => i.label === "part def") ?? items.find((i) => i.label === "Fade") });
      await vscode.commands.executeCommand("sysml.diagram.filterNodes");
      await waitFor(() => style("n1").faded === true && style("n3").faded === true, 10000, "the filter faded every part def");

      // Selection by kind.
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n1" });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "selectSameKind" });
      await c.eventually(async () => assert.strictEqual((await api.diagram.metrics(uriOf(f))).selected.length, 3, "all three part defs are selected"), "selected by kind");

      // Icons and inherited members.
      await vscode.commands.executeCommand("sysml.diagram.toggleIcons");
      await waitFor(() => (doc(f) as { style?: Record<string, unknown> }).style?.icons === true, 10000, "icons on");
      await vscode.commands.executeCommand("sysml.diagram.toggleInherited");
      await waitFor(() => (doc(f) as { style?: Record<string, unknown> }).style?.hideInherited === true, 10000, "inherited hidden");
      await vscode.commands.executeCommand("sysml.diagram.toggleIcons");
      await waitFor(() => (doc(f) as { style?: Record<string, unknown> }).style?.icons === undefined, 10000, "icons off");

      // Display Paths needs two selected nodes.
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n1" });
      await vscode.commands.executeCommand("sysml.diagram.displayPaths");
      await waitFor(() => messages.some((m) => /two or more/.test(m)), 10000, "a message asks for two nodes");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk, "the diagram file on disk is still the original");
    })],

    ["sysml_diagram_view and sysml_layout_diagram through the language-model tools: an open diagram is changed in memory, a closed one is written to its file, and a pinned node keeps its place; the toolbar View menu turns icons on", withFleet({
      "tmp-fleet-viewtool.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Frigate", x: 300, y: 40, w: 160, h: 80 },
        { id: "n3", ref: "Fleet::Engine", x: 700, y: 500, w: 140, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-viewtool.sysmld";
      const onDisk = () => readFileSync(uriOf(f).fsPath, "utf8");
      const original = onDisk();
      const tool = async (name: string, input: object) => {
        const r = await vscode.lm.invokeTool(name, { toolInvocationToken: undefined, input });
        const text = r.content.map((p) => (p instanceof vscode.LanguageModelTextPart ? p.value : "")).join("");
        return JSON.parse(text) as { applied?: string; edit?: string };
      };
      const stored = () => JSON.parse(onDisk()) as { nodes: { id: string; x?: number; y?: number; style?: Record<string, unknown> }[]; style?: Record<string, unknown> };
      const style = (id: string) => (doc(f).nodes.find((n) => n.id === id) as { style?: Record<string, unknown> }).style ?? {};

      // Open: the tool is an undoable edit that stays in memory.
      await open(f);
      const r1 = await tool("sysml_diagram_view", { path: f, hide: ["n1"], fade: ["n2"], pin: ["n3"], icons: true });
      assert.strictEqual(r1.applied, "editor");
      await waitFor(() => style("n1").hidden === true && style("n2").faded === true && style("n3").pinned === true, 10000, "the view state is set in the editor");
      assert.strictEqual(dirty(f), true);
      assert.strictEqual(onDisk(), original, "an open diagram is not written");
      assert.strictEqual(style("n1").hidden, true);

      // The toolbar View menu: clicking View and then Icons turns icons off again.
      await api.diagram.gesture(uriOf(f), { kind: "toolbar", label: "View" });
      await api.diagram.gesture(uriOf(f), { kind: "menuItem", label: "Icons" });
      await waitFor(() => (doc(f) as { style?: Record<string, unknown> }).style?.icons === undefined, 10000, "the View menu turned icons off");

      // Save, close, then lay out the closed diagram: the pinned node keeps its place.
      await api.diagram.save(uriOf(f));
      await waitFor(() => stored().nodes.find((n) => n.id === "n3")?.style?.pinned === true, 15000, "the saved file carries the pin");
      await close();
      const n2 = stored().nodes.find((n) => n.id === "n2")!;
      const r2 = await tool("sysml_layout_diagram", { path: f, force: true });
      assert.strictEqual(r2.applied, "file");
      const nodes = stored().nodes;
      assert.deepStrictEqual([nodes.find((n) => n.id === "n3")!.x, nodes.find((n) => n.id === "n3")!.y], [700, 500], "the pinned node did not move");
      const moved = nodes.find((n) => n.id === "n2")!;
      assert.ok(typeof moved.x === "number" && (moved.x !== n2.x || moved.y !== n2.y), "an unpinned node was laid out again");

      // Closed: the view tool writes the file.
      const r3 = await tool("sysml_diagram_view", { path: f, show: ["n1"], unpin: ["n3"], icons: true });
      assert.strictEqual(r3.applied, "file");
      await waitFor(() => stored().nodes.find((n) => n.id === "n1")?.style?.hidden === undefined && stored().style?.icons === true, 15000, "the closed diagram's file was written");
      assert.strictEqual(stored().nodes.find((n) => n.id === "n3")!.style?.pinned, undefined);

      // Frame, banner and node style through the same tool; a style on a node does not touch the pin mark's colours (it is drawn apart).
      const r4 = await tool("sysml_diagram_view", { path: f, frame: { title: "Fleet", kind: "bdd" }, banner: "UNCLASSIFIED", style: { nodes: ["n2"], fill: "#102030", bold: true } });
      assert.strictEqual(r4.applied, "file");
      await waitFor(() => { const t = JSON.parse(onDisk()) as { frame?: { title?: string }; banner?: string; nodes: { id: string; style?: { fill?: string } }[] }; return t.frame?.title === "Fleet" && t.banner === "UNCLASSIFIED" && t.nodes.find((n) => n.id === "n2")?.style?.fill === "#102030"; }, 15000, "the closed diagram's file carries the frame, banner and style");
    })],

    ["Frame, banner and node style are set from commands and the node menu, stay unsaved while the model is edited, and are restored after Save and reopen", withFleet({
      "tmp-fleet-style.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Engine", x: 300, y: 40, w: 160, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-style.sysmld";
      const onDisk = readFileSync(uriOf(f).fsPath, "utf8");
      await open(f);
      const d = () => doc(f) as unknown as { frame?: { title?: string; kind?: string; legend?: string }; banner?: string; nodes: { id: string; ref?: string; style?: Record<string, unknown> }[] };
      const answers: (string | undefined)[] = [];
      const messages: string[] = [];
      api.diagram.setUi({
        notify: (m: string) => { messages.push(m); },
        input: async () => answers.shift(),
        pick: async (items: PickItem[]) => { const want = answers.shift(); return items.find((i) => i.label === want); },
      });
      answers.push("Fleet overview", "bdd");
      await vscode.commands.executeCommand("sysml.diagram.setFrame");
      await waitFor(() => d().frame?.title === "Fleet overview" && d().frame?.kind === "bdd", 10000, "the frame is set");
      answers.push("Legend text");
      await vscode.commands.executeCommand("sysml.diagram.setLegend");
      await waitFor(() => d().frame?.legend === "Legend text" && d().frame?.title === "Fleet overview", 10000, "the legend is set");
      answers.push("UNCLASSIFIED");
      await vscode.commands.executeCommand("sysml.diagram.setBanner");
      await waitFor(() => d().banner === "UNCLASSIFIED", 10000, "the banner is set");
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n1" });
      answers.push("Fill", "Blue");
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "nodeStyle" });
      await waitFor(() => d().nodes.find((n) => n.id === "n1")!.style?.fill === "#64b5f6", 10000, "the fill is set");
      // #789: the webview paints the fill (the CSP blocks inline style attributes; the CSSOM is allowed).
      await waitFor(async () => (await api.diagram.metrics(uriOf(f))).nodeFills["n1"] === "rgb(100, 181, 246)", 10000, "the webview paints the chosen fill");
      answers.push("Font colour", "Custom...", "red");
      await vscode.commands.executeCommand("sysml.diagram.styleNodes");
      await waitFor(() => (d().nodes.find((n) => n.id === "n1")!.style?.font as { color?: string } | undefined)?.color === "red", 10000, "the font colour is set");
      answers.push("Fill", "Custom...", "<bad>");
      await vscode.commands.executeCommand("sysml.diagram.styleNodes");
      await waitFor(() => messages.some((m) => /not a colour/.test(m)), 10000, "an invalid colour is refused");
      assert.strictEqual(d().nodes.find((n) => n.id === "n1")!.style?.fill, "#64b5f6", "the fill is unchanged");
      assert.strictEqual(dirty(f), true, "style edits dirty the diagram");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk, "nothing is saved");

      // A model edit (renaming the node's element) is saved at once; the diagram file is not.
      await api.diagram.gesture(uriOf(f), { kind: "dblclick", id: "n2" });
      await api.diagram.gesture(uriOf(f), { kind: "inline", text: "Motor", end: "enter" });
      await waitSettled(uriOf("tmp-fleet.sysml"), { present: ["part def Motor"] }, 15000, "the model rename is saved");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk, "a model edit does not save the diagram file");
      assert.strictEqual(dirty(f), true, "the diagram is still unsaved");

      await api.diagram.save(uriOf(f));
      await waitSettled(uriOf(f), { present: ["UNCLASSIFIED", "Fleet overview", "#64b5f6"] }, 15000, "the saved file carries frame, banner and style");
      await close();
      await open(f);
      assert.deepStrictEqual([d().frame, d().banner, d().nodes.find((n) => n.id === "n1")!.style], [{ title: "Fleet overview", kind: "bdd", legend: "Legend text" }, "UNCLASSIFIED", { fill: "#64b5f6", font: { color: "red" } }], "restored after reopen");
      answers.push("");
      await vscode.commands.executeCommand("sysml.diagram.setBanner");
      await waitFor(() => d().banner === undefined, 10000, "an empty banner removes it");
    }, { changesModel: true })],

    ["Expose Package draws the package members, and recursive also the nested ones; the setting is stored in the diagram and the model is unchanged", withFleet({
      "tmp-fleet-expose.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-expose.sysmld";
      await open(f);
      const answers: string[] = ["Fleet::Sub", "Direct members only"];
      const seen: string[] = [];
      api.diagram.setUi({ notify: (m: string) => { seen.push("N:" + m); }, pick: async (items: PickItem[]) => { seen.push(items.map((i) => i.label).join("|")); const want = answers.shift(); return items.find((i) => i.label === want); } });
      await vscode.commands.executeCommand("sysml.diagram.exposePackage");
      await waitFor(() => has(f, "Fleet::Sub::p1") && has(f, "Fleet::Sub::Inner"), 10000, `the direct members are drawn (${seen.join(" // ")})`);
      assert.ok(!has(f, "Fleet::Sub::Inner::p2"), "nested members are not drawn without recursive");
      assert.deepStrictEqual((doc(f) as { style?: Record<string, unknown> }).style, { expose: "Fleet::Sub" });
      answers.push("Fleet::Sub", "Recursive");
      await vscode.commands.executeCommand("sysml.diagram.exposePackage");
      await waitFor(() => has(f, "Fleet::Sub::Inner::p2"), 10000, "the nested members are drawn");
      assert.deepStrictEqual((doc(f) as { style?: Record<string, unknown> }).style, { expose: "Fleet::Sub", recursive: true });
      assert.strictEqual(dirty(f), true);
    }, { model: FLEET.replace(/\}\n$/, "  package Sub { part p1 : Engine; package Inner { part p2 : Engine; } }\n}\n") })],

    ["Display Related Elements adds only the picked kind, and says so when everything related is already drawn", withFleet({
      "tmp-fleet-gen.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Frigate", x: 40, y: 40, w: 160, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-gen.sysmld";
      await open(f);
      const messages: string[] = [];
      let offered: string[] = [];
      api.diagram.setUi({
        notify: (m: string) => { messages.push(m); },
        pickMany: async (items: PickItem[]) => { offered = items.map((i) => i.label); return items.filter((i) => i.label === "Specialization"); },
      });
      await api.diagram.gesture(uriOf(f), { kind: "select", id: "n1" });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "displayRelated" });
      await waitFor(() => has(f, "Fleet::Ship") && has(f, "Fleet::Destroyer"), 10000, "the general and specific definitions are added");
      assert.ok(offered.includes("Specialization"), `the kinds present are offered: ${offered}`);
      assert.ok(!has(f, "Fleet::Engine") && !has(f, "Fleet::Radar"), "only the picked kind is followed");
      await c.eventually(async () => {
        const m = await api.diagram.metrics(uriOf(f));
        assert.ok(m.edges.length >= 2, "lines are drawn between them");
      }, "specialization lines");
      // Nothing to add: take every kind, then ask again.
      api.diagram.setUi({ notify: (m: string) => { messages.push(m); }, pickMany: async (items: PickItem[]) => items });
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "displayRelated" });
      await waitFor(() => has(f, "Fleet::Frigate::engine"), 10000, "the other kinds are added when asked");
      const settled = JSON.stringify(doc(f));
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "displayRelated" });
      await waitFor(() => messages.some((m) => /already drawn/.test(m)), 10000, "a message says everything related is drawn");
      assert.strictEqual(JSON.stringify(doc(f)), settled, "nothing changed");
    })],

    ["Find in diagram: Ctrl+F opens the find box, Enter steps to the second match, then wraps around; the file and the model are untouched", withFleet({
      "tmp-fleet-find.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }, { id: "n2", ref: "Fleet::Frigate", x: 40, y: 200, w: 160, h: 60 }, { id: "n3", ref: "Fleet::Destroyer", x: 400, y: 200, w: 160, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-find.sysmld";
      await open(f);
      const before = readFileSync(uriOf(f).fsPath, "utf8");
      const sel = async () => (await api.diagram.metrics(uriOf(f))).selected;
      await api.diagram.gesture(uriOf(f), { kind: "key", key: "f", ctrl: true });
      await api.diagram.gesture(uriOf(f), { kind: "find", query: "r", presses: 1 });
      await c.eventually(async () => assert.deepStrictEqual(await sel(), ["n2"]), "the first match is selected");
      await api.diagram.gesture(uriOf(f), { kind: "find", query: "r", presses: 1 });
      await c.eventually(async () => assert.deepStrictEqual(await sel(), ["n3"]), "Enter again selects the second match");
      await api.diagram.gesture(uriOf(f), { kind: "find", query: "r", presses: 1 });
      await c.eventually(async () => assert.deepStrictEqual(await sel(), ["n2"]), "the search wraps around to the first match");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), before, "the diagram file is untouched");
      assert.strictEqual(dirty(f), false);
    })],

    ["copying two nodes and pasting in another diagram adds nodes for the same elements; elements already drawn are skipped", withFleet({
      "tmp-fleet-a.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }, { id: "n2", ref: "Fleet::Frigate", x: 40, y: 200, w: 160, h: 60 }] },
      "tmp-fleet-b.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Engine", x: 40, y: 40, w: 160, h: 60 }] },
      "tmp-fleet-c.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 300, y: 40, w: 160, h: 60 }] },
    }, async () => {
      const a = "tmp-fleet-a.sysmld", b = "tmp-fleet-b.sysmld", cc = "tmp-fleet-c.sysmld";
      await open(a);
      await api.diagram.gesture(uriOf(a), { kind: "select", id: "n1" });
      await api.diagram.gesture(uriOf(a), { kind: "select", id: "n2", shift: true });
      await api.diagram.gesture(uriOf(a), { kind: "key", key: "c", ctrl: true });
      await sleep(200);
      await open(b);
      await api.diagram.gesture(uriOf(b), { kind: "key", key: "v", ctrl: true });
      await waitFor(() => has(b, "Fleet::Ship") && has(b, "Fleet::Frigate"), 10000, "both elements are pasted");
      assert.strictEqual(doc(b).nodes.length, 3);
      const ship = doc(b).nodes.find((n) => n.ref === "Fleet::Ship")!;
      // Offset from the copied position (40, 40) and clear of Engine (40, 40, 160 x 60).
      assert.ok(ship.x! >= 80 && ship.y! >= 80, "offset from the copied position");
      const eng = { x: 40, y: 40, w: 160, h: 60 };
      assert.ok(!(ship.x! < eng.x + eng.w && eng.x < ship.x! + (ship.w ?? 160) && ship.y! < eng.y + eng.h && eng.y < ship.y! + (ship.h ?? 100)), "clear of the existing node");
      assert.strictEqual(dirty(b), true);
      assert.ok(!dirty(a), "the source diagram is untouched");
      await open(cc);
      await api.diagram.gesture(uriOf(cc), { kind: "key", key: "v", ctrl: true });
      await waitFor(() => has(cc, "Fleet::Frigate"), 10000, "the missing one is pasted");
      assert.strictEqual(doc(cc).nodes.filter((n) => n.ref === "Fleet::Ship").length, 1, "the drawn one is not duplicated");
      assert.strictEqual(doc(cc).nodes.length, 2);
    })],
    ["Align Left puts the left edges of three selected nodes at the leftmost as one layout edit, and the distribute commands need three nodes", withFleet({
      "tmp-fleet-align.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 120, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Frigate", x: 40, y: 200, w: 160, h: 60 },
        { id: "n3", ref: "Fleet::Destroyer", x: 300, y: 360, w: 160, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-align.sysmld";
      await open(f);
      // TEMPORARY (#1075): sweep the moment of the first click over the 300 ms after which the tree restores a lost selection.
      const wait = (alignRun++ * 5) % 250;
      console.log(`[sel1075] ${Date.now()} run ${alignRun} waits ${wait} ms`);
      await sleep(wait);
      await selectNodes(f, ["n1", "n2", "n3"]);
      await c.eventually(async () => assert.strictEqual(await selectionKey(), 3, "the selection size is a context key"), "three selected");
      await vscode.commands.executeCommand("sysml.diagram.alignLeft");
      await waitFor(() => doc(f).nodes.every((n) => n.x === 40), 10000, "left edges are equal");
      assert.deepStrictEqual(doc(f).nodes.map((n) => n.y), [40, 200, 360], "only x changes");
      assert.strictEqual(dirty(f), true, "a layout edit");
      for (const id of ["n1", "n2", "n3"]) assert.strictEqual((await nodeBox(f, id)).x, 40);
      // Two selected: align is available, distribute is not (its enablement needs three).
      await selectNodes(f, ["n1", "n2"]);
      await c.eventually(async () => assert.strictEqual(await selectionKey(), 2), "two selected");
      const before = JSON.stringify(doc(f));
      await vscode.commands.executeCommand("sysml.diagram.distributeVertically");
      await sleep(400);
      assert.strictEqual(JSON.stringify(doc(f)), before, "distribute does nothing with two nodes");
      const pkg = vscode.extensions.all.map((e) => (e.packageJSON as { contributes?: { commands?: { command: string; enablement?: string }[] } }).contributes?.commands ?? []).find((cs) => cs.some((x) => x.command === "sysml.diagram.alignLeft"))!;
      assert.match(pkg.find((x) => x.command === "sysml.diagram.distributeVertically")!.enablement!, /diagramSelection >= 3/);
      assert.match(pkg.find((x) => x.command === "sysml.diagram.alignTop")!.enablement!, /diagramSelection >= 2/);
    })],

    ["Arrange in Row, Column and Grid and Same Width, Height and Size act on the selected nodes as layout edits only: the diagram stays unsaved on disk and the model text is unchanged", withFleet({
      "tmp-fleet-arrange.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 300, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Frigate", x: 40, y: 240, w: 200, h: 80 },
        { id: "n3", ref: "Fleet::Destroyer", x: 600, y: 400, w: 120, h: 100 },
        { id: "n4", ref: "Fleet::Engine", x: 20, y: 600, w: 140, h: 70 },
      ] },
    }, async () => {
      const f = "tmp-fleet-arrange.sysmld";
      const onDisk = readFileSync(uriOf(f).fsPath, "utf8");
      await open(f);
      const all = ["n1", "n2", "n3", "n4"];
      const boxes = () => Object.fromEntries(doc(f).nodes.map((n) => [n.id, n]));
      await selectNodes(f, all);
      await c.eventually(async () => assert.strictEqual(await selectionKey(), 4, "four selected"), "four selected");
      const before = boxes();
      const top = Math.min(...all.map((id) => before[id]!.y!)), left = Math.min(...all.map((id) => before[id]!.x!));
      await vscode.commands.executeCommand("sysml.diagram.arrangeRow");
      await waitFor(() => all.every((id) => boxes()[id]!.y === top), 10000, "the tops are equal");
      const row = [...all].sort((a, b) => boxes()[a]!.x! - boxes()[b]!.x!);
      assert.deepStrictEqual(row, ["n4", "n2", "n1", "n3"], "the left-to-right order is the previous one");
      assert.strictEqual(boxes()[row[0]!]!.x, left);
      const drawn = async () => Object.fromEntries((await api.diagram.metrics(uriOf(f))).nodes.map((n) => [n.id, n]));
      const d1 = await drawn();
      for (let i = 1; i < row.length; i++) assert.strictEqual(boxes()[row[i]!]!.x, boxes()[row[i - 1]!]!.x! + d1[row[i - 1]!]!.w + 24, "a 24 px gap (drawn widths)");
      assert.strictEqual(dirty(f), true, "a layout edit dirties the diagram");

      await vscode.commands.executeCommand("sysml.diagram.arrangeColumn");
      await waitFor(() => all.every((id) => boxes()[id]!.x === left), 10000, "the lefts are equal");
      const col = [...all].sort((a, b) => boxes()[a]!.y! - boxes()[b]!.y!);
      const d2 = await drawn();
      for (let i = 1; i < col.length; i++) assert.strictEqual(boxes()[col[i]!]!.y, boxes()[col[i - 1]!]!.y! + d2[col[i - 1]!]!.h + 24, "a 24 px gap (drawn heights)");

      await vscode.commands.executeCommand("sysml.diagram.arrangeGrid");
      await waitFor(() => new Set(all.map((id) => boxes()[id]!.x)).size === 2 && new Set(all.map((id) => boxes()[id]!.y)).size === 2, 10000, "two columns and two rows");

      // The same through the context menu of a node (the real menu handler).
      await api.diagram.gesture(uriOf(f), { kind: "contextmenu", id: "n1" });
      await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(f))).menu.includes("Same Size"), "the menu offers Same Size"), "menu open");
      const same = async (k: "w" | "h") => new Set(Object.values(await drawn()).map((n) => n[k])).size === 1;
      await api.diagram.gesture(uriOf(f), { kind: "menuItem", label: "Same Width" });
      await c.eventually(async () => assert.ok(await same("w"), "one drawn width"), "same width");
      const w1 = (await drawn()).n1!.w;
      assert.ok(w1 >= 200, "the widest");
      await vscode.commands.executeCommand("sysml.diagram.sameHeight");
      await c.eventually(async () => assert.ok(await same("h"), "one drawn height"), "same height");
      assert.strictEqual((await drawn()).n1!.w, w1, "the width is kept");
      await vscode.commands.executeCommand("sysml.diagram.sameSize");
      await c.eventually(async () => assert.ok((await same("w")) && (await same("h")), "one size"), "same size");
      assert.strictEqual(dirty(f), true);

      // Two selected: arrange is available; one selected: it is not.
      const pkg = vscode.extensions.all.map((e) => (e.packageJSON as { contributes?: { commands?: { command: string; enablement?: string }[] } }).contributes?.commands ?? []).find((cs) => cs.some((x) => x.command === "sysml.diagram.arrangeRow"))!;
      assert.match(pkg.find((x) => x.command === "sysml.diagram.arrangeGrid")!.enablement!, /diagramSelection >= 2/);
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk, "the diagram file was not saved by any of it");
    })],

    ["the palette search lists only the tools whose name matches, and clearing it lists all again, without touching the diagram", withFleet({
      "tmp-fleet-search.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-search.sysmld";
      const onDisk = readFileSync(uriOf(f).fsPath, "utf8");
      await open(f);
      const palette = async () => (await api.diagram.metrics(uriOf(f))).palette;
      const full = await palette();
      assert.ok(full.length > 4, `the palette lists tools: ${full.join(", ")}`);
      const word = full.find((l) => /^[A-Za-z]{4,}/.test(l))!.slice(0, 4).toLowerCase();
      await api.diagram.gesture(uriOf(f), { kind: "paletteSearch", text: word.toUpperCase() });
      await c.eventually(async () => {
        const m = await api.diagram.metrics(uriOf(f));
        assert.strictEqual(m.paletteSearch, word.toUpperCase());
        assert.deepStrictEqual(m.palette, full.filter((l) => l.toLowerCase().includes(word)), "only the matching tools, whatever the case");
        assert.ok(m.palette.length > 0 && m.palette.length < full.length);
      }, "the palette is filtered");
      await api.diagram.gesture(uriOf(f), { kind: "paletteSearch", text: "no such tool zzz" });
      await c.eventually(async () => assert.deepStrictEqual(await palette(), []), "nothing matches");
      await api.diagram.gesture(uriOf(f), { kind: "paletteSearch", text: "" });
      await c.eventually(async () => assert.deepStrictEqual(await palette(), full), "clearing lists all tools");
      assert.strictEqual(dirty(f), false, "searching edits nothing");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk);
    })],

    ["the Snap toggle turns grid snapping off and on, and the Guides toggle draws helper lines that pull a dragged node onto a neighbour; neither saves anything", withFleet({
      "tmp-fleet-snap.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Frigate", x: 403, y: 300, w: 160, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-snap.sysmld";
      const onDisk = readFileSync(uriOf(f).fsPath, "utf8");
      await open(f);
      const metrics = () => api.diagram.metrics(uriOf(f));
      assert.deepStrictEqual([(await metrics()).snap, (await metrics()).helperLines], [true, false], "snap on and guides off by default");
      // Snap on: 40 + 13 is rounded to the 8 px grid.
      await api.diagram.gesture(uriOf(f), { kind: "drag", id: "n1", dx: 13, dy: 0 });
      await c.eventually(async () => assert.strictEqual((await nodeBox(f, "n1")).x, 56), "snapped to 56");
      // The command turns it off; the next move is exact.
      await vscode.commands.executeCommand("sysml.diagram.toggleSnap");
      await c.eventually(async () => assert.strictEqual((await metrics()).snap, false), "snap is off");
      await api.diagram.gesture(uriOf(f), { kind: "drag", id: "n1", dx: 13, dy: 0 });
      await c.eventually(async () => assert.strictEqual((await nodeBox(f, "n1")).x, 69), "moved exactly");
      // The toolbar toggle (the gesture clicks the button) turns it on again, and the state survives the layout edits above.
      await api.diagram.gesture(uriOf(f), { kind: "snap", on: true });
      await c.eventually(async () => assert.strictEqual((await metrics()).snap, true), "snap is on again");

      // Helper lines: on, hold a drag whose left edge is 3 px short of n2's, and a line is drawn.
      await api.diagram.gesture(uriOf(f), { kind: "helperLines", on: true });
      await c.eventually(async () => assert.strictEqual((await metrics()).helperLines, true), "guides on");
      const n1 = await nodeBox(f, "n1");
      await api.diagram.gesture(uriOf(f), { kind: "dragHold", id: "n1", dx: 400 - n1.x, dy: 200 });
      await c.eventually(async () => assert.ok((await metrics()).guides > 0, "a helper line is drawn while dragging"), "guide drawn");
      await api.diagram.gesture(uriOf(f), { kind: "dragEnd" });
      await c.eventually(async () => { const m = await metrics(); assert.strictEqual(m.guides, 0, "no line after the release"); assert.strictEqual((await nodeBox(f, "n1")).x, 403, "pulled onto n2's left edge"); }, "released and aligned");
      await vscode.commands.executeCommand("sysml.diagram.toggleHelperLines");
      await c.eventually(async () => assert.strictEqual((await metrics()).helperLines, false), "guides off through the command");
      assert.strictEqual(dirty(f), true, "moves are layout edits");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk, "the diagram file was not saved");
    })],

    ["while a node is dragged the containers that can take it are outlined and the others faded; releasing over a faded one, or cancelling, changes neither the model nor the layout", withFleet({
      "tmp-fleet-drop.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::loose", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::group", x: 300, y: 40, w: 260, h: 140 },
        { id: "n3", ref: "Fleet::doIt", x: 300, y: 300, w: 260, h: 140 },
      ] },
    }, async () => {
      const f = "tmp-fleet-drop.sysmld";
      const onDisk = readFileSync(uriOf(f).fsPath, "utf8");
      await open(f);
      const metrics = () => api.diagram.metrics(uriOf(f));
      const loose = await nodeBox(f, "n1"), group = await nodeBox(f, "n2"), act = await nodeBox(f, "n3");
      const at = (t: { x: number; y: number; w: number; h: number }) => ({ dx: Math.round(t.x + t.w / 2 - (loose.x + loose.w / 2)), dy: Math.round(t.y + t.h / 2 - (loose.y + loose.h / 2)) });
      // Over the part: valid (outlined), the action is invalid (faded).
      // A re-render of the diagram (the host's late layout answer) ends a drag: hold it again until the feedback shows.
      await c.eventually(async () => {
        if (!(await metrics()).dropFeedback) {
          await api.diagram.gesture(uriOf(f), { kind: "dragEnd", release: false }).catch(() => undefined);
          await api.diagram.gesture(uriOf(f), { kind: "dragHold", id: "n1", ...at(group) });
        }
        const fb = (await metrics()).dropFeedback;
        assert.ok(fb, "feedback is shown while dragging");
        assert.deepStrictEqual([fb.valid, fb.invalid, fb.hover], [["n2"], ["n3"], "valid"]);
      }, "valid and invalid containers shown");
      await api.diagram.gesture(uriOf(f), { kind: "dragEnd", release: false });
      await c.eventually(async () => assert.strictEqual((await metrics()).dropFeedback, undefined, "feedback is gone after cancelling"), "cancelled");
      assert.strictEqual((await nodeBox(f, "n1")).x, loose.x, "a cancelled drag moves nothing");
      // Over the action: invalid; releasing there changes nothing.
      await c.eventually(async () => {
        if (!(await metrics()).dropFeedback) {
          await api.diagram.gesture(uriOf(f), { kind: "dragEnd", release: false }).catch(() => undefined);
          await api.diagram.gesture(uriOf(f), { kind: "dragHold", id: "n1", ...at(act) });
        }
        assert.strictEqual((await metrics()).dropFeedback?.hover, "invalid");
      }, "the action under the pointer is invalid");
      await api.diagram.gesture(uriOf(f), { kind: "dragEnd" });
      await c.eventually(async () => assert.strictEqual((await metrics()).dropFeedback, undefined), "released");
      await sleep(500);
      assert.deepStrictEqual([(await nodeBox(f, "n1")).x, (await nodeBox(f, "n1")).y], [loose.x, loose.y], "the node did not move");
      assert.strictEqual(dirty(f), false, "no layout edit was made");
      assert.strictEqual(readFileSync(uriOf(f).fsPath, "utf8"), onDisk, "the diagram file is as it was");
    }, { model: `package Fleet {
  part def Ship;
  part def Engine;
  part def Frigate;
  part def Destroyer;
  part loose;
  part group;
  action doIt;
}
` })],

    ["hiding the attributes compartment shrinks the node, keeps the model text, survives save and reopen, and an old file loads with everything shown", withFleet({
      "tmp-fleet-comp.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Frigate", x: 40, y: 40, w: 300, h: 260 }] },
    }, async () => {
      const f = "tmp-fleet-comp.sysmld";
      await open(f);
      const first = await nodeBox(f, "n1");
      assert.match(first.text ?? "", /mass/, "the attributes compartment is drawn");
      assert.strictEqual((await api.diagram.metrics(uriOf(f))).legend, undefined, "an old file has no legend");
      await api.diagram.gesture(uriOf(f), { kind: "contextmenu", id: "n1" });
      assert.ok((await api.diagram.metrics(uriOf(f))).menu.some((m) => /Attributes/.test(m)), "the menu offers the compartment");
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "compartment:attributes" });
      await waitFor(() => (doc(f).nodes[0]!.style as { hiddenCompartments?: string[] } | undefined)?.hiddenCompartments?.[0] === "attributes", 10000, "the style holds the hidden compartment");
      await c.eventually(async () => {
        const n = await nodeBox(f, "n1");
        assert.ok(!/mass/.test(n.text ?? ""), "the compartment is gone");
        assert.ok(n.h < first.h, `the node is smaller (${n.h} < ${first.h})`);
      }, "the node shrinks");
      assert.strictEqual(dirty(f), true, "held in memory until the diagram is saved");
      await api.diagram.save(uriOf(f));
      assert.deepStrictEqual(JSON.parse(readFileSync(uriOf(f).fsPath, "utf8")).nodes[0].style, { hiddenCompartments: ["attributes"] });
      await close();
      await open(f);
      assert.ok(!/mass/.test((await nodeBox(f, "n1")).text ?? ""), "still hidden after reopening");
      await api.diagram.gesture(uriOf(f), { kind: "menu", id: "n1", action: "compartment:attributes" });
      await c.eventually(async () => assert.match((await nodeBox(f, "n1")).text ?? "", /mass/), "shown again");
    })],

    ["the legend lists the kinds drawn, updates with the content and widens an exported image", withFleet({
      "tmp-fleet-legend.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }, { id: "n2", ref: "Fleet::Frigate", x: 40, y: 200, w: 160, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-legend.sysmld";
      await open(f);
      const plain = pngWidth(await api.diagram.png(uriOf(f)));
      await vscode.commands.executeCommand("sysml.diagram.toggleLegend");
      await c.eventually(async () => assert.deepStrictEqual((await api.diagram.metrics(uriOf(f))).legend, ["Part def", "Specialization"]), "the legend lists the kinds drawn");
      assert.deepStrictEqual((doc(f).style as object), { legend: true });
      assert.strictEqual(dirty(f), true);
      assert.ok(pngWidth(await api.diagram.png(uriOf(f))) > plain, "the exported image carries the legend");
      await api.diagram.gesture(uriOf(f), { kind: "drop", names: ["Fleet::Engine"] });
      await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(f))).legend!.includes("Part def")), "dropped");
      await vscode.commands.executeCommand("sysml.diagram.toggleLegend");
      await c.eventually(async () => assert.strictEqual((await api.diagram.metrics(uriOf(f))).legend, undefined), "legend off");
      assert.strictEqual(doc(f).style, undefined);
    })],

    ["applying an aspect draws only its nodes and the lines among them, clearing shows all again, and saving one stores the nodes drawn", withFleet({
      "tmp-fleet-aspect.sysmld": { kind: "general", root: "Fleet", style: { aspects: { Power: ["n1", "n2", "n3", "gone"] } }, nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Frigate", x: 40, y: 200, w: 160, h: 60 },
        { id: "n3", ref: "Fleet::Destroyer", x: 40, y: 360, w: 160, h: 60 },
        { id: "n4", ref: "Fleet::Engine", x: 400, y: 40, w: 160, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-aspect.sysmld";
      await open(f);
      api.diagram.setUi({ pick: async (items: PickItem[]) => items.find((i) => i.label === "Power"), input: async () => "Everything", notify: () => {} });
      const ids = async () => (await api.diagram.metrics(uriOf(f))).nodes.map((n) => n.id).sort();
      assert.deepStrictEqual(await ids(), ["n1", "n2", "n3", "n4"]);
      await vscode.commands.executeCommand("sysml.diagram.applyAspect");
      await c.eventually(async () => assert.deepStrictEqual(await ids(), ["n1", "n2", "n3"]), "only the aspect's nodes are drawn");
      assert.ok((await api.diagram.metrics(uriOf(f))).edges.length >= 2, "the lines among them are drawn");
      assert.strictEqual(doc(f).nodes.length, 4, "the nodes stay in the diagram file");
      await vscode.commands.executeCommand("sysml.diagram.clearAspect");
      await c.eventually(async () => assert.deepStrictEqual(await ids(), ["n1", "n2", "n3", "n4"]), "every node is drawn again");
      assert.strictEqual((doc(f).style as { activeAspect?: string }).activeAspect, undefined);
      await vscode.commands.executeCommand("sysml.diagram.saveAspect");
      await waitFor(() => (doc(f).style as { aspects: Record<string, string[]> }).aspects.Everything !== undefined, 10000, "the aspect is saved");
      assert.deepStrictEqual((doc(f).style as { aspects: Record<string, string[]> }).aspects.Everything, ["n1", "n2", "n3", "n4"]);
      await vscode.commands.executeCommand("sysml.diagram.deleteAspect");
      await waitFor(() => (doc(f).style as { aspects: Record<string, string[]> }).aspects.Power === undefined, 10000, "Power is deleted");
    })],
    ["Save as Image writes a valid SVG of the whole diagram or a PNG by the chosen extension, and a write failure shows an error", withFleet({
      "tmp-fleet-img.sysmld": { kind: "general", root: "Fleet", style: { legend: true }, nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }, { id: "n2", ref: "Fleet::Frigate", x: 40, y: 3000, w: 160, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-img.sysmld";
      await open(f);
      const svgOut = uriOf("tmp-ship.svg");
      const pngOut = uriOf("tmp-ship.png");
      const errors: string[] = [];
      let dest = svgOut;
      api.diagram.setUi({ saveImage: async () => dest, error: (m: string) => { errors.push(m); } });
      try {
        await vscode.commands.executeCommand("sysml.diagram.saveImage");
        const svg = readFileSync(svgOut.fsPath, "utf8");
        assert.ok(/^<svg[\s>]/.test(svg) && svg.trimEnd().endsWith("</svg>"), "a valid SVG document");
        assert.ok(svg.includes("Frigate") && svg.includes("Ship"), "every node is drawn, including one far from the view");
        assert.ok(svg.includes("Part def"), "the legend is part of the image");
        dest = pngOut;
        await vscode.commands.executeCommand("sysml.diagram.saveImage");
        assert.ok(readFileSync(pngOut.fsPath).subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), "a PNG file");
        // A path under a file cannot be written: an error is shown and nothing is thrown.
        dest = vscode.Uri.joinPath(uriOf("tmp-fleet.sysml"), "x.svg");
        await vscode.commands.executeCommand("sysml.diagram.saveImage");
        assert.strictEqual(errors.length, 1, `one error shown: ${errors}`);
        assert.ok(/could not be written/.test(errors[0]!));
      } finally {
        rmSync(svgOut.fsPath, { force: true });
        rmSync(pngOut.fsPath, { force: true });
      }
    })],

    ["Copy as Image puts a PNG on the clipboard, or offers to save the PNG as a file when the webview may not write it", withFleet({
      "tmp-fleet-copy.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }] },
    }, async () => {
      const f = "tmp-fleet-copy.sysmld";
      await open(f);
      const out = uriOf("tmp-copy.png");
      const offered: string[] = [];
      api.diagram.setUi({
        choose: async (m: string) => { offered.push(m); return "Save as Image..."; },
        saveImage: async () => out,
        error: (m: string) => assert.fail(`unexpected error: ${m}`),
      });
      try {
        const r = await vscode.commands.executeCommand<string>("sysml.diagram.copyImage");
        if (r === "copied") assert.deepStrictEqual(offered, [], "no fallback when the clipboard took it");
        else {
          assert.strictEqual(r, "saved", "the fallback saves the image");
          assert.strictEqual(offered.length, 1);
          assert.ok(readFileSync(out.fsPath).subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), "the fallback file is a PNG");
        }
      } finally {
        rmSync(out.fsPath, { force: true });
      }
    })],

    ["the specialization tool writes :> on the source definition and draws the line; a cycle writes nothing and says why", withFleet({
      "tmp-fleet-spec.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Frigate", x: 40, y: 220, w: 160, h: 60 },
        { id: "n3", ref: "Fleet::Cargo", x: 400, y: 40, w: 160, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-spec.sysmld";
      const modelPath = uriOf("tmp-fleet.sysml").fsPath;
      await open(f);
      const messages: string[] = [];
      api.diagram.setUi({ notify: (m: string) => { messages.push(m); }, fail: async (x: { reason: string }) => { messages.push(x.reason); } });
      await api.diagram.gesture(uriOf(f), { kind: "connect", source: "n2", target: "n1", relation: "specialization" });
      await waitSettled(vscode.Uri.file(modelPath), { present: [/part def Frigate :> Ship/] }, 15000, "`:> Ship` is written and saved");
      await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(f))).edges.length >= 1, "a specialization line is drawn"), "specialization line");
      const written = readFileSync(modelPath, "utf8");
      await api.diagram.gesture(uriOf(f), { kind: "connect", source: "n1", target: "n2", relation: "specialization" });
      await waitFor(() => messages.some((m) => /cycle|already specializes/.test(m)), 10000, "a reason is shown for the cycle");
      assert.strictEqual(readFileSync(modelPath, "utf8"), written, "nothing is written for the cycle");
      await api.diagram.gesture(uriOf(f), { kind: "connect", source: "n2", target: "n3", relation: "specialization" });
      await waitFor(() => messages.some((m) => /can only specialize another part def/.test(m)), 10000, "a kind mismatch is refused with a reason");
      assert.ok(messages.some((m) => /can only specialize another part def/.test(m)), `a kind mismatch is refused with a reason (saw: ${JSON.stringify(messages)})`);
      assert.strictEqual(readFileSync(modelPath, "utf8"), written);
    }, { model: "package Fleet {\n  part def Ship;\n  part def Frigate {\n    attribute mass;\n  }\n  part def Engine;\n  item def Cargo;\n}\n", changesModel: true })],

    ["the dependency tool writes a dependency statement and draws a dependency line", withFleet({
      "tmp-fleet-dep.sysmld": { kind: "general", root: "Fleet", nodes: [
        { id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 },
        { id: "n2", ref: "Fleet::Engine", x: 400, y: 40, w: 160, h: 60 },
      ] },
    }, async () => {
      const f = "tmp-fleet-dep.sysmld";
      const modelPath = uriOf("tmp-fleet.sysml").fsPath;
      await open(f);
      await api.diagram.gesture(uriOf(f), { kind: "connect", source: "n1", target: "n2", relation: "dependency" });
      await waitSettled(vscode.Uri.file(modelPath), { present: [/dependency from Ship to Engine;/] }, 15000, "the dependency is written and saved");
      await c.eventually(async () => {
        assert.ok(doc(f).edges.length === 1, "the statement is placed on the diagram");
        assert.ok((await api.diagram.metrics(uriOf(f))).edges.length >= 1, "a line is drawn");
      }, "dependency line");
    }, { changesModel: true })],

    ["Back and Forward move between the diagrams opened in a tab group, and opening a new one clears the forward entries", withFleet({
      "tmp-nav-a.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Ship", x: 40, y: 40, w: 160, h: 60 }] },
      "tmp-nav-b.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Engine", x: 40, y: 40, w: 160, h: 60 }] },
      "tmp-nav-c.sysmld": { kind: "general", root: "Fleet", nodes: [{ id: "n1", ref: "Fleet::Radar", x: 40, y: 40, w: 160, h: 60 }] },
    }, async () => {
      const [a, b, cc] = ["tmp-nav-a.sysmld", "tmp-nav-b.sysmld", "tmp-nav-c.sysmld"];
      const notes: string[] = [];
      api.diagram.setUi({ notify: (m: string) => { notes.push(m); } });
      await open(a!);
      await open(b!);
      const active = () => api.diagram.activeUri();
      await waitFor(() => active() === uriOf(b!).toString(), 10000, "B is active");
      await vscode.commands.executeCommand("sysml.diagram.back");
      await waitFor(() => active() === uriOf(a!).toString(), 10000, "Back shows A");
      await vscode.commands.executeCommand("sysml.diagram.forward");
      await waitFor(() => active() === uriOf(b!).toString(), 10000, "Forward shows B");
      // Back to A, then a new diagram: nothing is left to go forward to.
      await vscode.commands.executeCommand("sysml.diagram.back");
      await waitFor(() => active() === uriOf(a!).toString(), 10000, "Back shows A again");
      await open(cc!);
      await waitFor(() => active() === uriOf(cc!).toString(), 10000, "C is active");
      await vscode.commands.executeCommand("sysml.diagram.forward");
      await waitFor(() => notes.some((m) => /no later diagram/.test(m)), 10000, "there is nothing to go forward to");
      assert.strictEqual(active(), uriOf(cc!).toString());
      // A diagram whose file is gone is skipped by Back.
      rmSync(uriOf(a!).fsPath);
      await vscode.commands.executeCommand("sysml.diagram.back");
      await waitFor(() => active() === uriOf(a!).toString() || notes.some((m) => /no earlier diagram/.test(m)) || active() === uriOf(b!).toString(), 10000, "Back skips or reaches");
      assert.notStrictEqual(active(), uriOf(a!).toString(), "the missing diagram is not shown");
    })],
  ];
}
