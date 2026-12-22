/**
 * The VS Code side of the UI-control tools (D55, D57, D58, D60): the gate, the audit channel, command running, and the
 * recording of the questions the editor asks while an agent drives it. The logic that needs no `vscode` is in
 * `agent-tools/ui-support.ts`.
 */
import * as vscode from "vscode";
import { existsSync } from "node:fs";
import { isLibraryUri } from "./shared/model/library-uri.js";
import { projectNameOf, projectOf, type ModelReader } from "./shared/model/reader.js";
import {
  type AnswerOutcome, type CommandOutcome, type DiagramGesture, type DiagramObservation, type RequirementsAction, type RequirementsObservation, type RequirementsScopeArg,
  type HighlightOutcome, type HighlightTarget, type ScreenshotTarget, type UserEvent, type TreeNodeInfo, type TreeOutcome, type UiAnswer, type UiDriver, type UiGate, type UiPrompt, type UiState,
} from "./agent-tools/ui-driver.js";
import { breadcrumbOf, MessageLog, PromptBroker, UserEventQueue, ActionGrace, isDiagramPath, resolveInWorkspace, saveAnswerAllowed, modalRefusal, nativeDialogNote, runUntilPromptOrDone, type PromptResult } from "./agent-tools/ui-support.js";
import type { DiagramEditorProvider, DiagramUi } from "./diagram/diagram-editor.js";
import { VIEW_TYPE as DIAGRAM_VIEW_TYPE } from "./diagram/diagram-editor.js";
import type { RequirementsEditor } from "./requirements/editor.js";
import type { RequirementsScope } from "./requirements/protocol.js";
import type { ModelTreeProvider } from "./tree/tree-provider.js";
import type { ModelNode } from "./tree/tree-model.js";
import type { NewEntryTestApi } from "./tree/new-entry-flow.js";
import { setCommandSink } from "./command-events.js";
import { setMessageSink } from "./ui-messages.js";

export const UI_CONTROL_SETTING = "sysml.agent.uiControl";
export const TUTOR_SETTING = "sysml.agent.tutor";
export const AGENT_UI_CHANNEL = "SysML Agent UI";
/** Id of the New File / New Folder input box in the prompt list (it is not recorded by the broker). */
export const NEW_ENTRY_PROMPT_ID = 999_999;


/** The file of the active tab, which is what `workbench.action.files.save` writes. */
function activeFile(): vscode.Uri | undefined {
  const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input as { uri?: unknown } | undefined;
  return input?.uri instanceof vscode.Uri ? input.uri : undefined;
}

/** The names of the open SysML documents with unsaved changes (of one file with `only`). */
function dirtyFiles(only?: vscode.Uri): string[] {
  return vscode.workspace.textDocuments.filter((d) => (!only || d.uri.toString() === only.toString()) && d.isDirty && !d.isUntitled && /\.(sysml|kerml|sysmld)$/i.test(d.uri.fsPath)).map((d) => vscode.workspace.asRelativePath(d.uri, false));
}

/** A command still running after this long is reported as not completed. */
const COMMAND_WAIT_MS = 15_000;

export interface UiDriverDeps {
  /** The server's model, to tell which projects declare a name. */
  reader?: { index: ModelReader };
  diagrams: DiagramEditorProvider;
  requirements: RequirementsEditor;
  newEntry(): NewEntryTestApi | undefined;
  tree: { provider: ModelTreeProvider; view: vscode.TreeView<ModelNode> };
  /** A tree selection the agent made as a user would (select, command on a node): it counts as the last surface used. */
  noteTreeSelection?(nodes: readonly ModelNode[]): void;
  log(message: string): void;
  /** Command ids from this extension's `contributes.commands`. */
  ownCommands: string[];
}

/** Turn `file:` URI strings back into editor URIs, recursively (they were validated against the workspace). */
function toEditorArgs(v: unknown): unknown {
  if (typeof v === "string") return /^file:/i.test(v) ? vscode.Uri.parse(v) : v;
  if (Array.isArray(v)) return v.map(toEditorArgs);
  if (typeof v === "object" && v !== null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toEditorArgs(x)]));
  return v;
}

export class VsCodeUiDriver implements UiDriver, vscode.Disposable {
  private readonly channel = vscode.window.createOutputChannel(AGENT_UI_CHANNEL);
  private readonly recent: string[] = [];
  private auditTotal = 0;
  private readonly messages = new MessageLog();
  private readonly broker: PromptBroker;
  private readonly subs: vscode.Disposable[] = [];
  private lastCall = 0;
  private readonly userEvents = new UserEventQueue();
  /** Agent commands and gestures running now; only their questions are routed to the agent. */
  private readonly action = new ActionGrace();
  private get inFlight(): number { return this.action.busy ? 1 : 0; }

  constructor(private readonly deps: UiDriverDeps, timeoutMs?: number) {
    this.broker = new PromptBroker(timeoutMs, (p) => this.channel.appendLine(`prompt ${p.id} (${p.kind}) timed out and was cancelled`));
    setMessageSink((level, text) => this.messages.add(level, text));
    deps.diagrams.uiLayer = (base) => this.layer(base);
    // What the user does, for sysml_ui_wait_for_user (D67): kinds and ids only; agent actions are skipped.
    const user = (e: UserEvent) => {
      const g = this.gate();
      if (!this.action.suppressing() && g.trusted && (g.enabled || g.tutor)) this.userEvents.push(e);
    };
    setCommandSink((id) => { if (id.startsWith("sysml.")) user({ kind: "command", id }); });
    deps.diagrams.onUserEvent = (kind, id) => user({ kind, ...(id !== undefined ? { id } : {}) });
    deps.requirements.onUserEvent = (kind, id) => user({ kind, ...(id !== undefined ? { id } : {}) });
    this.subs.push(
      this.channel,
      deps.tree.provider.onDidChangeTreeData(() => { this.treeChangedAt = Date.now(); }),
      deps.tree.view.onDidChangeSelection((e) => user({ kind: "selection", ...(e.selection[0] ? { id: e.selection[0].id } : {}) })),
      vscode.window.tabGroups.onDidChangeTabs((e) => { if (e.opened.length || e.changed.some((t) => t.isActive)) user({ kind: "editor" }); }),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration(UI_CONTROL_SETTING) && !this.gate().enabled) this.broker.cancelAll();
      }),
    );
  }

  gate(): UiGate {
    // User settings only: a workspace value cannot turn this on (the setting is application-scoped as well).
    const cfg = vscode.workspace.getConfiguration();
    const enabled = cfg.inspect<boolean>(UI_CONTROL_SETTING)?.globalValue === true;
    const tutor = cfg.inspect<boolean>(TUTOR_SETTING)?.globalValue === true;
    return { enabled, tutor, trusted: vscode.workspace.isTrusted };
  }

  ownCommands(): string[] {
    return this.deps.ownCommands;
  }

  /** Run `f` as an agent action: prompts it causes go to the agent, and only while it runs. */
  private async agentAction<T>(f: () => Promise<T>): Promise<T> {
    this.action.enter();
    try {
      return await f();
    } finally {
      this.action.leave();
    }
  }

  fileExists(absolutePath: string): boolean {
    // A new diagram that is not saved yet is only in its editor.
    return existsSync(absolutePath) || this.deps.diagrams.openDocument(vscode.Uri.file(absolutePath)) !== undefined;
  }

  packageProjects(qualifiedName: string): { name?: string; root: string }[] {
    const index = this.deps.reader?.index;
    if (!index) return [];
    const found = new Map<string, { name?: string; root: string }>();
    for (const e of index.findByQualifiedName(qualifiedName)) {
      const root = projectOf(index, e);
      if (e.kind !== "package" || root === undefined || isLibraryUri(e.uri) || found.has(root)) continue;
      const name = projectNameOf(index, root);
      found.set(root, { ...(name !== undefined ? { name } : {}), root });
    }
    return [...found.values()];
  }

  workspaceRoots(): string[] {
    return (vscode.workspace.workspaceFolders ?? []).filter((f) => f.uri.scheme === "file").map((f) => f.uri.fsPath);
  }

  audit(line: string): void {
    this.lastCall = Date.now();
    const stamped = `${new Date().toISOString()} ${line}`;
    this.channel.appendLine(stamped);
    this.recent.push(stamped);
    this.auditTotal++;
    if (this.recent.length > 200) this.recent.shift();
  }

  /** TEST ONLY: the last audit lines written to the channel, which a test cannot read back. */
  auditLines(): string[] {
    return [...this.recent];
  }

  /** TEST ONLY: how many audit lines were ever written (the buffer above is capped, so its length is not a stable mark). */
  auditCount(): number {
    return this.auditTotal;
  }

  /** TEST ONLY: the audit lines written after `mark` (a value of auditCount()), as far as the buffer still holds them. */
  auditSince(mark: number): string[] {
    return this.recent.slice(Math.max(0, this.recent.length - (this.auditTotal - mark)));
  }

  /** Called by the other UI tools (gestures, menus) so questions they cause are routed to the agent. */
  touch(): void {
    this.lastCall = Date.now();
  }

  private routing(): boolean {
    const g = this.gate();
    return g.enabled && g.trusted && (this.inFlight > 0 || this.broker.list().length > 0);
  }

  // ---- the questions the diagram and requirements editors ask --------------------------------------

  private layer(base: DiagramUi): DiagramUi {
    const ask = (spec: Parameters<PromptBroker["ask"]>[0]): Promise<PromptResult> => this.broker.ask(spec);
    const labelOf = (i: vscode.QuickPickItem) => i.label;
    return {
      ...base,
      pick: async (items, options) => {
        if (!this.routing()) return base.pick(items, options);
        const r = await ask({ kind: "pick", ...(options.title ? { title: options.title } : {}), ...(options.placeHolder ? { message: options.placeHolder } : {}), items: items.map(labelOf) });
        return r.cancelled ? undefined : items.find((i) => i.label === r.picked);
      },
      pickMany: async (items, options) => {
        if (!this.routing()) return base.pickMany(items, options);
        const r = await ask({ kind: "multiPick", ...(options.title ? { title: options.title } : {}), items: items.map(labelOf), picked: items.filter((i) => i.picked).map(labelOf) });
        return r.cancelled || !r.pickedMany ? undefined : items.filter((i) => r.pickedMany!.includes(i.label));
      },
      input: async (options) => {
        if (!this.routing()) return base.input(options);
        const check = options.validateInput;
        const validate = check
          ? (v: string): string | undefined => {
              const m = check(v);
              if (m && typeof m === "object" && "message" in m) return m.severity === vscode.InputBoxValidationSeverity.Error ? m.message : undefined;
              return typeof m === "string" && m ? m : undefined; // an asynchronous validator is not consulted
            }
          : undefined;
        const r = await ask({ kind: "input", ...(options.title ? { title: options.title } : {}), ...(options.prompt ? { message: options.prompt } : {}), ...(options.value !== undefined ? { value: options.value } : {}), ...(validate ? { validate } : {}) });
        return r.cancelled ? undefined : r.text;
      },
      confirm: async (message, detail, action) => {
        if (!this.routing()) return base.confirm(message, detail, action);
        const r = await ask({ kind: "confirm", title: action, message: detail ? `${message}\n${detail}` : message });
        return !r.cancelled && r.confirmed === true;
      },
      choose: async (message, actions, detail) => {
        if (!this.routing()) return base.choose(message, actions, detail);
        const r = await ask({ kind: "choice", message: detail ? `${message}\n${detail}` : message, items: [...actions] });
        return r.cancelled ? undefined : r.picked;
      },
      fail: async (f) => {
        if (!this.routing()) return base.fail(f);
        this.messages.add("warning", f.reason);
      },
      saveAs: async (suggested) => {
        if (!this.routing()) return base.saveAs(suggested);
        const r = await ask({ kind: "save", title: "Save Diagram", value: suggested.fsPath });
        return r.cancelled || !r.path ? undefined : vscode.Uri.file(r.path);
      },
      saveFile: async (suggested, title, filters) => {
        if (!this.routing()) return base.saveFile(suggested, title, filters);
        const r = await ask({ kind: "save", title, value: suggested?.fsPath ?? "" });
        return r.cancelled || !r.path ? undefined : vscode.Uri.file(r.path);
      },
      saveImage: async (suggested) => {
        if (!this.routing()) return base.saveImage(suggested);
        const r = await ask({ kind: "save", title: "Save Diagram as Image", value: suggested.fsPath });
        return r.cancelled || !r.path ? undefined : vscode.Uri.file(r.path);
      },
    };
  }

  // ---- commands and prompts -------------------------------------------------------------------------

  prompts(): UiPrompt[] {
    const list = this.broker.list();
    const ne = this.deps.newEntry()?.active();
    if (ne) {
      list.push({
        id: NEW_ENTRY_PROMPT_ID,
        kind: "input",
        title: ne.kind === "file" ? "New SysML File" : "New Folder",
        value: ne.value,
        ...(ne.validation ? { validation: ne.validation.message } : {}),
      });
    }
    return list;
  }

  runCommand(id: string, args: unknown[]): Promise<CommandOutcome> {
    return this.execute(id, args.map(toEditorArgs));
  }

  /** Run a command with arguments that are already editor values. */
  private execute(id: string, args: unknown[]): Promise<CommandOutcome> {
    return this.agentAction(() => this.executeInner(id, args));
  }

  private async executeInner(id: string, args: unknown[]): Promise<CommandOutcome> {
    this.touch();
    // A command that would open a VS Code modal ("save changes?") is refused: no tool can answer that dialog.
    const act = activeFile();
    const refusal = modalRefusal(id, dirtyFiles(), act ? dirtyFiles(act)[0] : undefined);
    if (refusal) return { ok: false, reason: refusal, prompts: this.prompts() };
    let run: Promise<unknown>;
    const saved = id === "workbench.action.files.save" ? activeFile() : undefined;
    try {
      run = Promise.resolve(vscode.commands.executeCommand(id, ...args));
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : String(e), prompts: this.prompts() };
    }
    // Questions the command asks after it returned (a second prompt) still belong to the agent until it settles.
    this.action.enter();
    const leave = () => this.action.leave();
    run.then(leave, leave);
    // A command left waiting on a prompt may fail later; that is logged, not lost.
    run.catch((e: unknown) => this.channel.appendLine(`command ${id} failed after it returned: ${e instanceof Error ? e.message : String(e)}`));
    try {
      const r = await runUntilPromptOrDone(run, this.broker, COMMAND_WAIT_MS);
      if (!r.settled) {
        const prompts = this.prompts();
        // The modal itself cannot be read, but a save or close that hangs with unsaved files open names the likely one.
        return { ok: true, completed: false, prompts, ...(prompts.length === 0 ? { note: nativeDialogNote(id, dirtyFiles()) } : {}) };
      }
      if (saved || id === "workbench.action.files.saveAll") {
        // `save` reports success even when VS Code refused to write (the file is newer on disk): say which files stayed dirty.
        // `save` writes only the active file; others with unsaved changes are not its failure.
        const dirty = dirtyFiles(saved);
        if (dirty.length) return { ok: true, completed: false, prompts: this.prompts(), note: `Not saved: ${dirty.join(", ")} still ${dirty.length === 1 ? "has" : "have"} unsaved changes (VS Code refuses to save over a file that is newer on disk, or the file is read-only). Revert the file or resolve the conflict, then save again.` };
      }
      const result = r.value === undefined || r.value === null ? undefined : toJsonResult(r.value);
      return { ok: true, completed: true, ...(result !== undefined ? { result } : {}), prompts: this.prompts() };
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : String(e), prompts: this.prompts() };
    }
  }

  async answer(promptId: number | undefined, a: UiAnswer): Promise<AnswerOutcome> {
    this.touch();
    const entry = this.deps.newEntry();
    const useEntry = promptId === NEW_ENTRY_PROMPT_ID || (promptId === undefined && this.broker.list().length === 0 && entry?.active() !== undefined);
    if (!useEntry) return this.broker.answer(promptId, a, (p, suggested) => {
      const abs = resolveInWorkspace(p, this.workspaceRoots());
      return abs !== undefined && saveAnswerAllowed(abs, suggested) ? abs : undefined;
    });
    const refuse = (reason: string, validation?: string): AnswerOutcome => ({ ok: false, reason, ...(validation !== undefined ? { validation } : {}), remaining: this.prompts() });
    if (!entry?.active()) return refuse("No prompt is open.");
    if (a.kind === "cancel") {
      await entry.cancel();
      return { ok: true, remaining: this.prompts() };
    }
    if (a.kind !== "text") return refuse('The New File / New Folder input box takes a "text" answer.');
    entry.type(a.text);
    const v = entry.active()?.validation;
    if (v?.severity === "error") return refuse("The value was rejected; the input box stays open.", v.message);
    await entry.accept();
    const still = entry.active();
    if (still?.validation?.severity === "error") return refuse("The value was rejected; the input box stays open.", still.validation.message);
    return { ok: true, remaining: this.prompts() };
  }

  // ---- observation ----------------------------------------------------------------------------------

  async state(): Promise<UiState> {
    const rel = (uri: vscode.Uri) => vscode.workspace.asRelativePath(uri, false);
    const tab = vscode.window.tabGroups.activeTabGroup.activeTab;
    let activeEditor: UiState["activeEditor"];
    if (tab) {
      const input = tab.input;
      if (input instanceof vscode.TabInputCustom) activeEditor = { kind: input.viewType === DIAGRAM_VIEW_TYPE ? "diagram" : input.viewType, path: rel(input.uri), dirty: tab.isDirty };
      else if (input instanceof vscode.TabInputText) activeEditor = { kind: "text", path: rel(input.uri), dirty: tab.isDirty };
      else if (input instanceof vscode.TabInputWebview) activeEditor = { kind: tab.label.startsWith("Requirements:") ? "requirements" : "webview", path: tab.label, dirty: tab.isDirty };
      else activeEditor = { kind: "other", path: tab.label, dirty: tab.isDirty };
    }
    const es = this.deps.diagrams.editorState();
    const selection = es.active ? [{ path: rel(vscode.Uri.parse(es.active.uri)), ids: es.active.selection }] : [];
    const undo = this.deps.diagrams.undoLabels().map((u) => ({ path: rel(vscode.Uri.parse(u.uri)), ...(u.undo ? { undo: u.undo } : {}), ...(u.redo ? { redo: u.redo } : {}) }));
    let clipboard: UiState["clipboard"] = this.deps.diagrams.lastCopy ?? "none";
    if (clipboard === "none") {
      try {
        // The system clipboard can be unavailable (no display) and then never answers: do not wait for it.
        const text = await Promise.race([vscode.env.clipboard.readText(), new Promise<string>((r) => setTimeout(() => r(""), 750))]);
        if (text !== "") clipboard = "text";
      } catch {
        // No clipboard access: report none.
      }
    }
    return {
      ...(activeEditor ? { activeEditor } : {}),
      selection,
      menus: [],
      undo,
      messages: this.messages.drain(),
      prompts: this.prompts(),
      navigation: this.deps.requirements.testApi.navigation(),
      diagrams: this.deps.diagrams.insideStates().map((d) => breadcrumbOf(rel(vscode.Uri.parse(d.uri)), d.state)),
      clipboard,
      announcements: [
        ...this.deps.diagrams.announcements().map((a) => ({ editor: "diagram" as const, name: rel(vscode.Uri.parse(a.uri)), text: a.text })),
        ...this.deps.requirements.announcements().map((a) => ({ editor: "requirements" as const, ...a })),
      ],
    };
  }

  // ---- webviews and the tree -------------------------------------------------------------------------

  diagramGesture(path: string, gesture: DiagramGesture): Promise<DiagramObservation> {
    return this.agentAction(() => this.diagramGestureInner(path, gesture));
  }

  private async diagramGestureInner(path: string, gesture: DiagramGesture): Promise<DiagramObservation> {
    this.touch();
    const uri = vscode.Uri.file(path);
    const api = this.deps.diagrams.testApi;
    await api.open(uri);
    const steps = api.drillCount();
    const outcome = await api.gesture(uri, gesture);
    // Open Inside, Go Up, a path level (also by Enter, a menu item or a toolbar button) open a diagram, maybe a new tab: observe the one that is
    // active now (D189). The page asks the host for the step before it answers the gesture, so any other gesture does not wait.
    let seen = uri;
    if (api.drillCount() !== steps) seen = await this.afterDrill(uri);
    // A gesture that edits redraws a moment later: read until the boxes stop changing.
    let m = await api.metrics(seen);
    for (let i = 0; i < 6; i++) {
      await new Promise((r) => setTimeout(r, 100));
      const next = await api.metrics(seen);
      const same = JSON.stringify(next.nodes) === JSON.stringify(m.nodes) && next.selected.join() === m.selected.join();
      m = next;
      if (same) break;
    }
    const inside = api.inside(seen);
    const drill = inside ? breadcrumbOf("", inside) : undefined;
    return {
      path: vscode.workspace.asRelativePath(uri, false),
      opened: vscode.workspace.asRelativePath(seen, false),
      unsaved: inside?.unsaved ?? api.state(seen).pending,
      ...(drill ? { breadcrumb: drill.breadcrumb, markers: inside!.markers } : {}),
      prompts: this.prompts(),
      selected: m.selected,
      menu: m.menu,
      nodes: m.nodes.slice(0, 300).map((n) => ({ id: n.id, x: Math.round(n.x), y: Math.round(n.y), w: Math.round(n.w), h: Math.round(n.h) })),
      ...(outcome && outcome.move ? { drag: outcome.move } : {}),
      edgeCount: m.edges.length,
      ...(m.legend ? { legend: m.legend } : {}),
      descriptions: m.descriptions,
      palette: m.palette,
      paletteSearch: m.paletteSearch,
      snap: m.snap,
      helperLines: m.helperLines,
      guides: m.guides,
      ...(m.dropFeedback ? { dropFeedback: m.dropFeedback } : {}),
      inlineEditor: m.inlineEditor,
      ...(m.inline ? { inline: m.inline } : {}),
      quickBar: m.quickBar,
      ...(m.tool ? { tool: m.tool } : {}),
      zoom: m.zoom,
      clipboard: this.deps.diagrams.lastCopy ?? "none",
    };
  }

  /** Waits until the drill-down step the gesture started is done (or waits for an answer: a chooser is open), then returns the active diagram. */
  private async afterDrill(asked: vscode.Uri): Promise<vscode.Uri> {
    const api = this.deps.diagrams.testApi;
    const end = Date.now() + 30_000;
    while (api.drilling() && this.prompts().length === 0 && Date.now() < end) await new Promise((r) => setTimeout(r, 50));
    const active = api.activeUri();
    const now = active ? vscode.Uri.parse(active) : asked;
    // The page reports the path a moment after it drew: give it the time that takes.
    for (let i = 0; i < 40 && this.prompts().length === 0 && api.inside(now) === undefined; i++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 150));
    return now;
  }

  private scopeOf(s: RequirementsScopeArg): RequirementsScope {
    return s.kind === "package" ? { kind: "package", qualifiedName: s.qualifiedName, ...(s.project !== undefined ? { project: s.project } : {}) } : { kind: "file", uri: vscode.Uri.file(s.path).toString() };
  }

  requirements(scopeArg: RequirementsScopeArg, action: RequirementsAction): Promise<RequirementsObservation> {
    return this.agentAction(() => this.requirementsInner(scopeArg, action));
  }

  private async requirementsInner(scopeArg: RequirementsScopeArg, action: RequirementsAction): Promise<RequirementsObservation> {
    this.touch();
    const scope = this.scopeOf(scopeArg);
    const api = this.deps.requirements.testApi;
    switch (action.kind) {
      case "open": await api.open(scope, action.view); break;
      case "view": await api.open(scope, action.view); await api.setView(scope, action.view); break;
      case "gesture": await api.open(scope); await api.gesture(scope, action.gesture); break;
      case "exportMatrix": await api.open(scope, "matrix"); await api.exportMatrix(scope, action.format, action.path); break;
      case "observe": await api.open(scope); break;
    }
    await api.settled(scope).catch(() => undefined);
    const m = await api.metrics(scope);
    return {
      view: m.view,
      scopeName: m.scopeName,
      outline: (m.document?.outline ?? []).slice(0, 200).map((o) => ({ number: o.number, heading: o.heading, level: o.level, items: o.items })),
      items: m.view === "matrix"
        ? (m.matrix?.rows ?? []).filter((r) => r.kind === "requirement").slice(0, 200).map((r) => ({ qn: r.qn, id: r.id, name: r.qn.split("::").pop() ?? r.qn, text: (r.text ?? "").length > 300 ? `${(r.text ?? "").slice(0, 300)}...` : r.text ?? "", number: r.number, selected: r.selected }))
        : (m.document?.items ?? []).slice(0, 200).map((i) => ({ ...(i.qn ? { qn: i.qn } : {}), ...(i.selected ? { selected: true } : {}), id: i.id, name: i.name, text: i.text.length > 300 ? `${i.text.slice(0, 300)}...` : i.text, number: i.number })),
      matrixRows: (m.matrix?.rows ?? []).slice(0, 200).map((r) => ({ qn: r.qn, kind: r.kind, number: r.number, id: r.id, satisfiedBy: r.satisfiedBy, verifiedBy: r.verifiedBy, status: r.status })),
      pendingEdits: m.pendingEdits ?? [],
      ...(m.notice ? { notice: m.notice } : {}),
      errors: m.errors ?? [],
    };
  }

  private readonly treeNodes = new Map<string, ModelNode>();
  /** When the tree last refreshed. */
  private treeChangedAt = 0;

  private infoOf(node: ModelNode, depth: number): TreeNodeInfo {
    const item = this.deps.tree.provider.getTreeItem(node);
    const label = typeof item.label === "string" ? item.label : item.label?.label ?? node.id;
    const sel = new Set(this.deps.tree.view.selection.map((n) => n.id));
    return {
      id: node.id,
      label,
      ...(typeof item.description === "string" && item.description ? { description: item.description } : {}),
      contextValue: item.contextValue ?? "",
      depth,
      hasChildren: item.collapsibleState !== undefined && item.collapsibleState !== vscode.TreeItemCollapsibleState.None,
      selected: sel.has(node.id),
    };
  }

  async treeList(parent: string | undefined, depth: number, limit: number): Promise<TreeNodeInfo[]> {
    this.touch();
    const p = this.deps.tree.provider;
    let start: ModelNode | undefined;
    if (parent !== undefined) {
      start = this.treeNodes.get(parent);
      if (!start) throw new Error("Unknown parent node: list from the roots first and use an id from the result.");
    }
    const out: TreeNodeInfo[] = [];
    // Not getChildren: that records the objects as handed to VS Code, and targeted refreshes would then name
    // objects the view never saw and be ignored, leaving the view stale so reveal finds nothing to select (#77).
    const walk = async (n: ModelNode | undefined, level: number): Promise<void> => {
      for (const c of await Promise.resolve(p.children(n, false))) {
        if (out.length >= limit) return;
        if (this.treeNodes.size > 5000) this.treeNodes.clear();
        this.treeNodes.set(c.id, c);
        out.push(this.infoOf(c, level));
        if (level < depth) await walk(c, level + 1);
      }
    };
    await walk(start, 1);
    return out;
  }

  async treeNode(id: string): Promise<TreeNodeInfo | undefined> {
    const n = this.treeNodes.get(id);
    return n ? this.infoOf(n, 0) : undefined;
  }

  treeSelect(ids: string[]): Promise<TreeOutcome> {
    return this.agentAction(() => this.treeSelectInner(ids));
  }

  private async treeSelectInner(ids: string[]): Promise<TreeOutcome> {
    this.touch();
    const nodes: ModelNode[] = [];
    for (const id of ids) {
      const n = this.treeNodes.get(id);
      if (!n) return { ok: false, reason: `Unknown node "${id.slice(0, 80)}": list the tree first.` };
      nodes.push(n);
    }
    await this.showTree();
    const errors: string[] = [];
    const say = (m: string) => {
      errors.push(m);
      this.deps.log(m);
    };
    // A re-index refreshes the tree, and VS Code drops a selection whose items a refresh replaces, even
    // during the reveal itself (#77). So reveal once the tree is quiet, then confirm the selection held
    // through another quiet period; a refresh in between means reveal again.
    const want = nodes[nodes.length - 1]!.id;
    const view = this.deps.tree.view;
    const quiet = async (ms: number, max: number) => {
      const end = Date.now() + max;
      while (Date.now() - this.treeChangedAt < ms && Date.now() < end) await new Promise((r) => setTimeout(r, 50));
    };
    for (let attempt = 0; attempt < 5; attempt++) {
      await quiet(300, 3000);
      const before = this.treeChangedAt;
      for (const n of nodes) await this.deps.tree.provider.revealNode(view, n, say);
      for (let i = 0; i < 50 && view.selection[0]?.id !== want; i++) await new Promise((r) => setTimeout(r, 40));
      await quiet(300, 3000);
      if (view.selection[0]?.id === want && (this.treeChangedAt === before || Date.now() - this.treeChangedAt >= 300)) {
        this.deps.noteTreeSelection?.(nodes);
        return { ok: true };
      }
    }
    return { ok: false, reason: `The tree did not keep the node selected; it was refreshing (view visible: ${view.visible}, selection: [${view.selection.map((s) => s.id).join(", ")}]${errors.length ? `, ${errors.join("; ")}` : ""}).` };
  }

  /** A hidden view ignores reveal and selection, so open its container first, as a user would. */
  private async showTree(): Promise<void> {
    if (this.deps.tree.view.visible) return;
    await vscode.commands.executeCommand("workbench.view.extension.sysml");
    for (let i = 0; i < 50 && !this.deps.tree.view.visible; i++) await new Promise((r) => setTimeout(r, 40));
  }

  async treeCollapseAll(): Promise<void> {
    this.touch();
    await vscode.commands.executeCommand("workbench.actions.treeView.sysmlModel.collapseAll");
  }

  treeCommand(command: string, nodeId: string | undefined): Promise<CommandOutcome> {
    return this.agentAction(() => this.treeCommandInner(command, nodeId));
  }

  private async treeCommandInner(command: string, nodeId: string | undefined): Promise<CommandOutcome> {
    this.touch();
    if (nodeId === undefined) return this.execute(command, []);
    const node = this.treeNodes.get(nodeId);
    if (!node) return { ok: false, reason: "Unknown node: list the tree first.", prompts: this.prompts() };
    await this.showTree();
    await this.deps.tree.provider.revealNode(this.deps.tree.view, node, (m) => this.deps.log(m));
    return this.execute(command, [node]);
  }

  highlight(target: HighlightTarget, text: string): Promise<HighlightOutcome> {
    return this.agentAction(() => this.highlightInner(target, text));
  }

  private async highlightInner(target: HighlightTarget, text: string): Promise<HighlightOutcome> {
    this.touch();
    try {
      this.userEvents.clear(); // earlier events do not count for a new highlight
      // One highlight at a time, across both editors.
      this.deps.diagrams.clearHighlights();
      this.deps.requirements.clearHighlights();
      switch (target.kind) {
        case "diagram":
          if (!isDiagramPath(target.path)) return { ok: false, reason: "The path must name a .sysmld diagram file." };
          await this.deps.diagrams.highlight(vscode.Uri.file(target.path), { ...(target.node !== undefined ? { node: target.node } : {}), ...(target.selector !== undefined ? { selector: target.selector } : {}) }, text);
          return { ok: true, drawn: true };
        case "requirements":
          await this.deps.requirements.highlight(this.scopeOf(target.scope), target.selector, text);
          return { ok: true, drawn: true };
        case "chrome":
          // Nothing can be drawn over VS Code's own UI (D64): reveal or open it, and the handler describes it.
          if (target.name === "commandPalette") {
            const opened = Promise.resolve(vscode.commands.executeCommand("workbench.action.quickOpen", `>${target.command ?? ""}`));
            await Promise.race([opened.then(undefined, () => undefined), new Promise((r) => setTimeout(r, 500))]);
          } else await this.showTree();
          return { ok: true, drawn: false };
      }
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : String(e) };
    }
  }

  waitForUser(timeoutMs: number): Promise<UserEvent | undefined> {
    this.touch();
    return this.userEvents.wait(timeoutMs);
  }

  async screenshot(target: ScreenshotTarget): Promise<string> {
    this.touch();
    if (target.kind === "diagram") {
      const uri = vscode.Uri.file(target.path);
      if (!this.deps.diagrams.openUris().includes(uri.toString())) throw new Error("That diagram is not open. Open it first (sysml_ui_diagram with gesture flush).");
      const k = vscode.window.activeColorTheme.kind;
      const dark = k === vscode.ColorThemeKind.Dark || k === vscode.ColorThemeKind.HighContrast;
      return this.deps.diagrams.testApi.pngWindow(uri, dark ? "editor-dark" : "editor-light");
    }
    return this.deps.requirements.testApi.png(this.scopeOf(target.scope));
  }

  dispose(): void {
    this.broker.cancelAll();
    setMessageSink(undefined);
    setCommandSink(undefined);
    this.deps.diagrams.onUserEvent = undefined;
    this.deps.requirements.onUserEvent = undefined;
    this.deps.diagrams.uiLayer = undefined;
    this.subs.forEach((d) => d.dispose());
  }
}

/** A command's return value as JSON-safe data, bounded; non-serialisable values are described. */
function toJsonResult(v: unknown): unknown {
  try {
    const s = JSON.stringify(v);
    if (s === undefined) return undefined;
    return s.length > 5000 ? `${s.slice(0, 5000)}... (truncated)` : JSON.parse(s);
  } catch {
    return "(a value that is not JSON)";
  }
}
