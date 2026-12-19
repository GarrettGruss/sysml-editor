import * as vscode from "vscode";
import { type ModelIndex } from "../model/index.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { computeFileProblems, computeSpecProblems } from "./problems.js";
import { SpecCache } from "./spec-cache.js";

const DELAY_MS = 200;
const IDLE_MS = 2000;

/** Publishes each workspace file's problems to the Problems panel and keeps them current. */
export function registerDiagnostics(index: ModelIndex): vscode.Disposable {
  const collection = vscode.languages.createDiagnosticCollection("sysml");
  let fast: NodeJS.Timeout | undefined;
  let slow: NodeJS.Timeout | undefined;

  // Specification rules run only when edits go idle (off the hot path); between idle runs the last result is shown.
  const spec = new SpecCache();
  const publish = (uri: string, withSpec = false): boolean => {
    const target = vscode.Uri.parse(uri);
    if (!index.getDocument(uri)) {
      collection.delete(target);
      spec.delete(uri);
      return true;
    }
    const { problems, detailsPending } = computeFileProblems(index, uri, { spec: false });
    // Provisional syntax errors are not shown; the file is published again once details arrive.
    if (detailsPending) return false;
    const doc = index.getDocument(uri)!;
    if (doc.errors.length === 0) problems.push(...(withSpec ? spec.refresh(uri, doc.text, index.revision, () => computeSpecProblems(index, uri)) : spec.current(uri, doc.text)));
    collection.set(
      target,
      problems.map((p) => {
        const d = new vscode.Diagnostic(
          new vscode.Range(p.line, p.column, p.endLine, p.endColumn),
          p.message,
          p.severity === "error" ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning,
        );
        d.source = "sysml";
        if (p.rule) d.code = p.rule;
        return d;
      }),
    );
    return true;
  };
  const changed = new Set<string>();
  const flushChanged = () => {
    fast = undefined;
    for (const u of changed) if (!isLibraryUri(u) && !publish(u)) changed.add(u);
    const retry = [...changed].some((u) => index.getDocument(u)?.detailsPending);
    changed.clear();
    if (retry) fast = setTimeout(() => ((fast = undefined), flushAll()), DELAY_MS * 5);
  };
  // Other files' unresolved names can change with any edit; refresh them once edits go idle.
  const flushAll = () => {
    slow = undefined;
    for (const u of index.uris()) {
      if (isLibraryUri(u)) continue;
      publish(u, true);
    }
  };
  const sub = index.onDidChange((e) => {
    for (const u of e.uris) changed.add(u);
    fast ??= setTimeout(flushChanged, DELAY_MS);
    if (slow) clearTimeout(slow);
    slow = setTimeout(flushAll, IDLE_MS);
  });
  slow = setTimeout(flushAll, DELAY_MS);
  return {
    dispose: () => {
      sub.dispose();
      if (fast) clearTimeout(fast);
      if (slow) clearTimeout(slow);
      collection.dispose();
    },
  };
}
