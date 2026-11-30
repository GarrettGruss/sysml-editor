import * as vscode from "vscode";
import { isLibraryUri, type ModelIndex } from "../model/index.js";
import { computeFileProblems } from "./problems.js";

const DELAY_MS = 200;

/** Publishes each workspace file's problems to the Problems panel and keeps them current. */
export function registerDiagnostics(index: ModelIndex): vscode.Disposable {
  const collection = vscode.languages.createDiagnosticCollection("sysml");
  let timer: NodeJS.Timeout | undefined;

  const publish = (uri: string) => {
    const target = vscode.Uri.parse(uri);
    if (!index.getDocument(uri)) return collection.delete(target);
    const { problems } = computeFileProblems(index, uri);
    collection.set(
      target,
      problems.map((p) => {
        const d = new vscode.Diagnostic(
          new vscode.Range(p.line, p.column, p.endLine, p.endColumn),
          p.message,
          p.severity === "error" ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning,
        );
        d.source = "sysml";
        return d;
      }),
    );
  };
  const flush = () => {
    timer = undefined;
    // A change can alter other files' unresolved names, so every workspace file is refreshed.
    collection.clear();
    for (const u of index.uris()) if (!isLibraryUri(u)) publish(u);
  };
  const schedule = () => {
    timer ??= setTimeout(flush, DELAY_MS);
  };
  const sub = index.onDidChange(schedule);
  schedule();
  return {
    dispose: () => {
      sub.dispose();
      if (timer) clearTimeout(timer);
      collection.dispose();
    },
  };
}
