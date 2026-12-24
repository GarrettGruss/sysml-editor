import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ViewModel } from "../diagram/view-model.js";

/** A tree view that answers a reveal later, with its selection event first, as VS Code does. */
const fake = vi.hoisted(() => {
  class EventEmitter<T> {
    private readonly fs = new Set<(e: T) => void>();
    event = (f: (e: T) => void) => { this.fs.add(f); return { dispose: () => this.fs.delete(f) }; };
    fire(e: T): void { for (const f of [...this.fs]) f(e); }
    dispose(): void { this.fs.clear(); }
  }
  const commands = new Map<string, (...a: unknown[]) => unknown>();
  const state = { view: undefined as any, select: (_: any[]) => {}, reveals: [] as string[] };
  return { EventEmitter, commands, state };
});
vi.mock("vscode", () => ({
  EventEmitter: fake.EventEmitter,
  TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 },
  TreeItem: class { constructor(readonly label: string, readonly collapsibleState: number) {} },
  ThemeIcon: class { constructor(readonly id: string) {} },
  commands: { registerCommand: (id: string, f: () => unknown) => { fake.commands.set(id, f); return { dispose() {} }; } },
  window: {
    createTreeView: () => {
      const sel = new fake.EventEmitter<{ selection: any[] }>(), vis = new fake.EventEmitter<unknown>();
      const view: any = { visible: true, selection: [], onDidChangeSelection: sel.event, onDidChangeVisibility: vis.event, dispose() {} };
      fake.state.select = (rows) => { view.selection = rows; sel.fire({ selection: rows }); };
      view.reveal = async (row: any) => {
        fake.state.reveals.push(row.item.id);
        await new Promise((r) => setTimeout(r, 5));
        if (view.selection.length !== 1 || view.selection[0] !== row) fake.state.select([row]);
      };
      return (fake.state.view = view);
    },
  },
}));

const { DiagramOutlineProvider, outlineTarget } = await import("./outline-view.js");
const drawing = (names: string[]): ViewModel => ({
  kind: "interconnection", root: "R", nodes: names.map((n) => ({ id: n, shape: "usage", keyword: "«part»", label: n, resolved: true })),
  edges: [{ id: "e", source: names[0]!, target: names[1]!, style: "connection", derived: false, resolved: true }],
});
const settle = () => new Promise((r) => setTimeout(r, 40));

describe("the Diagram Outline view", () => {
  let changed: InstanceType<typeof fake.EventEmitter<void>>, shown: { key: string; viewModel?: ViewModel; selection: string[] } | undefined, chosen: [string, string[]][], refreshes: number;
  let outline: InstanceType<typeof DiagramOutlineProvider>;
  beforeEach(() => {
    changed = new fake.EventEmitter<void>();
    shown = { key: "d1", viewModel: drawing(["a", "b", "c"]), selection: [] };
    chosen = [];
    refreshes = 0;
    fake.state.reveals.length = 0;
    outline = new DiagramOutlineProvider({
      onDidChangeOutline: changed.event as never, outlineState: () => shown,
      selectFromOutline: (key, ids) => { chosen.push([key, ids]); shown!.selection = ids; changed.fire(); },
    });
    outline.onDidChangeTreeData(() => { refreshes++; });
    outline.attach();
    refreshes = 0;
  });
  const row = (id: string) => outline.getChildren().find((r) => r.item.id === id)!;
  const canvas = (...ids: string[]) => { shown!.selection = ids; changed.fire(); };

  it("follows quick canvas selections to the last one and never answers with an older one", async () => {
    canvas("a"); canvas("b"); canvas("c");
    await settle();
    expect(fake.state.reveals).toEqual(["a", "c"]);
    expect(outline.testApi.selected()).toEqual(["c"]);
    expect(chosen).toEqual([]);
  });

  it("keeps a multi-selection of the canvas, and passes one of the tree on once", async () => {
    canvas("a", "b");
    await settle();
    expect(outline.testApi.selected()).toEqual(["b"]);
    expect(chosen).toEqual([]);
    fake.state.select([row("a"), row("c")]);
    await settle();
    expect(chosen).toEqual([["d1", ["a", "c"]]]);
    expect(outline.testApi.selected()).toEqual(["a", "c"]);
  });

  it("selects again when a row that is still selected is activated", async () => {
    canvas("a");
    await settle();
    canvas();
    const command = (outline.getTreeItem(row("a")) as { command: { command: string; arguments: unknown[] } }).command;
    fake.commands.get(command.command)!(...command.arguments);
    expect(chosen).toEqual([["d1", ["a"]]]);
  });

  it("does not redraw for a drawing that reads the same, and does for a change or another diagram", () => {
    shown!.viewModel = drawing(["a", "b", "c"]); changed.fire();
    expect(refreshes).toBe(0);
    shown!.viewModel = drawing(["a", "b"]); changed.fire();
    expect(refreshes).toBe(1);
    shown = { key: "d2", viewModel: drawing(["a", "b"]), selection: [] }; changed.fire();
    expect(refreshes).toBe(2);
    shown = undefined; changed.fire();
    expect([refreshes, outline.testApi.rows(), outline.testApi.message()]).toEqual([3, [], "Open a diagram to see its outline."]);
  });

  it("a menu command is for the clicked row, or for the selected rows of the same diagram", () => {
    expect(outlineTarget(row("a"))).toEqual({ key: "d1", ids: ["a"] });
    expect(outlineTarget(row("a"), [row("a"), row("b")])).toEqual({ key: "d1", ids: ["a", "b"] });
    expect(outlineTarget({ path: "/x.sysmld" })).toBeUndefined();
  });
});
