/** Thin VS Code glue of the Markdown preview (D120, #402): the markdown-it extension point and the refresh on change. Never writes. */
import { readFileSync } from "node:fs";
import * as vscode from "vscode";
import type { WorkspaceModel } from "../workspace/workspace-model.js";
import { sysmldPlugin, type MarkdownItLike } from "./plugin.js";
import { resolveLinkedDiagram } from "./resolve.js";

export class MarkdownPreview implements vscode.Disposable {
  private readonly subs: vscode.Disposable[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private reporting = false;

  constructor(private readonly model: WorkspaceModel) {
    let ready = false;
    void model.ready.then(() => { ready = true; this.refresh(); }, () => {});
    this.isReady = () => ready;
    const watcher = vscode.workspace.createFileSystemWatcher("**/*.sysmld");
    this.subs.push(
      model.index.onDidChange(() => this.refresh()),
      watcher, watcher.onDidChange(() => this.refresh()), watcher.onDidCreate(() => this.refresh()), watcher.onDidDelete(() => this.refresh()),
    );
  }
  private isReady: () => boolean = () => false;

  /** Ask the preview script to report what it drew, as a click on a link to a scratch file (integration tests only). */
  setReporting(on: boolean): void { this.reporting = on; this.refresh(); }

  /** The `extendMarkdownIt` entry point VS Code calls for the built-in preview. */
  extendMarkdownIt(md: MarkdownItLike): MarkdownItLike {
    sysmldPlugin(md, (href, env) => {
      const current = (env as { currentDocument?: vscode.Uri } | undefined)?.currentDocument;
      if (!current) return { ok: false, message: "Diagram not shown: the Markdown file is unknown." };
      return resolveLinkedDiagram(href, {
        markdownPath: current.fsPath, index: this.model.index, modelReady: this.isReady(),
        rootUri: vscode.workspace.getWorkspaceFolder(current)?.uri.toString(),
        readFile: (f) => { try { return readFileSync(f, "utf8"); } catch { return undefined; } },
        toUri: (f) => vscode.Uri.file(f).toString(),
      });
    }, () => this.reporting);
    return md;
  }

  /** The open preview draws the links again (debounced). */
  private refresh(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { void vscode.commands.executeCommand("markdown.preview.refresh").then(undefined, () => {}); }, 150);
  }

  dispose(): void { clearTimeout(this.timer); for (const s of this.subs) s.dispose(); }
}
