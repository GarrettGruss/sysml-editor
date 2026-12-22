import * as assert from "node:assert";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { viaMcp } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";

type Test = [name: string, fn: () => Promise<void>];
interface Problem { code: string; count: number; items: string[] }
interface Answer { applied: string; layout: { kept: boolean; note: string; meetsBar?: boolean; problems?: Problem[]; line?: string; crossingsBefore?: number; crossingsAfter?: number; placedKept?: number; size: { elements: number } } }
interface FileNode { id: string; ref?: string; x?: number; y?: number; w?: number; h?: number; style?: Record<string, unknown> }
interface FileDoc { nodes: FileNode[]; edges: { id: string; points?: unknown }[]; derivedEdges?: Record<string, { points?: { x: number; y: number }[] }> }

const PANEL = "SysML diagram (rendering)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `sysml_layout_diagram` on a diagram that no editor shows (add-layout-groups 1.4 and 1.5): the real panel, the real file. */
export function layoutClosedTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const uriOf = (f: string) => vscode.Uri.joinPath(folder, f);
  const text = (f: string) => readFileSync(uriOf(f).fsPath, "utf8");
  const doc = (f: string) => JSON.parse(text(f)) as FileDoc;
  const write = (f: string, d: object) => writeFileSync(uriOf(f).fsPath, JSON.stringify(d, null, 2) + "\n");
  const labels = () => vscode.window.tabGroups.all.flatMap((g) => g.tabs.map((t) => t.label));
  const boxOf = (f: string, id: string) => { const { x, y, w, h } = doc(f).nodes.find((n) => n.id === id)!; return { x, y, w, h }; };
  const waitFor = async (cond: () => boolean, ms: number, what: string) => {
    for (const end = performance.now() + ms; !cond(); await sleep(5)) if (performance.now() > end) assert.fail(`timed out waiting for: ${what}`);
  };
  const others = (f: string) => readdirSync(folder.fsPath, { withFileTypes: true }).filter((e) => e.isFile() && e.name !== f).map((e) => `${e.name}\n${readFileSync(path.join(folder.fsPath, e.name), "utf8")}`);
  const layout = async (f: string, input: object = {}): Promise<Answer> => {
    const r = await viaMcp(api, "sysml_layout_diagram", { path: f, ...input });
    assert.strictEqual(r.isError, false, r.text);
    return JSON.parse(r.text) as Answer;
  };
  /** The diagram without what a layout may change. */
  const rest = (d: FileDoc) => { const { derivedEdges: _d, ...o } = d; return { ...o, nodes: d.nodes.map(({ x: _x, y: _y, w: _w, h: _h, ...n }) => n), edges: d.edges.map(({ points: _p, ...e }) => e) }; };
  const noPanel = () => waitFor(() => !labels().includes(PANEL), 5000, "the temporary panel is gone");
  const ports = (nodes: FileNode[]) => ({ version: 1, kind: "general", root: "Ports", sources: ["ports.sysml"], nodes, edges: [] });
  /** Two nodes that no line joins. */
  const two = ports([{ id: "n1", ref: "Ports::Battery" }, { id: "n2", ref: "Ports::Motor" }]);
  const all = ports([["n1", "Power"], ["n2", "Battery"], ["n3", "Motor"], ["n4", "Drivetrain"]].map(([id, n]) => ({ id: id!, ref: `Ports::${n}`, x: 0, y: 0 })));
  const run = (f: string, d: object, fn: (f: string) => Promise<void>) => async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
    write(f, d);
    try {
      await fn(f);
      await noPanel();
      assert.deepStrictEqual(api.diagram.errors(), [], "no webview errors");
    } finally {
      await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      rmSync(uriOf(f).fsPath, { force: true });
    }
  };

  return [
    ["Closed layout: the file is saved with positions, sizes and routes, the answer is the bar as drawn, no tab stays open and nothing else changes", run("tmp-closed-bar.sysmld", all, async (f) => {
      const before = doc(f), files = others(f), tabs = labels();
      const r = await layout(f);
      assert.strictEqual(r.applied, "file");
      assert.strictEqual(r.layout.kept, false);
      // The nodes lay on top of each other with no crossing at all: only the full order sees that the new layout is better.
      assert.strictEqual(r.layout.meetsBar, true, r.layout.line ?? "no bar");
      assert.strictEqual(r.layout.line, "ok");
      assert.deepStrictEqual(r.layout.problems, []);
      assert.match(r.layout.note, /Before: \d+ crossings, [1-9]\d* other problems?.*new: \d+ crossings, 0 other problems/);
      assert.match(r.layout.note, /cannot be undone/);
      const now = doc(f);
      assert.ok(now.nodes.every((n) => [n.x, n.y, n.w, n.h].every(Number.isFinite)), "positions and sizes");
      assert.ok(now.nodes.every((n) => n.style?.placed === undefined), "a layout marks no node as placed by hand");
      assert.deepStrictEqual(rest(now), rest(before), "only the layout changed");
      assert.deepStrictEqual(others(f), files, "no other file changed");
      await noPanel();
      assert.deepStrictEqual(labels(), tabs);
      assert.strictEqual(api.diagram.activeUri(), undefined);
      const saved = text(f);
      const again = await layout(f);
      assert.strictEqual(again.applied, "none", again.layout.note);
      assert.strictEqual(text(f), saved, "a second layout leaves the file byte for byte");
      // The file opens as it was graded, and every line drawn has its route in the file.
      await api.diagram.open(uriOf(f));
      await c.eventually(async () => assert.strictEqual((await api.diagram.metrics(uriOf(f))).nodes.length, 4), "it opens");
      const m = await api.diagram.metrics(uriOf(f));
      assert.strictEqual(m.overlaps, 0);
      assert.ok(m.edges.length > 0);
      const routes = { ...Object.fromEntries(now.edges.map((e) => [e.id, e.points])), ...Object.fromEntries(Object.entries(now.derivedEdges ?? {}).map(([id, e]) => [id, e.points])) };
      for (const e of m.edges) assert.deepStrictEqual(routes[e.id], e.points, `${e.id}: the stored route is the drawn one`);
      assert.strictEqual(api.diagram.state(uriOf(f)).dirty, false);
    })],

    ["Closed layout: a better saved layout is measured and kept, also when a node without a position is added; force replaces it", run("tmp-closed-keep.sysmld", two, async (f) => {
      await layout(f);
      // The same boxes, nearer each other than a layout puts them: better by area, so it is kept.
      const [a, b] = [boxOf(f, "n1"), boxOf(f, "n2")];
      const tight = ports([{ ...two.nodes[0]!, ...a, x: 0, y: 0 }, { ...two.nodes[1]!, ...b, x: a.w! + 2, y: 0 }]);
      write(f, tight);
      const saved = text(f);
      const r = await layout(f);
      assert.deepStrictEqual([r.applied, r.layout.kept, r.layout.line], ["none", true, "ok"], r.layout.note);
      assert.strictEqual(text(f), saved);
      const forced = await layout(f, { force: true });
      assert.deepStrictEqual([forced.applied, forced.layout.kept], ["file", false]);
      assert.notStrictEqual(text(f), saved);
      write(f, { ...tight, nodes: [...tight.nodes, { id: "n3", ref: "Ports::Power" }] });
      const added = await layout(f);
      assert.strictEqual(added.applied, "file");
      assert.ok(doc(f).nodes.every((n) => Number.isFinite(n.x)), "no node is left without a position");
    })],

    ["Closed layout: a file that changes on disk meanwhile is refused and keeps the other writer's text; unreadable and missing files are refused", run("tmp-closed-race.sysmld", all, async (f) => {
      const theirs = JSON.stringify({ ...all, nodes: all.nodes.slice(0, 2) }, null, 2) + "\n";
      const call = viaMcp(api, "sysml_layout_diagram", { path: f });
      await waitFor(() => labels().includes(PANEL), 10000, "the temporary panel");
      writeFileSync(uriOf(f).fsPath, theirs);
      const r = await call;
      assert.strictEqual(r.isError, true);
      assert.match(r.text, /changed on disk/);
      assert.strictEqual(text(f), theirs);
      const invalid = text("invalid.sysmld");
      const bad = await viaMcp(api, "sysml_layout_diagram", { path: "invalid.sysmld" });
      assert.strictEqual(bad.isError, true);
      assert.match(bad.text, /not a valid diagram file/);
      assert.strictEqual(text("invalid.sysmld"), invalid);
      const gone = await viaMcp(api, "sysml_layout_diagram", { path: "tmp-no-such.sysmld" });
      assert.strictEqual(gone.isError, true);
      assert.match(gone.text, /No diagram file/);
    })],

    ["Closed layout: a diagram the user opens meanwhile is laid out in the editor and stays unsaved, and so does one with unsaved changes", run("tmp-closed-open.sysmld", all, async (f) => {
      const disk = text(f), uri = uriOf(f);
      const call = layout(f);
      await waitFor(() => labels().includes(PANEL), 10000, "the temporary panel");
      await api.diagram.open(uri);
      const r = await call;
      assert.strictEqual(text(f), disk, "the file is not written while an editor holds the diagram");
      assert.strictEqual(r.applied, "editor", r.layout.note);
      assert.strictEqual(r.layout.meetsBar, true, r.layout.line ?? "no bar");
      assert.strictEqual(api.diagram.state(uri).dirty, true);
      await api.diagram.gesture(uri, { kind: "drag", id: "n2", dx: 400, dy: 400 });
      await layout(f, { force: true });
      assert.strictEqual(api.diagram.state(uri).dirty, true);
      assert.strictEqual(text(f), disk, "still unsaved");
    })],

    ["Placed by hand: a move marks the node, undo removes the mark, a closed layout keeps the node, replacePlaced and the toolbar button lay it out", run("tmp-closed-placed.sysmld", all, async (f) => {
      const uri = uriOf(f);
      const marks = () => (api.diagram.state(uri).doc as unknown as FileDoc).nodes.filter((n) => n.style?.placed === true).map((n) => n.id);
      const drag = async () => {
        await c.eventually(async () => assert.strictEqual((await api.diagram.metrics(uri)).nodes.length, 4), "rendered");
        await api.diagram.gesture(uri, { kind: "drag", id: "n1", dx: 640, dy: 320 });
        await waitFor(() => marks().length === 1, 5000, "the moved node is marked");
        assert.deepStrictEqual(marks(), ["n1"]);
      };
      await layout(f);
      await api.diagram.open(uri);
      await drag();
      await vscode.commands.executeCommand("undo");
      await waitFor(() => marks().length === 0, 5000, "undo removes the mark");
      await drag();
      await vscode.commands.executeCommand("sysml.diagram.autoLayout");
      await waitFor(() => marks().length === 0, 10000, "the toolbar's Auto-layout lays the node out and removes its mark");
      await drag();
      await api.diagram.save(uri);
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      const placed = boxOf(f, "n1");
      const kept = await layout(f, { force: true });
      assert.deepStrictEqual(boxOf(f, "n1"), placed, "the placed node did not move");
      assert.strictEqual(kept.layout.placedKept, 1);
      assert.ok(!kept.layout.problems!.some((p) => p.code === "node-overlap"), kept.layout.line ?? "no bar");
      const replaced = await layout(f, { force: true, replacePlaced: true });
      assert.strictEqual(replaced.layout.placedKept, undefined);
      assert.notDeepStrictEqual(boxOf(f, "n1"), placed);
      assert.ok(doc(f).nodes.every((n) => n.style?.placed === undefined), "the mark is gone");
    })],

    ["Closed layout: five diagrams of 30 nodes one after another leave no panel behind", async () => {
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      const files = [1, 2, 3, 4, 5].map((i) => `tmp-closed-big${i}.sysmld`), model = "tmp-closed-big.sysml";
      const names = Array.from({ length: 30 }, (_, i) => `D${i}`);
      writeFileSync(uriOf(model).fsPath, `package ClosedBig {\n${names.map((n, i) => `  part def ${n}${i ? ` :> D${Math.floor((i - 1) / 3)}` : ""};`).join("\n")}\n}\n`);
      try {
        for (const f of files) write(f, { version: 1, kind: "general", root: "ClosedBig", sources: [model], nodes: names.map((n) => ({ id: n.toLowerCase(), ref: `ClosedBig::${n}` })), edges: [] });
        await c.eventually(async () => assert.strictEqual((await viaMcp(api, "sysml_get_element", { qualifiedName: "ClosedBig::D29" })).isError, false), "the model is read");
        const times: number[] = [];
        for (const f of files) {
          const t = performance.now();
          const r = await layout(f);
          times.push(Math.round(performance.now() - t));
          assert.deepStrictEqual([r.applied, r.layout.line, r.layout.size.elements], ["file", "ok", 30], r.layout.note);
          assert.ok(Object.keys(doc(f).derivedEdges ?? {}).length + doc(f).edges.filter((e) => e.points).length >= 29, "the routes are saved");
          assert.ok(labels().filter((l) => l === PANEL).length <= 1);
        }
        await noPanel();
        assert.deepStrictEqual(labels(), []);
        console.log(`  (closed layout of a 30-node diagram: ${times.join(", ")} ms)`);
        assert.ok(Math.max(...times) < 15000, `time per diagram: ${times.join(", ")} ms`);
      } finally {
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        for (const f of [...files, model]) rmSync(uriOf(f).fsPath, { force: true });
      }
    }],
  ];
}
