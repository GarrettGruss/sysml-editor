import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** `DiagramEditorProvider` on real files: what a model edit does to an open diagram whose file was deleted (#1040). */
const h = vi.hoisted(() => {
  const uri = (p: string) => ({ scheme: "file", path: p, fsPath: p, toString: () => `file://${p}` });
  return { uri, root: "", events: [] as (() => void)[], warnings: [] as string[], renames: [] as ((e: { files: { oldUri: unknown; newUri: unknown }[] }) => void)[] };
});
vi.mock("vscode", async () => {
  const f = await import("node:fs/promises"), p = await import("node:path");
  const none = () => ({ dispose() {} });
  class EventEmitter { event = none; fire() {} dispose() {} }
  const watcher = () => ({ dispose() {}, onDidChange: none, onDidDelete: none, onDidCreate: (fn: () => void) => { h.events.push(fn); return none(); } });
  return {
    EventEmitter, RelativePattern: class {}, TabInputCustom: class {}, Disposable: { from: none },
    Uri: { file: h.uri, parse: (s: string) => h.uri(s.replace("file://", "")), joinPath: (u: { path: string }, ...s: string[]) => h.uri(p.join(u.path, ...s)) },
    window: { tabGroups: { all: [], onDidChangeTabs: none, onDidChangeTabGroups: none, activeTabGroup: {} }, showWarningMessage: async (m: string) => void h.warnings.push(m) },
    commands: { executeCommand: async () => undefined },
    workspace: {
      isTrusted: true, workspaceFolders: [], onDidRenameFiles: (fn: (e: { files: { oldUri: unknown; newUri: unknown }[] }) => void) => { h.renames.push(fn); return none(); }, createFileSystemWatcher: watcher,
      getConfiguration: () => ({ get: (_k: string, d?: unknown) => d }), getWorkspaceFolder: (u: { path: string }) => (h.root && u.path.startsWith(h.root + "/") ? { uri: h.uri(h.root) } : undefined), asRelativePath: (x: unknown) => String(x),
      fs: { readFile: (u: { fsPath: string }) => f.readFile(u.fsPath), stat: async (u: { fsPath: string }) => { const s = await f.stat(u.fsPath); return { mtime: s.mtimeMs, size: s.size }; } },
    },
  };
});

import { modelOf } from "../../test/support/model.js";
import { serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { VsCodeModelHost } from "../model-service/vscode-host.js";
import { DiagramEditorProvider, type SysmlDiagramDocument } from "./diagram-editor.js";

const docOf = (...names: string[]): DiagramDocument => ({ version: 1, kind: "general", root: "P", sources: [], nodes: names.map((n, i) => ({ id: n, ref: `P::${n}`, x: 100 * i, y: 0, w: 80, h: 40 })), edges: [] });
const add = (n: string): any => ({
  target: "all", description: "add",
  apply: (d: DiagramDocument) => (d.nodes.some((x) => x.id === n) ? d : { ...d, nodes: [...d.nodes, { id: n, ref: `P::${n}` }] }),
  revert: (d: DiagramDocument) => ({ ...d, nodes: d.nodes.filter((x) => x.id !== n) }),
});

describe("a model edit and an open diagram whose file was deleted (#1040)", () => {
  let dir: string, file: string, provider: DiagramEditorProvider, doc: SysmlDiagramDocument;
  const onDisk = () => (JSON.parse(fs.readFileSync(file, "utf8")) as DiagramDocument).nodes.map((n) => n.id);
  const inMemory = () => doc.state.doc!.nodes.map((n) => n.id);
  /** The file is there again, and the watcher says so. */
  const back = async (text: string, settled: () => void) => { fs.writeFileSync(file, text); for (const e of h.events) e(); await vi.waitFor(settled); };
  const original = serializeDiagram(docOf("A"));

  beforeEach(async () => {
    h.events.length = h.warnings.length = h.renames.length = 0;
    dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "deleted-file-")));
    file = path.join(dir, "a.sysmld");
    fs.writeFileSync(file, original);
    const index = await modelOf({ "file:///w/m.sysml": "package P { part def A; part def B; part def C; }" });
    provider = new DiagramEditorProvider(h.uri("/ext") as never, () => {}, undefined, { ready: Promise.resolve(), index });
    doc = await provider.openCustomDocument(h.uri(file) as never, {} as never);
    await new Promise((r) => setTimeout(r, 50));
  });
  afterEach(() => { doc.dispose(); provider.dispose(); fs.rmSync(dir, { recursive: true, force: true }); });

  it("does not make the file again, keeps the edit in memory, draws it, and leaves the tab clean without a message", async () => {
    fs.rmSync(file);
    const drawn = vi.spyOn(provider as never, "rerender");
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(false);
    expect(await provider.forceOpen(doc, add("C"), "apply")).toBe(false);
    expect(fs.readdirSync(dir)).toEqual([]);
    expect(inMemory()).toEqual(["A", "B", "C"]);
    expect(drawn).toHaveBeenCalledTimes(2);
    expect(doc.state.dirty).toBe(false);
    expect(h.warnings).toEqual([]);
  });

  it("writes what the file missed when the deletion is undone, an undone model edit too", async () => {
    const b = add("B"), c = add("C");
    await provider.forceOpen(doc, b, "apply");
    const before = fs.readFileSync(file, "utf8");
    fs.rmSync(file);
    await provider.forceOpen(doc, c, "apply");
    await provider.forceOpen(doc, b, "revert");
    await back(before, () => expect(onDisk()).toEqual(["A", "C"]));
    expect(inMemory()).toEqual(["A", "C"]);
    expect(doc.state.dirty).toBe(false);
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(true);
    expect(onDisk()).toEqual(["A", "B", "C"]);
  });

  it("takes another content that comes back (git checkout) as it is", async () => {
    fs.rmSync(file);
    await provider.forceOpen(doc, add("B"), "apply");
    await back(serializeDiagram(docOf("C")), () => expect(inMemory()).toEqual(["C"]));
    await new Promise((r) => setTimeout(r, 50));
    expect(onDisk()).toEqual(["C"]);
  });

  it("Save on the open tab makes the file again, with the unsaved layout and the model edit", async () => {
    provider.edit(doc, { ...doc.state.doc!, nodes: [{ ...doc.state.doc!.nodes[0]!, x: 500 }] }, "Move");
    fs.rmSync(file);
    await provider.forceOpen(doc, add("B"), "apply");
    expect(fs.existsSync(file)).toBe(false);
    expect(doc.state.dirty).toBe(true);
    await provider.saveCustomDocument(doc);
    expect(onDisk()).toEqual(["A", "B"]);
    expect(JSON.parse(fs.readFileSync(file, "utf8")).nodes[0].x).toBe(500);
    expect(doc.state.dirty).toBe(false);
  });

  /** The file is moved the way the Explorer does: on disk, then the rename event. */
  const move = (to: string) => { fs.renameSync(file, to); for (const r of h.renames) r({ files: [{ oldUri: h.uri(file), newUri: h.uri(to) }] }); };
  const onDiskAt = (p: string) => (JSON.parse(fs.readFileSync(p, "utf8")) as DiagramDocument).nodes.map((n) => n.id);

  it("a model edit made when the open file was just moved reaches the moved file, and the old path stays empty (#1048)", async () => {
    const moved = path.join(dir, "moved.sysmld");
    move(moved);
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(true);
    expect(fs.readdirSync(dir)).toEqual(["moved.sysmld"]);
    expect(onDiskAt(moved)).toEqual(["A", "B"]);
    expect(h.warnings).toEqual([]);
  });

  it("the same into the editor that is already open at the new path, and an undone edit too", async () => {
    const moved = path.join(dir, "moved.sysmld");
    move(moved);
    const other = await provider.openCustomDocument(h.uri(moved) as never, {} as never);
    await new Promise((r) => setTimeout(r, 50));
    const b = add("B");
    expect(await provider.forceOpen(doc, b, "apply")).toBe(true);
    expect(onDiskAt(moved)).toEqual(["A", "B"]);
    expect(other.state.doc!.nodes.map((n) => n.id)).toEqual(["A", "B"]);
    expect(await provider.forceOpen(doc, b, "revert")).toBe(true);
    expect(onDiskAt(moved)).toEqual(["A"]);
    expect(fs.readdirSync(dir)).toEqual(["moved.sysmld"]);
    other.dispose();
  });

  it("the same when the file is moved between the read and the write of the edit", async () => {
    const moved = path.join(dir, "moved.sysmld");
    const own = (provider as any).writeOwn.bind(provider);
    vi.spyOn(provider as any, "writeOwn").mockImplementationOnce(async (...a: unknown[]) => { move(moved); return own(...a); });
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(true);
    expect(fs.readdirSync(dir)).toEqual(["moved.sysmld"]);
    expect(onDiskAt(moved)).toEqual(["A", "B"]);
  });

  const rename = (from: string, to: string) => { fs.renameSync(from, to); for (const r of h.renames) r({ files: [{ oldUri: h.uri(from), newUri: h.uri(to) }] }); };

  it("two moves in a row, a renamed folder, and a move taken back (#1048)", async () => {
    const one = path.join(dir, "one"), two = path.join(dir, "two");
    fs.mkdirSync(one);
    rename(file, path.join(one, "a.sysmld"));
    rename(one, two);
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(true);
    expect(onDiskAt(path.join(two, "a.sysmld"))).toEqual(["A", "B"]);
    expect(inMemory()).toEqual(["A", "B"]);
    rename(path.join(two, "a.sysmld"), file);
    for (const e of h.events) e();
    expect(await provider.forceOpen(doc, add("C"), "apply")).toBe(true);
    expect(onDisk()).toEqual(["A", "B", "C"]);
    // The way back is forgotten: a deletion after it is a deletion.
    fs.rmSync(file);
    expect(await provider.forceOpen(doc, add("B"), "revert")).toBe(false);
    expect(fs.readdirSync(two)).toEqual([]);
  });

  it("a move onto another diagram's name takes the edit to the moved diagram", async () => {
    const other = path.join(dir, "b.sysmld");
    fs.writeFileSync(other, serializeDiagram(docOf("C")));
    const open = await provider.openCustomDocument(h.uri(other) as never, {} as never);
    await new Promise((r) => setTimeout(r, 50));
    move(other);
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(true);
    expect(onDiskAt(other)).toEqual(["A", "B"]);
    expect(open.state.doc!.nodes.map((n) => n.id)).toEqual(["A", "B"]);
    open.dispose();
  });

  it("does not follow a file out of the workspace", async () => {
    const out = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "outside-")));
    h.root = dir;
    move(path.join(out, "a.sysmld"));
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(false);
    expect(onDiskAt(path.join(out, "a.sysmld"))).toEqual(["A"]);
    expect(inMemory()).toEqual(["A", "B"]);
    h.root = "";
    fs.rmSync(out, { recursive: true });
  });

  it("a model edit of all diagrams, or of the one it was made in, changes a moved file once, also when its editor closed", async () => {
    const moved = path.join(dir, "moved.sysmld"), from = h.uri(file).toString(), to = h.uri(moved).toString();
    const files = { ready: Promise.resolve(), index: { allUris: () => [from, to], set: () => {}, delete: () => {} } };
    const host = new VsCodeModelHost(provider, files as never, () => {}, undefined, {} as never);
    const seen: string[] = [];
    // As the changes of the model service do, it knows the diagram by the uri the edit was made in.
    const change = (n: string, target: "all" | { uri: string }) => ({ ...add(n), target, apply: (d: DiagramDocument, c: { uri: string }) => { seen.push(c.uri); return c.uri === from ? add(n).apply(d) : d; } });
    move(moved);
    expect((await host.forceDiagramChange(change("B", "all") as never, "apply")).written).toEqual([from]);
    expect(onDiskAt(moved)).toEqual(["A", "B"]);
    doc.dispose();
    expect((await host.forceDiagramChange(change("C", { uri: from }) as never, "apply")).written).toEqual([to]);
    expect(onDiskAt(moved)).toEqual(["A", "B", "C"]);
    expect(new Set(seen)).toEqual(new Set([from]));
    expect(fs.existsSync(file)).toBe(false);
  });

  it("a file that is gone and was not moved still keeps the edit in memory only", async () => {
    fs.rmSync(file);
    for (const r of h.renames) r({ files: [{ oldUri: h.uri(path.join(dir, "other.sysmld")), newUri: h.uri(path.join(dir, "x.sysmld")) }] });
    expect(await provider.forceOpen(doc, add("B"), "apply")).toBe(false);
    expect(fs.readdirSync(dir)).toEqual([]);
  });
});

describe("Delete from Model on an item the model does not know (#1059)", () => {
  it("says so instead of asking and doing nothing", async () => {
    const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "deleted-file-")));
    const file = path.join(dir, "a.sysmld");
    fs.writeFileSync(file, serializeDiagram(docOf("A")));
    const index = await modelOf({ "file:///w/m.sysml": "package P { part def A; }" });
    const provider = new DiagramEditorProvider(h.uri("/ext") as never, () => {}, undefined, { ready: Promise.resolve(), index });
    const doc = await provider.openCustomDocument(h.uri(file) as never, {} as never);
    await new Promise((r) => setTimeout(r, 50));
    const asked = vi.fn();
    let settle = (): void => {};
    (provider as any).modelActions = { delete: asked, service: { ready: async () => settle() } };
    const said = vi.spyOn(provider as any, "notice").mockImplementation(() => undefined);
    const r = await (provider as any).onModelIntent(doc, { kind: "deleteFromModel", ids: ["no-such-item"] });
    expect(r).toBeUndefined();
    expect(asked).not.toHaveBeenCalled();
    expect(said).toHaveBeenCalledWith(doc, expect.stringMatching(/was not found in the model .*, so nothing was deleted\. Use Remove from Diagram/));
    // The model was only behind for a moment: the delete goes on.
    const target = { element: {} };
    let known = false;
    settle = () => void (known = true);
    vi.spyOn(provider, "targetOf").mockImplementation(() => (known ? (target as never) : undefined));
    await (provider as any).onModelIntent(doc, { kind: "deleteFromModel", ids: ["A"] });
    expect(asked).toHaveBeenCalledWith(target, expect.anything());
    expect(said).toHaveBeenCalledTimes(1);
    doc.dispose(); provider.dispose(); fs.rmSync(dir, { recursive: true, force: true });
  });
});
