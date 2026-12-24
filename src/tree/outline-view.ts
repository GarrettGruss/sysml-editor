/**
 * The Diagram Outline view (D197): a native tree with the text version of the diagram on show (`src/diagram/outline.ts`). A row selects
 * its node or line in the diagram and brings it into view; a selection on the canvas selects its row. Trees are read by screen readers
 * and used by keyboard as VS Code gives them, so this adds no markup of its own.
 */
import * as vscode from "vscode";
import { buildOutline, outlineCounts, type OutlineItem } from "../diagram/outline.js";
import type { ViewModel } from "../diagram/view-model.js";

export const OUTLINE_VIEW_ID = "sysmlDiagramOutline";
/** Runs when a row is clicked or Enter is pressed on it. Not in the palette: it needs a row. */
const ACTIVATE = "sysml.diagram.outline.activate";

/** The part of the diagram editor the view uses. */
export interface OutlineSource {
  readonly onDidChangeOutline: vscode.Event<void>;
  outlineState(): { key: string; viewModel?: ViewModel; selection: readonly string[] } | undefined;
  selectFromOutline(key: string, ids: string[]): void;
}

class Row {
  readonly children: Row[];
  constructor(readonly item: OutlineItem, readonly parent: Row | undefined, readonly docKey: string) {
    this.children = item.children.map((c) => new Row(c, this, docKey));
  }
}

/** The diagram and ids a command of the row menu is for: the clicked row, or all selected rows when it is one of them. */
export function outlineTarget(row: unknown, rows?: unknown): { key: string; ids: string[] } | undefined {
  if (!(row instanceof Row)) return undefined;
  const all = Array.isArray(rows) ? rows.filter((r): r is Row => r instanceof Row && r.docKey === row.docKey) : [];
  return { key: row.docKey, ids: [...new Set((all.length ? all : [row]).map((r) => r.item.id))] };
}

export class DiagramOutlineProvider implements vscode.TreeDataProvider<Row>, vscode.Disposable {
  private readonly changed = new vscode.EventEmitter<Row | undefined>();
  readonly onDidChangeTreeData = this.changed.event;
  private roots: Row[] = [];
  private byId = new Map<string, Row>();
  private docKey: string | undefined;
  private drawn: ViewModel | undefined;
  /** The rows as text: a new view model that reads the same (typing elsewhere in the model) does not redraw the tree. */
  private shown = "";
  private view: vscode.TreeView<Row> | undefined;
  /** The canvas selection still to be shown, and the row being revealed for it: the event of that row is not the user's choice. */
  private wanted: readonly string[] | undefined;
  private revealing: string | undefined;
  private busy = false;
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
      view.onDidChangeVisibility(() => this.sync()),
      // A row that is selected already gives no selection event, but the canvas may have moved away or lost its selection since.
      vscode.commands.registerCommand(ACTIVATE, (row: unknown) => { if (row instanceof Row) this.source.selectFromOutline(row.docKey, [row.item.id]); }),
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
      if (!this.view) throw new Error("no outline view");
      await this.view.reveal(this.rowOf(id), { select: true, focus: false });
    },
    /** Press Enter on the row for `id`. */
    activate: async (id: string): Promise<void> => { await vscode.commands.executeCommand(ACTIVATE, this.rowOf(id)); },
    /** Run a command of the row menu on the row for `id`. */
    menu: async (command: string, id: string): Promise<void> => { await vscode.commands.executeCommand(command, this.rowOf(id), undefined); },
    visible: (): boolean => this.view?.visible ?? false,
  };

  private rowOf(id: string): Row {
    const row = this.byId.get(id);
    if (!row) throw new Error(`no outline row for ${id}`);
    return row;
  }

  private sync(): void {
    const s = this.source.outlineState();
    if (s?.key !== this.docKey || s?.viewModel !== this.drawn) {
      this.drawn = s?.viewModel;
      this.build(s?.key);
      this.message();
    }
    if (s) void this.toView(s.selection);
  }

  private build(docKey: string | undefined): void {
    const items = buildOutline(this.drawn), text = JSON.stringify(items);
    if (docKey === this.docKey && text === this.shown) return;
    this.docKey = docKey;
    this.shown = text;
    this.roots = items.map((i) => new Row(i, undefined, docKey ?? ""));
    this.byId = new Map();
    // A line has a row at each end, and a message one in the list of messages too: the first row stands for it.
    const walk = (rows: readonly Row[]): void => { for (const r of rows) { if (!this.byId.has(r.item.id)) this.byId.set(r.item.id, r); walk(r.children); } };
    walk(this.roots);
    this.changed.fire(undefined);
  }

  private message(): void {
    if (!this.view) return;
    const c = outlineCounts(this.roots.map((r) => r.item)), n = (k: number, one: string) => `${k} ${one}${k === 1 ? "" : "s"}`;
    this.view.message = this.docKey === undefined ? "Open a diagram to see its outline." : !this.drawn ? "This diagram is not drawn." : c.nodes ? undefined : "This diagram is empty.";
    const hidden = this.drawn?.hiddenCount;
    this.view.description = c.nodes || hidden ? `${n(c.nodes, "element")}, ${n(c.lines, "line")}${hidden ? `, ${hidden} hidden` : ""}` : undefined;
  }

  /**
   * The canvas selected something: select its row, without moving focus out of the diagram. One reveal at a time, and only the newest
   * selection after it: the answer to an older one would otherwise look like a choice of the user and select the older item again.
   */
  private async toView(ids: readonly string[]): Promise<void> {
    this.wanted = ids;
    if (this.busy) return;
    this.busy = true;
    try {
      while (this.wanted) {
        const want: readonly string[] = this.wanted, view = this.view;
        this.wanted = undefined;
        if (!view?.visible || !want.length) continue;
        const now = new Set(view.selection.map((r) => r.item.id));
        if (now.size === want.length && want.every((i) => now.has(i))) continue;
        // The tree can be told to select one row only: that of the item selected last.
        const row = this.byId.get(want[want.length - 1]!);
        if (!row || (now.size === 1 && now.has(row.item.id))) continue;
        this.revealing = row.item.id;
        try { await view.reveal(row, { select: true, focus: false }); } catch { /* the rows were rebuilt meanwhile */ }
        this.revealing = undefined;
      }
    } finally { this.busy = false; }
  }

  /** The user chose rows: select those items in the diagram. */
  private fromView(rows: readonly Row[]): void {
    if (!rows.length || rows[0]!.docKey !== this.docKey) return;
    const ids = [...new Set(rows.map((r) => r.item.id))];
    if (ids.length === 1 && ids[0] === this.revealing) return;
    const now = this.source.outlineState()?.selection ?? [];
    if (ids.length === now.length && ids.every((i) => now.includes(i))) return;
    this.source.selectFromOutline(this.docKey, ids);
  }

  getTreeItem(row: Row): vscode.TreeItem {
    const { item } = row;
    const t = new vscode.TreeItem(item.label, item.children.length ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.None);
    t.id = `${row.docKey}|${item.key}`;
    // The box around the lifelines is the diagram's root: the node commands are not for it.
    t.contextValue = item.kind === "line" ? "sysmlOutlineLine" : item.id === this.drawn?.context?.id ? "sysmlOutlineContext" : "sysmlOutlineNode";
    t.iconPath = new vscode.ThemeIcon(!item.resolved ? "warning" : item.kind === "node" ? "symbol-field" : "arrow-right");
    if (!item.resolved) t.description = "unresolved";
    if (item.reason) t.tooltip = item.reason;
    t.accessibilityInformation = { label: item.resolved ? item.label : `${item.label}, unresolved${item.reason ? `: ${item.reason}` : ""}`, role: "treeitem" };
    t.command = { command: ACTIVATE, title: "Select in Diagram", arguments: [row] };
    return t;
  }

  getChildren(row?: Row): Row[] { return row ? row.children : this.roots; }
  getParent(row: Row): Row | undefined { return row.parent; }

  dispose(): void { for (const s of this.subs) s.dispose(); }
}
