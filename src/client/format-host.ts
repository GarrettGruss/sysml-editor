/** The VS Code side of "SysML: Format Project" and "SysML: List Files to Format" (D238); the logic is in format-commands.ts. */
import { access, constants } from "node:fs/promises";
import * as path from "node:path";
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { reportMessage, showError, showInfo, showWarning } from "../ui-messages.js";
import { chooseRoot, formatProject, listUnformatted, NO_FILES, summaryMessage, type FormatHost, type FormatReply, type FormatSummary } from "./format-commands.js";
import type { RustClient } from "./index.js";
import type { ProjectsReply } from "./project-options.js";

const openDoc = (uri: string) => vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri);

const host = (rust: RustClient): FormatHost => ({
  request: async (root) => {
    const lang = { languageId: "sysml" };
    const cfg = vscode.workspace.getConfiguration("editor", lang);
    return rust.requests.raw<FormatReply>("sysml/format", { root, options: { tabSize: cfg.get<number>("tabSize", 4), insertSpaces: cfg.get<boolean>("insertSpaces", true) } });
  },
  text: async (uri) => {
    try {
      return (openDoc(uri) ?? (await vscode.workspace.openTextDocument(vscode.Uri.parse(uri)))).getText();
    } catch {
      return undefined;
    }
  },
  writable: (uri) => access(vscode.Uri.parse(uri).fsPath, constants.W_OK).then(() => true, (e: NodeJS.ErrnoException) => e.code === "ENOENT"),
  isDirty: (uri) => openDoc(uri)?.isDirty ?? false,
  apply: async (files) => {
    const e = new vscode.WorkspaceEdit();
    for (const { uri, edits } of files)
      e.set(vscode.Uri.parse(uri), edits.map((t) => new vscode.TextEdit(new vscode.Range(t.range.start.line, t.range.start.character, t.range.end.line, t.range.end.character), t.newText)));
    return vscode.workspace.applyEdit(e);
  },
  save: async (uri) => {
    try {
      return await (openDoc(uri) ?? (await vscode.workspace.openTextDocument(vscode.Uri.parse(uri)))).save();
    } catch {
      return false;
    }
  },
});

/** The file of the active editor: a text file, or a diagram in its own editor. */
function activeFile(): string | undefined {
  const input: unknown = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
  const uri = vscode.window.activeTextEditor?.document.uri ?? (input instanceof vscode.TabInputCustom ? input.uri : undefined);
  return uri?.scheme === "file" ? uri.fsPath : undefined;
}

/** Tells the menus whether the workspace has a model file (`sysml.hasModelFiles`). */
function trackModelFiles(): vscode.Disposable {
  const glob = "**/*.{sysml,kerml}";
  const set = async () => vscode.commands.executeCommand("setContext", "sysml.hasModelFiles", (await vscode.workspace.findFiles(glob, "**/node_modules/**", 1)).length > 0);
  const watcher = vscode.workspace.createFileSystemWatcher(glob, false, true, false);
  void set();
  return vscode.Disposable.from(watcher, watcher.onDidCreate(() => void set()), watcher.onDidDelete(() => void set()), vscode.workspace.onDidChangeWorkspaceFolders(() => void set()));
}

/** The current project: the one of the active editor's file, else the only one, else the user picks. */
async function currentRoot(rust: RustClient): Promise<string | undefined> {
  const projects = await rust.requests.raw<ProjectsReply>("sysml/projects", {}).catch(() => undefined);
  const roots = [...(projects?.projects ?? []).map((p) => p.root), ...(vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath)];
  const chosen = chooseRoot(roots, activeFile());
  if (chosen) return chosen;
  const unique = [...new Set(roots)];
  if (unique.length === 0) return undefined;
  return (await vscode.window.showQuickPick(unique.map((r) => ({ label: path.basename(r), description: r })), { title: "Choose a project" }))?.description;
}

const LIST = "List Files to Format";
const SHOW_FILES = "Show Files";

/** `sync` brings open documents up to date with the disk first; it returns the reason when it cannot. */
export function registerFormatCommands(rust: RustClient | undefined, sync: () => Promise<{ refused?: string }>): vscode.Disposable {
  /** Runs `work` on the current project with a progress notification; an error becomes a message. */
  const onProject = async <T>(what: string, work: (root: string, h: FormatHost) => Promise<T>): Promise<T | undefined> => {
    if (!rust) return void showError(`${what} needs the sysml language server, which is not running.`);
    try {
      await rust.ready();
      const root = await currentRoot(rust);
      if (!root) {
        if (!vscode.workspace.workspaceFolders?.length) void showError("Open a folder with SysML files first.");
        return undefined;
      }
      const { refused } = await sync();
      if (refused) return void showError(`${what}: ${refused}`);
      return await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: `SysML: ${what}` }, () => work(root, host(rust)));
    } catch (e) {
      return void showError(`${what} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const tell = (s: FormatSummary): void => {
    const message = summaryMessage(s);
    if (s.skipped.length === 0) return void (s.saveFailed.length ? showWarning(message) : showInfo(message));
    reportMessage("warning", message);
    void vscode.window.showWarningMessage(message, SHOW_FILES).then((a) => (a === SHOW_FILES ? vscode.commands.executeCommand("sysml.listUnformattedFiles") : undefined));
  };
  const project = registerCommand("sysml.formatProject", async () => {
    if (!vscode.workspace.isTrusted) return void showWarning("Format Project is not available in an untrusted workspace.");
    const summary = await onProject("Format Project", formatProject);
    if (summary) tell(summary);
    return summary;
  });
  /** `{ pick: false }` returns the list without the quick pick (scripts and tests). */
  const list = registerCommand("sysml.listUnformattedFiles", async (arg?: { pick?: boolean }) => {
    const r = await onProject(LIST, listUnformatted);
    if (!r || arg?.pick === false) return r;
    if (r.files.length === 0 && r.skipped.length === 0) {
      void showInfo(r.checked === 0 ? NO_FILES : `No file needs formatting (${r.checked} checked).`);
      return r;
    }
    type Item = vscode.QuickPickItem & { uri: string };
    const items: Item[] = [
      ...r.files.map((f) => ({ label: f.file, description: "layout would change", uri: f.uri })),
      ...r.skipped.map((f) => ({ label: f.file, description: "cannot be formatted", detail: f.error, uri: f.uri })),
    ];
    const skipped = r.skipped.length ? `, ${r.skipped.length} cannot be formatted` : "";
    const chosen = await vscode.window.showQuickPick(items, { title: `${r.files.length} of ${r.checked} files would change${skipped}`, placeHolder: "Choose a file to open it. Nothing is changed.", matchOnDescription: true });
    if (chosen) await vscode.window.showTextDocument(vscode.Uri.parse(chosen.uri));
    return r;
  });
  return vscode.Disposable.from(project, list, trackModelFiles());
}
