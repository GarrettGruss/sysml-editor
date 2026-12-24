import * as assert from "node:assert";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { bounded, pickItem, waitSettled, waitSettledText, saveDoc, type SettledWant } from "./settled.js";
import { viaLm, viaMcp } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";
import type { DiagramDoc, Failure, Gesture, Metrics, MNode, ModelNode, PickItem } from "./index.js";
import { elementRoots } from "./tree-util.js";

type Test = [name: string, fn: () => Promise<void>];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Model edits from the tree, the diagram editor and agents, through the real extension, files and editors. */
export function editingTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const onDisk = (name: string) => readFileSync(uriOf(name).fsPath, "utf8");
  const settled = (name: string, want: SettledWant, ms: number, what: string, detail?: () => string) => waitSettled(uriOf(name), want, ms, what, detail);
  const settledText = (name: string, where: (text: string) => boolean, ms: number, what: string, detail?: () => string) => waitSettledText(uriOf(name), where, ms, what, detail);
  const diskDiagram = (name: string) => JSON.parse(onDisk(name)) as DiagramDoc;
  const mem = (name: string) => api.diagram.state(uriOf(name)).doc as DiagramDoc;
  const metrics = (name: string) => api.diagram.metrics(uriOf(name));
  const nodeOf = (m: Metrics, id: string): MNode => m.nodes.find((n) => n.id === id)!;
  /** A palette gesture types the scripted name into the inline input (the quick input is gone). */
  const gesture = (name: string, g: Gesture) => api.diagram.gesture(uriOf(name), g.kind === "palette" && g.name === undefined && g.hold !== true && script.input !== undefined ? { ...g, name: script.input } : g);
  const dirty = (name: string) => api.diagram.state(uriOf(name)).dirty;
  const waitFor = async (cond: () => boolean | Promise<boolean>, ms: number, what: string, detail?: () => string) => {
    const end = performance.now() + ms;
    while (!(await cond())) {
      if (performance.now() > end) assert.fail(`timed out waiting for: ${what}${detail ? ` [${detail()}]` : ""}`);
      await sleep(25);
    }
  };
  const textDoc = (name: string) => vscode.workspace.textDocuments.find((d) => d.uri.fsPath === uriOf(name).fsPath);
  const close = async () => {
    await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  };

  const MODEL = (pkg: string) => `package ${pkg} {
  // keep me
  part def Engine;
  part def Vehicle {
    part engine : Engine;
    port drive;
    part spare;
  }
  part vehicle1 : Vehicle {
    part battery;
  }
  part vehicle2 : Vehicle;
}
`;
  const gen = (pkg: string, extra: object[] = []) => ({
    version: 1, kind: "general", root: pkg, sources: [`tmp-${pkg.toLowerCase()}.sysml`],
    nodes: [
      { id: "n1", ref: pkg },
      { id: "n2", ref: `${pkg}::Vehicle`, parent: "n1" },
      { id: "n3", ref: `${pkg}::Engine`, parent: "n1" },
      { id: "n4", ref: `${pkg}::Vehicle::spare`, parent: "n2" },
      { id: "n5", ref: `${pkg}::Vehicle::engine`, parent: "n2" },
      ...extra,
    ],
    edges: [],
  });
  const ic = (pkg: string) => ({
    version: 1, kind: "interconnection", root: `${pkg}::vehicle1`, sources: [`tmp-${pkg.toLowerCase()}.sysml`],
    nodes: [
      { id: "n0", ref: `${pkg}::vehicle1` },
      { id: "n1", ref: `${pkg}::Vehicle::engine`, parent: "n0" },
      { id: "n2", ref: `${pkg}::vehicle1::battery`, parent: "n0" },
      { id: "n3", ref: `${pkg}::Vehicle::drive`, parent: "n0" },
    ],
    edges: [],
  });

  /** A UI that answers the questions instead of a person; records what was asked and shown. */
  interface Script { input?: string; /** Answers to successive inputs, used before `input`. */ inputs?: string[]; pick?: string; /** Answers to successive picks (the model browser asks level by level); used before `pick`. */ picks?: string[]; confirm?: boolean }
  const rec = { confirms: [] as { message: string; detail: string }[], fails: [] as Failure[], inputs: [] as { validate?: string }[], asked: [] as string[] };
  const script: Script = {};
  const installUi = () => {
    rec.confirms = []; rec.fails = []; rec.inputs = []; rec.asked = [];
    api.diagram.setUi({
      input: async (o) => { rec.asked.push("input"); if (script.inputs?.length) return script.inputs.shift(); rec.inputs.push({ ...(o.validateInput && script.input !== undefined ? { validate: o.validateInput(script.input) } : {}) } as never); return script.input; },
      pick: async (items: PickItem[]) => { rec.asked.push(`pick ${items.length} items`); const want = script.picks?.length ? script.picks.shift() : script.pick; return pickItem(items, want); },
      confirm: async (message, detail) => { rec.confirms.push({ message, detail }); return script.confirm ?? true; },
      pickMany: async (items: PickItem[]) => items,
      fail: async (f) => { rec.fails.push(f); },
    });
  };

  /** Write a model and diagram files, open the diagram, run, and clean up. */
  const scenario = (pkg: string, diagrams: Record<string, object>, fn: (names: { model: string; diagram: string }) => Promise<void>, opts: { model?: string; openAll?: boolean; probe?: string } = {}) => async () => {
    const model = `tmp-${pkg.toLowerCase()}.sysml`;
    const names = Object.keys(diagrams);
    writeFileSync(uriOf(model).fsPath, opts.model ?? MODEL(pkg));
    for (const [n, d] of Object.entries(diagrams)) writeFileSync(uriOf(n).fsPath, JSON.stringify(d, null, 2) + "\n");
    installUi();
    script.input = undefined; script.inputs = undefined; script.pick = undefined; script.picks = undefined; script.confirm = undefined;
    try {
      await vscode.workspace.openTextDocument(uriOf(model));
      const started = performance.now();
      try {
        await waitFor(() => api.model.index.findByQualifiedName(`${pkg}::${opts.probe ?? "Vehicle"}`).length > 0, 300000, `${pkg} is in the model`);
      } catch (e) {
        console.log(`  waited ${performance.now() - started} ms`);
        const st = api.model.index.getDocument(vscode.Uri.file(uriOf(model).fsPath).toString());
        console.log(`  diagnostics: index state of ${model}: ${JSON.stringify(st ? { errors: st.errors, pending: st.detailsPending } : null)}; pending=${JSON.stringify(api.model.index.pendingDetails())}`);
        throw e;
      }
      for (const n of opts.openAll ? names : [names[0]!]) {
        await bounded(Promise.resolve(api.diagram.open(uriOf(n))), 60000, `the diagram ${n} opens`);
        await c.eventually(async () => assert.ok((await metrics(n)).nodes.length > 0), `${n} rendered`);
      }
      await fn({ model, diagram: names[0]! });
      assert.deepStrictEqual(api.diagram.errors(), [], "no webview errors");
    } catch (e) {
      console.log(`  diagnostics: refusals=${JSON.stringify(rec.fails)} confirms=${rec.confirms.length} webview errors=${JSON.stringify(api.diagram.errors())} model text on disk=${JSON.stringify(onDisk(model)).slice(0, 300)}`);
      throw e;
    } finally {
      api.diagram.setUi(undefined);
      await bounded(close(), 60000, `closing the editors of ${pkg}`, () => `model service operations: [${api.edit.pendingOperations().join(", ")}]`);
      rmSync(uriOf(model).fsPath, { force: true });
      for (const n of names) rmSync(uriOf(n).fsPath, { force: true });
      await sleep(150);
    }
  };

  /** The file text with the edit's inserted line removed must equal the original: nothing else changed. */
  const without = (text: string, inserted: RegExp) => text.replace(inserted, "");

  const undoActive = async () => { await vscode.commands.executeCommand("undo"); };

  /** After a model edit the document is saved: not dirty, and the bytes on disk are exactly the document text. */
  const clean = (name: string) => c.eventually(async () => {
    const d = textDoc(name);
    assert.ok(d, `${name} is open`);
    assert.strictEqual(d.isDirty, false, `${name} is not dirty`);
    assert.strictEqual(onDisk(name), d.getText(), `${name}: the bytes on disk equal the document text`);
  }, `${name} is saved and equal to its buffer`);

  return [
    ["Add part to a part def: palette click inserts the declaration, saves it and the new node at once, and Undo reverses both in one step", scenario("EdAdd", { "tmp-edadd.sysmld": gen("EdAdd") }, async ({ model, diagram }) => {
      const original = MODEL("EdAdd");
      script.input = "wheel";
      const m0 = await metrics(diagram);
      assert.deepStrictEqual(m0.palette, ["Part def", "Port def", "Attribute def", "Item def", "Action def", "Use case def", "Part", "Port", "In Port", "Out Port", "Inout Port", "Attribute", "Item", "Action", "Use case", "Exhibit state", "Actor", "Include", "Timeslice", "Snapshot", "Specialization", "Dependency"], "General palette");
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10 });
      await settled(model, { present: ["part wheel;"] }, 15000, "the part is on disk without saving");
      assert.strictEqual(without(onDisk(model), /    part wheel;\n/), original, "unrelated text is byte-identical");
      assert.match(onDisk(model), /part spare;\n    part wheel;\n  \}/, "inserted after the last member with its indentation");
      await waitFor(() => textDoc(model)?.isDirty === false, 5000, "the text document is saved");
      await clean(model);
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdAdd::Vehicle::wheel"), 15000, "the diagram file on disk lists the node");
      const node = diskDiagram(diagram).nodes.find((n) => n.ref === "EdAdd::Vehicle::wheel")!;
      assert.strictEqual(node.parent, "n2", "the node is inside Vehicle");
      await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.some((n) => n.text?.includes("wheel") && n.parent === "n2")), "a node for wheel is drawn inside Vehicle");
      // The click was inside Vehicle's header and compartments; the new node is laid out BELOW them.
      await c.eventually(async () => {
        const mm = await metrics(diagram);
        assert.strictEqual(mm.nodesOverCompartments, 0, "no child node covers its parent's header or compartment text");
        assert.strictEqual(mm.outsideParent, 0);
      }, "the new node does not cover the compartments of Vehicle");
      console.log(`  info: tab dirty after the model edit (nothing else changed): ${String(c.tabDirty(uriOf(diagram)))}; document dirty: ${String(dirty(diagram))}`);
      // Undo from the diagram: one step
      await undoActive();
      await settled(model, { equals: original }, 15000, "the text on disk is back");
      assert.strictEqual(textDoc(model)?.getText(), original, "the buffer is back too");
      await waitFor(() => !diskDiagram(diagram).nodes.some((n) => n.ref === "EdAdd::Vehicle::wheel"), 15000, "the node is gone from the file");
      assert.ok(!mem(diagram).nodes.some((n) => n.ref === "EdAdd::Vehicle::wheel"));
      // Redo repeats both
      await vscode.commands.executeCommand("redo");
      await settled(model, { present: ["part wheel;"] }, 15000, "redo repeats the text");
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdAdd::Vehicle::wheel"), 15000, "redo repeats the node");
    })],

    ["Diagram edit is on disk at once, and Pending layout is not saved by a model edit", scenario("EdLay", { "tmp-edlay.sysmld": gen("EdLay", []) }, async ({ model, diagram }) => {
      // give n2 a stored position, save it, then move it without saving
      api.diagram.edit(uriOf(diagram), [{ id: "n2", x: 40, y: 40 }]);
      await api.diagram.save(uriOf(diagram));
      assert.strictEqual(diskDiagram(diagram).nodes.find((n) => n.id === "n2")!.x, 40);
      api.diagram.edit(uriOf(diagram), [{ id: "n2", x: 500, y: 300 }]);
      assert.strictEqual(dirty(diagram), true);
      script.input = "pad";
      await gesture(diagram, { kind: "palette", item: "port", id: "n2", x: 12, y: 12 });
      await settled(model, { present: ["port pad;"] }, 15000, ".sysml on disk has the new port");
      await clean(model);
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdLay::Vehicle::pad"), 15000, ".sysmld on disk lists the new node");
      const d = diskDiagram(diagram);
      assert.strictEqual(d.nodes.find((n) => n.id === "n2")!.x, 40, "the moved node keeps its previous position on disk");
      assert.strictEqual(d.nodes.find((n) => n.id === "n2")!.y, 40);
      assert.strictEqual(mem(diagram).nodes.find((n) => n.id === "n2")!.x, 500, "the move is still in memory");
      assert.strictEqual(dirty(diagram), true, "the diagram still has unsaved changes");
      assert.strictEqual(c.tabDirty(uriOf(diagram)), true, "the tab is marked as modified");
    })],

    ["Undo in the text editor: the node disappears from the diagram and no unresolved placeholder is left", scenario("EdTxt", { "tmp-edtxt.sysmld": gen("EdTxt") }, async ({ model, diagram }) => {
      const original = MODEL("EdTxt");
      script.input = "wheel";
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10 });
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdTxt::Vehicle::wheel"), 15000, "node placed");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await vscode.commands.executeCommand("undo");
      await waitFor(() => doc.getText() === original, 5000, "the text editor undid the edit");
      await waitFor(() => !mem(diagram).nodes.some((n) => n.ref === "EdTxt::Vehicle::wheel"), 15000, "the entry is removed from the diagram");
      await c.eventually(async () => {
        const m = await metrics(diagram);
        assert.ok(!m.nodes.some((n) => n.shape === "unresolved"), "no unresolved placeholder");
        assert.ok(!m.nodes.some((n) => n.text?.includes("wheel")));
      }, "the view has no placeholder");
      await waitFor(() => !diskDiagram(diagram).nodes.some((n) => n.ref === "EdTxt::Vehicle::wheel"), 15000, "the file on disk has no entry either");
      assert.ok(diskDiagram(diagram).nodes.some((n) => n.ref === "EdTxt::Vehicle::spare"), "older entries stay");
      await vscode.commands.executeCommand("workbench.action.files.revert");
    })],

    ["Closing without saving: the text and the diagram on disk both have the edited element, unsaved layout is gone", scenario("EdClose", { "tmp-edclose.sysmld": gen("EdClose") }, async ({ model, diagram }) => {
      api.diagram.edit(uriOf(diagram), [{ id: "n3", x: 40, y: 40 }]);
      await api.diagram.save(uriOf(diagram));
      api.diagram.edit(uriOf(diagram), [{ id: "n3", x: 700, y: 700 }]); // unsaved layout
      script.input = "wheel";
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10 });
      await settled(model, { present: ["part wheel;"] }, 15000, "the model has the element");
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdClose::Vehicle::wheel"), 15000, "the diagram has the element");
      await close(); // reverts and closes without saving anything
      assert.ok(onDisk(model).includes("part wheel;"), "the text has the element");
      const d = diskDiagram(diagram);
      assert.ok(d.nodes.some((n) => n.ref === "EdClose::Vehicle::wheel"), "the diagram has the node");
      assert.strictEqual(d.nodes.find((n) => n.id === "n3")!.x, 40, "unsaved layout changes are gone");
      await api.diagram.open(uriOf(diagram));
      assert.ok(mem(diagram).nodes.some((n) => n.ref === "EdClose::Vehicle::wheel"), "reopened: the diagram shows the element");
      assert.strictEqual(mem(diagram).nodes.find((n) => n.id === "n3")!.x, 40);
    })],

    ["Add connection: connect declaration in the common owner and an edge", scenario(
      "EdConn",
      {
        "tmp-edconn.sysmld": {
          version: 1, kind: "interconnection", root: "EdConn::Sys", sources: ["tmp-edconn.sysml"],
          nodes: [
            { id: "n0", ref: "EdConn::Sys" },
            { id: "n1", ref: "EdConn::Sys::a", parent: "n0" },
            { id: "n2", ref: "EdConn::Sys::b", parent: "n0" },
            { id: "n3", ref: "EdConn::A::o", parent: "n1" },
            { id: "n4", ref: "EdConn::B::i", parent: "n2" },
          ],
          edges: [],
        },
      },
      async ({ model, diagram }) => {
        const m0 = await metrics(diagram);
        assert.deepStrictEqual(m0.palette, ["Part", "Port", "In Port", "Out Port", "Inout Port", "Attribute", "Connection"], "Interconnection palette");
        await gesture(diagram, { kind: "connect", source: "n3", target: "n4" });
        await settled(model, { present: [/connect a\.o to b\.i;/] }, 15000, "the connection is on disk");
        assert.match(onDisk(model), /part b : B;\n    connect a\.o to b\.i;\n  \}/, "added to the common owner (Sys)");
        await clean(model);
        await c.eventually(async () => assert.strictEqual((await metrics(diagram)).edges.length, 1), "an edge is drawn");
        await waitFor(() => diskDiagram(diagram).edges.length === 1, 15000, "the edge is in the file on disk");
        await undoActive();
        await settled(model, { absent: ["connect a.o"] }, 15000, "undo removes the connect");
        await c.eventually(async () => assert.strictEqual((await metrics(diagram)).edges.length, 0), "and the edge");
      },
      { probe: "Sys", model: "package EdConn {\n  port def Pw;\n  part def A { port o : Pw; }\n  part def B { port i : Pw; }\n  part def Sys {\n    part a : A;\n    part b : B;\n  }\n}\n" },
    )],

    ["Connectors: Create Relationship offers interface usage and binding for two ports and writes them with their own lines; In Port and Set Direction give a port its direction; each is one undo step and the diagram is not saved by the model edit", scenario(
      "EdCn",
      {
        "tmp-edcn.sysmld": {
          version: 1, kind: "interconnection", root: "EdCn::Sys", sources: ["tmp-edcn.sysml"],
          nodes: [
            { id: "n0", ref: "EdCn::Sys" },
            { id: "n1", ref: "EdCn::Sys::a", parent: "n0" },
            { id: "n2", ref: "EdCn::Sys::b", parent: "n0" },
            { id: "n3", ref: "EdCn::A::o", parent: "n1" },
            { id: "n4", ref: "EdCn::B::i", parent: "n2" },
          ],
          edges: [],
        },
      },
      async ({ model, diagram }) => {
        const queue: string[] = [];
        const offered: string[][] = [];
        api.diagram.setUi({
          pick: async (items: PickItem[]) => { offered.push(items.map((i) => i.label)); const want = queue.shift(); return pickItem(items, want); },
          fail: async (f) => { rec.fails.push(f); },
        });
        const original = onDisk(model);
        const nodesBefore = JSON.stringify(diskDiagram(diagram).nodes);
        // Two ports: connection, interface usage and binding are offered.
        await gesture(diagram, { kind: "select", id: "n3" });
        await gesture(diagram, { kind: "select", id: "n4", shift: true });
        queue.push("Interface usage");
        await gesture(diagram, { kind: "menu", id: "n4", action: "relate" });
        await settled(model, { present: [/interface a\.o to b\.i;/] }, 15000, "the interface usage is written");
        assert.ok(["Connection", "Interface usage", "Binding connector"].every((l) => offered[0]!.includes(l)), `the three connector kinds are offered: ${offered[0]!.join(", ")}`);
        await clean(model);
        await waitFor(() => diskDiagram(diagram).edges.some((e) => e.locator?.kind === "interface"), 15000, "the line is on disk");
        await c.eventually(async () => assert.ok((await metrics(diagram)).edges.some((e) => e.style === "interface")), "an interface line is drawn");
        await undoActive();
        await settled(model, { equals: original }, 15000, "Undo removes the interface usage");
        queue.push("Binding connector");
        await gesture(diagram, { kind: "menu", id: "n4", action: "relate" });
        await settled(model, { present: [/bind a\.o = b\.i;/] }, 15000, "the binding is written as bind a = b");
        assert.ok(!/connect a\.o = /.test(onDisk(model)), "connect a = b is never written");
        await clean(model);
        await c.eventually(async () => assert.ok((await metrics(diagram)).edges.some((e) => e.style === "binding")), "a binding line is drawn");
        await undoActive();
        await settled(model, { equals: original }, 15000, "Undo removes the binding");
        // Two parts: no interface usage and no binding.
        await gesture(diagram, { kind: "select", id: "n1" });
        await gesture(diagram, { kind: "select", id: "n2", shift: true });
        queue.push("Dependency");
        offered.length = 0;
        await gesture(diagram, { kind: "menu", id: "n2", action: "relate" });
        await waitFor(() => offered.length > 0, 15000, "the kinds are offered");
        assert.ok(!offered[0]!.includes("Interface usage"), "an interface usage is not offered for two parts");
        await settled(model, { present: [/dependency from a to b;/] }, 15000, "the dependency is written");
        await undoActive();
        await settled(model, { equals: original }, 15000, "Undo removes the dependency");
        // A directed port from the palette, then Set Direction on that port (a port the owner declares itself; one it only inherits is refused), then none.
        await gesture(diagram, { kind: "palette", item: "in port", id: "n0", x: 30, y: 30, name: "feed" });
        await settled(model, { present: [/in port feed;/] }, 15000, "an in port is written");
        await clean(model);
        const feed = () => mem(diagram).nodes.find((n) => n.ref === "EdCn::Sys::feed")?.id;
        await waitFor(() => feed() !== undefined, 15000, "the port is on the diagram");
        queue.push("out");
        await gesture(diagram, { kind: "menu", id: feed()!, action: "setDirection" });
        await settled(model, { present: [/out port feed;/] }, 15000, "the port is out");
        await clean(model);
        queue.push("none");
        await gesture(diagram, { kind: "menu", id: feed()!, action: "setDirection" });
        await settled(model, { present: [/\n\s+port feed;/] }, 15000, "the direction is removed again");
        await clean(model);
        // A port a usage only inherits cannot be changed from the usage.
        rec.fails = [];
        queue.push("out");
        await gesture(diagram, { kind: "menu", id: "n3", action: "setDirection" });
        await waitFor(() => rec.fails.length > 0, 15000, "the inherited port is refused");
        assert.ok(!/out port o/.test(onDisk(model)), "the definition of the port is unchanged");
        for (let i = 0; i < 3; i++) await undoActive();
        await settled(model, { equals: original }, 15000, "three undo steps restore the text");
        assert.strictEqual(JSON.stringify(diskDiagram(diagram).nodes), nodesBefore, "the model edits saved no layout: the nodes in the diagram file are as they were");
      },
      { probe: "Sys", model: "package EdCn {\n  port def Pw;\n  part def A { port o : Pw; }\n  part def B { port i : Pw; }\n  part def Sys {\n    part a : A;\n    part b : B;\n  }\n}\n" },
    )],

    ["Subsetting: Create Relationship on two usages writes `:> target` on the source, saved at once with no import added, one undo; a pair of other kinds is refused", scenario(
      "EdSub",
      {
        "tmp-edsub.sysmld": {
          version: 1, kind: "general", root: "EdSub", sources: ["tmp-edsub.sysml"],
          nodes: [
            { id: "n1", ref: "EdSub" },
            { id: "n2", ref: "EdSub::fleet", parent: "n1" },
            { id: "n3", ref: "EdSub::convoy", parent: "n1" },
            { id: "n4", ref: "EdSub::Ship", parent: "n1" },
          ],
          edges: [],
        },
      },
      async ({ model, diagram }) => {
        const queue: string[] = [];
        api.diagram.setUi({
          pick: async (items: PickItem[]) => { const want = queue.shift(); return pickItem(items, want); },
          fail: async (f) => { rec.fails.push(f); },
        });
        const original = onDisk(model);
        await gesture(diagram, { kind: "select", id: "n3" });
        await gesture(diagram, { kind: "select", id: "n2", shift: true });
        queue.push("Subsetting");
        await gesture(diagram, { kind: "menu", id: "n2", action: "relate" });
        await settled(model, { present: [/part convoy : Ship :> fleet;/] }, 15000, "the subsetting is written on the source");
        assert.ok(!onDisk(model).includes("import"), "no import was added");
        await clean(model);
        await undoActive();
        await settled(model, { equals: original }, 15000, "Undo removes the subsetting");
        // A usage and a definition: no subsetting is offered.
        const offered: string[][] = [];
        api.diagram.setUi({ pick: async (items: PickItem[]) => { offered.push(items.map((i) => i.label)); return items.find((i) => i.label === "Dependency"); }, fail: async (f) => { rec.fails.push(f); } });
        await gesture(diagram, { kind: "select", id: "n2" });
        await gesture(diagram, { kind: "select", id: "n4", shift: true });
        await gesture(diagram, { kind: "menu", id: "n4", action: "relate" });
        await waitFor(() => offered.length > 0, 15000, "the kinds are offered");
        assert.ok(!offered[0]!.includes("Subsetting"), "a usage and a definition do not subset");
      },
      { probe: "Ship", model: "package EdSub {\n  part def Ship;\n  part fleet : Ship;\n  part convoy : Ship;\n}\n" },
    )],

    ["Exhibit state: the palette writes `exhibit state running;` in a part definition, saved at once, one undo", scenario("EdExh", { "tmp-edexh.sysmld": gen("EdExh") }, async ({ model, diagram }) => {
      const original = onDisk(model);
      await gesture(diagram, { kind: "palette", item: "exhibit state", id: "n2", x: 30, y: 30, name: "running" });
      await settled(model, { present: [/part def Vehicle \{[^}]*exhibit state running;/] }, 15000, "exhibit state running; is in the part definition on disk");
      await clean(model);
      await undoActive();
      await settled(model, { equals: original }, 15000, "Undo removes it");
    })],

    ["Delete from model: confirmed, the declaration goes from the file and the node from every open diagram and from closed diagram files; Delete key removes from the diagram only", scenario(
      "EdDel",
      { "tmp-eddel.sysmld": gen("EdDel"), "tmp-eddel2.sysmld": gen("EdDel"), "tmp-eddel3.sysmld": gen("EdDel") },
      async ({ model, diagram }) => {
        const original = MODEL("EdDel");
        // Delete key: diagram only
        await gesture(diagram, { kind: "select", id: "n4" });
        await gesture(diagram, { kind: "key", key: "Delete" });
        await waitFor(() => !mem(diagram).nodes.some((n) => n.id === "n4"), 5000, "the node is removed from the diagram");
        assert.strictEqual(onDisk(model), original, "the .sysml file is unchanged by Delete");
        assert.ok(rec.confirms.length === 0);
        await undoActive();
        await waitFor(() => mem(diagram).nodes.some((n) => n.id === "n4"), 5000, "undo brings the node back");
        // Delete from Model on `engine` (n5), with two other diagrams: one open, one closed
        await api.diagram.open(uriOf("tmp-eddel2.sysmld"));
        await api.diagram.open(uriOf(diagram));
        await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.length > 0), "rendered");
        await gesture(diagram, { kind: "menu", id: "n5", action: "deleteModel" });
        await settled(model, { absent: ["part engine : Engine;"] }, 15000, "the declaration is removed from the file");
        assert.strictEqual(rec.confirms.length, 0, "no owned members or other references: no confirmation needed");
        assert.strictEqual(onDisk(model), original.replace("    part engine : Engine;\n", ""), "only that line is removed");
        await clean(model);
        await waitFor(() => !mem(diagram).nodes.some((n) => n.ref === "EdDel::Vehicle::engine") && !mem("tmp-eddel2.sysmld").nodes.some((n) => n.ref === "EdDel::Vehicle::engine"), 15000, "gone from both open diagrams");
        await waitFor(() => !diskDiagram("tmp-eddel3.sysmld").nodes.some((n) => n.ref === "EdDel::Vehicle::engine"), 15000, "gone from the closed diagram file");
        await waitFor(() => !diskDiagram(diagram).nodes.some((n) => n.ref === "EdDel::Vehicle::engine"), 15000, "gone from the file of the open diagram");
        // Delete with owned members asks first
        script.confirm = false;
        await gesture(diagram, { kind: "menu", id: "n2", action: "deleteModel" });
        await waitFor(() => rec.confirms.length === 1, 5000, "a confirmation was asked");
        assert.match(rec.confirms[0]!.detail, /owns 2 elements/);
        await sleep(300);
        assert.ok(onDisk(model).includes("part def Vehicle"), "declined: nothing deleted");
      },
      { openAll: false },
    )],

    ["Delete from an agent (MCP) with a diagram open: the node goes from the open diagram's memory and from a closed diagram file (#853)", scenario(
      "EdDelAg",
      { "tmp-eddelag.sysmld": gen("EdDelAg"), "tmp-eddelag2.sysmld": gen("EdDelAg") },
      async ({ model, diagram }) => {
        const closed = "tmp-eddelag2.sysmld";
        await api.diagram.open(uriOf(diagram));
        await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.length > 0), "rendered");
        assert.ok(diskDiagram(closed).nodes.some((n) => n.ref === "EdDelAg::Vehicle::engine"), "the closed diagram shows engine");
        const del = await viaMcp(api, "sysml_delete_element", { element: "EdDelAg::Vehicle::engine" });
        assert.strictEqual(del.isError, false, del.text);
        await settled(model, { absent: ["part engine : Engine;"] }, 15000, "the declaration is removed from the file");
        await waitFor(() => !mem(diagram).nodes.some((n) => n.ref === "EdDelAg::Vehicle::engine"), 15000, "gone from the open diagram");
        await waitFor(() => !diskDiagram(closed).nodes.some((n) => n.ref === "EdDelAg::Vehicle::engine"), 15000, "gone from the closed diagram file");
      },
      { openAll: false },
    )],

    ["Change type from the properties panel, and the panel's fields", scenario("EdTyp", { "tmp-edtyp.sysmld": gen("EdTyp") }, async ({ model, diagram }) => {
      await gesture(diagram, { kind: "select", id: "n4" });
      await c.eventually(async () => {
        const p = (await metrics(diagram)).properties;
        assert.strictEqual(p.id, "n4");
        assert.strictEqual(p.kind, "part");
        assert.strictEqual(p.qualifiedName, "EdTyp::Vehicle::spare");
        assert.strictEqual(p.fields.name!.value, "spare");
        assert.strictEqual(p.fields.type!.value, "");
        assert.ok(Object.values(p.fields).every((f) => !f.disabled), "editable");
      }, "the properties panel shows the selection");
      await gesture(diagram, { kind: "property", field: "type", value: "Engine" });
      await settled(model, { present: ["part spare : Engine;"] }, 90000, "the declaration became `part spare : Engine;`");
      assert.strictEqual(onDisk(model), MODEL("EdTyp").replace("part spare;", "part spare : Engine;"));
      await clean(model);
      await c.eventually(async () => assert.strictEqual((await metrics(diagram)).properties.fields.type!.value, "Engine"), "the panel shows the new type");
      await gesture(diagram, { kind: "property", field: "multiplicity", value: "2" });
      await settled(model, { present: [/part spare : Engine ?\[2\];/] }, 90000, "multiplicity");
      await c.eventually(async () => assert.strictEqual((await metrics(diagram)).properties.fields.multiplicity!.value, "[2]"), "the panel shows the multiplicity");
      await gesture(diagram, { kind: "property", field: "documentation", value: "A spare." });
      await settled(model, { present: ["A spare."] }, 90000, "documentation");
      // The panel never shows two selected elements, and a definition has no type field to edit
      await gesture(diagram, { kind: "select", id: "n3" });
      await c.eventually(async () => {
        const p = (await metrics(diagram)).properties;
        assert.strictEqual(p.id, "n3");
        assert.strictEqual(p.fields.type!.disabled, true);
      }, "a definition's type field is disabled");
    })],

    ["Inline rename: double-click edits the name in place, Enter commits and updates references and diagrams, Escape cancels", scenario("EdRen", { "tmp-edren.sysmld": gen("EdRen"), "tmp-edren2.sysmld": gen("EdRen") }, async ({ model, diagram }) => {
      await gesture(diagram, { kind: "inlineRename", id: "n3", text: "Nope", commit: false });
      await sleep(400);
      assert.strictEqual(onDisk(model), MODEL("EdRen"), "Escape changes nothing");
      assert.strictEqual((await metrics(diagram)).inlineEditor, false);
      await gesture(diagram, { kind: "select", id: "n3" });
      await gesture(diagram, { kind: "key", key: "F2" });
      await c.eventually(async () => assert.strictEqual((await metrics(diagram)).inlineEditor, true), "F2 opens the inline editor");
      await gesture(diagram, { kind: "key", key: "Escape" });
      await gesture(diagram, { kind: "inlineRename", id: "n3", text: "Motor", commit: true });
      await settled(model, { present: ["part def Motor;", "part engine : Motor;"] }, 15000, "declaration and references renamed");
      assert.strictEqual(onDisk(model), MODEL("EdRen").replace("part def Engine;", "part def Motor;").replace("part engine : Engine;", "part engine : Motor;"));
      await clean(model);
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdRen::Motor") && diskDiagram("tmp-edren2.sysmld").nodes.some((n) => n.ref === "EdRen::Motor"), 15000, "diagram files follow the rename");
      await c.eventually(async () => assert.ok(!(await metrics(diagram)).nodes.some((n) => n.shape === "unresolved")), "no placeholder");
    })],

    ["Inherited features: drawn as inherited, Delete refused with Go to Definition, nothing changes; Add goes to the usage", scenario("EdInh", { "tmp-edinh.sysmld": ic("EdInh") }, async ({ model, diagram }) => {
      const original = MODEL("EdInh");
      let m = await metrics(diagram);
      assert.strictEqual(m.inheritedNodes, 2, "engine and drive are inherited");
      assert.ok(nodeOf(m, "n1").inherited && nodeOf(m, "n3").inherited && !nodeOf(m, "n2").inherited && !nodeOf(m, "n0").inherited);
      mkdirSync(c.artifactDir, { recursive: true });
      writeFileSync(path.join(c.artifactDir, "diagram-inherited.png"), Buffer.from(await api.diagram.png(uriOf(diagram)), "base64"));
      // Delete refused
      await gesture(diagram, { kind: "menu", id: "n1", action: "deleteModel" });
      await waitFor(() => rec.fails.length === 1, 5000, "a refusal is shown");
      assert.match(rec.fails[0]!.reason, /inherited from Vehicle/);
      assert.strictEqual(rec.fails[0]!.goToDefinition?.name, "EdInh::Vehicle");
      assert.strictEqual(rec.confirms.length, 0, "no confirmation for a refused delete");
      assert.strictEqual(onDisk(model), original, "nothing is deleted");
      // Rename refused, and the panel is disabled for it
      await gesture(diagram, { kind: "select", id: "n1" });
      await c.eventually(async () => {
        const p = (await metrics(diagram)).properties;
        assert.strictEqual(p.id, "n1");
        assert.ok(Object.values(p.fields).every((f) => f.disabled), "fields are disabled");
        assert.match(p.note ?? "", /Inherited from EdInh::Vehicle/);
      }, "properties are read-only with an explanation");
      await gesture(diagram, { kind: "inlineRename", id: "n1", text: "x", commit: true }).catch(() => undefined);
      assert.strictEqual((await metrics(diagram)).inlineEditor, false);
      assert.strictEqual(onDisk(model), original);
      // Add goes to the usage
      script.input = "battery2";
      await gesture(diagram, { kind: "palette", item: "part", id: "n0", x: 12, y: 12 });
      await settled(model, { present: ["part battery2;"] }, 15000, "added");
      const t = onDisk(model);
      assert.ok(t.indexOf("part battery2;") > t.indexOf("part vehicle1"), "inside vehicle1");
      assert.ok(t.indexOf("part battery2;") < t.indexOf("part vehicle2"));
      assert.strictEqual(t.replace("    part battery2;\n", ""), original, "Vehicle and everything else is unchanged");
      await clean(model);
      await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.some((n) => n.text?.includes("battery2"))), "battery2 is drawn");
    })],

    ["Create Relationship: two selected nodes offer only valid kinds, the choice is written and saved at once without saving the diagram, and Undo restores the text; the tree action does the same", scenario("EdRel", { "tmp-edrel.sysmld": gen("EdRel") }, async ({ model, diagram }) => {
      const queue: string[] = [];
      const offered: string[][] = [];
      api.diagram.setUi({
        pick: async (items: PickItem[]) => { offered.push(items.map((i) => i.description ?? i.label)); const want = queue.shift(); return items.find((i) => i.label === want || (i as { detail?: string }).detail === want); },
        fail: async (f) => { rec.fails.push(f); },
      });
      const original = onDisk(model);
      const diagramBefore = onDisk(diagram);
      // Vehicle (n2) and Engine (n3) are two part definitions: specialization, allocate and dependency are valid, satisfy is not.
      await gesture(diagram, { kind: "select", id: "n2" });
      await gesture(diagram, { kind: "select", id: "n3", shift: true });
      queue.push("Dependency");
      await gesture(diagram, { kind: "menu", id: "n3", action: "relate" });
      await settled(model, { present: ["dependency from Vehicle to Engine;"] }, 15000, "the dependency is written");
      assert.ok(offered[0]!.includes("dependency") && offered[0]!.includes("specialization"), "valid kinds are offered");
      assert.ok(!offered[0]!.includes("satisfy"), "invalid kinds are not offered");
      await clean(model);
      // The model edit writes the line it draws (the placed edge) at once; nothing else of the diagram is saved.
      const before = JSON.parse(diagramBefore) as DiagramDoc;
      await waitFor(() => diskDiagram(diagram).edges.some((e) => e.locator?.kind === "dependency"), 15000, "the drawn line is on disk");
      const after = diskDiagram(diagram);
      assert.deepStrictEqual(after.nodes, before.nodes, "the diagram's nodes and layout are not saved by a model edit");
      assert.strictEqual(after.edges.length, 1, "only the new line is added to the diagram file");
      await undoActive();
      await settled(model, { equals: original }, 15000, "Undo restores the text");
      // The tree action: pick the other end, then the kind.
      let rootNode: ModelNode | undefined;
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdRel")), 10000, "the tree has the package");
      const vehicle2 = api.provider.getChildren(rootNode).find((n) => label(n) === "vehicle2")!;
      // By qualified name: other tests' packages can also have a vehicle1.
      queue.push("EdRel::vehicle1", "Dependency");
      await vscode.commands.executeCommand("sysml.tree.createRelationship", vehicle2);
      await settled(model, { present: ["dependency from vehicle2 to vehicle1;"] }, 15000, "the tree action wrote the dependency");
      await clean(model);
    })],

    ["Tree: Add Child, Rename and Delete (with confirmation) edit the text and the tree", scenario("EdTree", { "tmp-edtree.sysmld": gen("EdTree") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const child = (p: ModelNode | undefined, l: string) => api.provider.getChildren(p).find((n) => label(n) === l.replace(/ .*$/, "") || label(n) === l);
      let rootNode: ModelNode | undefined;
      const root = () => rootNode!;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdTree")), 10000, "the tree has the package");
      const original = MODEL("EdTree");
      // Add Child: pick "Part", then a name
      script.pick = "Part"; script.input = "treechild";
      await vscode.commands.executeCommand("sysml.tree.addChild", child(root(), "vehicle2"));
      await settled(model, { present: ["part treechild;"] }, 15000, "Add Child wrote the declaration");
      assert.ok(onDisk(model).includes("part vehicle2 : Vehicle {\n    part treechild;\n  }"), "a body was created under the usage");
      await waitFor(() => !!child(child(root(), "vehicle2"), "treechild"), 10000, "the tree shows it");
      // name validation
      script.input = "battery";
      await vscode.commands.executeCommand("sysml.tree.rename", child(child(root(), "vehicle1"), "battery"));
      // (the same name: nothing to do)
      // Rename
      script.input = "cell";
      await vscode.commands.executeCommand("sysml.tree.rename", child(child(root(), "vehicle1"), "battery"));
      await settled(model, { present: ["part cell;"] }, 15000, "renamed");
      await clean(model);
      // Delete: confirmation, then gone from the text and the tree
      script.confirm = true;
      const before = onDisk(model);
      await vscode.commands.executeCommand("sysml.tree.delete", child(child(root(), "vehicle1"), "cell"));
      assert.strictEqual(rec.confirms.length, 1, "the tree asks for confirmation");
      await settled(model, { absent: ["part cell;"] }, 15000, "the declaration is removed from the file");
      assert.strictEqual(before.replace("    part cell;\n", ""), onDisk(model));
      await clean(model);
      await waitFor(() => !child(child(root(), "vehicle1"), "cell"), 10000, "the node disappears from the tree");
      // declining changes nothing
      script.confirm = false;
      const kept = onDisk(model);
      await vscode.commands.executeCommand("sysml.tree.delete", child(root(), "vehicle2"));
      await sleep(300);
      assert.strictEqual(onDisk(model), kept);
      assert.notStrictEqual(kept, original);
    })],

    ["Tree: Duplicate copies a definition with its contents next to it, saves at once, and one undo removes it", scenario("EdDup", { "tmp-eddup.sysmld": gen("EdDup") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdDup")), 10000, "the tree has the package");
      const original = onDisk(model);
      const vehicle = api.provider.getChildren(rootNode).find((n) => label(n) === "Vehicle")!;
      script.pick = "Same owner (EdDup)";
      await vscode.commands.executeCommand("sysml.tree.duplicate", vehicle);
      await settled(model, { present: ["part def Vehicle_copy {"] }, 15000, "the copy is written");
      assert.strictEqual(onDisk(model).match(/part engine : Engine;/g)!.length, 2, "the owned contents are copied");
      await clean(model);
      await waitFor(() => api.provider.getChildren(rootNode).some((n) => label(n) === "Vehicle_copy"), 10000, "the tree shows the copy");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await vscode.commands.executeCommand("undo");
      await waitFor(() => doc.getText() === original, 5000, "one undo in the text editor removes the whole copy");
      // Save the document itself: the save command acts on whichever editor has focus, which is not reliably this one.
      await doc.save();
      await settled(model, { equals: original }, 15000, "the undone text is saved");
    })],

    ["Tree: dropping an element onto another moves its declaration (saved at once, one undo); invalid targets are refused with a message", scenario("EdDrop", { "tmp-eddrop.sysmld": gen("EdDrop") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdDrop")), 10000, "the tree has the package");
      const original = onDisk(model);
      const kid = (n: string) => api.provider.getChildren(rootNode).find((x) => label(x) === n)!;
      const drop = async (source: ModelNode, target: ModelNode) => {
        const dt = new vscode.DataTransfer();
        api.dnd.handleDrag([source], dt);
        await api.dnd.handleDrop(target, dt);
      };
      // refusals: into its own content, into itself, a file node
      await drop(kid("vehicle1"), api.provider.getChildren(kid("vehicle1")).find((x) => label(x) === "battery")!);
      await drop(kid("vehicle1"), kid("vehicle1"));
      assert.strictEqual(rec.fails.length, 2, "both drops are refused with a message");
      assert.match(rec.fails[0]!.reason, /own content/);
      assert.strictEqual(onDisk(model), original, "a refused drop changes nothing");
      // the move
      await drop(kid("vehicle2"), kid("vehicle1"));
      await settled(model, { present: [/part vehicle1 : Vehicle \{[^}]*part vehicle2 : Vehicle;/] }, 15000, "the declaration is now inside vehicle1 on disk");
      await clean(model);
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await vscode.commands.executeCommand("undo");
      await waitFor(() => doc.getText() === original, 5000, "one undo restores the text");
      await doc.save();
    })],

    ["Tree: selecting an element selects its node in the open diagram without saving the diagram; a library folder is read-only and recorded in a workspace setting", scenario("EdLib", { "tmp-edlib.sysmld": gen("EdLib") }, async ({ model, diagram }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdLib")), 10000, "the tree has the package");
      const diskBefore = onDisk(diagram);
      const vehicle = api.provider.getChildren(rootNode).find((x) => label(x) === "Vehicle")!;
      // VS Code applies a tree refresh after a debounce, and a reveal into a file node the view has not been handed yet does
      // nothing. The scenario just created this file, so wait until the view has fetched it.
      const fileNode = api.provider.getParent(api.provider.getParent(vehicle)!)!;
      await waitFor(() => api.provider.viewKnows(fileNode.id), 10000, "the tree view has the new file");
      // A reveal made while the view is still settling can be dropped and VS Code does not report it (#776): repeat it
      // until the diagram reports the selection (a reveal of an already selected node is a no-op), instead of waiting once.
      // The product reveal: it reveals the node object the view holds (a refresh replaces it; a stale one is never found).
      let lastReveal = -Infinity;
      let reveals = 0;
      const tStart = performance.now();
      try {
        await waitFor(async () => {
          if ((await metrics(diagram)).selected.includes("n2")) return true;
          if (performance.now() - lastReveal > 2000) {
            lastReveal = performance.now();
            reveals++;
            await api.provider.reveal(vehicle);
          }
          return false;
        }, 20000, "the diagram selects the Vehicle node");
      } catch (e) {
        const m = await metrics(diagram);
        const chain: string[] = [];
        for (let n: ModelNode | undefined = vehicle, i = 0; n && i < 10; n = api.provider.getParent(n), i++) chain.push(`${n.kind}:${api.provider.viewKnows(n.id) ? "known" : "unknown"}:${api.provider.isHanded(n) ? "handed" : "not handed"}`);
        assert.fail(`${e instanceof Error ? e.message : String(e)}; after ${Math.round(performance.now() - tStart)} ms and ${reveals} reveals: tree selection ${JSON.stringify(api.view.selection.map((x) => x.id))} visible=${api.view.visible}; chain ${chain.join(" < ")}; webview selection ${JSON.stringify(m.selected)}`);
      }
      assert.strictEqual(dirty(diagram), false, "following the tree selection does not dirty the diagram");
      assert.strictEqual(onDisk(diagram), diskBefore, "nor save it");
      // library folder: the command records it in the workspace setting; edits are refused
      const sub = path.join(folder.fsPath, "tmp-edlib-lib");
      mkdirSync(sub, { recursive: true });
      writeFileSync(path.join(sub, "lib.sysml"), "package EdLibStd { part def Gear; }\n");
      const entry = `${path.basename(folder.fsPath)}/tmp-edlib-lib`;
      try {
        await vscode.commands.executeCommand("sysml.libraries.addFolder", vscode.Uri.joinPath(folder, "tmp-edlib-lib"));
        await waitFor(() => (vscode.workspace.getConfiguration("sysml").get<string[]>("libraries.folders") ?? []).includes(entry), 10000, "the folder is recorded in sysml.libraries.folders");
        assert.ok(!onDisk(model).includes("tmp-edlib-lib"), "the dependency is not written into the model");
        await waitFor(() => api.model.index.findByQualifiedName("EdLibStd::Gear").length > 0, 30000, "the library file is indexed");
        const r = await viaMcp(api, "sysml_rename_element", { element: "EdLibStd::Gear", newName: "Cog" });
        assert.strictEqual(r.isError, true, "the agent edit is refused");
        assert.match(r.text, /library folder.*read-only/);
        assert.ok(readFileSync(path.join(sub, "lib.sysml"), "utf8").includes("Gear"), "the file stays unchanged and writable on disk");
        const cats = await api.provider.getChildren(undefined);
        assert.ok(cats.some((n) => n.kind === "libraries"), "the Libraries category is listed");
      } finally {
        await vscode.workspace.getConfiguration("sysml").update("libraries.folders", undefined, vscode.ConfigurationTarget.Workspace);
        rmSync(sub, { recursive: true, force: true });
      }
    })],
    ["Tree: drops into and out of a library folder are refused, a library file offers no Delete File, and the four tree filters show and hide their content", scenario("EdFilt", { "tmp-edfilt.sysmld": gen("EdFilt") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const cfg = () => vscode.workspace.getConfiguration("sysml");
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdFilt")), 10000, "the tree has the package");
      const sub = path.join(folder.fsPath, "tmp-edfilt-lib");
      const loose = path.join(folder.fsPath, "tmp-edfilt-loose.sysml");
      mkdirSync(sub, { recursive: true });
      writeFileSync(path.join(sub, "lib.sysml"), "package EdFiltStd { part def Gear; }\n");
      writeFileSync(loose, "namespace { part def EdFiltLoose; }\n");
      const original = onDisk(model);
      const groups = async () => {
        const cat = (await api.provider.getChildren(undefined)).find((n) => n.kind === "libraries");
        return cat ? (await api.provider.getChildren(cat)).map((n) => label(n)) : [];
      };
      try {
        await vscode.commands.executeCommand("sysml.libraries.addFolder", vscode.Uri.joinPath(folder, "tmp-edfilt-lib"));
        await waitFor(() => api.model.index.findByQualifiedName("EdFiltStd::Gear").length > 0, 30000, "the library file is indexed");
        const libCat = (await api.provider.getChildren(undefined)).find((n) => n.kind === "libraries")!;
        const userGroup = (await api.provider.getChildren(libCat)).find((n) => label(n) === "User")!;
        const libFile = (await api.provider.getChildren(userGroup)).find((n) => n.uri.endsWith("tmp-edfilt-lib/lib.sysml"))!;
        assert.ok(libFile, "the library file is listed under Libraries / User");
        assert.strictEqual(api.provider.getTreeItem(libFile).contextValue, "sysmlLibraryFile", "a library file has its own context value");
        const libPkg = (await api.provider.getChildren(libFile)).find((n) => label(n) === "EdFiltStd")!;
        const gear = (await api.provider.getChildren(libPkg)).find((n) => label(n) === "Gear")!;
        const drop = async (source: ModelNode, target: ModelNode) => {
          const dt = new vscode.DataTransfer();
          api.dnd.handleDrag([source], dt);
          await api.dnd.handleDrop(target, dt);
        };
        const kid = (n: string) => api.provider.getChildren(rootNode).find((x) => label(x) === n)!;
        await drop(kid("vehicle2"), libPkg);
        assert.strictEqual(rec.fails.length, 1, "a drop into a library is refused with a message");
        assert.match(rec.fails[0]!.reason, /read-only|library/i);
        await drop(gear, rootNode!);
        assert.strictEqual(rec.fails.length, 2, "a drop out of a library is refused with a message");
        assert.strictEqual(onDisk(model), original, "refused drops change nothing");
        assert.ok(readFileSync(path.join(sub, "lib.sysml"), "utf8").includes("Gear"), "the library file is unchanged");
        // Delete File on a library file: not offered, and the command refuses
        await vscode.commands.executeCommand("sysml.tree.deleteFile", libFile);
        assert.ok(existsSync(path.join(sub, "lib.sysml")), "Delete File does not delete a library file");
        assert.strictEqual(rec.confirms.length, 0, "no confirmation was asked");
        // filters
        assert.deepStrictEqual(await groups(), ["User"], "by default only the user library is listed");
        await cfg().update("tree.showUserLibraries", false, vscode.ConfigurationTarget.Workspace);
        await waitFor(async () => (await groups()).length === 0, 10000, "hiding user libraries removes the User group");
        await cfg().update("tree.showUserLibraries", undefined, vscode.ConfigurationTarget.Workspace);
        await waitFor(async () => (await groups()).includes("User"), 10000, "user libraries are back");
        await cfg().update("tree.showStandardLibraries", true, vscode.ConfigurationTarget.Workspace);
        await waitFor(async () => (await groups()).includes("Standard"), 15000, "showing standard libraries adds the Standard group");
        await cfg().update("tree.showStandardLibraries", undefined, vscode.ConfigurationTarget.Workspace);
        await waitFor(async () => !(await groups()).includes("Standard"), 10000, "standard libraries are hidden again");
        // Root namespaces: the toggle reaches the provider (the filter itself is unit tested on anonymous namespaces)
        const filters = () => ({ rootNamespaces: cfg().get<boolean>("tree.showRootNamespaces", true) });
        assert.strictEqual(filters().rootNamespaces, true, "root namespaces are shown by default");
        await cfg().update("tree.showRootNamespaces", false, vscode.ConfigurationTarget.Workspace);
        await waitFor(() => filters().rootNamespaces === false, 10000, "hiding root namespaces reaches the tree");
        await cfg().update("tree.showRootNamespaces", undefined, vscode.ConfigurationTarget.Workspace);
        await waitFor(() => filters().rootNamespaces === true, 10000, "root namespaces are shown again");
        // memberships: an import statement becomes an item
        const doc = await vscode.workspace.openTextDocument(uriOf(model));
        const edit = new vscode.WorkspaceEdit();
        edit.insert(doc.uri, new vscode.Position(1, 0), "  private import EdFilt::Engine;\n");
        await vscode.workspace.applyEdit(edit);
        await doc.save();
        const count = async () => (await api.provider.getChildren(rootNode)).length;
        await waitFor(async () => (await api.provider.getChildren(rootNode)).length > 0, 10000, "reindexed");
        const hidden = await count();
        await cfg().update("tree.showMemberships", true, vscode.ConfigurationTarget.Workspace);
        await waitFor(async () => (await count()) === hidden + 1, 10000, "showing memberships lists the import as one more item");
      } finally {
        for (const k of ["tree.showMemberships", "tree.showRootNamespaces", "tree.showStandardLibraries", "tree.showUserLibraries", "libraries.folders"]) await cfg().update(k, undefined, vscode.ConfigurationTarget.Workspace);
        rmSync(sub, { recursive: true, force: true });
        rmSync(loose, { force: true });
      }
    })],
    ["Tree: Edit Expression replaces only the attribute value text and saves at once; invalid text is refused and nothing is saved; the Properties panel applies the same edit", scenario("EdExpr", { "tmp-edexpr.sysmld": gen("EdExpr") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdExpr")), 10000, "the tree has the package");
      const original = onDisk(model);
      const vehicle = api.provider.getChildren(rootNode).find((n) => label(n) === "Vehicle")!;
      await waitFor(() => api.provider.getChildren(vehicle).some((n) => label(n) === "mass"), 10000, "the tree has the attribute");
      const mass = api.provider.getChildren(vehicle).find((n) => label(n) === "mass")!;
      assert.match(String(api.provider.getTreeItem(mass).description), /= 1000/, "the tree shows the expression text");
      await vscode.commands.executeCommand("sysml.tree.editExpression", mass, "1 +");
      await sleep(400);
      assert.strictEqual(onDisk(model), original, "invalid text is not saved");
      script.input = "2 * 500";
      await vscode.commands.executeCommand("sysml.tree.editExpression", mass);
      await settled(model, { present: ["attribute mass = 2 * 500;"] }, 15000, "the value text is replaced in the file");
      assert.strictEqual(onDisk(model), original.replace("= 1000", "= 2 * 500"), "nothing else changed");
      await clean(model);
      // The Properties panel sends the same message the Update button does.
      const mass2 = api.provider.getChildren(vehicle).find((n) => label(n) === "mass")!;
      type St = { kind: string; ref?: { id: string; uri: string }; expression?: { value: string } };
      const state = () => api.properties.state() as St | undefined;
      api.properties.select(mass2);
      await waitFor(() => state()?.kind === "element" && state()?.expression?.value === "2 * 500", 10000, "the panel shows the expression text");
      await api.properties.post({ type: "setProperties", ref: state()!.ref, changes: { expression: "7" } });
      await settled(model, { present: ["attribute mass = 7;"] }, 15000, "the Properties edit is saved");
      await undoActive();
    }, { model: "package EdExpr {\n  part def Engine;\n  part def Vehicle {\n    attribute mass = 1000;\n    part engine : Engine;\n    part spare;\n  }\n}\n" })],

    ["Diagram: Ctrl+D duplicates the selected node's element and shows a node for the copy; only the model edit is saved", scenario("EdDupD", { "tmp-eddupd.sysmld": gen("EdDupD") }, async ({ model, diagram }) => {
      const original = onDisk(model);
      const diskBefore = onDisk(diagram);
      await api.diagram.open(uriOf(diagram));
      await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.length > 0), "rendered");
      await gesture(diagram, { kind: "select", id: "n2" });
      await gesture(diagram, { kind: "key", key: "d", ctrl: true });
      await settled(model, { present: ["part def Vehicle_copy {"] }, 15000, "the copy is written");
      await waitFor(() => mem(diagram).nodes.some((n) => n.ref === "EdDupD::Vehicle_copy"), 15000, "the diagram shows a node for the copy");
      // Like every element created from a diagram, the copy's node is written with the model edit; nothing else of the diagram is saved.
      const written = JSON.parse(onDisk(diagram)) as DiagramDoc;
      assert.deepStrictEqual(written.nodes.filter((n) => n.ref !== "EdDupD::Vehicle_copy"), (JSON.parse(diskBefore) as DiagramDoc).nodes, "the other nodes and the layout are not saved");
      await undoActive();
      await settled(model, { equals: original }, 15000, "undo removes the copy");
    })],

    ["Diagram: Ctrl+D on two nodes with different owners puts each copy at its own original's position, in its own container", scenario("EdDupE", { "tmp-eddupe.sysmld": { version: 1, kind: "general", root: "EdDupE", sources: ["tmp-eddupe.sysml"], nodes: [
      { id: "n1", ref: "EdDupE" },
      { id: "n2", ref: "EdDupE::Vehicle", parent: "n1", x: 100, y: 100 },
      { id: "n3", ref: "EdDupE::Engine", parent: "n1", x: 300, y: 50 },
      { id: "n5", ref: "EdDupE::Vehicle::engine", parent: "n2", x: 20, y: 30 },
    ], edges: [] } }, async ({ model, diagram }) => {
      const original = onDisk(model);
      await api.diagram.open(uriOf(diagram));
      await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.length > 0), "rendered");
      await gesture(diagram, { kind: "select", id: "n3" });
      await gesture(diagram, { kind: "select", id: "n5", shift: true });
      await gesture(diagram, { kind: "key", key: "d", ctrl: true });
      await settled(model, { present: ["part def Engine_copy;", "part engine_copy : Engine;"] }, 15000, "both copies are written");
      assert.strictEqual(onDisk(model).split("part def Vehicle_copy").length, 1, "nothing else is copied");
      await waitFor(() => mem(diagram).nodes.some((n) => n.ref === "EdDupE::Engine_copy") && mem(diagram).nodes.some((n) => n.ref === "EdDupE::Vehicle::engine_copy"), 15000, "both copies are drawn");
      const e = mem(diagram).nodes.find((n) => n.ref === "EdDupE::Engine_copy")!;
      const s = mem(diagram).nodes.find((n) => n.ref === "EdDupE::Vehicle::engine_copy")!;
      assert.deepStrictEqual([e.parent, e.x, e.y], ["n1", 330, 80], "the package-level copy sits beside Engine in the package node");
      assert.deepStrictEqual([s.parent, s.x, s.y], ["n2", 50, 60], "the copy of the nested part sits beside engine in the Vehicle node");
      await undoActive();
      await settled(model, { equals: original }, 15000, "undo removes both copies in one step");
    })],

    ["Tree: Redefine Inherited Feature inserts :> > in the usage, leaves the definition unchanged and the tree shows it", scenario("EdRedef", { "tmp-edredef.sysmld": gen("EdRedef") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const child = (p: ModelNode | undefined, l: string) => api.provider.getChildren(p).find((n) => label(n) === l);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdRedef")), 10000, "the tree has the package");
      const before = onDisk(model);
      const definition = (t: string) => t.slice(t.indexOf("part def Vehicle"), t.indexOf("part vehicle1"));
      script.pick = "engine";
      await vscode.commands.executeCommand("sysml.tree.redefine", child(rootNode, "vehicle2"));
      await settled(model, { present: ["part :>> engine;"] }, 15000, "the redefinition is written");
      const after = onDisk(model);
      assert.ok(after.includes("part vehicle2 : Vehicle {\n    part :>> engine;\n  }"), "a body was created in the usage");
      assert.strictEqual(definition(after), definition(before), "the definition text is unchanged");
      await clean(model);
      await waitFor(() => !!child(child(rootNode, "vehicle2"), "engine"), 10000, "the tree shows the redefinition under the usage");
      // The redefined feature is no longer offered.
      script.pick = "engine";
      await vscode.commands.executeCommand("sysml.tree.redefine", child(rootNode, "vehicle2"));
      await sleep(300);
      assert.strictEqual(onDisk(model), after, "nothing is inserted twice");
    })],

    ["Deletion impact: Alt+Delete on a diagram node and the tree Delete show the direct and indirect report before deleting", scenario("EdImp", { "tmp-edimp.sysmld": gen("EdImp"), "tmp-edimp2.sysmld": gen("EdImp") }, async ({ model, diagram }) => {
      const original = onDisk(model);
      // Alt+Delete on `engine` asks even though nothing needs confirming for a plain Delete from Model; the report counts the node in the other diagram file and in the open diagram where it started.
      script.confirm = false;
      await gesture(diagram, { kind: "select", id: "n5" });
      await gesture(diagram, { kind: "key", key: "Delete", alt: true });
      await waitFor(() => rec.confirms.length === 1, 10000, "Alt+Delete asked for confirmation");
      assert.match(rec.confirms[0]!.detail, /Direct: owns nothing/);
      assert.match(rec.confirms[0]!.detail, /Indirect: 2 diagram nodes in 2 diagram files/);
      await sleep(300);
      assert.strictEqual(onDisk(model), original, "declined: nothing deleted");
      script.confirm = true;
      await gesture(diagram, { kind: "key", key: "Delete", alt: true });
      await settled(model, { absent: ["part engine : Engine;"] }, 15000, "confirmed: the declaration is removed");
      await clean(model);
      // The tree Delete shows the same report.
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdImp")), 10000, "the tree has the package");
      script.confirm = false;
      rec.confirms = [];
      await vscode.commands.executeCommand("sysml.tree.delete", api.provider.getChildren(rootNode).find((n) => label(n) === "Vehicle"));
      await waitFor(() => rec.confirms.length === 1, 10000, "the tree asked");
      assert.match(rec.confirms[0]!.detail, /Direct: deletes 2 owned elements/);
      assert.match(rec.confirms[0]!.detail, /Indirect: /);
      assert.ok(onDisk(model).includes("part def Vehicle"), "declined: nothing deleted");
    })],

    ["Shorthand label: renaming a node with `name <short> :> sub : Type [n]` sets the parts at once; a mistake names the token and changes nothing", scenario("EdSh", { "tmp-edsh.sysmld": gen("EdSh") }, async ({ model, diagram }) => {
      const original = onDisk(model);
      await gesture(diagram, { kind: "inlineRename", id: "n5", text: "engine <e1> [2] :> spare", commit: true });
      await settled(model, { present: ["part <e1> engine : Engine[2] :> spare;"] }, 15000, "the parts of the label are written");
      // The save and re-parse must be finished, or the undo races them.
      await clean(model);
      await undoActive();
      await settled(model, { equals: original }, 15000, "one undo restores the declaration");
      await gesture(diagram, { kind: "select", id: "n5" });
      await gesture(diagram, { kind: "key", key: "F2" });
      await c.eventually(async () => assert.strictEqual((await metrics(diagram)).inlineEditor, true), "F2 opens the inline editor");
      await gesture(diagram, { kind: "inline", text: "engine : Engine [x]" });
      await c.eventually(async () => assert.match(String((await metrics(diagram)).inline?.error ?? ""), /\[x\]/), "the editor names the offending token while typing");
      await gesture(diagram, { kind: "key", key: "Escape" });
      assert.strictEqual(onDisk(model), original, "nothing applied");
    })],

    ["Properties: visibility is a choice applied at once, and removing it restores the text", scenario("EdVis", { "tmp-edvis.sysmld": gen("EdVis") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const child = (p: ModelNode | undefined, l: string) => api.provider.getChildren(p).find((n) => label(n) === l);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdVis")), 10000, "the tree has the package");
      type St = { kind: string; ref?: { id: string; uri: string }; fields?: Record<string, { value: string }> };
      const state = () => api.properties.state() as St | undefined;
      const original = onDisk(model);
      api.properties.select(child(child(rootNode, "Vehicle"), "spare")!);
      await waitFor(() => state()?.kind === "element" && state()?.fields?.name?.value === "spare", 5000, "the panel shows spare");
      assert.strictEqual(state()!.fields!.visibility!.value, "");
      await api.properties.post({ type: "setProperties", ref: state()!.ref, changes: { visibility: "protected" } });
      await settled(model, { present: ["protected part spare;"] }, 15000, "saved at once");
      await clean(model);
      await waitFor(() => state()?.fields?.visibility?.value === "protected", 10000, "the panel shows the new value");
      await api.properties.post({ type: "setProperties", ref: state()!.ref, changes: { visibility: null } });
      await settled(model, { equals: original }, 15000, "removing the keyword restores the text");
    })],

    ["Model browser and nested redefinition: Replace Reference and Set Type pick from a tree; Redefine offers engine.power from the tree and from a diagram node", scenario("EdBr", {
      "tmp-edbr.sysmld": { version: 1, kind: "general", root: "EdBr", sources: ["tmp-edbr.sysml"], nodes: [{ id: "n1", ref: "EdBr" }, { id: "n2", ref: "EdBr::vehicle1", parent: "n1" }], edges: [] },
    }, async ({ model, diagram }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const child = (p: ModelNode | undefined, l: string) => api.provider.getChildren(p).find((n) => label(n) === l);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdBr")), 10000, "the tree has the package");
      const vehicle = child(rootNode, "Vehicle");
      // Replace Reference: the browser opens the package, then the Motor definition is chosen.
      script.picks = ["$(chevron-right) EdBr", "Motor"];
      await vscode.commands.executeCommand("sysml.tree.replaceReference", child(vehicle, "engine"));
      await settled(model, { present: ["part engine : Motor;"] }, 15000, "the reference was replaced through the browser");
      await clean(model);
      // Set Type: the untyped usage gets a definition of its kind.
      script.picks = ["$(chevron-right) EdBr", "Engine"];
      await vscode.commands.executeCommand("sysml.tree.setType", child(vehicle, "spare"));
      await settled(model, { present: ["part spare : Engine;"] }, 15000, "the type was set through the browser");
      await clean(model);
      // Nested redefinition from the tree: engine is typed Motor now, which has no features; give it a typed Engine first.
      script.picks = ["$(chevron-right) EdBr", "Engine"];
      await vscode.commands.executeCommand("sysml.tree.replaceReference", child(vehicle, "engine"));
      await settled(model, { present: ["part engine : Engine;"] }, 15000, "engine is an Engine again");
      await clean(model);
      const before = onDisk(model);
      script.pick = "engine.power";
      await vscode.commands.executeCommand("sysml.tree.redefine", child(rootNode, "vehicle1"));
      await settled(model, { present: ["attribute :>> engine.power;"] }, 15000, "the nested redefinition is written in the usage");
      const definition = (t: string) => t.slice(t.indexOf("part def Engine"), t.indexOf("part vehicle1"));
      assert.strictEqual(definition(onDisk(model)), definition(before), "the definitions are unchanged");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await vscode.commands.executeCommand("undo");
      await doc.save();
      await settled(model, { equals: before }, 15000, "the undone text is saved");
      // From a diagram node: the buffer must show the undone text, or the redefinition is not offered again.
      await waitFor(() => vscode.workspace.textDocuments.find((d) => d.uri.fsPath === uriOf(model).fsPath)?.getText() === before, 15000, "the editor buffer shows the undone text");
      await gesture(diagram, { kind: "menu", id: "n2", action: "redefine" });
      await settled(model, { present: ["attribute :>> engine.power;"] }, 15000, "the diagram node offers the same redefinition");
    }, { model: `package EdBr {
  part def Engine { attribute power; }
  part def Motor;
  part def Vehicle { part engine : Engine; part spare; }
  part vehicle1 : Vehicle;
}
`, probe: "Vehicle" })],

    ["Properties panel: shows the selected usage with inherited features, edits are saved at once, Redefine inserts :>> and the definition is untouched", scenario("EdProps", { "tmp-edprops.sysmld": gen("EdProps") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const child = (p: ModelNode | undefined, l: string) => api.provider.getChildren(p).find((n) => label(n) === l);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdProps")), 10000, "the tree has the package");
      type St = { kind: string; ref?: { id: string; uri: string }; fields?: Record<string, { value: string; disabled?: string }>; inherited?: { name: string; canRedefine: boolean; member?: { id: string; uri: string } }[] };
      const state = () => api.properties.state() as St | undefined;
      const usage = child(rootNode, "vehicle2")!;
      api.properties.select(usage);
      await waitFor(() => state()?.kind === "element" && state()?.fields?.name?.value === "vehicle2", 5000, "the panel shows the usage");
      const engine = state()!.inherited!.find((i) => i.name === "engine");
      assert.ok(engine?.canRedefine, "inherited engine can be redefined");
      const before = onDisk(model);
      const definition = (t: string) => t.slice(t.indexOf("part def Vehicle"), t.indexOf("part vehicle1"));
      await api.properties.post({ type: "setProperties", ref: state()!.ref, changes: { documentation: "Panel doc." } });
      await settled(model, { present: ["Panel doc."] }, 15000, "the documentation is saved at once");
      await clean(model);
      await api.properties.post({ type: "redefine", ref: state()!.ref, member: engine!.member });
      await settled(model, { present: [":>> engine"] }, 15000, "the redefinition is written");
      assert.strictEqual(definition(onDisk(model)), definition(before), "the definition text is unchanged");
      await waitFor(() => !state()?.inherited?.some((i) => i.name === "engine"), 10000, "the panel no longer offers the redefined feature");
    })],

    ["Elements view, reached through the folders and the file: element nodes are editable (sysmlElement context value, Add Child and Rename work)", scenario("EdFold", { "tmp-edfold.sysmld": gen("EdFold") }, async ({ model }) => {
      {
        const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
        const kids = async (n?: ModelNode): Promise<ModelNode[]> => await api.provider.getChildren(n);
        const find = async (p: ModelNode | undefined, l: string) => (await kids(p)).find((n) => label(n) === l)!;
        const file = async () => await find((await kids())[0], model);
        await waitFor(async () => !!(await find((await kids())[0], model)), 15000, "the file is in the Folders tree");
        const pkg = async () => await find(await file(), "EdFold");
        const v1 = async () => await find(await pkg(), "vehicle1");
        assert.match(String(api.provider.getTreeItem(await v1()).contextValue), /^sysmlElement(Redefinable)?$/);
        script.pick = "Part"; script.input = "foldchild";
        await vscode.commands.executeCommand("sysml.tree.addChild", await v1());
        await settled(model, { present: ["part foldchild;"] }, 15000, "Add Child wrote the declaration");
        await clean(model);
        script.input = "cell";
        await vscode.commands.executeCommand("sysml.tree.rename", await find(await v1(), "battery"));
        await settled(model, { present: ["part cell;"] }, 15000, "renamed");
        await clean(model);
      }
    })],

    ["Syntax errors: an edit is refused with Go to error, and valid files with undisplayed constructs are edited", scenario("EdErr", { "tmp-ederr.sysmld": gen("EdErr") }, async ({ model, diagram }) => {
      const good = "package EdErrB {\n  part def A {\n    part x;\n  }\n}\n";
      const valid = "package EdOk {\n  part def A;\n  state def S;\n  calc def K { in x; }\n}\n";
      writeFileSync(uriOf("tmp-ederrb.sysml").fsPath, good);
      writeFileSync(uriOf("tmp-edok.sysml").fsPath, valid);
      try {
        const bdoc = await vscode.workspace.openTextDocument(uriOf("tmp-ederrb.sysml"));
        await vscode.workspace.openTextDocument(uriOf("tmp-edok.sysml"));
        await waitFor(() => api.model.index.findByQualifiedName("EdErrB::A").length > 0 && api.model.index.findByQualifiedName("EdOk::A").length > 0, 90000, "both files indexed");
        // break the first file in the editor (unsaved): its last good model is kept, the file has a syntax error
        const we = new vscode.WorkspaceEdit();
        we.replace(bdoc.uri, new vscode.Range(2, 4, 2, 11), "part x : ;");
        await vscode.workspace.applyEdit(we);
        const key = vscode.Uri.file(uriOf("tmp-ederrb.sysml").fsPath).toString();
        await waitFor(() => (api.model.index.getDocument(key)?.errors.length ?? 0) > 0, 60000, "the syntax error is known");
        const r = await api.agent.testCallToolOverMcp("sysml_create_element", { owner: "EdErrB::A", kind: "part", name: "y" });
        assert.strictEqual(r.isError, true);
        assert.match(r.text, /syntax error/);
        assert.strictEqual(readFileSync(uriOf("tmp-ederrb.sysml").fsPath, "utf8"), good, "no text was changed or saved");
        assert.ok(!bdoc.getText().includes("part y"));
        const ok = await api.agent.testCallToolOverMcp("sysml_create_element", { owner: "EdOk::A", kind: "part", name: "y" });
        assert.strictEqual(ok.isError, false, ok.text);
        assert.match(readFileSync(uriOf("tmp-edok.sysml").fsPath, "utf8"), /state def S;\n  calc def K \{ in x; \}/, "undisplayed constructs untouched");
        void model; void diagram;
      } finally {
        await close();
        rmSync(uriOf("tmp-ederrb.sysml").fsPath, { force: true });
        rmSync(uriOf("tmp-edok.sysml").fsPath, { force: true });
      }
    })],

    ["Agent: Create and place on an open diagram is one undo step from the diagram; the file and node are on disk at once", scenario("EdAg1", { "tmp-edag1.sysmld": gen("EdAg1") }, async ({ model, diagram }) => {
      const original = MODEL("EdAg1");
      const r = await viaLm("sysml_create_element", { owner: "EdAg1::Vehicle", kind: "part", name: "battery", type: "Engine", diagram });
      const j = JSON.parse(r.text) as { created: { qualifiedName: string }; filesChanged: string[]; diagram: { placed: boolean } };
      assert.strictEqual(j.created.qualifiedName, "EdAg1::Vehicle::battery");
      assert.deepStrictEqual(j.filesChanged, [model]);
      assert.strictEqual(j.diagram.placed, true);
      assert.match(onDisk(model), /part battery : Engine;/);
      await clean(model);
      assert.ok(diskDiagram(diagram).nodes.some((n) => n.ref === "EdAg1::Vehicle::battery"), "node on disk");
      assert.ok(mem(diagram).nodes.some((n) => n.ref === "EdAg1::Vehicle::battery"), "node in the open diagram");
      await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.some((n) => n.text?.includes("battery"))), "drawn");
      await undoActive();
      await settled(model, { equals: original }, 15000, "one undo reverses the text");
      await waitFor(() => !mem(diagram).nodes.some((n) => n.ref === "EdAg1::Vehicle::battery"), 15000, "one undo reverses the node");
      await waitFor(() => !diskDiagram(diagram).nodes.some((n) => n.ref === "EdAg1::Vehicle::battery"), 15000, "and the file");
    })],

    ["Agent: an edit without a diagram is one undo step in the text editor; Delete versus remove; inherited delete refused; same results on both channels", scenario("EdAg2", { "tmp-edag2.sysmld": gen("EdAg2") }, async ({ model, diagram }) => {
      const original = MODEL("EdAg2");
      const bytesBefore = readFileSync(uriOf(model).fsPath);
      const a = await viaLm("sysml_create_element", { owner: "EdAg2::Vehicle", kind: "port", name: "p9" });
      assert.strictEqual(JSON.parse(a.text).created.qualifiedName, "EdAg2::Vehicle::p9");
      assert.ok(onDisk(model).includes("port p9;"), "saved to disk");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      assert.strictEqual(doc.isDirty, false);
      await clean(model);
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await vscode.commands.executeCommand("undo");
      await waitFor(() => doc.getText() === original, 5000, "one undo in the text editor reverses the whole agent edit");
      // Save this document itself: the generic save command acts on whichever editor has focus.
      await doc.save();
      await waitFor(() => readFileSync(uriOf(model).fsPath).equals(bytesBefore), 5000, "the undone text is saved to disk");
      // identical results over both channels: refused calls give identical text, applied calls do too on identical starting text
      const refusal = { element: "EdAg2::vehicle1::engine" };
      const ra = await viaLm("sysml_delete_element", refusal);
      const rb = await viaMcp(api, "sysml_delete_element", refusal);
      assert.strictEqual(rb.isError, true);
      assert.strictEqual(ra.text, rb.text, "identical refusal");
      assert.match(rb.text, /inherited from Vehicle/);
      assert.strictEqual(onDisk(model), original, "no file changes");
      const call: [string, object] = ["sysml_rename_element", { element: "EdAg2::Engine", newName: "Motor" }];
      // The answer names the diagram files whose references the rename changes. The open diagram follows the text (the rename, then the
      // restored file) a moment later, so each call waits until it refers to Engine again.
      const refersToEngine = () => mem(diagram).nodes.some((n) => n.ref === "EdAg2::Engine");
      await waitFor(refersToEngine, 15000, "the diagram refers to Engine");
      const l = await viaLm(...call);
      const afterLm = onDisk(model);
      writeFileSync(uriOf(model).fsPath, original);
      await waitFor(() => api.model.index.findByQualifiedName("EdAg2::Engine").length === 1, 15000, "restored");
      await sleep(300);
      await waitFor(refersToEngine, 15000, "the open diagram followed the restored text");
      const mcp = await viaMcp(api, ...call);
      assert.strictEqual(mcp.isError, false, mcp.text);
      assert.strictEqual(l.text, mcp.text, "identical result text");
      assert.strictEqual(onDisk(model), afterLm, "identical file text");
      assert.deepStrictEqual({ ...JSON.parse(l.text), x: 0 }, { ...JSON.parse(mcp.text), x: 0 });
      // delete versus remove
      writeFileSync(uriOf(model).fsPath, original);
      await waitFor(() => api.model.index.findByQualifiedName("EdAg2::Engine").length === 1 && api.model.index.findByQualifiedName("EdAg2::Vehicle::engine").length === 1, 15000, "restored again");
      await sleep(300);
      const rm = await viaLm("sysml_remove_from_diagram", { path: diagram, ids: ["n5"] });
      assert.ok(!rm.text.includes("error"));
      assert.strictEqual(onDisk(model), original, "remove-from-diagram changes only the diagram");
      const del = await viaLm("sysml_delete_element", { element: "EdAg2::Vehicle::spare" });
      assert.strictEqual(JSON.parse(del.text).deleted, "EdAg2::Vehicle::spare");
      assert.ok(!onDisk(model).includes("part spare;"), "delete-element removes the declaration");
      assert.ok(!mem(diagram).nodes.some((n) => n.ref === "EdAg2::Vehicle::spare"), "and its node");
    })],

    ["Parity: the same edit from the GUI (tree) and from the agent gives byte-identical text", scenario("EdPar", { "tmp-edpar.sysmld": gen("EdPar") }, async ({ model }) => {
      const original = MODEL("EdPar");
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const child = (p: ModelNode | undefined, l: string) => api.provider.getChildren(p).find((n) => label(n) === l);
      let par: ModelNode | undefined;
      await waitFor(async () => !!(par = (await elementRoots(api)).find((r) => label(r) === "EdPar")), 10000, "tree");
      script.pick = "Port"; script.input = "px";
      // Neither await has a limit of its own: the command waits on a prompt, the tool call on the model service queue (#410).
      const pending = () => `scripted prompts answered: [${rec.asked.join(", ")}]; model service operations: [${api.edit.pendingOperations().join(", ")}]`;
      const vehicle1 = child(par, "vehicle1");
      assert.ok(vehicle1, "the tree has vehicle1");
      await bounded(Promise.resolve(vscode.commands.executeCommand("sysml.tree.addChild", vehicle1)), 30000, "the tree command sysml.tree.addChild returns", pending);
      await settled(model, { present: ["port px;"] }, 15000, "GUI edit");
      const gui = onDisk(model);
      writeFileSync(uriOf(model).fsPath, original);
      await waitFor(() => !api.model.index.findByQualifiedName("EdPar::vehicle1::px").length, 15000, "reset");
      await sleep(400);
      const r = await bounded(viaLm("sysml_create_element", { owner: "EdPar::vehicle1", kind: "port", name: "px" }), 30000, "the agent tool sysml_create_element returns", pending);
      assert.ok(!r.text.includes("Invalid"), r.text);
      assert.strictEqual(onDisk(model), gui, "byte-identical");
    })],

    ["Undo then Redo in the text editor: the node is removed (no placeholder) and comes back at its position", scenario("EdRdo", { "tmp-edrdo.sysmld": gen("EdRdo") }, async ({ model, diagram }) => {
      const original = MODEL("EdRdo");
      script.input = "wheel";
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10 });
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdRdo::Vehicle::wheel"), 15000, "node placed");
      const at = diskDiagram(diagram).nodes.find((n) => n.ref === "EdRdo::Vehicle::wheel")!;
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await vscode.commands.executeCommand("undo");
      await waitFor(() => doc.getText() === original, 5000, "undo in the text editor (a clean parse without the element)");
      await waitFor(() => !mem(diagram).nodes.some((n) => n.ref === "EdRdo::Vehicle::wheel"), 15000, "the node is removed");
      await c.eventually(async () => assert.ok(!(await metrics(diagram)).nodes.some((n) => n.shape === "unresolved")), "no placeholder");
      await vscode.commands.executeCommand("redo");
      await waitFor(() => doc.getText().includes("part wheel;"), 5000, "redo in the text editor");
      await waitFor(() => mem(diagram).nodes.some((n) => n.ref === "EdRdo::Vehicle::wheel"), 15000, "the node is back");
      const back = mem(diagram).nodes.find((n) => n.ref === "EdRdo::Vehicle::wheel")!;
      assert.deepStrictEqual({ x: back.x, y: back.y, parent: back.parent }, { x: at.x, y: at.y, parent: at.parent }, "restored at its previous position");
      await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.some((n) => n.text?.includes("wheel") && n.shape !== "unresolved")), "drawn again");
      await vscode.commands.executeCommand("workbench.action.files.revert");
    })],

    ["Typing an incomplete statement never removes a created node and never writes to disk; fixing the file keeps it", scenario("EdTyping", { "tmp-edtyping.sysmld": gen("EdTyping") }, async ({ model, diagram }) => {
      script.input = "wheel";
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10 });
      await waitFor(() => diskDiagram(diagram).nodes.some((n) => n.ref === "EdTyping::Vehicle::wheel"), 15000, "node placed");
      await clean(model);
      const textOnDisk = onDisk(model);
      const diagramOnDisk = onDisk(diagram);
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      const key = vscode.Uri.file(uriOf(model).fsPath).toString();
      // type an incomplete statement right after the new part (unsaved)
      const at = doc.positionAt(doc.getText().indexOf("part wheel;") + "part wheel;".length);
      const we = new vscode.WorkspaceEdit();
      we.insert(doc.uri, at, "\n    part broken : ;");
      await vscode.workspace.applyEdit(we);
      await waitFor(() => (api.model.index.getDocument(key)?.errors.length ?? 0) > 0, 60000, "the syntax error is known");
      await sleep(800);
      assert.ok(mem(diagram).nodes.some((n) => n.ref === "EdTyping::Vehicle::wheel"), "the node stays while the file does not parse");
      await c.eventually(async () => assert.ok((await metrics(diagram)).nodes.some((n) => n.text?.includes("wheel"))), "and is drawn");
      assert.strictEqual(onDisk(model), textOnDisk, "the .sysml file on disk is unchanged");
      assert.strictEqual(onDisk(diagram), diagramOnDisk, "the diagram file on disk is unchanged");
      // fix it: remove the typed text
      const fix = new vscode.WorkspaceEdit();
      const start = doc.positionAt(doc.getText().indexOf("\n    part broken : ;"));
      fix.delete(doc.uri, new vscode.Range(start, doc.positionAt(doc.getText().indexOf("part broken : ;") + "part broken : ;".length)));
      await vscode.workspace.applyEdit(fix);
      await waitFor(() => (api.model.index.getDocument(key)?.errors.length ?? 0) === 0 && !api.model.index.getDocument(key)?.detailsPending, 60000, "the file parses again");
      await sleep(500);
      assert.ok(mem(diagram).nodes.some((n) => n.ref === "EdTyping::Vehicle::wheel"), "the node is still there after the fix");
      assert.ok(diskDiagram(diagram).nodes.some((n) => n.ref === "EdTyping::Vehicle::wheel"), "and on disk");
      assert.ok(!(await metrics(diagram)).nodes.some((n) => n.shape === "unresolved"), "no placeholder");
      await vscode.commands.executeCommand("workbench.action.files.revert");
    })],

    ["A file written from outside while open and clean is picked up before the next tool call (in place and by replace); a dirty buffer with a changed file is refused and nothing changes (#874)", scenario("EdStale", { "tmp-edstale.sysmld": gen("EdStale") }, async ({ model }) => {
      const file = uriOf(model).fsPath;
      const withLine = (text: string, line: string) => text.replace(/\}\s*$/, `${line}\n}\n`);
      // in place, as an agent's file write or `sed -i` without a rename does
      writeFileSync(file, withLine(onDisk(model), "  part def OutsideOne;"));
      const a = await viaMcp(api, "sysml_create_element", { owner: "EdStale::Vehicle", kind: "part", name: "toolOne" });
      assert.strictEqual(a.isError, false, a.text);
      await waitFor(() => textDoc(model)?.isDirty === false, 15000, "the document is clean after the first edit");
      assert.ok(/OutsideOne/.test(onDisk(model)) && /toolOne/.test(onDisk(model)), "the outside edit and the tool's edit are both on disk");
      assert.strictEqual(textDoc(model)?.getText().replace(/\r\n/g, "\n"), onDisk(model).replace(/\r\n/g, "\n"), "the document holds the file");
      // a read sees the file too, and the reload neither moves the focus nor opens a tab
      const tabs = () => vscode.window.tabGroups.all.map((g) => ({ active: g.activeTab?.label, tabs: g.tabs.map((t) => t.label) }));
      const before = tabs();
      writeFileSync(file, withLine(onDisk(model), "  part def OutsideRead;"));
      const read = await viaMcp(api, "sysml_get_element_tree", { root: "EdStale", depth: 2 });
      assert.match(read.text, /OutsideRead/);
      assert.deepStrictEqual(tabs(), before, "the tabs and the active editor are as before");
      // by replace: a temp file renamed over it, as `sed -i` does
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, withLine(onDisk(model), "  part def OutsideTwo;"));
      renameSync(tmp, file);
      const b = await viaMcp(api, "sysml_create_element", { owner: "EdStale::Vehicle", kind: "part", name: "toolTwo" });
      assert.strictEqual(b.isError, false, b.text);
      await waitFor(() => textDoc(model)?.isDirty === false, 15000, "the document is clean after the second edit");
      for (const name of ["OutsideOne", "OutsideRead", "OutsideTwo", "toolOne", "toolTwo"]) assert.ok(onDisk(model).includes(name), `${name} is on disk`);
      // dirty buffer and a changed file: a conflict
      const doc = textDoc(model)!;
      try {
        const we = new vscode.WorkspaceEdit();
        we.insert(doc.uri, new vscode.Position(0, 0), "// unsaved\n");
        await vscode.workspace.applyEdit(we);
        assert.strictEqual(doc.isDirty, true);
        const changed = withLine(onDisk(model), "  part def OutsideThree;");
        writeFileSync(file, changed);
        const r = await viaMcp(api, "sysml_create_element", { owner: "EdStale::Vehicle", kind: "part", name: "toolThree" });
        assert.strictEqual(r.isError, true, r.text);
        assert.match(r.text, /tmp-edstale\.sysml/);
        assert.match(r.text, /unsaved/);
        assert.strictEqual(onDisk(model), changed, "nothing was changed on disk");
        assert.strictEqual(doc.isDirty, true, "the editor's text is untouched");
        assert.ok(doc.getText().startsWith("// unsaved"));
      } finally {
        await vscode.window.showTextDocument(doc);
        await vscode.commands.executeCommand("workbench.action.files.revert");
      }
      await waitFor(() => !doc.isDirty, 15000, "the document is reverted");
    })],

    ["Inherited rule at depth 2 through the agent tools: delete, rename, set properties and create are refused; nothing changes; both channels agree", scenario(
      "EdDeep",
      { "tmp-eddeep.sysmld": { version: 1, kind: "general", root: "EdDeep", sources: ["tmp-eddeep.sysml"], nodes: [{ id: "n1", ref: "EdDeep" }], edges: [] } },
      async ({ model }) => {
        const original = onDisk(model);
        const calls = (path: string): [string, object][] => [
          ["sysml_delete_element", { element: path }],
          ["sysml_rename_element", { element: path, newName: "other" }],
          ["sysml_set_element_properties", { element: path, documentation: "x" }],
          ["sysml_create_element", { owner: path, kind: "part", name: "extra" }],
        ];
        // depth 2: an own member of the inherited `engine`, and a feature `engine` inherits from its type
        for (const path of ["EdDeep::vehicle1::engine::cylinder", "EdDeep::vehicle1::engine::piston"]) {
          for (const [name, input] of calls(path)) {
            const a = await viaLm(name, input);
            const b = await viaMcp(api, name, input);
            assert.strictEqual(b.isError, true, `${name} ${path}`);
            assert.match(b.text, /inherited/, `${name} ${path}`);
            assert.match(b.text, /EdDeep::(Vehicle|Engine)/);
            assert.strictEqual(a.text, b.text, `identical refusal over both channels: ${name} ${path}`);
          }
        }
        assert.strictEqual(onDisk(model), original, "no file was changed");
        assert.strictEqual(textDoc(model)?.isDirty, false);
      },
      { probe: "Vehicle", model: "package EdDeep {\n  part def Engine { part piston; }\n  part def Vehicle {\n    part engine : Engine {\n      part cylinder;\n    }\n  }\n  part vehicle1 : Vehicle;\n}\n" },
    )],

    ["Artifacts: the editor with the palette and the properties panel, in the dark and the light theme", scenario("EdPng", { "tmp-edpng.sysmld": gen("EdPng") }, async ({ diagram }) => {
      await gesture(diagram, { kind: "select", id: "n4" });
      await c.eventually(async () => assert.strictEqual((await metrics(diagram)).properties.id, "n4"), "the properties panel shows the selection");
      mkdirSync(c.artifactDir, { recursive: true });
      const save = async (theme: "editor-dark" | "editor-light", file: string) => {
        const png = Buffer.from(await api.diagram.pngWindow(uriOf(diagram), theme), "base64");
        assert.deepStrictEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `${file} is a PNG`);
        assert.ok(png.length > 8000, `${file} is ${png.length} bytes`);
        writeFileSync(path.join(c.artifactDir, file), png);
      };
      assert.strictEqual((await metrics(diagram)).theme, "dark", "the test window starts in a dark theme");
      await save("editor-dark", "editor-palette-properties-dark.png");
      const cfg = vscode.workspace.getConfiguration();
      try {
        await cfg.update("workbench.colorTheme", "Default Light Modern", vscode.ConfigurationTarget.Global);
        await c.eventually(async () => assert.strictEqual((await metrics(diagram)).theme, "light"), "the webview follows the light theme", 30000);
        await save("editor-light", "editor-palette-properties-light.png");
      } finally {
        await cfg.update("workbench.colorTheme", undefined, vscode.ConfigurationTarget.Global);
      }
    })],

    ["End to end (add-model-editing 5.1): add, rename, connect and delete from a diagram, the tree and an agent in one copy; after each step the text, the tree, the open diagram and the agent's read tools agree, and again after a reload", scenario(
      "EdE2E",
      {
        "tmp-ede2e.sysmld": {
          version: 1, kind: "interconnection", root: "EdE2E::Sys", sources: ["tmp-ede2e.sysml"],
          nodes: [
            { id: "n0", ref: "EdE2E::Sys" },
            { id: "n1", ref: "EdE2E::Sys::a", parent: "n0" },
            { id: "n2", ref: "EdE2E::Sys::b", parent: "n0" },
            { id: "n3", ref: "EdE2E::A::o", parent: "n1" },
            { id: "n4", ref: "EdE2E::B::i", parent: "n2" },
          ],
          edges: [],
        },
      },
      async ({ model, diagram }) => {
        const CANDIDATES = ["a", "b", "c", "d", "gamma", "delta"];
        const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
        const treeParts = async (): Promise<string[]> => {
          const pkg = (await elementRoots(api)).find((r) => label(r) === "EdE2E");
          const sys = pkg && api.provider.getChildren(pkg).find((n) => label(n) === "Sys");
          return sys ? api.provider.getChildren(sys).map(label).filter((l) => CANDIDATES.includes(l)).sort() : [];
        };
        const textParts = (t: string): string[] => {
          const block = /part def Sys \{([^]*?)\n  \}/.exec(t)?.[1] ?? "";
          return [...block.matchAll(/^ {4}part (\w+)/gm)].map((m) => m[1]!).sort();
        };
        const agentTree = async (): Promise<string[]> => {
          const lm = await viaLm("sysml_get_element_tree", { root: "EdE2E::Sys", depth: 2 });
          const mcp = await viaMcp(api, "sysml_get_element_tree", { root: "EdE2E::Sys", depth: 2 });
          assert.strictEqual(lm.text, mcp.text, "the agent's read tool answers the same on both channels");
          const names = (JSON.parse(lm.text) as { nodes: { name?: string; children?: { name?: string }[] }[] }).nodes.flatMap((n) => [n.name, ...(n.children ?? []).map((x) => x.name)]);
          return names.filter((x): x is string => !!x && CANDIDATES.includes(x)).sort();
        };
        const agree = async (parts: string[], connected: boolean, step: string) => {
          const expected = [...parts].sort();
          await settledText(model, (t) => JSON.stringify(textParts(t)) === JSON.stringify(expected), 30000, `${step}: the text on disk has parts ${expected.join(",")}`);
          await settledText(model, (t) => /connect a\.o to b\.i;/.test(t) === connected, 30000, `${step}: the connection is ${connected ? "" : "not "}in the text`);
          await clean(model);
          await waitFor(async () => JSON.stringify(await treeParts()) === JSON.stringify(expected), 30000, `${step}: the tree shows ${expected.join(",")} (has ${(await treeParts()).join(",")})`);
          const shown = () => mem(diagram).nodes.map((n) => n.ref).filter((r): r is string => !!r && /^EdE2E::Sys::\w+$/.test(r)).map((r) => r.split("::")[2]!).sort();
          await waitFor(() => JSON.stringify(shown()) === JSON.stringify(expected), 30000, `${step}: the open diagram has ${expected.join(",")}`, () => `memory shows ${shown().join(",")}; on disk shows ${diskDiagram(diagram).nodes.map((n) => n.ref).join(",")}; dirty=${dirty(diagram)}; model has ${(api.model.index.findByQualifiedName("EdE2E::Sys")[0] as { members: { name?: string }[] } | undefined)?.members.map((m) => m.name).join(",")}`);
          await waitFor(() => mem(diagram).edges.length === (connected ? 1 : 0), 30000, `${step}: the diagram has ${connected ? 1 : 0} edges`);
          await c.eventually(async () => {
            const m = await metrics(diagram);
            for (const p of expected) assert.ok(m.nodes.some((n) => n.text?.split(" | ").some((t) => t.startsWith(p))), `${step}: ${p} is drawn`);
            assert.strictEqual(m.edges.length, connected ? 1 : 0, `${step}: edges drawn`);
          }, `${step}: the diagram is drawn`);
          assert.deepStrictEqual(await agentTree(), expected, `${step}: the agent's read tool agrees`);
        };
        await agree(["a", "b"], false, "start");
        // 1. diagram: connect
        await gesture(diagram, { kind: "connect", source: "n3", target: "n4" });
        await agree(["a", "b"], true, "connect from the diagram");
        // 2. diagram: add c
        script.input = "c";
        await gesture(diagram, { kind: "palette", item: "part", id: "n0", x: 10, y: 200 });
        await agree(["a", "b", "c"], true, "add from the diagram");
        // 3. tree: rename c -> gamma
        script.input = "gamma";
        const sys = async () => api.provider.getChildren((await elementRoots(api)).find((r) => label(r) === "EdE2E")).find((n) => label(n) === "Sys");
        await vscode.commands.executeCommand("sysml.tree.rename", api.provider.getChildren(await sys()).find((n) => label(n) === "c"));
        await agree(["a", "b", "gamma"], true, "rename from the tree");
        // 4. agent: add delta (placed on the diagram)
        const created = await viaLm("sysml_create_element", { owner: "EdE2E::Sys", kind: "part", name: "delta", diagram });
        assert.strictEqual(JSON.parse(created.text).created.qualifiedName, "EdE2E::Sys::delta");
        await agree(["a", "b", "gamma", "delta"], true, "add from an agent");
        // 5. agent: delete gamma
        const del = await viaMcp(api, "sysml_delete_element", { element: "EdE2E::Sys::gamma" });
        assert.strictEqual(del.isError, false, del.text);
        await agree(["a", "b", "delta"], true, "delete from an agent");
        // 6. tree: delete delta (confirmation is scripted)
        script.confirm = true;
        await vscode.commands.executeCommand("sysml.tree.delete", api.provider.getChildren(await sys()).find((n) => label(n) === "delta"));
        await agree(["a", "b"], true, "delete from the tree");
        // 7. diagram: add d, then Delete from Model on it
        script.input = "d";
        await gesture(diagram, { kind: "palette", item: "part", id: "n0", x: 10, y: 260 });
        await agree(["a", "b", "d"], true, "add d from the diagram");
        const dNode = (await metrics(diagram)).nodes.find((n) => n.text?.split(" | ").some((t) => t === "d" || t.startsWith("d ")));
        assert.ok(dNode, "the node of d is drawn");
        await gesture(diagram, { kind: "menu", id: dNode.id, action: "deleteModel" });
        await agree(["a", "b"], true, "delete from the diagram");
        // reload: close every editor, then read everything again from disk
        const finalText = onDisk(model);
        await close();
        await vscode.workspace.openTextDocument(uriOf(model));
        await api.diagram.open(uriOf(diagram));
        assert.strictEqual(onDisk(model), finalText, "nothing was written by closing");
        await agree(["a", "b"], true, "after the reload");
        assert.deepStrictEqual(diskDiagram(diagram).nodes.map((n) => n.ref).filter((r) => /^EdE2E::Sys::\w+$/.test(r ?? "")).sort(), ["EdE2E::Sys::a", "EdE2E::Sys::b"], "the diagram file on disk agrees");
        assert.strictEqual(diskDiagram(diagram).edges.length, 1);
      },
      { probe: "Sys", model: "package EdE2E {\n  port def Pw;\n  part def A { port o : Pw; }\n  part def B { port i : Pw; }\n  part def Sys {\n    part a : A;\n    part b : B;\n  }\n}\n" },
    )],

    ["Undo investigation (design D6): where each undo goes after a diagram-made model edit", scenario("EdUndo", { "tmp-edundo.sysmld": gen("EdUndo") }, async ({ model, diagram }) => {
      const log: string[] = [];
      const snap = (tag: string) => log.push(`${tag}: .sysml on disk has w1=${String(onDisk(model).includes("w1"))} w2=${String(onDisk(model).includes("w2"))}; buffer w1=${String(textDoc(model)?.getText().includes("w1"))} w2=${String(textDoc(model)?.getText().includes("w2"))} dirty=${String(textDoc(model)?.isDirty)}; diagram (memory) w1=${String(mem(diagram).nodes.some((n) => n.ref?.endsWith("w1")))} w2=${String(mem(diagram).nodes.some((n) => n.ref?.endsWith("w2")))}; tab dirty=${String(c.tabDirty(uriOf(diagram)))}; active=${vscode.window.activeTextEditor ? "text editor" : "custom editor"}`);
      script.input = "w1";
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10 });
      await settled(model, { present: ["part w1;"] }, 15000, "edit 1");
      await sleep(500);
      script.input = "w2";
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10 });
      await settled(model, { present: ["part w2;"] }, 15000, "edit 2");
      await sleep(500);
      snap("after two edits from the diagram");
      await undoActive();
      await sleep(2000);
      snap("after one undo with the diagram active");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
      await vscode.commands.executeCommand("undo");
      await sleep(2000);
      snap("after one undo with the text editor active");
      await vscode.commands.executeCommand("undo");
      await sleep(2000);
      snap("after a second undo with the text editor active");
      await vscode.commands.executeCommand("workbench.action.files.revert");
      console.log("  D6 observations:\n    " + log.join("\n    "));
    })],

    // ---- add-diagram-authoring 2.1-2.3: palette ghost and inline naming, inline rename, descriptions --------------------

    ["Palette ghost: State/Part follows the pointer with a default name, a click places it and opens the inline input with the name selected, Enter writes `part wheel;` once, and no quick input is used (screenshot)", scenario("EdGhost", { "tmp-edghost.sysmld": gen("EdGhost") }, async ({ model, diagram }) => {
      const original = MODEL("EdGhost");
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10, hold: true });
      await c.eventually(async () => {
        const m = await metrics(diagram);
        assert.strictEqual(m.inline?.purpose, "add", "the inline input is open");
        assert.strictEqual(m.inline?.value, "part1", "with the next free default name");
        assert.deepStrictEqual(m.paletteGhost, { kind: "part", name: "part1", placed: true });
      }, "the placed ghost and its inline input");
      assert.strictEqual(onDisk(model), original, "nothing is written before the name is confirmed");
      assert.strictEqual(rec.inputs.length, 0, "the VS Code quick input is not used");
      await gesture(diagram, { kind: "inline", text: "wheel" });
      mkdirSync(c.artifactDir, { recursive: true });
      writeFileSync(path.join(c.artifactDir, "authoring-palette-ghost-inline-input.png"), Buffer.from(await api.diagram.pngWindow(uriOf(diagram), "editor-dark"), "base64"));
      await gesture(diagram, { kind: "inline", end: "enter" });
      await settled(model, { present: ["part wheel;"] }, 15000, "the part is on disk");
      assert.strictEqual(without(onDisk(model), /    part wheel;\n/), original, "only the new line was added");
      assert.strictEqual(rec.inputs.length, 0, "still no quick input");
      await clean(model);
      await c.eventually(async () => { const m = await metrics(diagram); assert.strictEqual(m.inlineEditor, false); assert.strictEqual(m.paletteGhost, undefined); assert.strictEqual(m.tool, undefined); }, "the ghost and the input are gone");
    })],

    ["Palette ghost: the ghost follows the pointer before the click, Escape in the input writes nothing and removes the ghost, a duplicate name shows an error under the input and writes nothing", scenario("EdGhost2", { "tmp-edghost2.sysmld": gen("EdGhost2") }, async ({ model, diagram }) => {
      const original = MODEL("EdGhost2");
      const item = "part";
      const btn = await metrics(diagram);
      assert.ok(btn.palette.includes("Part"));
      await gesture(diagram, { kind: "palette", item, id: "n2", x: 10, y: 10, hold: true });
      await gesture(diagram, { kind: "inline", end: "escape" });
      await c.eventually(async () => { const m = await metrics(diagram); assert.strictEqual(m.inlineEditor, false); assert.strictEqual(m.paletteGhost, undefined); }, "Escape removed the input and the ghost");
      await sleep(300);
      assert.strictEqual(onDisk(model), original, "Escape wrote nothing");
      await gesture(diagram, { kind: "palette", item, id: "n2", x: 10, y: 10, hold: true });
      await gesture(diagram, { kind: "inline", text: "spare" });
      await c.eventually(async () => assert.match((await metrics(diagram)).inline?.error ?? "", /already has a member named 'spare'/), "the error shows under the input");
      await gesture(diagram, { kind: "inline", end: "enter" });
      await sleep(300);
      assert.strictEqual((await metrics(diagram)).inlineEditor, true, "the input stays open on an error");
      assert.strictEqual(onDisk(model), original, "a duplicate writes nothing");
      await gesture(diagram, { kind: "inline", text: "wheel", end: "blur" });
      await settled(model, { present: ["part wheel;"] }, 15000, "a click elsewhere saves the corrected name");
    })],

    ["Palette ghost: a name with spaces is quoted; after a click outside with an error, Escape on the canvas cancels the input and the ghost", scenario("EdGhost3", { "tmp-edghost3.sysmld": gen("EdGhost3") }, async ({ model, diagram }) => {
      const original = MODEL("EdGhost3");
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10, hold: true });
      await gesture(diagram, { kind: "inline", text: "spare", end: "blur" });
      await sleep(300);
      assert.strictEqual((await metrics(diagram)).inlineEditor, true, "an error keeps the input open after a click outside");
      await gesture(diagram, { kind: "key", key: "Escape" });
      await c.eventually(async () => { const m = await metrics(diagram); assert.strictEqual(m.inlineEditor, false); assert.strictEqual(m.paletteGhost, undefined); assert.strictEqual(m.tool, undefined); }, "Escape cleaned up the input, the ghost and the tool");
      assert.strictEqual(onDisk(model), original);
      await gesture(diagram, { kind: "palette", item: "part", id: "n2", x: 10, y: 10, hold: true });
      await gesture(diagram, { kind: "inline", text: "my wheel", end: "enter" });
      await settled(model, { present: ["part 'my wheel';"] }, 15000, "the name is quoted");
    })],

    ["Inline rename: a click outside saves (references follow), Escape cancels, and an inherited element offers no input but has a tooltip saying why", scenario("EdRen2", { "tmp-edren2b.sysmld": gen("EdRen2") }, async ({ model, diagram }) => {
      await gesture(diagram, { kind: "dblclick", id: "n3" });
      assert.strictEqual((await metrics(diagram)).inline?.purpose, "rename");
      assert.strictEqual((await metrics(diagram)).inline?.value, "Engine");
      await gesture(diagram, { kind: "inline", text: "Nope", end: "escape" });
      await sleep(300);
      assert.strictEqual(onDisk(model), MODEL("EdRen2"), "Escape cancels");
      await gesture(diagram, { kind: "dblclick", id: "n3" });
      await gesture(diagram, { kind: "inline", text: "Motor", end: "blur" });
      await settled(model, { present: ["part def Motor;", "part engine : Motor;"] }, 15000, "clicking outside saved the rename and the reference followed");
      await clean(model);
    })],

    ["Inline rename: closing the tab with a changed name in the open field saves it", scenario("EdRen3", { "tmp-edren3.sysmld": gen("EdRen3") }, async ({ model, diagram }) => {
      await gesture(diagram, { kind: "dblclick", id: "n3" });
      await gesture(diagram, { kind: "inline", text: "Motor" });
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      await c.eventually(async () => { const t = onDisk(model); assert.ok(t.includes("part def Motor;") && t.includes("part engine : Motor;"), t); }, "the new name and the reference are saved");
    })],

    ["Inline rename: an inherited feature shows no input and has a tooltip", scenario("EdInh2", { "tmp-edinh2.sysmld": ic("EdInh2") }, async ({ model, diagram }) => {
      const original = MODEL("EdInh2");
      const m = await metrics(diagram);
      assert.match(nodeOf(m, "n1").tooltip ?? "", /Inherited from EdInh2::Vehicle.*cannot be renamed/s, "the node's tooltip says why");
      await gesture(diagram, { kind: "dblclick", id: "n1" });
      assert.strictEqual((await metrics(diagram)).inlineEditor, false, "no input for an inherited element");
      assert.strictEqual(onDisk(model), original);
    })],

    ["Descriptions: shown under the name clipped with the full text in the tooltip; double-click edits (Shift+Enter adds a line, Enter saves, `*/` stored as `*\\/`), empty removes, Add Description in the menu, the toggle is a layout edit (screenshot)", scenario(
      "EdDoc",
      { "tmp-eddoc.sysmld": gen("EdDoc") },
      async ({ model, diagram }) => {
        const LONG = "The engine converts stored fuel into rotation for the drive train. It must run smoothly across the whole temperature range, start without hesitation, and stay within its emission limits for the full service life of the vehicle under any load.";
        const m0 = await metrics(diagram);
        assert.match(nodeOf(m0, "n3").text ?? "", /…/, "a long description is clipped with an ellipsis");
        assert.strictEqual(nodeOf(m0, "n3").tooltip, LONG, "the tooltip has the full text");
        assert.ok(!(nodeOf(m0, "n2").text ?? "").includes("description"), "a node without a doc shows none");
        mkdirSync(c.artifactDir, { recursive: true });
        writeFileSync(path.join(c.artifactDir, "authoring-node-description.png"), Buffer.from(await api.diagram.pngWindow(uriOf(diagram), "editor-dark"), "base64"));
        // edit with a `*/` inside
        await gesture(diagram, { kind: "dblclick", id: "n3", area: "doc" });
        assert.strictEqual((await metrics(diagram)).inline?.purpose, "doc");
        await gesture(diagram, { kind: "inline", text: "Burns fuel */ well.", end: "enter" });
        await settled(model, { present: ["doc /* Burns fuel *\\/ well. */"] }, 15000, "the doc has the new text, `*/` stored as `*\\/`");
        await clean(model);
        await c.eventually(async () => assert.match(nodeOf(await metrics(diagram), "n3").text ?? "", /Burns fuel \*\/ well\./), "the node shows the new text with `*/`");
        // Shift+Enter adds a line and does not save
        await gesture(diagram, { kind: "dblclick", id: "n3", area: "doc" });
        await gesture(diagram, { kind: "inline", end: "shiftEnter" });
        assert.strictEqual((await metrics(diagram)).inlineEditor, true, "Shift+Enter does not save");
        await gesture(diagram, { kind: "inline", text: "Line one\nLine two", end: "enter" });
        await settled(model, { present: [/doc \/\*[\s\S]*Line one[\s\S]*Line two[\s\S]*\*\//] }, 15000, "a multi-line doc");
        await clean(model);
        // Escape cancels
        const before = onDisk(model);
        await gesture(diagram, { kind: "dblclick", id: "n3", area: "doc" });
        await gesture(diagram, { kind: "inline", text: "Never saved", end: "escape" });
        await sleep(300);
        assert.strictEqual(onDisk(model), before);
        // empty removes
        await gesture(diagram, { kind: "dblclick", id: "n3", area: "doc" });
        await gesture(diagram, { kind: "inline", text: "", end: "enter" });
        await settled(model, { absent: ["doc "] }, 15000, "the doc is removed");
        await clean(model);
        // Add Description from the context menu
        await gesture(diagram, { kind: "contextmenu", id: "n2" });
        await c.eventually(async () => assert.ok((await metrics(diagram)).menu.includes("Add Description")), "the menu offers Add Description");
        await gesture(diagram, { kind: "menu", id: "n2", action: "description" });
        assert.strictEqual((await metrics(diagram)).inline?.purpose, "doc");
        await gesture(diagram, { kind: "inline", text: "A road vehicle.", end: "blur" });
        await settled(model, { present: [/part def Vehicle \{\s*doc \/\* A road vehicle\. \*\//] }, 15000, "the doc was added to Vehicle (a click outside saves)");
        await clean(model);
        // the toggle is diagram style only
        const textBefore = onDisk(model);
        assert.strictEqual(dirty(diagram), false);
        await gesture(diagram, { kind: "descriptions", show: false });
        await c.eventually(async () => { const m = await metrics(diagram); assert.strictEqual(m.descriptions, false); assert.ok(!(nodeOf(m, "n2").text ?? "").includes("A road vehicle")); }, "descriptions are hidden");
        assert.strictEqual(onDisk(model), textBefore, "the .sysml file is unchanged");
        assert.strictEqual((mem(diagram) as unknown as { style?: { descriptions?: boolean } }).style?.descriptions, false, "stored as diagram style");
        await waitFor(() => dirty(diagram), 5000, "the diagram is marked changed");
        await gesture(diagram, { kind: "descriptions", show: true });
        await c.eventually(async () => assert.match(nodeOf(await metrics(diagram), "n2").text ?? "", /A road vehicle/), "shown again");
      },
      { model: "package EdDoc {\n  // keep me\n  part def Engine {\n    doc /* The engine converts stored fuel into rotation for the drive train. It must run smoothly across the whole temperature range, start without hesitation, and stay within its emission limits for the full service life of the vehicle under any load. */\n  }\n  part def Vehicle {\n    part engine : Engine;\n    port drive;\n    part spare;\n  }\n  part vehicle1 : Vehicle {\n    part battery;\n  }\n  part vehicle2 : Vehicle;\n}\n" },
    )],
    ["Tree: Export Package moves a nested package to its own file with references kept valid, New File from Template creates a file, Import Package adds the import", scenario("EdExp", { "tmp-edexp.sysmld": gen("EdExp") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      const parts = "tmp-edexp-parts.sysml";
      const tpl = "tmp-edexp-tpl.sysml";
      try {
        let rootNode: ModelNode | undefined;
        await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdExp")), 10000, "the tree has the package");
        let node: ModelNode | undefined;
        await waitFor(() => !!(node = api.provider.getChildren(rootNode).find((x) => label(x) === "ExpParts")), 10000, "the tree has the nested package");
        // Export Package: move, answered like a user would
        script.input = parts; script.pick = "Move";
        await vscode.commands.executeCommand("sysml.tree.exportPackage", node);
        await waitFor(() => existsSync(uriOf(parts).fsPath) && /package ExpParts/.test(onDisk(parts)) && !/package ExpParts/.test(onDisk(model)), 30000, "the new file holds the package and the source no longer does");
        await clean(model);
        assert.match(onDisk(model), /part w : ExpParts::Wheel;/, "the reference stays valid");
        await waitFor(() => api.model.index.findByQualifiedName("ExpParts::Wheel").length === 1 && api.model.index.getDocument(uriOf(parts).toString())?.errors.length === 0, 30000, "ExpParts::Wheel is declared in the new file");
        assert.deepStrictEqual(rec.fails, [], "no refusal");
        // New File from Template, into the workspace folder
        const folderNode = (await api.provider.getChildren(undefined))[0]!;
        script.pick = "Requirements"; script.inputs = [tpl, "EdExpTpl"];
        await vscode.commands.executeCommand("sysml.tree.newFromTemplate", folderNode);
        await waitFor(() => existsSync(uriOf(tpl).fsPath) && /requirement def Need/.test(onDisk(tpl)), 30000, "the template file is created");
        // Import Package: the template's package imports ExpParts
        let tplRoot: ModelNode | undefined;
        await waitFor(async () => !!(tplRoot = (await elementRoots(api)).find((r) => label(r) === "EdExpTpl")), 30000, "the tree has the template package");
        script.pick = "ExpParts";
        await vscode.commands.executeCommand("sysml.tree.importPackage", tplRoot);
        await waitFor(() => /private import ExpParts::\*;/.test(onDisk(tpl)), 30000, "the import is written and saved");
        assert.deepStrictEqual(rec.fails, [], "no refusal");
      } finally {
        rmSync(uriOf(parts).fsPath, { force: true });
        rmSync(uriOf(tpl).fsPath, { force: true });
      }
    }, { model: MODEL("EdExp").replace(/\}\s*$/, "  package ExpParts { part def Wheel; }\n  part w : ExpParts::Wheel;\n}\n") })],
    ["Validation: a specification rule shows in the Problems panel with its rule id and element, and clears when the text is fixed (saved with doc.save)", async () => {
      const file = "tmp-specrules.sysml";
      writeFileSync(uriOf(file).fsPath, "package SpecRules {\n  part def A;\n  part a : A [3..1];\n}\n");
      try {
        const doc = await vscode.workspace.openTextDocument(uriOf(file));
        const diags = () => vscode.languages.getDiagnostics(uriOf(file)).filter((d) => d.source === "sysml");
        await waitFor(() => diags().some((d) => d.code === "validateMultiplicityBounds"), 60000, "the rule diagnostic appears", () => JSON.stringify(diags().map((d) => d.message)));
        const d = diags().find((x) => x.code === "validateMultiplicityBounds")!;
        assert.strictEqual(d.severity, vscode.DiagnosticSeverity.Error);
        assert.strictEqual(d.range.start.line, 2);
        assert.ok(d.message.includes("[validateMultiplicityBounds]"));
        const edit = new vscode.WorkspaceEdit();
        edit.replace(doc.uri, new vscode.Range(2, 0, 2, 100), "  part a : A [1..3];");
        await vscode.workspace.applyEdit(edit);
        await doc.save();
        await settled(file, { present: ["[1..3]"] }, 20000, "the fix is saved");
        await waitFor(() => !diags().some((x) => x.code === "validateMultiplicityBounds"), 60000, "the diagnostic clears");
      } finally {
        await close();
        rmSync(uriOf(file).fsPath, { force: true });
      }
    }],
    ["Tree: the structure setting lists usages and specializations under a definition, and an entry opens its source", scenario("EdStruct", { "tmp-edstruct.sysmld": gen("EdStruct") }, async ({ model }) => {
      const label = (n: ModelNode) => String(api.provider.getTreeItem(n).label);
      let rootNode: ModelNode | undefined;
      await waitFor(async () => !!(rootNode = (await elementRoots(api)).find((r) => label(r) === "EdStruct")), 10000, "the tree has the package");
      const cfg = vscode.workspace.getConfiguration("sysml");
      try {
        await cfg.update("tree.structure", true, vscode.ConfigurationTarget.Workspace);
        const vehicle = api.provider.getChildren(rootNode).find((x) => label(x) === "Vehicle")!;
        let usages: ModelNode | undefined;
        await waitFor(() => !!(usages = api.provider.getChildren(vehicle).find((x) => label(x) === "Usages")), 10000, "the Vehicle node has a Usages branch");
        const entries = api.provider.getChildren(usages);
        assert.deepStrictEqual(entries.map(label).sort(), ["vehicle1", "vehicle2"]);
        const target = entries.find((e) => label(e) === "vehicle2")!;
        assert.strictEqual(api.provider.getTreeItem(target).command?.command, "sysml.tree.openRelated");
        await vscode.commands.executeCommand("sysml.tree.openRelated", target);
        const ed = vscode.window.activeTextEditor;
        await waitFor(() => vscode.window.activeTextEditor?.document.uri.fsPath === uriOf(model).fsPath && vscode.window.activeTextEditor.document.getText(vscode.window.activeTextEditor.selection) === "vehicle2", 10000, "the entry opens the source with vehicle2 selected");
        assert.ok(ed);
        // Selecting a structure entry in the tree reports the element it links to in the editor context.
        // (Delivered to the handler directly: a real tree selection can be overridden by a late diagram-driven reveal.)
        api.surfaces.noteTree([target]);
        await waitFor(async () => (JSON.parse((await viaMcp(api, "sysml_get_editor_context", {})).text) as { tree: { qualifiedName: string }[] }).tree.some((t) => t.qualifiedName === "EdStruct::vehicle2"), 10000, "the context reports the linked element as the tree selection");
      } finally {
        await cfg.update("tree.structure", undefined, vscode.ConfigurationTarget.Workspace);
      }
    })],
    ["Go to Definition by qualified name selects the element in the text editor and sets lastSurface text (#854)", scenario("EdGoTo", { "tmp-edgoto.sysmld": gen("EdGoTo") }, async ({ model }) => {
      await waitFor(async () => (await elementRoots(api)).length > 0, 10000, "the tree has the package");
      await vscode.commands.executeCommand("sysml.goToDefinition", "EdGoTo::Vehicle");
      await waitFor(() => vscode.window.activeTextEditor?.document.uri.fsPath === uriOf(model).fsPath, 10000, "the file opens");
      await waitFor(async () => {
        const c = JSON.parse((await viaMcp(api, "sysml_get_editor_context", {})).text) as { lastSurface?: string; text?: { cursor?: { qualifiedName?: string } | null } };
        return c.lastSurface === "text" && c.text?.cursor?.qualifiedName === "EdGoTo::Vehicle";
      }, 10000, "the context reports the command's selection as the text selection");
      let failed = "";
      try { await vscode.commands.executeCommand("sysml.goToDefinition", "No::Such"); } catch (e) { failed = String(e); }
      assert.ok(/no element has the qualified name/.test(failed), failed);
    })],

    ["Agent rename: one undo from the open diagram restores the text, the open diagram and the closed diagram file together, and redo repeats them; a closed file changed on disk meanwhile is kept (#862)", scenario("EdUndoC", { "tmp-edundoc.sysmld": gen("EdUndoC"), "tmp-edundoc-closed.sysmld": gen("EdUndoC") }, async ({ model, diagram }) => {
      const original = MODEL("EdUndoC");
      const closed = "tmp-edundoc-closed.sysmld";
      const closedBefore = onDisk(closed);
      await viaLm("sysml_rename_element", { element: "EdUndoC::Engine", newName: "Motor" });
      assert.ok(onDisk(model).includes("part def Motor"), "text renamed");
      await waitFor(() => onDisk(closed).includes("EdUndoC::Motor"), 15000, "the closed diagram file is renamed");
      await waitFor(() => mem(diagram).nodes.some((n) => n.ref === "EdUndoC::Motor"), 15000, "the open diagram follows");
      await vscode.commands.executeCommand("workbench.action.focusActiveEditorGroup");
      await vscode.commands.executeCommand("undo");
      await settled(model, { equals: original }, 15000, "undo restores the text");
      await waitFor(() => onDisk(closed) === closedBefore, 15000, "undo restores the closed diagram file");
      await waitFor(() => mem(diagram).nodes.some((n) => n.ref === "EdUndoC::Engine"), 15000, "undo restores the open diagram");
      await vscode.commands.executeCommand("redo");
      await waitFor(() => onDisk(closed).includes("EdUndoC::Motor"), 15000, "redo renames the closed file again");
      await waitFor(() => onDisk(model).includes("part def Motor"), 15000, "redo renames the text again");
      // A closed file changed on disk after the edit is kept by the next undo.
      writeFileSync(uriOf(closed).fsPath, onDisk(closed) + " ");
      const changed = onDisk(closed);
      await vscode.commands.executeCommand("undo");
      await settled(model, { equals: original }, 15000, "the second undo restores the text");
      assert.strictEqual(onDisk(closed), changed, "a file changed on disk after the edit is kept");
    }, { openAll: false })],

    ["Agent rename with no diagram open: Undo in the text editor and a save restore the closed diagram file; Redo and a save rename it again (#862)", scenario("EdUndoT", { "tmp-edundot.sysmld": gen("EdUndoT") }, async ({ model, diagram }) => {
      const original = MODEL("EdUndoT");
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      await waitFor(() => api.diagram.activeUri() === undefined, 5000, "no diagram is open");
      const before = onDisk(diagram);
      await viaLm("sysml_rename_element", { element: "EdUndoT::Engine", newName: "Motor" });
      await waitFor(() => onDisk(diagram).includes("EdUndoT::Motor"), 15000, "the closed diagram file is renamed");
      const doc = await vscode.workspace.openTextDocument(uriOf(model));
      await vscode.window.showTextDocument(doc);
      await vscode.commands.executeCommand("undo");
      await waitFor(() => doc.getText() === original, 5000, "undo restores the text");
      await doc.save();
      await waitFor(() => onDisk(diagram) === before, 15000, "the closed diagram file is restored");
      await vscode.commands.executeCommand("redo");
      await waitFor(() => doc.getText().includes("part def Motor"), 5000, "redo renames the text");
      await doc.save();
      await waitFor(() => onDisk(diagram).includes("EdUndoT::Motor"), 15000, "and the closed diagram file");
    }, { openAll: false })],

  ];
}
