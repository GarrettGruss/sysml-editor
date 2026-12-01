import * as vscode from "vscode";
import { parseDiagram } from "../diagram/format.js";
import { DEFAULT_MAX_ELEMENTS, lintDiagram } from "../diagram/lint.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import type { ModelIndex } from "../model/index.js";

const DELAY_MS = 1000;

/** Publishes the diagram linter's warnings (#175) for the saved .sysmld files to the Problems panel. */
export function registerDiagramDiagnostics(index: ModelIndex): vscode.Disposable {
  const collection = vscode.languages.createDiagnosticCollection("sysml-diagram");
  let timer: NodeJS.Timeout | undefined;
  const publish = async (uri: vscode.Uri): Promise<void> => {
    try {
      const text = new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
      const parsed = parseDiagram(text);
      if (!parsed.ok) return void collection.delete(uri);
      const maxElements = vscode.workspace.getConfiguration("sysml.diagram").get<number>("maxElements", DEFAULT_MAX_ELEMENTS);
      const sourceOf = makeSourceMapper(vscode.workspace.getWorkspaceFolder(uri)?.uri.toString());
      collection.set(uri, lintDiagram(parsed.doc, index, sourceOf, { maxElements }).map((w) => {
        const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), w.message, vscode.DiagnosticSeverity.Warning);
        d.source = "sysml";
        d.code = w.code;
        return d;
      }));
    } catch {
      collection.delete(uri);
    }
  };
  const all = async () => {
    timer = undefined;
    for (const u of await vscode.workspace.findFiles("**/*.sysmld", "**/node_modules/**")) await publish(u);
  };
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void all(), DELAY_MS);
  };
  const watcher = vscode.workspace.createFileSystemWatcher("**/*.sysmld");
  const subs = [
    watcher,
    watcher.onDidChange(schedule),
    watcher.onDidCreate(schedule),
    watcher.onDidDelete((u) => collection.delete(u)),
    index.onDidChange(schedule),
    vscode.workspace.onDidChangeConfiguration((e) => e.affectsConfiguration("sysml.diagram.maxElements") && schedule()),
  ];
  schedule();
  return {
    dispose: () => {
      if (timer) clearTimeout(timer);
      for (const s of subs) s.dispose();
      collection.dispose();
    },
  };
}
