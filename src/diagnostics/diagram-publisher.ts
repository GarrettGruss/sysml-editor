import * as vscode from "vscode";
import { crossingStore } from "../diagram/crossing-store.js";
import { parseDiagram, VERSION_2_MESSAGE } from "../shared/diagram-format.js";
import { DEFAULT_MAX_ELEMENTS, lintDiagram, type CrossingSeverity } from "../diagram/lint.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { readerFor, type ModelReader } from "../shared/model/reader.js";

import { indexUsable, planFileChange, planIndexChange, runBatched } from "./lint-plan.js";

const DELAY_MS = 1000;
const BATCH = 5;

/** Publishes the diagram linter's warnings (#175) for the saved .sysmld files to the Problems panel. */
export function registerDiagramDiagnostics(index: ModelReader, ready: () => Promise<void> = () => Promise.resolve()): vscode.Disposable {
  const collection = vscode.languages.createDiagnosticCollection("sysml-diagram");
  let timer: NodeJS.Timeout | undefined;
  let initTimer: NodeJS.Timeout | undefined;
  let disposed = false;
  const publish = async (uri: vscode.Uri): Promise<void> => {
    if (disposed) return;
    try {
      if (!(await indexUsable(ready, () => index.uris().length > 0))) return;
      if (disposed) return;
      const text = new TextDecoder().decode(await vscode.workspace.fs.readFile(uri));
      const parsed = parseDiagram(text);
      if (!parsed.ok) {
        // A version 2 file is a whole diagram the editor cannot open: say so and how to get back (#912).
        const v2 = parsed.problems.find((p) => p.message === VERSION_2_MESSAGE);
        if (!v2) return void collection.delete(uri);
        const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), v2.message, vscode.DiagnosticSeverity.Error);
        d.source = "sysml";
        d.code = "diagram-unreadable";
        return void collection.set(uri, [d]);
      }
      const maxElements = vscode.workspace.getConfiguration("sysml.diagram").get<number>("maxElements", DEFAULT_MAX_ELEMENTS);
      const sourceOf = makeSourceMapper(vscode.workspace.getWorkspaceFolder(uri)?.uri.toString(), uri.toString());
      if (disposed) return;
      const lint = vscode.workspace.getConfiguration("sysml.diagram.lint");
      const measured = crossingStore.get(uri.toString());
      const crossings = measured ? { ...measured, open: openDiagrams().includes(uri.toString()) } : undefined;
      const options = { maxElements, crossingsSeverity: lint.get<CrossingSeverity>("crossings", "warning"), crossingsMin: lint.get<number>("crossingsMin", 1), ...(crossings ? { crossings } : {}) };
      collection.set(uri, lintDiagram(parsed.doc, readerFor(index, uri.toString()), sourceOf, options).map((w) => {
        const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 1), w.message, w.severity === "info" ? vscode.DiagnosticSeverity.Information : vscode.DiagnosticSeverity.Warning);
        d.source = "sysml";
        d.code = w.code;
        return d;
      }));
    } catch {
      if (!disposed) collection.delete(uri);
    }
  };
  const isDiagramTab = (t: vscode.Tab): vscode.Uri | undefined => {
    const u = (t.input as { uri?: vscode.Uri } | undefined)?.uri;
    return u && u.path.endsWith(".sysmld") ? u : undefined;
  };
  const openDiagrams = (): string[] =>
    vscode.window.tabGroups.all.flatMap((g) => g.tabs.map(isDiagramTab).filter((u): u is vscode.Uri => !!u).map((u) => u.toString()));
  const flagged = (): string[] => {
    const out: string[] = [];
    collection.forEach((u) => void out.push(u.toString()));
    return out;
  };
  // One initial workspace pass, in small batches that yield so it never blocks opening a diagram.
  const initial = async () => {
    initTimer = undefined;
    const files = await vscode.workspace.findFiles("**/*.sysmld", "{**/node_modules/**,**/.*/**}");
    if (disposed) return;
    await runBatched(files.map((f) => f.toString()), BATCH, (u) => publish(vscode.Uri.parse(u)), () => new Promise<void>((r) => setImmediate(r)), () => disposed);
  };
  const pending = new Set<string>();
  let indexChanged = false;
  const flush = async () => {
    timer = undefined;
    const uris = new Set(pending);
    if (indexChanged) for (const u of planIndexChange(openDiagrams(), flagged())) uris.add(u);
    pending.clear();
    indexChanged = false;
    for (const u of uris) await publish(vscode.Uri.parse(u));
  };
  const arm = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flush(), DELAY_MS);
  };
  const onFile = (u: vscode.Uri) => {
    for (const f of planFileChange(u.toString())) pending.add(f);
    arm();
  };
  const onIndex = () => {
    indexChanged = true;
    arm();
  };
  const watcher = vscode.workspace.createFileSystemWatcher("**/*.sysmld");
  const subs = [
    watcher,
    watcher.onDidChange(onFile),
    watcher.onDidCreate(onFile),
    watcher.onDidDelete((u) => { collection.delete(u); crossingStore.delete(u.toString()); }),
    vscode.workspace.onDidRenameFiles((e) => { for (const f of e.files) { collection.delete(f.oldUri); crossingStore.delete(f.oldUri.toString()); } }),
    index.onDidChange(onIndex),
    { dispose: crossingStore.onDidChange((u) => onFile(vscode.Uri.parse(u))) },
    vscode.workspace.onDidChangeConfiguration((e) => (e.affectsConfiguration("sysml.diagram.maxElements") || e.affectsConfiguration("sysml.diagram.lint")) && onIndex()),
    vscode.window.tabGroups.onDidChangeTabs((e) => e.opened.forEach((t) => { const u = isDiagramTab(t); if (u) onFile(u); })),
  ];
  initTimer = setTimeout(() => void initial(), DELAY_MS);
  return {
    dispose: () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      if (initTimer) clearTimeout(initTimer);
      for (const s of subs) s.dispose();
      collection.dispose();
    },
  };
}
