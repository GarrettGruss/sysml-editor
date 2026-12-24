import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  const uri = (scheme: string, p: string) => ({ scheme, path: p, fsPath: p, toString: () => `${scheme}://${p}` });
  return { uri, root: { dir: "" }, during: { write: undefined as (() => void) | undefined } };
});
vi.mock("vscode", async () => {
  const f = await import("node:fs/promises"), p = await import("node:path");
  const parse = (s: string) => { const m = /^([a-z]+):\/\/(.*)$/.exec(s)!; return h.uri(m[1]!, m[2]!); };
  return {
    Uri: { file: (x: string) => h.uri("file", x), parse, joinPath: (u: { scheme: string; path: string }, ...s: string[]) => h.uri(u.scheme, p.join(u.path, ...s)) },
    workspace: {
      isTrusted: true,
      getConfiguration: () => ({ get: (_k: string, d?: unknown) => d }),
      fs: {
        readFile: (u: { fsPath: string }) => f.readFile(u.fsPath),
        createDirectory: (u: { fsPath: string }) => f.mkdir(u.fsPath, { recursive: true }),
        readDirectory: async (u: { fsPath: string }) => (await f.readdir(u.fsPath)).map((n) => [n, 1]),
        stat: (u: { fsPath: string }) => f.stat(u.fsPath),
      },
    },
  };
});
vi.mock("./source-mapper.js", () => ({ workspaceSourceMapper: () => () => "m.sysml" }));
vi.mock("./commands.js", () => ({ diagramTargetFolder: () => ({ dir: h.uri("file", h.root.dir) }) }));
vi.mock("./write-uri.js", async () => {
  const w = await import("./write-file.js");
  return {
    createDiagramFile: async (u: { fsPath: string }, b: Uint8Array) => { await w.createFileExclusive(u.fsPath, b); h.during.write?.(); },
    writeExistingDiagramFile: (u: { fsPath: string }, b: Uint8Array) => w.writeFileAtomic(u.fsPath, b, { mustExist: true }),
  };
});

import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { VsCodeDiagramService } from "./agent-service.js";
import { DiagramState } from "./session.js";

const docOf = (...ids: string[]): DiagramDocument => {
  const r = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "P", sources: [], nodes: ids.map((id, i) => ({ id, ref: `P::${id}`, x: 100 * i, y: 0, w: 80, h: 40 })), edges: [] }));
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.doc;
};
const idsOf = (text: string) => (JSON.parse(text) as { nodes: { id: string }[] }).nodes.map((n) => n.id).sort();

interface Open { uri: ReturnType<typeof h.uri>; state: DiagramState; pending: boolean; undo?: () => boolean }
/** The documents of the diagram editor, with the save and revert rules of `DiagramEditorProvider`. */
class Editors {
  docs = new Map<string, Open>();
  open(file: string, text: string, pending = false): Open {
    const uri = h.uri("file", file), d: Open = { uri, state: new DiagramState(text), pending };
    this.docs.set(uri.toString(), d);
    return d;
  }
  openDocument = (u: { toString(): string }) => this.docs.get(u.toString());
  openUris = () => [...this.docs.keys()];
  openContents = () => [...this.docs].map(([uri, d]) => ({ uri, text: serializeDiagram(d.state.doc!) }));
  idResolverFor = () => undefined;
  edit = (d: Open, next: DiagramDocument) => { const e = d.state.apply(next); d.undo = () => e.undo(); };
  saveCustomDocument = async (d: Open) => { fs.writeFileSync(d.uri.fsPath, d.state.text(), { flag: d.pending ? "wx" : "w" }); d.pending = false; d.state.markSaved(); };
  revertCustomDocument = async (d: Open) => { if (fs.existsSync(d.uri.fsPath)) d.state.load(fs.readFileSync(d.uri.fsPath, "utf8")); };
  autoLayout = vi.fn(async () => undefined);
}

describe("a diagram that is open without a file on the disk (#1020)", () => {
  let ed: Editors, svc: VsCodeDiagramService, file: string;
  const at = (n: string) => path.join(h.root.dir, n);
  const create = (p?: string) => svc.create({ ...(p ? { path: p } : {}), root: { name: "P" } as never, make: () => docOf("new") });
  beforeEach(() => {
    h.root.dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "agent-service-")));
    ed = new Editors();
    const index = { allUris: () => [], get: () => undefined, set: () => undefined };
    svc = new VsCodeDiagramService(ed as never, { ready: Promise.resolve(), index } as never, () => [{ name: "w", fsPath: h.root.dir }]);
    file = at("a.sysmld");
    fs.writeFileSync(file, serializeDiagram(docOf("a")));
  });
  afterEach(() => { h.during.write = undefined; fs.rmSync(h.root.dir, { recursive: true, force: true }); });
  const deleted = (dirty: boolean) => {
    const d = ed.open(file, fs.readFileSync(file, "utf8"));
    if (dirty) ed.edit(d, docOf("a", "mine"));
    fs.rmSync(file);
    return d;
  };

  it.each([false, true])("read, edit, layout, image and list do not know it (unsaved changes: %s), and nothing in the editor changes", async (dirty) => {
    const d = deleted(dirty), before = d.state.text();
    const words = dirty ? /No diagram file "a\.sysmld" \(its open editor still holds unsaved changes/ : /No diagram file "a\.sysmld"\. /;
    await expect(svc.read("a.sysmld")).rejects.toThrow(words);
    await expect(svc.edit("a.sysmld", "x", () => docOf("b"))).rejects.toThrow(words);
    await expect(svc.layout("a.sysmld")).rejects.toThrow(words);
    expect(await svc.renderImage("a.sysmld")).toMatchObject({ ok: false, reason: expect.stringMatching(words) });
    expect(await svc.list()).toEqual([]);
    expect(await svc.openContents()).toEqual([]);
    expect(ed.autoLayout).not.toHaveBeenCalled();
    expect(d.state.text()).toBe(before);
    expect(d.state.dirty).toBe(dirty);
  });

  it("is known again when the file comes back", async () => {
    deleted(false);
    fs.writeFileSync(file, serializeDiagram(docOf("a")));
    expect((await svc.read("a.sysmld")).open).toBe(true);
    expect((await svc.list()).map((x) => x.path)).toEqual(["a.sysmld"]);
  });

  it("a build writes the file through a clean editor, and undo brings the earlier content back", async () => {
    const d = deleted(false);
    await svc.writeText("a.sysmld", serializeDiagram(docOf("a", "b")), true);
    expect(idsOf(fs.readFileSync(file, "utf8"))).toEqual(["a", "b"]);
    expect(d.state.dirty).toBe(false);
    expect(d.undo!()).toBe(true);
    expect(idsOf(d.state.text())).toEqual(["a"]);
    expect(d.state.dirty).toBe(true);
  });

  it("a build and a create leave an editor with unsaved changes alone and say why", async () => {
    const d = deleted(true);
    await expect(svc.writeText("a.sysmld", serializeDiagram(docOf("b")), true)).rejects.toThrow(/has no file, but its open editor holds unsaved changes/);
    await expect(create("a.sysmld")).rejects.toThrow(/deleted on disk but its open editor holds unsaved changes/);
    expect(fs.existsSync(file)).toBe(false);
    expect(idsOf(d.state.text())).toEqual(["a", "mine"]);
  });

  it("a build does not write over a file that came back meanwhile", async () => {
    deleted(false);
    fs.writeFileSync(file, serializeDiagram(docOf("back")));
    await expect(svc.writeText("a.sysmld", serializeDiagram(docOf("b")), true)).rejects.toThrow(/appeared in the meantime/);
    expect(idsOf(fs.readFileSync(file, "utf8"))).toEqual(["back"]);
  });

  it("create on the path of a clean editor writes the file and shows it there; an edit made during the write is kept", async () => {
    const d = deleted(false);
    await create("a.sysmld");
    expect(idsOf(d.state.text())).toEqual(["new"]);
    fs.rmSync(file);
    h.during.write = () => ed.edit(d, docOf("new", "mine"));
    await create("a.sysmld");
    expect(idsOf(d.state.text())).toEqual(["mine", "new"]);
    expect(d.state.dirty).toBe(true);
  });

  it("create without a path does not take the name of an open diagram without a file", async () => {
    const first = (await create()).path!;
    const d = ed.open(at(first), fs.readFileSync(at(first), "utf8"));
    ed.edit(d, docOf("mine"));
    fs.rmSync(at(first));
    expect((await create()).path).not.toBe(first);
    expect(fs.existsSync(at(first))).toBe(false);
    expect(idsOf(d.state.text())).toEqual(["mine"]);
  });

  it("a new diagram that was never saved is listed, read and edited; only the build looks for its file, and its path is not free", async () => {
    const d = ed.open(at("n.sysmld"), serializeDiagram(docOf("n")), true);
    expect((await svc.list()).map((x) => x.path)).toEqual(["n.sysmld"]);
    expect((await svc.read("n.sysmld")).open).toBe(true);
    expect((await svc.openContents()).length).toBe(1);
    expect(await svc.openContents(true)).toEqual([]);
    await expect(create("n.sysmld")).rejects.toThrow(/new diagram that was not saved yet/);
    expect((await svc.edit("n.sysmld", "x", () => docOf("n", "m"))).applied).toBe("editor");
    expect(d.pending).toBe(true);
    expect(fs.existsSync(at("n.sysmld"))).toBe(false);
  });

  it("a build writes a listed new diagram that has no changes", async () => {
    const d = ed.open(at("n.sysmld"), serializeDiagram(docOf("n")), true);
    await svc.writeText("n.sysmld", serializeDiagram(docOf("n", "m")), true);
    expect(idsOf(fs.readFileSync(at("n.sysmld"), "utf8"))).toEqual(["m", "n"]);
    expect(d.pending).toBe(false);
  });
});
