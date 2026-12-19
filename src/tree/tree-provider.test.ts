import { describe, expect, it, vi } from "vitest";

vi.mock("vscode", () => {
  class EventEmitter<T> {
    private ls: ((e: T) => void)[] = [];
    event = (l: (e: T) => void) => {
      this.ls.push(l);
      return { dispose() {} };
    };
    fire(e: T) {
      for (const l of this.ls) l(e);
    }
    dispose() {}
  }
  const ev = () => () => ({ dispose() {} });
  return {
    EventEmitter,
    commands: { executeCommand: async () => undefined },
    workspace: {
      createFileSystemWatcher: () => ({ dispose() {}, onDidCreate: ev(), onDidDelete: ev(), onDidChange: ev() }),
      onDidChangeWorkspaceFolders: ev(),
      onDidChangeConfiguration: ev(),
      getConfiguration: () => ({ get: (_k: string, d: unknown) => d }),
      workspaceFolders: [],
    },
    window: {},
    FileType: { Directory: 2 },
    TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 },
    TreeItem: class {
      id?: string;
      description?: string;
      iconPath?: unknown;
      contextValue?: string;
      tooltip?: unknown;
      command?: unknown;
      constructor(public label: string, public collapsibleState: number = 0) {}
    },
    ThemeIcon: class {},
    Uri: { parse: (s: string) => ({ toString: () => s, fsPath: s }) },
    ThemeColor: class {},
  };
});

import { modelOf } from "../../test/support/model.js";
import { switchable } from "../../test/support/switchable.js";
import { ModelTreeProvider } from "./tree-provider.js";
import type { FolderEnv, ModelNode } from "./tree-model.js";

const ROOT = "file:///w";
const AB = `${ROOT}/sub/a.sysml`;
const BB = `${ROOT}/sub/b.sysml`;
const empty = await modelOf({}, { library: false });
const onlyA = await modelOf({ [AB]: "package A;" }, { library: false });
const aAndB = await modelOf({ [AB]: "package A;", [BB]: "package B;" }, { library: false });
const found = await modelOf({ [AB]: "package A { part engine; part wheel; }" }, { library: false });
const parts = (n: number) => Array.from({ length: n }, (_, i) => `part p${i};`).join(" ");
const p150 = await modelOf({ [AB]: `package A { ${parts(150)} }` }, { library: false });
const p300 = await modelOf({ [AB]: `package A { ${parts(300)} }` }, { library: false });
const oneX = await modelOf({ [AB]: "package A { part x; }" }, { library: false });

describe("ModelTreeProvider targeted refresh", () => {
  it("fires the objects getChildren handed out, like VS Code which keys nodes by identity", async () => {
    const sw = switchable(onlyA);
    const ix = sw.reader;
    const env: FolderEnv = {
      roots: [{ name: "w", uri: ROOT }],
      list: async (f) => (f === ROOT ? [{ name: "sub", isDir: true }] : [{ name: "a.sysml", isDir: false }, { name: "b.sysml", isDir: false }]),
      child: (f, n) => `${f}/${n}`,
      excluded: () => false,
    };
    const p = new ModelTreeProvider(ix, env);
    const known = new Set<ModelNode>();
    const fired: unknown[] = [];
    p.onDidChangeTreeData((e) => fired.push(e));
    const roots = await p.getChildren();
    const sub = (await p.getChildren(roots[0]))[0]!;
    await p.getChildren(sub);
    for (const n of [roots[0]!, sub]) known.add(n);
    // The view knows only handed-out objects; a fire with unknown objects is ignored.
    sw.set(aAndB, [BB]);
    expect(fired).toHaveLength(1);
    const batch = fired[0] as ModelNode[];
    expect(batch.length).toBeGreaterThan(0);
    for (const n of batch) expect(known.has(n)).toBe(true);
    p.dispose();
  });
});

describe("ModelTreeProvider overtaken fetches", () => {
  it("records only the newest children fetch of a node, so a refresh is never fired with objects VS Code dropped", async () => {
    const ix = onlyA;
    // The first listing of the folder is slow and finishes after the second, as an async disk read can.
    const gates: (() => void)[] = [];
    const env: FolderEnv = {
      roots: [{ name: "w", uri: ROOT }],
      list: async (f) => {
        if (f === ROOT) return [{ name: "sub", isDir: true }];
        await new Promise<void>((r) => gates.push(r));
        return [{ name: "a.sysml", isDir: false }, { name: "b.sysml", isDir: false }];
      },
      child: (f, n) => `${f}/${n}`,
      excluded: () => false,
    };
    const p = new ModelTreeProvider(ix, env);
    const fired: unknown[] = [];
    p.onDidChangeTreeData((e) => fired.push(e));
    const roots = await p.getChildren();
    const sub = (await p.getChildren(roots[0]))[0]!;
    const dropped = Promise.resolve(p.getChildren(sub));
    const kept = Promise.resolve(p.getChildren(sub));
    while (gates.length < 2) await new Promise((r) => setTimeout(r, 0));
    gates[1]!();
    const keptKids = await kept;
    gates[0]!();
    const droppedKids = await dropped;
    expect(droppedKids[0]).not.toBe(keptKids[0]);
    expect(p.isHanded(keptKids[0]!)).toBe(true);
    expect(p.isHanded(droppedKids[0]!)).toBe(false);
    p.dispose();
  });
});

describe("ModelTreeProvider search", () => {
  const env: FolderEnv = {
    roots: [{ name: "w", uri: ROOT }],
    list: async (f) => (f === ROOT ? [{ name: "sub", isDir: true }, { name: "z", isDir: true }] : f.endsWith("/sub") ? [{ name: "a.sysml", isDir: false }] : []),
    child: (f, n) => `${f}/${n}`,
    excluded: () => false,
  };

  it("shows only the path to matches, a single No matches item otherwise, and the full tree again when cleared", async () => {
    const p = new ModelTreeProvider(found, env);
    const fired: unknown[] = [];
    p.onDidChangeTreeData((e) => fired.push(e));
    p.setQuery("ENGINE");
    expect(fired).toEqual([undefined]);
    const roots = await p.getChildren();
    const sub = (await p.getChildren(roots[0]))[0]!;
    expect(sub.uri).toBe(`${ROOT}/sub`);
    expect(await p.getChildren(roots[0])).toHaveLength(1);
    const file = (await p.getChildren(sub))[0]!;
    const pkg = (await p.getChildren(file))[0]!;
    const members = await p.getChildren(pkg);
    expect(members).toHaveLength(1);

    p.setQuery("nothing");
    const none = await p.getChildren();
    expect(none).toHaveLength(1);
    expect(none[0]!.kind).toBe("message");

    p.setQuery("");
    expect(await p.getChildren(roots[0])).toHaveLength(2);
    p.dispose();
  });
});

describe("ModelTreeProvider large searches and capped folders", () => {
  const env: FolderEnv = {
    roots: [{ name: "w", uri: ROOT }],
    list: async (f) => (f === ROOT ? [{ name: "sub", isDir: true }] : f.endsWith("/sub") ? [{ name: "a.sysml", isDir: false }] : []),
    child: (f, n) => `${f}/${n}`,
    excluded: () => false,
  };

  it("expands path nodes up to 200 matches, above that collapses them and adds a refine item first", async () => {
    const sw = switchable(p150);
    const ix = sw.reader;
    const p = new ModelTreeProvider(ix, env);
    p.setQuery("p");
    let roots = await p.getChildren();
    expect(roots).toHaveLength(1);
    expect(p.getTreeItem((await p.getChildren(roots[0]))[0]!).collapsibleState).toBe(2);
    sw.set(p300, [AB]);
    p.setQuery("");
    p.setQuery("p");
    roots = await p.getChildren();
    expect(roots[0]!.kind).toBe("message");
    expect(String(p.getTreeItem(roots[0]!).label)).toMatch(/matches, refine the search to expand/);
    const sub = roots[1]!;
    expect(p.getTreeItem(sub).collapsibleState).toBe(1);
    p.dispose();
  });

  it("matches file names in the Elements view, as leaves when no element matches", async () => {
    const p = new ModelTreeProvider(oneX, env);
    p.setQuery("a.sys");
    const roots = await p.getChildren();
    const sub = (await p.getChildren(roots[0]))[0]!;
    const file = (await p.getChildren(sub))[0]!;
    expect(file.kind).toBe("file");
    expect(p.getTreeItem(file).collapsibleState).toBe(0);
    p.dispose();
  });

  it("lists at most 200 subfolders of an empty folder, then a more-folders item", async () => {
    const big: FolderEnv = {
      ...env,
      list: async (f) => (f === ROOT ? Array.from({ length: 250 }, (_, i) => ({ name: `d${i}`, isDir: true })) : []),
    };
    const p = new ModelTreeProvider(empty, big);
    const kids = await p.getChildren((await p.getChildren())[0]);
    expect(kids).toHaveLength(201);
    expect(String(p.getTreeItem(kids[200]!).label)).toBe("\u202650 more folders");
    p.dispose();
  });

  it("announces query changes", () => {
    const p = new ModelTreeProvider(empty, env);
    const seen: string[] = [];
    p.onDidChangeQuery((q) => seen.push(q));
    p.setQuery(" x ");
    p.setQuery("");
    expect(seen).toEqual(["x", ""]);
    p.dispose();
  });
});

describe("ModelTreeProvider model change during a fetch", () => {
  it("refreshes a node again when the model changed while its children were being fetched", async () => {
    const sw = switchable(onlyA);
    const ix = sw.reader;
    let hold = false;
    let release: (() => void) | undefined;
    const env: FolderEnv = {
      roots: [{ name: "w", uri: ROOT }],
      list: async (f) => {
        if (f !== ROOT && hold) await new Promise<void>((r) => (release = r));
        return f === ROOT ? [{ name: "sub", isDir: true }] : [{ name: "a.sysml", isDir: false }, { name: "b.sysml", isDir: false }];
      },
      child: (f, n) => `${f}/${n}`,
      excluded: () => false,
    };
    const p = new ModelTreeProvider(ix, env);
    const roots = await p.getChildren();
    const sub = (await p.getChildren(roots[0]))[0]!;
    const fired: unknown[] = [];
    p.onDidChangeTreeData((e) => fired.push(e));
    hold = true;
    const pending = Promise.resolve(p.getChildren(sub));
    await new Promise((r) => setTimeout(r, 0));
    sw.set(aAndB, [BB]);
    const before = fired.length;
    release!();
    await pending;
    await new Promise((r) => setTimeout(r, 5));
    expect(fired.length).toBeGreaterThan(before);
    expect((fired[fired.length - 1] as ModelNode[]).map((n) => n.id)).toContain(sub.id);
    p.dispose();
  });
});
