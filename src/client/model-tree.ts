/** The Model view when `sysml.core` is `rust`: a tree data provider over the server's `model/tree` request. */
import * as vscode from "vscode";
import { itemData, type RustModelTree, type TreeNodeDto } from "./model-requests.js";

export class RustTreeProvider implements vscode.TreeDataProvider<TreeNodeDto>, vscode.Disposable {
  private readonly emitter = new vscode.EventEmitter<TreeNodeDto | undefined>();
  readonly onDidChangeTreeData = this.emitter.event;
  private readonly off: () => void;
  /** Count of refreshes fired on `model/changed`, for tests. */
  refreshes = 0;

  constructor(private readonly tree: RustModelTree) {
    this.off = tree.onDidChange(() => {
      this.refreshes++;
      this.emitter.fire(undefined);
    });
  }

  async getChildren(node?: TreeNodeDto): Promise<TreeNodeDto[]> {
    return this.tree.children(node?.id);
  }

  getTreeItem(node: TreeNodeDto): vscode.TreeItem {
    const d = itemData(node);
    const item = new vscode.TreeItem(d.label, d.expandable ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
    item.id = d.id;
    item.description = d.description;
    item.tooltip = d.tooltip;
    item.iconPath = new vscode.ThemeIcon(d.codicon);
    item.contextValue = "sysmlElement";
    const start = new vscode.Position(d.selection.start.line, d.selection.start.character);
    item.command = {
      command: "vscode.open",
      title: "Open",
      arguments: [vscode.Uri.parse(d.uri), { selection: new vscode.Range(start, new vscode.Position(d.selection.end.line, d.selection.end.character)) }],
    };
    return item;
  }

  getParent(node: TreeNodeDto): TreeNodeDto | undefined {
    const p = this.tree.parent(node.id);
    return p ? this.tree.node(p) : undefined;
  }

  /** Labels of the root nodes, fetched without counting as a view fetch (a test hook). */
  async rootLabels(): Promise<string[]> {
    return (await this.tree.children()).map((n) => n.label);
  }

  dispose(): void {
    this.off();
    this.emitter.dispose();
  }
}
