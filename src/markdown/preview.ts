/** Thin VS Code glue of the Markdown preview (D120, #402): the markdown-it extension point and the refresh on change. Never writes. */
import { readFileSync, statSync } from "node:fs";
import * as vscode from "vscode";
import type { ModelReader } from "../model/index.js";
import type { WorkspaceModel } from "../workspace/workspace-model.js";
import { sysmldPlugin, type MarkdownItLike } from "./plugin.js";
import { DiagramCache, linkTarget, resolveLinkedDiagram } from "./resolve.js";

export class MarkdownPreview implements vscode.Disposable {
  private readonly subs: vscode.Disposable[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private reporting = false;

  /** With `reader` (sysml.core rust) the preview reads the server's model mirror and never builds the TypeScript index. */
  constructor(private readonly model: WorkspaceModel, private readonly reader?: { index: ModelReader; ready: () => Promise<void> }) {
    let ready = false;
    // A lazy model (sysml.core rust) is not built for the preview's sake; a preview that resolves a diagram builds it.
    // `reader.ready` is read per use: a server that was down answers a later call, which the index's first change triggers.
    if (reader) {
      const wait = (): void => void reader.ready().then(() => { ready = true; this.refresh(); }, () => {
        const sub = reader.index.onDidChange(() => { sub.dispose(); wait(); });
        this.subs.push(sub);
      });
      wait();
    }
    else model.whenBuilt(() => void model.ready.then(() => { ready = true; this.refresh(); }, () => {}));
    this.isReady = () => ready;
    const watcher = vscode.workspace.createFileSystemWatcher("**/*.sysmld");
    this.subs.push(
      this.index.onDidChange(() => this.refresh()),
      watcher, watcher.onDidChange(() => this.refresh()), watcher.onDidCreate(() => this.refresh()), watcher.onDidDelete(() => this.refresh()),
    );
  }
  private get index(): ModelReader { return this.reader?.index ?? this.model.index; }
  private cache = new DiagramCache();
  /** Diagnostics for tests: refresh commands issued, and what each render embedded (index revision, nodes, compartment lines). */
  private refreshes = 0;
  private readonly renders: { revision: number; nodes: number; lines: number }[] = [];
  stats(): string { return `refreshes=${this.refreshes}; renders=${JSON.stringify(this.renders.slice(-6))}`; }
  /** Diagnostics for tests: what each render embedded, in order. */
  renderLog(): readonly { revision: number; nodes: number; lines: number }[] { return this.renders; }
  private isReady: () => boolean = () => false;

  /** Ask the preview script to report what it drew, as a click on a link to a scratch file (integration tests only). */
  setReporting(on: boolean): void { this.reporting = on; this.refresh(); }

  /** The `extendMarkdownIt` entry point VS Code calls for the built-in preview. */
  extendMarkdownIt(md: MarkdownItLike): MarkdownItLike {
    sysmldPlugin(md, (href, env) => {
      const current = (env as { currentDocument?: vscode.Uri } | undefined)?.currentDocument;
      if (!current) return { ok: false, message: "Diagram not shown: the Markdown file is unknown." };
      const ctx = {
        markdownPath: current.fsPath, index: this.index, modelReady: this.isReady(),
        rootUri: vscode.workspace.getWorkspaceFolder(current)?.uri.toString(),
        roots: (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath),
        readFile: (f: string) => { try { return readFileSync(f, "utf8"); } catch { return undefined; } },
        toUri: (f: string) => vscode.Uri.file(f).toString(),
      };
      const target = linkTarget(ctx.markdownPath, href, ctx.rootUri);
      let mtime = -1;
      try { if (target !== undefined) mtime = statSync(target).mtimeMs; } catch { /* missing: cached as -1 */ }
      const linked = this.cache.get(`${ctx.markdownPath}\0${href}`, mtime, this.index.revision + (ctx.modelReady ? 0.5 : 0), () => resolveLinkedDiagram(href, ctx));
      if (linked.ok) this.renders.push({ revision: this.index.revision, nodes: linked.viewModel.nodes.length, lines: linked.viewModel.nodes.reduce((n, v) => n + (v.compartments ?? []).reduce((m, c) => m + c.lines.length, 0), 0) });
      return linked;
    }, () => this.reporting);
    return md;
  }

  /** The open preview draws the links again (debounced). */
  private refresh(): void {
    // The model may settle after its revision moved (derived data is invalidated after the change event), so a result cached at a
    // revision is not trusted across a change signal: the cache only serves renders within one epoch (several links, a Markdown edit).
    this.cache = new DiagramCache();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.refreshes++; void vscode.commands.executeCommand("markdown.preview.refresh").then(undefined, () => {}); }, 150);
  }

  dispose(): void { clearTimeout(this.timer); for (const s of this.subs) s.dispose(); }
}
