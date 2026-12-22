/**
 * The Diagram Outline view (D197): a native tree with the text version of the active diagram (`src/diagram/outline.ts`). A row selects
 * its node or line in the diagram and brings it into view; a selection on the canvas selects its row. Trees are read by screen readers
 * and used by keyboard as VS Code gives them, so this adds no markup of its own.
 */
import * as vscode from "vscode";
import { buildOutline, outlineCounts, type OutlineItem } from "../diagram/outline.js";
import type { ViewModel } from "../diagram/view-model.js";

export const OUTLINE_VIEW_ID = "sysmlDiagramOutline";

/** The part of the diagram editor the view uses. */
export interface OutlineSource {
  readonly onDidChangeOutline: vscode.Event<void>;
  outlineState(): { key: string; viewModel: ViewModel; selection: readonly string[] } | undefined;
  selectFromOutline(ids: string[]): void;
}

interface Row { item: OutlineItem; parent: Row | undefined; children: Row[]; docKey: string }

export class DiagramOutlineProvider implements vscode.TreeDataProvider<Row>, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<Row | undefined>();
  readonly onDidChangeTreeData = this.changed.event;
  private roots: Row[] = [];
  private byId = new Map<string, Row>();
  private docKey: string | undefined;
  private drawn: ViewModel | undefined;
  private view: vscode.TreeView<Row> | undefined;
  /** The row the view selected itself for the canvas selection: its event is not the user's choice. */
  private echo: string | undefined;
  private readonly subs: vscode.Disposable[] = [];

  constructor(private readonly source: OutlineSource) {
    this.subs.push(this.changed, source.onDidChangeOutline(() => this.sync()));
  }

  /** Create the view and follow the diagram. */
  attach(): vscode.TreeView<Row> {
    const view = (this.view = vscode.window.createTreeView<Row>(OUTLINE_VIEW_ID, { treeDataProvider: this, canSelectMany: true, showCollapseAll: true }));
    this.subs.push(
      view,
      view.onDidChangeSelection((e) => this.fromView(e.selection)),
    );
    this.sync();
    return view;
  }

  /** What integration tests read and do: the rows, the selected diagram ids, and a row chosen as a user would. */
  readonly testApi = {
    rows: (): OutlineItem[] => this.roots.map((r) => r.item),
    selected: (): string[] => (this.view?.selection ?? []).map((r) => r.item.id),
    message: (): string | undefined => this.view?.message,
    /** Select the first row for diagram item `id`, in the view (the same event as a click). */
    choose: async (id: string): Promise<void> => {
      const row = this.byId.get(id);
      if (!row || !this.view) throw new Error(`no outline row for ${id}`);
      await this.view.reveal(row, { select: true, focus: false });
    },
    visible: (): boolean => this.view?.visible ?? false,
  };

  private sync(): void {
    const s = this.source.outlineState();
    if (!s) {
      if (this.docKey !== undefined || this.drawn !== undefined || this.roots.length) { this.docKey = undefined; this.drawn = undefined; this.build(undefined, ""); this.changed.fire(undefined); }
      this.message();
      return;
    }
    if (s.key !== this.docKey || s.viewModel !== this.drawn) {
      this.docKey = s.key;
      this.drawn = s.viewModel;
      this.build(s.viewModel, s.key);
      this.changed.fire(undefined);
    }
    this.message();
    void this.toView(s.selection);
  }

  private build(vm: ViewModel | undefined, docKey: string): void {
    this.byId = new Map();
    const make = (item: OutlineItem, parent: Row | undefined): Row => {
      const row: Row = { item, parent, children: [], docKey };
      row.children = item.children.map((c) => make(c, row));
      // A line is in the outline once per end: the first row stands for it.
      if (!this.byId.has(item.id)) this.byId.set(item.id, row);
      return row;
    };
    this.roots = buildOutline(vm).map((i) => make(i, undefined));
  }

  private message(): void {
    if (!this.view) return;
    if (!this.drawn) { this.view.message = "Open a diagram to see its outline."; this.view.description = undefined; return; }
    const c = outlineCounts(this.roots.map((r) => r.item));
    this.view.message = c.nodes ? undefined : "This diagram is empty.";
    this.view.description = c.nodes ? `${c.nodes} element${c.nodes === 1 ? "" : "s"}, ${c.lines} line${c.lines === 1 ? "" : "s"}` : undefined;
  }

  /** The canvas selected something: select its row, without moving focus out of the diagram. */
  private async toView(ids: readonly string[]): Promise<void> {
    const view = this.view;
    if (!view || !ids.length || !view.visible) return;
    const same = new Set(view.selection.map((r) => r.item.id));
    if (same.size === ids.length && ids.every((i) => same.has(i))) return;
    const row = this.byId.get(ids[ids.length - 1]!);
    if (!row) return;
    this.echo = row.item.id;
    try { await view.reveal(row, { select: true, focus: false, expand: true }); } catch { /* the rows were rebuilt meanwhile */ }
  }

  /** The user chose rows: select those items in the diagram. */
  private fromView(rows: readonly Row[]): void {
    const echo = this.echo;
    this.echo = undefined;
    if (rows.length === 1 && rows[0]!.item.id === echo) return;
    if (!rows.length || rows[0]!.docKey !== this.docKey) return;
    const ids = [...new Set(rows.map((r) => r.item.id))];
    const now = this.source.outlineState()?.selection ?? [];
    if (ids.length === now.length && ids.every((i) => now.includes(i))) return;
    this.source.selectFromOutline(ids);
  }

  getTreeItem(row: Row): vscode.TreeItem {
    const { item } = row;
    const t = new vscode.TreeItem(item.label, item.children.length ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None);
    t.id = `${row.docKey}|${item.key}`;
    t.contextValue = item.kind === "node" ? "sysmlOutlineNode" : "sysmlOutlineLine";
    t.iconPath = new vscode.ThemeIcon(item.kind === "node" ? (item.resolved ? "symbol-field" : "warning") : "arrow-right");
    if (!item.resolved) t.description = "unresolved";
    t.accessibilityInformation = { label: item.resolved ? item.label : `${item.label}, unresolved`, role: "treeitem" };
    return t;
  }

  getChildren(row?: Row): Row[] { return row ? row.children : this.roots; }
  getParent(row: Row): Row | undefined { return row.parent; }

  dispose(): void { for (const s of this.subs) s.dispose(); }
}
