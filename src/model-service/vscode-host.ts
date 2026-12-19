/** The VS Code side of `ModelService`: applies plans as one workspace edit, saves, and forces diagram changes. */
import { isFileGone } from "../diagram/file-gone.js";
import * as vscode from "vscode";
import { logEvent, noopLogger, type Logger } from "../logger.js";
import { applyEdits, groupByUri, sourceMatches, type DiagramUpdate, type LoadedDiagram, type PlanSource, type TextEdit } from "../edit/index.js";
import type { DiagramEditorProvider } from "../diagram/diagram-editor.js";
import type { DiagramFiles } from "../diagram/commands.js";
import { parseDiagram } from "../shared/diagram-format.js";
import { forceOnText } from "../diagram/session.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { writeDiagramFile } from "../diagram/write-uri.js";
import { uriKey } from "../uri-key.js";
import type { WorkspaceModel } from "../workspace/workspace-model.js";
import type { ModelReader } from "../shared/model/reader.js";
import type { DiagramChange } from "./diagram-changes.js";
import { libraryFolderUris } from "../tree/filters.js";
import { makeExcludeFilter } from "../util/exclude.js";
import type { ApplyOutcome, ForceOutcome, ModelHost, ModelService, OpFailure, OpOk } from "./service.js";
import { reportMessage } from "../ui-messages.js";
import { isInside } from "../client/reverse-requests.js";
import type { ServerPlanner } from "../client/plan-requests.js";

const decoder = new TextDecoder();
const encoder = new TextEncoder();
const nameOf = (uri: string) => decodeURIComponent(uri.split(/[?#]/, 1)[0]!.split("/").pop() ?? uri);

export class VsCodeModelHost implements ModelHost {
  readonly index;
  private readonly serverReader: boolean;
  /** Set by the extension once the service exists (undo entries call back into it). */
  service?: ModelService;
  /** With `sysml.core` rust: the server's edit planner (`model/plan`); the plans it returns are applied by `applyAndSave`. */
  planner?: ServerPlanner;
  /** Folders of the dependencies of the open `sysml.toml` projects: read-only like library folders (D161). */
  dependencyFolders?: () => string[];
  /** With `sysml.core` rust: the server's text of a document (the client's mirror of its model). */
  serverText?: (uri: string) => string | undefined;
  planText(uri: string): string | undefined {
    return this.planner ? this.serverText?.(uri) : undefined;
  }
  async catchUp(uris: readonly string[]): Promise<void> {
    if (!this.planner || !this.serverText) return;
    const end = Date.now() + 5000;
    for (const u of new Set(uris)) {
      if (!u.endsWith(".sysml") && !u.endsWith(".kerml")) continue;
      while (Date.now() < end) {
        const want = await this.currentText(u);
        if (want === undefined || this.serverText(u) === undefined || this.serverText(u) === want) break;
        await new Promise((r) => setTimeout(r, 25));
      }
    }
    await this.reader.settled();
  }
  /** Plans made by the TypeScript planner while the Rust core is on (there must be none). */
  localPlans: string[] = [];
  serverPlanCount(): number | undefined {
    return this.planner?.count;
  }
  noteLocalPlan(description: string): void {
    this.localPlans.push(description);
    this.log(`rust core: an edit was planned by the TypeScript planner: ${description}`);
  }

  constructor(
    private readonly model: WorkspaceModel,
    private readonly diagrams: DiagramEditorProvider,
    private readonly files: DiagramFiles,
    private readonly log: (m: string) => void = () => {},
    private readonly logger: Logger = noopLogger,
    /** What the host reads (the server's model with `sysml.core` rust); writes go to the TypeScript index. */
    readonly reader: ModelReader = model.index,
  ) {
    this.index = model.index;
    this.serverReader = reader !== model.index;
  }

  async sync(): Promise<void> {
    // With a server reader (sysml.core rust) the model follows the editors through document sync: wait for it, and leave the TypeScript index (which this would build) alone.
    if (this.serverReader) {
      await this.reader.settled();
      return;
    }
    for (const d of vscode.workspace.textDocuments) {
      if (d.isClosed || d.uri.scheme !== "file" || !d.uri.path.toLowerCase().endsWith(".sysml")) continue;
      const key = uriKey(d.uri);
      if (this.index.getDocument(key)) this.index.setDocument(key, d.getText());
    }
    await this.index.settled();
  }

  /** With a server reader: the next `sync()` waits until the server's model has (or has dropped) this file. */
  private expectFile(uri: string, present: boolean): void {
    (this.reader as { expectFiles?(created: string[], removed: string[]): void }).expectFiles?.(present ? [uri] : [], present ? [] : [uri]);
  }

  openDiagramText(uri: string): string | undefined {
    return this.diagrams.openContents().find((d) => d.uri === uri)?.text;
  }

  async currentText(uri: string): Promise<string | undefined> {
    const u = vscode.Uri.parse(uri);
    const open = vscode.workspace.textDocuments.find((d) => uriKey(d.uri) === uri && !d.isClosed);
    if (open) return open.getText();
    try {
      return decoder.decode(await vscode.workspace.fs.readFile(u));
    } catch {
      return undefined;
    }
  }

  async applyAndSave(edits: readonly TextEdit[], sources: readonly PlanSource[]): Promise<ApplyOutcome> {
    const source = new Map(sources.map((s) => [s.uri, s] as const));
    const docs = new Map<string, vscode.TextDocument>();
    for (const uri of new Set(edits.map((e) => e.uri))) {
      let doc: vscode.TextDocument;
      try {
        doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(uri));
      } catch (e) {
        return { ok: false, reason: `${nameOf(uri)} could not be opened: ${e instanceof Error ? e.message : String(e)}` };
      }
      // The plan was computed from the text its source describes; if the document is different now, the offsets are not valid.
      const src = source.get(uri);
      if (!src || !sourceMatches(src, doc.getText())) return { ok: false, stale: true };
      docs.set(uri, doc);
    }
    const we = new vscode.WorkspaceEdit();
    for (const [uri, es] of groupByUri([...edits])) {
      const doc = docs.get(uri)!;
      for (const e of es) we.replace(doc.uri, new vscode.Range(doc.positionAt(e.range.start), doc.positionAt(e.range.end)), e.newText);
    }
    logEvent(this.logger, "trace", "model.apply", { changes: edits.length, files: [...docs.keys()].map((u) => nameOf(u)) });
    let applied: boolean;
    try {
      applied = await vscode.workspace.applyEdit(we);
    } catch (e) {
      return { ok: false, reason: `VS Code could not apply the edit: ${e instanceof Error ? e.message : String(e)}` };
    }
    if (!applied) {
      // A document changed under us between the check and the application: let the caller re-plan once.
      const changed = [...docs].some(([uri, d]) => !sourceMatches(source.get(uri)!, d.getText()));
      return changed ? { ok: false, stale: true } : { ok: false, reason: "VS Code refused the edit (the file may be read-only)." };
    }
    // The edit is applied from here on. A document that cannot be saved keeps it as an unsaved change; the caller reports which.
    const unsaved: string[] = [];
    for (const [uri, doc] of docs) {
      let saved = false;
      try {
        saved = doc.isDirty ? await doc.save() : true;
      } catch (e) {
        this.log(`saving ${uri} failed: ${String(e)}`);
      }
      if (!saved) unsaved.push(uri);
    }
    return unsaved.length ? { ok: true, unsaved } : { ok: true };
  }

  /** Plans on the server, naming the version of every open document so a plan made against older text is rejected. */
  get serverPlan(): ModelHost["serverPlan"] {
    const planner = this.planner;
    return planner ? (intent, diagrams) => planner.plan(intent, diagrams) : undefined;
  }

  get serverPreview(): ModelHost["serverPreview"] {
    const planner = this.planner;
    return planner ? (params) => planner.preview(params) : undefined;
  }

  libraryFolders(): string[] {
    const roots = (vscode.workspace.workspaceFolders ?? []).map((f) => ({ name: f.name, uri: uriKey(f.uri) }));
    const configured = libraryFolderUris(vscode.workspace.getConfiguration("sysml").get<string[]>("libraries.folders", []), roots);
    // Dependencies of `sysml.toml` projects are library content too (D161).
    const deps = (this.dependencyFolders?.() ?? []).map((p) => uriKey(vscode.Uri.file(p)));
    return [...configured, ...deps];
  }

  /** Only on the write path (it touches the disk): symlinks and `..` resolved, a link inside a folder must not lead out of it. */
  writeBlocker(uri: string): string | undefined {
    const u = vscode.Uri.parse(uri);
    if (u.scheme === "file" && !isInside(u.fsPath, (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath)))
      return `${nameOf(uri)} lies outside every workspace folder, so it is not edited.`;
    return undefined;
  }

  editBlocker(uri: string): string | undefined {
    const u = vscode.Uri.parse(uri);
    const folder = vscode.workspace.getWorkspaceFolder(u);
    if (!folder) return `${nameOf(uri)} lies outside every workspace folder, so it is not edited.`;
    const patterns = vscode.workspace.getConfiguration("sysml").get<string[]>("exclude", ["**/node_modules/**"]);
    const rel = vscode.workspace.asRelativePath(u, false).replace(/\\/g, "/");
    if (makeExcludeFilter(patterns)(rel)) return `${nameOf(uri)} is excluded by sysml.exclude, so it is not edited.`;
    return undefined;
  }

  warn(message: string, action?: { label: string; command: string }): void {
    void (async () => {
      reportMessage("warning", message);
      const pick = await vscode.window.showWarningMessage(message, ...(action ? [action.label] : []));
      if (action && pick === action.label) await vscode.commands.executeCommand(action.command);
    })();
  }

  async closedDiagrams(): Promise<LoadedDiagram[]> {
    await this.files.ready;
    const out: LoadedDiagram[] = [];
    for (const uri of this.files.index.allUris()) {
      if (this.diagrams.openDocument(vscode.Uri.parse(uri))) continue;
      try {
        const text = decoder.decode(await vscode.workspace.fs.readFile(vscode.Uri.parse(uri)));
        const r = parseDiagram(text);
        out.push(r.ok ? { uri, doc: r.doc, text } : { uri, text });
      } catch {
        /* gone */
      }
    }
    return out;
  }

  async openDiagrams(): Promise<LoadedDiagram[]> {
    return this.diagrams.openUris().map((uri) => ({ uri, doc: this.diagrams.openDocument(vscode.Uri.parse(uri))?.state.doc }));
  }

  async followOpenDiagram(uri: string, text: string): Promise<false | { change?: DiagramChange }> {
    return this.diagrams.followPlannedUpdate(vscode.Uri.parse(uri), text);
  }

  async followOpenDiagramItems(uri: string, items: { nodes: readonly string[]; edges: readonly string[] }): Promise<false | { change?: DiagramChange }> {
    return this.diagrams.followPlannedItems(vscode.Uri.parse(uri), items);
  }

  async writeDiagramFiles(updates: readonly DiagramUpdate[]): Promise<void> {
    for (const u of updates) {
      await writeDiagramFile(vscode.Uri.parse(u.uri), encoder.encode(u.text));
      this.files.index.set(u.uri, u.text);
    }
  }

  async createFiles(files: readonly { uri: string; text: string; createOnly?: boolean }[]): Promise<void> {
    for (const f of files) {
      if (f.createOnly === false) continue;
      const u = vscode.Uri.parse(f.uri);
      let exists = true;
      try {
        await vscode.workspace.fs.stat(u);
      } catch {
        exists = false;
      }
      if (exists) throw new Error(`${nameOf(f.uri)} already exists`);
    }
    for (const f of files) {
      await vscode.workspace.fs.writeFile(vscode.Uri.parse(f.uri), encoder.encode(f.text));
      this.expectFile(f.uri, true);
      // With a server reader the Rust server learns of the file from the file watcher; the TypeScript index is not built.
      if (!this.serverReader) this.index.setDocument(f.uri, f.text);
    }
  }

  async removeFiles(uris: readonly string[]): Promise<void> {
    for (const uri of uris) {
      try {
        await vscode.workspace.fs.delete(vscode.Uri.parse(uri));
      } catch (e) {
        this.log(`removing ${uri} failed: ${String(e)}`);
      }
      this.expectFile(uri, false);
      if (!this.serverReader) this.index.removeDocument(uri);
    }
  }

  async forceDiagramChange(change: DiagramChange, mode: "apply" | "revert"): Promise<ForceOutcome> {
    await this.files.ready;
    const uris = change.target === "all" ? new Set([...this.files.index.allUris(), ...this.diagrams.openUris()]) : new Set([change.target.uri]);
    const written: string[] = [];
    const failed: string[] = [];
    const skipped: string[] = [];
    for (const key of uris) {
      const uri = vscode.Uri.parse(key);
      try {
        const open = this.diagrams.openDocument(uri);
        if (open) {
          if (!open.state.doc) skipped.push(key);
          else if (await this.diagrams.forceOpen(open, change, mode)) written.push(key);
          continue;
        }
        const text = decoder.decode(await vscode.workspace.fs.readFile(uri));
        if (!parseDiagram(text).ok) {
          skipped.push(key);
          continue;
        }
        const ctx = { uri: key, sourceOf: makeSourceMapper(vscode.workspace.getWorkspaceFolder(uri)?.uri.toString()) };
        const next = forceOnText(text, (d) => (mode === "apply" ? change.apply(d, ctx) : change.revert(d, ctx)));
        if (next !== undefined) {
          await writeDiagramFile(uri, encoder.encode(next));
          this.files.index.set(key, next);
          written.push(key);
        }
      } catch (e) {
        if (isFileGone(e)) {
          // The file was removed since the index saw it: a removal, not a failure.
          this.files.index.delete(key);
          continue;
        }
        failed.push(key);
        this.log(`forcing a diagram change on ${key} failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return { written, failed, skipped };
  }

  recordUndoEntry(origin: string, description: string, result: Promise<OpOk>): void {
    const svc = this.service;
    if (!svc) return;
    this.diagrams.recordModelEdit(
      vscode.Uri.parse(origin),
      description,
      async () => {
        await svc.undo(await result);
      },
      async () => {
        await svc.redo(await result);
      },
    );
  }
}

/** Shows a refusal with the actions it offers: "Go to error" for syntax errors, "Go to Definition" for inherited features. */
export async function showFailure(f: OpFailure, logger?: Logger): Promise<void> {
  const actions: string[] = [];
  if (f.goToError) actions.push("Go to error");
  if (f.goToDefinition) actions.push("Go to Definition");
  reportMessage("warning", f.reason);
  // A message with no action is not waited for: an unanswered toast must not hold the edit (or the diagram intent) that failed.
  if (!actions.length) { void vscode.window.showWarningMessage(f.reason); return; }
  const pick = await vscode.window.showWarningMessage(f.reason, ...actions);
  const spot = pick === "Go to error" ? f.goToError : pick === "Go to Definition" ? f.goToDefinition : undefined;
  if (!spot) return;
  logger?.debug(`open ${spot.uri.split("/").pop()} (${pick} from failure notification)`);
  const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(spot.uri));
  const p = new vscode.Position(spot.line, spot.column);
  await vscode.window.showTextDocument(doc, { selection: new vscode.Range(p, p) });
}
