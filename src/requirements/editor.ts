/** The requirements editor: a webview panel with a Table and a Document view of a package or file. */
import { leavesByLink, readInside, resolveArtifactPath } from "./artifact-path.js";
import { ArtifactServer, ARTIFACT_MAX_BYTES } from "./artifact-server.js";
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import * as vscode from "vscode";
import { describeWebviewMessage, noopLogger, type Logger } from "../logger.js";
import type { DiagramUi } from "../diagram/diagram-editor.js";
import type { Element } from "../shared/model/types.js";
import { uriKey } from "../uri-key.js";
import { projectNameOf, projectOf, readerFor, readerOfProject, type ModelReader } from "../shared/model/reader.js";
import type { ModelActions } from "../model-service/interactive.js";
import type { ModelService } from "../model-service/service.js";
import { nodeForElement, resolveNode, type ModelNode } from "../tree/tree-model.js";
import { RequirementsController, type ControllerResult, type Navigation, type PickItem, type RequirementsUi } from "./controller.js";
import type { Gesture, HostToWebview, Intent, RequirementsMetrics, RequirementsScope, ViewMode, WebviewToHost } from "./protocol.js";
import { parseIntent } from "./intent-guard.js";
import { isRequirement } from "../shared/requirement-kind.js";
import { buildState, canExportDocument, scopeRoot } from "./view-model.js";
import { matrixToCsv, matrixToMarkdown } from "./matrix.js";

export const REQUIREMENTS_VIEW_TYPE = "sysml.requirements";
const REQUEST_TIMEOUT_MS = 30_000;

export interface RequirementsTestApi {
  /** Open the editor on a scope and wait until it has rendered. */
  open(scope: RequirementsScope, view?: ViewMode): Promise<void>;
  close(scope: RequirementsScope): Promise<void>;
  metrics(scope: RequirementsScope): Promise<RequirementsMetrics>;
  /** A PNG (base64) of the current view and theme. */
  png(scope: RequirementsScope): Promise<string>;
  gesture(scope: RequirementsScope, g: Gesture): Promise<void>;
  /** Force the width of the page content (px) and re-run its layout; null restores the window width. */
  setWidth(scope: RequirementsScope, width: number | null): Promise<void>;
  /** Run an intent as the webview would send it (the real path from the controller down). */
  intent(scope: RequirementsScope, intent: Intent): Promise<ControllerResult>;
  setView(scope: RequirementsScope, view: ViewMode): Promise<void>;
  /** Export the matrix as the webview's export button does, to `path` instead of asking for one. Resolves to the text written. */
  exportMatrix(scope: RequirementsScope, format: "csv" | "markdown", path: string): Promise<string>;
  /** Replace the questions asked of the user (undefined restores them). */
  setUi(ui?: Partial<RequirementsUi>): void;
  /** What the editor was asked to do for navigation, in order. */
  navigation(): string[];
  errors(): string[];
  /** Wait until the editor has rendered everything the model says now. */
  settled(scope: RequirementsScope): Promise<void>;
  scopeFromNode(node: ModelNode): RequirementsScope | undefined;
}

interface Panel {
  panel: vscode.WebviewPanel;
  scope: RequirementsScope;
  ready: boolean;
  view: ViewMode;
  generation: number;
  lastHash?: string;
  /** The requirement or section selected in this panel. */
  selected?: string;
  /** A requirement to select once the page has drawn. */
  reveal?: string;
  /** What the page's live region last said (D195). */
  lastAnnouncement?: string;
}

export const scopeKey = (s: RequirementsScope): string => (s.kind === "file" ? `file:${s.uri}` : `${s.kind}:${s.qualifiedName}`) + (s.project !== undefined ? `@${s.project}` : "");

/** The model of a project that is no longer open: it holds nothing. */
const closedProject = (r: ModelReader): ModelReader => ({
  uris: () => [], getDocument: () => undefined, resolve: () => undefined, resolveAll: () => [], findByQualifiedName: () => [], isReadOnly: () => true,
  pendingDetails: () => [], settled: () => r.settled(), onDidChange: (l) => r.onDidChange(l), get revision() { return r.revision; },
});

function titleOf(s: RequirementsScope): string {
  if (s.kind === "configurations") return `Configurations: ${s.qualifiedName}`;
  return `Requirements: ${s.kind === "package" ? s.qualifiedName : decodeURIComponent(s.uri.split("/").pop() ?? s.uri)}`;
}

export class RequirementsEditor implements vscode.Disposable {
  private readonly panels = new Map<string, Panel>();
  private readonly subs: vscode.Disposable[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private requestId = 0;
  private readonly pending = new Map<number, (m: WebviewToHost) => void>();
  private readonly errorLog: string[] = [];
  private readonly navLog: string[] = [];
  private uiOverride: Partial<RequirementsUi> = {};
  private readonly artifactServer = new ArtifactServer();
  revealInTree?: (el: Element, cause?: string) => void;
  /** Passive selection following: selects in the tree only while it is visible, never opens it (#170). */
  followInTree?: (el: Element, cause?: string) => void;
  /** The questions asked of the user, recorded when an agent drives the window (for the commands that ask before a scope is chosen). */
  get questions(): DiagramUi { return this.diagramUi(); }

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly service: ModelService,
    private readonly actions: ModelActions,
    private readonly diagramUi: () => DiagramUi,
    private readonly logger: Logger = noopLogger,
    /** The server's model: the document, matrix and table are built from it. */
    private readonly reader: { ready: Promise<void>; index: ModelReader },
  ) {
    this.subs.push(this.read.onDidChange(() => this.schedule()));
    this.subs.push(vscode.window.registerWebviewPanelSerializer(REQUIREMENTS_VIEW_TYPE, {
      deserializeWebviewPanel: async (panel, state: { scope?: RequirementsScope; view?: ViewMode } | undefined) => {
        if (!state?.scope) {
          panel.dispose();
          return;
        }
        this.attach(panel, state.scope, state.view ?? "document");
      },
    }));
  }

  /** What the views read. */
  private get read(): ModelReader {
    return this.reader.index;
  }

  /** The model the document of a scope shows: the project of the scope (D249). */
  private readOf(scope: RequirementsScope): ModelReader {
    if (scope.kind === "file") return readerFor(this.read, scope.uri);
    const named = scope.project;
    // A scope without a project shows, and edits, the first project that has the element.
    if (named === undefined) { const first = this.read.findByQualifiedName(scope.qualifiedName)[0]; return first ? readerFor(this.read, first) : this.read; }
    if (projectNameOf(this.read, named) !== undefined) return readerOfProject(this.read, named);
    // The project was closed: another one with an element of the same name must not take its place.
    const below = uriKey(vscode.Uri.file(named)).replace(/\/+$/, "") + "/";
    return this.read.uris().some((u) => u.startsWith(below)) ? this.read : closedProject(this.read);
  }

  /** The tab title; with several projects it names the project, because two can have a package of the same name. */
  private titleOf(scope: RequirementsScope): string {
    const root = scope.project;
    const name = root === undefined ? undefined : projectNameOf(this.read, root);
    return titleOf(scope) + (name !== undefined ? ` (${name})` : "");
  }

  private get readReady(): Promise<void> {
    return this.reader.ready;
  }

  /** The element of the read model that stands for `el` of the TypeScript index, matched by qualified name (identity does not carry across models). */
  private fresh(el: Element): Element {
    if (!this.reader || el.qualifiedName === undefined) return el;
    const same = readerFor(this.reader.index, el).findByQualifiedName(el.qualifiedName).filter((x) => x.uri === el.uri);
    return same.find((x) => x.kind === el.kind) ?? same[0] ?? el;
  }

  // ---- questions and navigation --------------------------------------------------------------

  private readonly ui: RequirementsUi = {
    confirm: (m, d, a) => (this.uiOverride.confirm ?? ((mm, dd, aa) => this.diagramUi().confirm(mm, dd, aa)))(m, d, a),
    pickOne: async (items, title) => {
      if (this.uiOverride.pickOne) return this.uiOverride.pickOne(items, title);
      const r = await this.diagramUi().pick(items.map((i) => ({ label: i.label, ...(i.description ? { description: i.description } : {}), id: i.id })), { title, placeHolder: "Type to filter", matchOnDescription: true });
      return r?.id;
    },
    pickMany: async (items, title) => {
      if (this.uiOverride.pickMany) return this.uiOverride.pickMany(items, title);
      const r = await this.diagramUi().pickMany(items.map((i) => ({ label: i.label, ...(i.description ? { description: i.description } : {}), id: i.id })), { title, matchOnDescription: true });
      return r?.map((x) => x.id);
    },
    pickVerification: async (cases: PickItem[], title) => {
      if (this.uiOverride.pickVerification) return this.uiOverride.pickVerification(cases, title);
      const create = "\0new";
      const r = await this.diagramUi().pick([{ label: "$(add) New verification case...", id: create, description: "" }, ...cases.map((c) => ({ label: c.label, ...(c.description ? { description: c.description } : {}), id: c.id }))], { title, placeHolder: "Choose a verification case" });
      if (!r) return undefined;
      if (r.id !== create) return { existing: r.id };
      const name = await this.diagramUi().input({ prompt: "Name of the new verification case" });
      return name?.trim() ? { create: name.trim() } : undefined;
    },
    inputName: (p) => (this.uiOverride.inputName ? this.uiOverride.inputName(p) : Promise.resolve(this.diagramUi().input({ prompt: p }))),
    report: (r, what) => (this.uiOverride.report ? this.uiOverride.report(r, what) : void this.actions.report(r, what)),
  };

  private readonly nav: Navigation = {
    revealInTree: (el) => {
      this.navLog.push(`tree ${el.qualifiedName}`);
      this.revealInTree?.(el, "requirements go to tree");
    },
    goToText: (el) => {
      this.navLog.push(`text ${el.qualifiedName}`);
      this.logger.debug(`open ${el.uri.split("/").pop()} (goToText from requirements editor, ${el.qualifiedName})`);
      const range = el.nameRange ?? el.range;
      void vscode.window.showTextDocument(vscode.Uri.parse(el.uri), { selection: new vscode.Range(range.start.line, range.start.column, range.end.line, range.end.column), viewColumn: vscode.ViewColumn.Beside });
    },
    openArtifact: async (a) => {
      // Text goes to the editor, a page to the browser, never inside a page of the extension; nothing outside the workspace.
      if (!vscode.workspace.isTrusted) return "Files of a requirement are not opened in an untrusted workspace.";
      const r = resolveArtifactPath(a.uri, a.path, (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.toString()));
      if ("error" in r) return r.error;
      const uri = vscode.Uri.parse(r.uri);
      try {
        const stat = await vscode.workspace.fs.stat(uri).then((s) => s, () => undefined);
        if (!stat) return `The file ${a.path} does not exist. The path starts at the folder of the SysML file.`;
        if (stat.type & vscode.FileType.Directory) return `${a.path} is a folder, not a file.`;
        const roots = (vscode.workspace.workspaceFolders ?? []).filter((f) => f.uri.scheme === "file").map((f) => f.uri.fsPath);
        const leaves = `The path "${a.path}" is a link that leaves the workspace. Only files of the workspace are opened.`;
        if (uri.scheme === "file" && (await leavesByLink(uri.fsPath, roots))) return leaves;
        this.navLog.push(`artifact ${r.uri}`);
        if (r.html) {
          // A browser on this computer cannot read a file of a remote machine (WSL, SSH, container, Codespaces): there the page is served
          // from loopback on the remote machine and VS Code forwards the port.
          const remote = vscode.env.remoteName !== undefined;
          let opened: boolean;
          if (this.uiOverride.openExternal) opened = await this.uiOverride.openExternal(r.uri);
          else if (!remote) opened = await vscode.env.openExternal(uri);
          else {
            if (stat.size > ARTIFACT_MAX_BYTES) return `The file ${a.path} is larger than ${ARTIFACT_MAX_BYTES / 1024 / 1024} MB and is not opened in the browser from a remote window.`;
            const html = uri.scheme === "file" ? await readInside(uri.fsPath, roots) : await vscode.workspace.fs.readFile(uri);
            if (!html) return leaves;
            const served = await this.artifactServer.serve(html, a.path.split("/").pop() ?? "page.html");
            const local = vscode.Uri.parse(served.url);
            opened = false;
            try {
              this.artifactServer.allowHost((await vscode.env.asExternalUri(local)).authority);
              // The local address, not the external one: openExternal forwards the port of what it is given itself. When the port on the
              // user's computer is another one, the external address would be forwarded a second time, to a port where nothing answers.
              opened = await vscode.env.openExternal(local);
            } finally {
              if (!opened) served.close();
            }
          }
          if (opened) return undefined;
          await vscode.window.showTextDocument(uri, { viewColumn: vscode.ViewColumn.Beside });
          return `The browser could not open ${a.path}${vscode.env.remoteName !== undefined ? ` from the remote machine (${vscode.env.remoteName})` : ""}. Its text is in the editor.`;
        }
        await vscode.commands.executeCommand("vscode.open", uri, { viewColumn: vscode.ViewColumn.Beside });
      } catch (e) {
        return `The file ${a.path} could not be opened: ${e instanceof Error ? e.message : String(e)}`;
      }
      return undefined;
    },
    showInDiagram: (el) => {
      this.navLog.push(`diagram ${el.qualifiedName}`);
      this.logger.debug(`executeCommand sysml.showInDiagram (requirements editor, ${el.qualifiedName})`);
      const node = nodeForElement(this.read, this.fresh(el));
      if (node) void vscode.commands.executeCommand("sysml.showInDiagram", node);
    },
  };

  private controller(scope: RequirementsScope): RequirementsController {
    return new RequirementsController(this.service, this.readOf(scope), this.ui, this.nav, () => scopeRoot(this.readOf(scope), scope)?.qualifiedName);
  }

  // ---- panels --------------------------------------------------------------------------------

  /** Open (or reveal) the editor for a scope; `select` is a requirement to select and bring into view. */
  async open(scope: RequirementsScope, view: ViewMode = "document", select?: string): Promise<void> {
    const key = scopeKey(scope);
    const existing = this.panels.get(key);
    if (existing) {
      this.logger.debug(`reveal requirements panel ${key} (open)`);
      existing.panel.reveal();
      if (select !== undefined) this.reveal(existing, select);
      return;
    }
    const root = vscode.Uri.joinPath(this.extensionUri, "dist", "webview");
    this.logger.debug(`createWebviewPanel requirements ${key} (open)`);
    const panel = vscode.window.createWebviewPanel(REQUIREMENTS_VIEW_TYPE, this.titleOf(scope), vscode.ViewColumn.Active, { enableScripts: true, localResourceRoots: [root], retainContextWhenHidden: true });
    this.attach(panel, scope, view);
    if (select !== undefined) this.reveal(this.panels.get(key)!, select);
  }

  /** Select a requirement in the page: at once, or after the first drawing. */
  private reveal(p: Panel, qn: string): void {
    if (p.ready && p.generation > 0) this.post(p, { type: "reveal", qn });
    else p.reveal = qn;
  }

  private attach(panel: vscode.WebviewPanel, scope: RequirementsScope, view: ViewMode): void {
    const key = scopeKey(scope);
    const root = vscode.Uri.joinPath(this.extensionUri, "dist", "webview");
    panel.title = this.titleOf(scope);
    const p: Panel = { panel, scope, ready: false, view, generation: 0 };
    this.panels.set(key, p);
    panel.onDidDispose(() => {
      if (this.panels.get(key) === p) this.panels.delete(key);
      if (this.selectionOwner === p) {
        this.selectionOwner = undefined;
        this.onSelection?.(undefined);
      }
    });
    panel.webview.options = { enableScripts: true, localResourceRoots: [root] };
    panel.webview.onDidReceiveMessage((m: WebviewToHost) => void this.onMessage(p, m));
    const nonce = randomBytes(16).toString("base64");
    const csp = ["default-src 'none'", `style-src ${panel.webview.cspSource}`, `script-src 'nonce-${nonce}'`, `img-src ${panel.webview.cspSource} data:`, `font-src ${panel.webview.cspSource}`].join("; ");
    const css = panel.webview.asWebviewUri(vscode.Uri.joinPath(root, "requirements.css"));
    const js = panel.webview.asWebviewUri(vscode.Uri.joinPath(root, "requirements.js"));
    panel.webview.html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${css}"><title>Requirements</title></head><body><div id="app"></div><script nonce="${nonce}" src="${js}"></script></body></html>`;
  }

  private post(p: Panel, m: HostToWebview): void {
    try {
      void Promise.resolve(p.panel.webview.postMessage(m)).then(undefined, () => undefined);
    } catch {
      // the panel was closed while an operation was running
    }
  }

  private async render(p: Panel, force = false): Promise<void> {
    if (!p.ready) return;
    await this.readReady.catch(() => undefined);
    p.panel.title = this.titleOf(p.scope); // the projects may not have been known when the panel was made
    const state = buildState(this.readOf(p.scope), p.scope, (uri) => this.service.blockedReason(uri) === undefined);
    state.canExportDocument = canExportDocument(p.scope, this.exportDocumentText !== undefined);
    const hash = JSON.stringify(state);
    if (!force && hash === p.lastHash) return;
    p.lastHash = hash;
    p.generation++;
    this.post(p, { type: "render", state, scope: p.scope, view: p.view, generation: p.generation });
    if (p.reveal !== undefined) {
      this.post(p, { type: "reveal", qn: p.reveal });
      delete p.reveal;
    }
  }

  /**
   * The state as of now for the test hooks: a model change already made (the server's model follows the editors
   * asynchronously) is drawn before the webview is read or driven.
   */
  private async drawSettled(scope: RequirementsScope): Promise<void> {
    const p = this.panels.get(scopeKey(scope));
    if (!p?.ready) return;
    // A late model change (the server's model/changed) can schedule a render after the first settle: repeat until
    // nothing is pending, so no redraw closes a menu the gesture just opened.
    for (let i = 0; i < 20; i++) {
      await this.read.settled();
      if (this.inflight) await this.inflight.catch(() => undefined);
      if (this.timer === undefined && !this.inflight) return;
      if (this.timer !== undefined) {
        clearTimeout(this.timer);
        this.timer = undefined;
        for (const q of this.panels.values()) await this.render(q);
      }
    }
  }
  private inflight?: Promise<unknown>;

  private schedule(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      const run = Promise.all([...this.panels.values()].map((p) => this.render(p))).finally(() => { if (this.inflight === run) this.inflight = undefined; });
      this.inflight = run;
    }, 120);
  }

  private async onMessage(p: Panel, m: WebviewToHost): Promise<void> {
    this.logger.debug(`requirements ${scopeKey(p.scope)}: ${describeWebviewMessage(m)}`);
    switch (m.type) {
      case "ready":
        p.ready = true;
        p.lastHash = undefined;
        await this.render(p);
        break;
      case "viewChanged":
        p.view = m.view;
        break;
      case "announced":
        if (typeof m.text === "string") p.lastAnnouncement = m.text;
        break;
      case "selected": {
        p.selected = typeof m.qn === "string" ? m.qn : undefined;
        // Only the panel that owns the reported selection may clear it.
        if (p.selected !== undefined) {
          this.selectionOwner = p;
          this.onSelection?.(p.selected);
        } else if (this.selectionOwner === p) {
          this.selectionOwner = undefined;
          this.onSelection?.(undefined);
        }
        break;
      }
      case "error":
        this.errorLog.push(m.message.slice(0, 400));
        break;
      case "intent":
        this.onUserEvent?.("gesture", typeof (m as { intent?: { kind?: unknown } }).intent?.kind === "string" ? (m as { intent: { kind: string } }).intent.kind : undefined);
        await this.handleIntent(p, (m as { intent?: unknown }).intent);
        break;
      case "metricsResult":
      case "pngResult":
      case "gestureResult":
        this.pending.get(m.requestId)?.(m);
        break;
    }
  }

  /** `raw` is whatever the webview sent: it reaches the controller only after the shape check. */
  private async handleIntent(p: Panel, raw: unknown): Promise<ControllerResult> {
    let result: ControllerResult;
    const checked = parseIntent(raw);
    if (!checked.ok) {
      this.errorLog.push(checked.reason);
      this.post(p, { type: "notice", level: "error", message: checked.reason });
      return { ok: false, message: checked.reason };
    }
    try {
      result = checked.intent.type === "exportMatrix" ? await this.exportMatrix(p, checked.intent.format, undefined, checked.intent.attributes) : checked.intent.type === "exportDocument" ? await this.exportDocument(p) : await this.controller(p.scope).handle(checked.intent);
    } catch (e) {
      result = { ok: false, message: e instanceof Error ? e.message : String(e) };
    }
    if (result.conflict) this.post(p, { type: "conflict", fieldKey: result.conflict.fieldKey, current: result.conflict.current });
    else if (!result.ok && result.message) this.post(p, { type: "notice", level: "error", message: result.message });
    else if (result.message !== "cancelled") {
      this.post(p, { type: "notice", level: "info", message: "" });
      if (result.said) this.post(p, { type: "editDone", text: result.said });
    }
    // Always draw what the model says now (a refused edit must not leave a changed field on screen).
    await this.render(p, true);
    return result;
  }

  /** The whole document as Markdown from the server (set by the extension; the Rust core writes it, #687). */
  exportDocumentText?: (packageQn: string, project?: string) => Promise<string>;

  /** Write the specification document as Markdown to a file the user chooses. */
  private async exportDocument(p: Panel): Promise<ControllerResult> {
    if (p.scope.kind === "file" || !this.exportDocumentText) return { ok: false, message: "There is no document for this scope." };
    const qn = p.scope.qualifiedName;
    const dest = await this.diagramUi().saveFile(vscode.workspace.workspaceFolders?.[0] ? vscode.Uri.joinPath(vscode.workspace.workspaceFolders[0].uri, `${qn.replace(/[^A-Za-z0-9_.-]+/g, "-")}-requirements.md`) : undefined, "Export Document", { Markdown: ["md"] });
    if (!dest) return { ok: true, message: "cancelled" };
    await writeFile(dest.fsPath, await this.exportDocumentText(qn, p.scope.project), "utf8");
    return { ok: true, message: `Exported ${dest.fsPath}` };
  }

  /** Write the matrix as CSV or Markdown to `target`, or to a file the user chooses. */
  private async exportMatrix(p: Panel, format: "csv" | "markdown", target?: string, attributes?: readonly string[]): Promise<ControllerResult & { text?: string }> {
    const matrix = buildState(this.readOf(p.scope), p.scope).matrix;
    if (!matrix) return { ok: false, message: "There is no matrix for this scope." };
    // The columns the user chose in the table, else all; a column that no longer exists is dropped.
    const columns = attributes ? attributes.filter((a) => matrix.attributeColumns?.includes(a)) : (matrix.attributeColumns ?? []);
    const text = format === "csv" ? matrixToCsv(matrix.rows, columns) : matrixToMarkdown(matrix.rows, columns);
    let path = target;
    if (path === undefined) {
      const base = p.scope.kind !== "file" ? p.scope.qualifiedName.replace(/[^A-Za-z0-9_.-]+/g, "-") : decodeURIComponent(p.scope.uri.split("/").pop() ?? "requirements").replace(/\.[^.]*$/, "");
      const dest = await this.diagramUi().saveFile(vscode.workspace.workspaceFolders?.[0] ? vscode.Uri.joinPath(vscode.workspace.workspaceFolders[0].uri, `${base}-matrix.${format === "csv" ? "csv" : "md"}`) : undefined, "Export Matrix", format === "csv" ? { CSV: ["csv"] } : { Markdown: ["md"] });
      if (!dest) return { ok: true, message: "cancelled" };
      path = dest.fsPath;
    }
    await writeFile(path, text, "utf8");
    return { ok: true, text };
  }

  /** Called when the user selects a requirement or section in a panel (qualified name), or the selection goes away. */
  onSelection?: (qn: string | undefined) => void;
  /** The panel whose selection the callback last reported. */
  private selectionOwner?: Panel;

  /** Called when the webview sends an edit intent (kind only); the UI driver uses it to tell user actions from agent ones. */
  onUserEvent?: (kind: "gesture", id?: string) => void;

  /** The tutor (D63): bring the editor to the front and spotlight the element a selector finds. Throws with the webview's reason. */
  async highlight(scope: RequirementsScope, selector: string, text: string): Promise<void> {
    await this.testApi.open(scope);
    const r = await this.request<"gestureResult">(scope, (requestId) => ({ type: "highlight", requestId, selector, text }));
    if (r.error) throw new Error(r.error);
  }

  clearHighlights(): void {
    for (const p of this.panels.values()) if (p.ready) this.post(p, { type: "clearHighlights" });
  }

  // ---- test support --------------------------------------------------------------------------

  private request<T extends WebviewToHost["type"]>(scope: RequirementsScope, make: (id: number) => HostToWebview): Promise<Extract<WebviewToHost, { type: T }>> {
    const p = this.panels.get(scopeKey(scope));
    if (!p?.ready) return Promise.reject(new Error(`no ready requirements editor for ${scopeKey(scope)}`));
    const id = ++this.requestId;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`the requirements webview did not answer within ${REQUEST_TIMEOUT_MS} ms (errors: ${this.errorLog.join(" | ")})`));
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(id, (m) => {
        clearTimeout(t);
        this.pending.delete(id);
        resolve(m as Extract<WebviewToHost, { type: T }>);
      });
      this.post(p, make(id));
    });
  }

  /** What the live region of each open editor last said, for `sysml_ui_state` (D195). */
  announcements(): { name: string; text: string }[] {
    return [...this.panels.values()].filter((p) => p.lastAnnouncement !== undefined).map((p) => ({ name: titleOf(p.scope), text: p.lastAnnouncement! }));
  }

  readonly testApi: RequirementsTestApi = {
    open: async (scope, wanted) => {
      // Without a view, an open editor keeps the view it shows; a new one shows the document.
      const view = wanted ?? this.panels.get(scopeKey(scope))?.view ?? "document";
      // A new webview can be slow to come up (or, the first time in a session, not at all while its group is not visible): ask again with a fresh panel.
      for (let attempt = 0; attempt < 4; attempt++) {
        await this.open(scope, view);
        const p = this.panels.get(scopeKey(scope))!;
        const end = performance.now() + 30_000;
        while (!p.ready || p.generation === 0) {
          if (performance.now() > end) break;
          await new Promise((r) => setTimeout(r, 40));
        }
        if (p.ready && p.generation > 0) {
          if (p.view !== view) await this.testApi.setView(scope, view);
          return;
        }
        p.panel.dispose();
      }
      throw new Error(`the requirements editor for ${scopeKey(scope)} did not render (errors: ${this.errorLog.join(" | ")})`);
    },
    close: async (scope) => {
      this.panels.get(scopeKey(scope))?.panel.dispose();
    },
    metrics: async (scope) => {
      await this.drawSettled(scope);
      return (await this.request<"metricsResult">(scope, (requestId) => ({ type: "getMetrics", requestId }))).metrics;
    },
    png: async (scope) => {
      const r = await this.request<"pngResult">(scope, (requestId) => ({ type: "exportPng", requestId }));
      if (r.error || !r.base64) throw new Error(r.error ?? "empty PNG");
      return r.base64;
    },
    gesture: async (scope, gesture) => {
      await this.drawSettled(scope);
      const r = await this.request<"gestureResult">(scope, (requestId) => ({ type: "testGesture", requestId, gesture }));
      if (r.error) throw new Error(`gesture ${gesture.kind} failed in the webview: ${r.error}`);
    },
    setWidth: async (scope, width) => {
      const r = await this.request<"gestureResult">(scope, (requestId) => ({ type: "testWidth", requestId, width }));
      if (r.error) throw new Error(`setWidth failed in the webview: ${r.error}`);
    },
    intent: (scope, intent) => {
      const p = this.panels.get(scopeKey(scope));
      if (!p) return Promise.reject(new Error("no requirements editor for the scope"));
      return this.handleIntent(p, intent);
    },
    setView: async (scope, view) => {
      const p = this.panels.get(scopeKey(scope));
      if (!p) throw new Error("no requirements editor for the scope");
      p.view = view;
      this.post(p, { type: "setView", view });
      await this.request<"metricsResult">(scope, (requestId) => ({ type: "getMetrics", requestId }));
    },
    exportMatrix: async (scope, format, path) => {
      const p = this.panels.get(scopeKey(scope));
      if (!p) throw new Error("no requirements editor for the scope");
      const r = await this.exportMatrix(p, format, path);
      if (!r.ok || r.text === undefined) throw new Error(r.message ?? "export failed");
      return r.text;
    },
    setUi: (ui) => {
      this.uiOverride = ui ?? {};
    },
    navigation: () => [...this.navLog],
    errors: () => [...this.errorLog],
    settled: async (scope) => {
      const p = this.panels.get(scopeKey(scope));
      if (!p) throw new Error("no requirements editor for the scope");
      await this.service.ready();
      await this.read.settled();
      clearTimeout(this.timer);
      await this.render(p);
      await this.request<"metricsResult">(scope, (requestId) => ({ type: "getMetrics", requestId }));
    },
    scopeFromNode: (node) => this.scopeOf(resolveNode(this.read, node)),
  };

  /** The scope a command opens for an element: a package, or the file that holds the element. */
  scopeOf(el: Element | undefined): RequirementsScope | undefined {
    if (!el) return undefined;
    const project = projectOf(this.read, el);
    const at = project !== undefined ? { project } : {};
    if ((el.kind === "package" || el.kind === "library package") && el.qualifiedName !== undefined) return { kind: "package", qualifiedName: el.qualifiedName, ...at };
    if (isRequirement(el) && el.qualifiedName !== undefined) return { kind: "package", qualifiedName: el.qualifiedName, ...at };
    return undefined;
  }

  dispose(): void {
    this.artifactServer.dispose();
    clearTimeout(this.timer);
    for (const p of this.panels.values()) p.panel.dispose();
    this.panels.clear();
    for (const s of this.subs) s.dispose();
  }
}
