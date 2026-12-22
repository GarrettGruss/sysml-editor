/** The VS Code side of "SysML: Format Project" and "SysML: List Files to Format" (D238); the logic is in format-commands.ts. */
import * as path from "node:path";
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { showError, showInfo, showWarning } from "../ui-messages.js";
import { chooseRoot, formatProject, listUnformatted, summaryMessage, type FormatHost, type FormatReply, type FormatTextEdit } from "./format-commands.js";
import type { RustClient } from "./index.js";
import type { ProjectsReply } from "./project-options.js";

const openDoc = (uri: string) => vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri);

const host = (rust: RustClient): FormatHost => ({
  request: async (root) => {
    const lang = { languageId: "sysml" };
    const cfg = vscode.workspace.getConfiguration("editor", lang);
    return rust.requests.raw<FormatReply>("sysml/format", { root, options: { tabSize: cfg.get<number>("tabSize", 4), insertSpaces: cfg.get<boolean>("insertSpaces", true) } });
  },
  versionOf: (uri) => openDoc(uri)?.version,
  isDirty: (uri) => openDoc(uri)?.isDirty ?? false,
  apply: async (uri, edits: FormatTextEdit[]) => {
    const e = new vscode.WorkspaceEdit();
    e.set(vscode.Uri.parse(uri), edits.map((t) => new vscode.TextEdit(new vscode.Range(t.range.start.line, t.range.start.character, t.range.end.line, t.range.end.character), t.newText)));
    return vscode.workspace.applyEdit(e);
  },
  save: async (uri) => void (await (openDoc(uri) ?? (await vscode.workspace.openTextDocument(vscode.Uri.parse(uri)))).save()),
});

/** The current project: the one of the active editor's file, else the only one, else the user picks. */
async function currentRoot(rust: RustClient): Promise<string | undefined> {
  const projects = await rust.requests.raw<ProjectsReply>("sysml/projects", {}).catch(() => undefined);
  const roots = [...(projects?.projects ?? []).map((p) => p.root), ...(vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath)];
  const active = vscode.window.activeTextEditor?.document.uri;
  const chosen = chooseRoot(roots, active?.scheme === "file" ? active.fsPath : undefined);
  if (chosen) return chosen;
  const unique = [...new Set(roots)];
  if (unique.length === 0) return undefined;
  return (await vscode.window.showQuickPick(unique.map((r) => ({ label: path.basename(r), description: r })), { title: "Project to format" }))?.description;
}

export function registerFormatCommands(rust: RustClient | undefined): vscode.Disposable {
  const needServer = (what: string): boolean => {
    if (rust) return true;
    void showError(`${what} needs the sysml language server, which is not running.`);
    return false;
  };
  const project = registerCommand("sysml.formatProject", async () => {
    if (!rust || !needServer("Format Project")) return undefined;
    await rust.ready();
    const root = await currentRoot(rust);
    if (!root) {
      void showError("Open a folder with SysML files first.");
      return undefined;
    }
    const summary = await formatProject(root, host(rust));
    const message = summaryMessage(summary);
    void (summary.skipped.length ? showWarning(message) : showInfo(message));
    return summary;
  });
  /** `{ pick: false }` returns the list without the quick pick (scripts and tests). */
  const list = registerCommand("sysml.listUnformattedFiles", async (arg?: { pick?: boolean }) => {
    if (!rust || !needServer("List Files to Format")) return undefined;
    await rust.ready();
    const root = await currentRoot(rust);
    if (!root) {
      void showError("Open a folder with SysML files first.");
      return undefined;
    }
    const r = await listUnformatted(root, host(rust));
    if (r.files.length === 0 && r.skipped.length === 0) {
      void showInfo(`Every one of ${r.checked} SysML files is already formatted.`);
      return r;
    }
    if (arg?.pick === false) return r;
    type Item = vscode.QuickPickItem & { uri: string };
    const items: Item[] = [
      ...r.files.map((f) => ({ label: f.file, description: "would change", uri: f.uri })),
      ...r.skipped.map((f) => ({ label: f.file, description: "skipped", detail: f.error, uri: f.uri })),
    ];
    const chosen = await vscode.window.showQuickPick(items, { title: `${r.files.length} of ${r.checked} files would change` });
    if (chosen) await vscode.window.showTextDocument(vscode.Uri.parse(chosen.uri));
    return r;
  });
  return vscode.Disposable.from(project, list);
}
