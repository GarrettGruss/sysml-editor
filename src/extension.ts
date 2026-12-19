import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerProjectCommands } from "./client/project-commands.js";
import { registerDodafCommands } from "./dodaf/commands.js";
import * as vscode from "vscode";
import { logEvent, relPath, type Logger, type LogLevel } from "./logger.js";
import { registerCommand } from "./command-events.js";
import { DiagramDrivenGuard, PendingFollow, selectionForOpenDiagrams, shouldFollowInTree } from "./diagram/selection-follow.js";
import { ModelTreeDragAndDrop, ModelTreeProvider, type TreeFilter, VIEW_ID, goToDefinition, registerCursorSync, keepSelectionAcrossRefresh } from "./tree/tree-provider.js";
import { NewEntryFlow, type NewEntryTestApi } from "./tree/new-entry-flow.js";
import { newEntryTarget } from "./tree/new-entry.js";
import { workspaceSymbols } from "./tree/symbols.js";
import { SEARCH_VIEW_ID, SearchViewProvider } from "./tree/search-view.js";
import { PROPERTIES_VIEW_ID, PropertiesViewProvider, wirePropertiesView } from "./tree/properties-view.js";
import { registerLibraryCommands } from "./tree/library-commands.js";
import { makeSourceMapper } from "./diagram/resolve.js";
import { isFolderNode, isLinkNode, linkTarget, nodeForElement, resolveNode, type ModelNode } from "./tree/tree-model.js";
import { SurfaceTracker, textSelectionOf } from "./agent-tools/editor-surfaces.js";
import { uriKey } from "./workspace/uri-key.js";
import { DiagramFiles, registerDiagramCommands } from "./diagram/commands.js";
import { VsCodeDiagramService } from "./diagram/agent-service.js";
import { AgentIntegration } from "./agent-integration.js";
import { VsCodeUiDriver } from "./agent-ui-driver.js";
import { DiagramEditorProvider, VIEW_TYPE as DIAGRAM_VIEW_TYPE, type DiagramTestApi } from "./diagram/diagram-editor.js";
import { WorkspaceModel } from "./workspace/workspace-model.js";
import { ModelService } from "./model-service/service.js";
import { VsCodeModelHost } from "./model-service/vscode-host.js";
import { ModelActions } from "./model-service/interactive.js";
import { registerModelCommands } from "./model-service/commands.js";
import { RequirementsEditor, type RequirementsTestApi } from "./requirements/editor.js";
import { registerRequirementsCommands } from "./requirements/commands.js";
import { registerDiagnostics } from "./diagnostics/publisher.js";
import { registerDiagramDiagnostics } from "./diagnostics/diagram-publisher.js";
import { MarkdownPreview } from "./markdown/preview.js";
import { showError, showInfo } from "./ui-messages.js";
import { RustTreeProvider } from "./client/model-tree.js";
import { RustModelTree, type TreeNodeDto } from "./client/model-requests.js";
import { ServerPlanner } from "./client/plan-requests.js";
import { startCompare, type CompareHandle } from "./client/compare-glue.js";
import { runUiTool } from "./client/reverse-requests.js";
import type { ServerToolReply } from "./client/tool-routing.js";
import { configuredCore, promptReloadOnCoreChange, startRustClient, type RustClient } from "./client/index.js";
import { isDependencyUri } from "./client/project-options.js";
import { ServerIndex } from "./client/server-index.js";
import type { ModelReader } from "./model/index.js";

/** Returned from `activate` so integration tests can reach the internals. */
export interface TestApi {
  rustClient: RustClient | undefined;
  /** Compare mode (`sysml.core` compare): runs a pass on demand and keeps the last result. */
  compare: CompareHandle | undefined;
  /** The Model view's provider when `sysml.core` is rust (the server's `model/tree`). */
  rustTree: RustTreeProvider | undefined;
  /** The client's mirror of the server's model when `sysml.core` is rust: what the Model and Properties views read. */
  serverIndex: ServerIndex | undefined;
  model: WorkspaceModel;
  provider: Pick<ModelTreeProvider, "getParent" | "filter" | "setFilter" | "getTreeItem" | "isHanded" | "viewKnows" | "onDidChangeTreeData" | "ioCalls" | "pendingFolderRescans" | "diagramUris" | "diagramLog" | "query" | "setExpanded"> & { getChildren: ModelTreeProvider["getChildren"]; viewGetChildren: ModelTreeProvider["getChildren"]; /** The product reveal (an explicit one, held through refreshes). */ reveal(n: ModelNode): Promise<void> };
  view: vscode.TreeView<ModelNode>;
  agent: AgentIntegration;
  diagram: DiagramTestApi;
  /** How many model/plan requests the Rust planner has sent (rust core only). */
  planCount(): number;
  /** TypeScript `ModelIndex` builds while `sysml.core` is rust (0 once every consumer reads the server). */
  indexBuilds(): number;
  /** Edits planned by the TypeScript planner while the Rust core is on (must stay empty). */
  localPlans(): string[];
  dnd: ModelTreeDragAndDrop;
  /** The model-changing operations shared by the tree, the diagrams and the agent tools. */
  edit: ModelService;
  /** Deliver a text selection event to the editor-context tracker, as VS Code does. */
  surfaces: { noteTree(nodes: readonly ModelNode[]): void; noteText(e: { textEditor: vscode.TextEditor; selections: readonly vscode.Selection[]; kind?: vscode.TextEditorSelectionChangeKind }): Promise<void> };
  /** The requirements editor (table and document views). */
  requirements: RequirementsTestApi;
  /** The search box: `post` delivers a message as the webview would. */
  search: { post(message: unknown): void; query(): string };
  /** The Properties view: `post` delivers a message as its webview would; `state` is the last state sent to it. */
  properties: { post(message: unknown): Promise<void>; state(): unknown; select(node: ModelNode): void };
  /** The input box of New File and New Folder. */
  newEntry: NewEntryTestApi;
  /** The UI-control driver; tests read its audit lines. */
  ui: VsCodeUiDriver;
  /** The Markdown preview (D120): `extendMarkdownIt` is called by VS Code; `setReporting` and `reports` are for tests. */
  extendMarkdownIt: MarkdownPreview["extendMarkdownIt"];
  markdownPreview: Pick<MarkdownPreview, "setReporting" | "stats">;
}

export function activate(context: vscode.ExtensionContext): TestApi {
  const log = vscode.window.createOutputChannel("SysML", { log: true });
  const levelNo: Record<LogLevel, number> = { trace: vscode.LogLevel.Trace, debug: vscode.LogLevel.Debug, info: vscode.LogLevel.Info, warn: vscode.LogLevel.Warning, error: vscode.LogLevel.Error };
  const logger: Logger = { isEnabled: (l) => log.logLevel !== vscode.LogLevel.Off && log.logLevel <= levelNo[l], trace: (m) => log.trace(m), debug: (m) => log.debug(m), info: (m) => log.info(m), warn: (m) => log.warn(m), error: (m) => log.error(m) };
  const requestedCore = configuredCore();
  const rustClient: RustClient | undefined = requestedCore === "rust" || requestedCore === "compare" ? startRustClient(context, (m) => log.info(m), requestedCore === "compare") : undefined;
  // No sysml binary (a platform-neutral vsix): the TypeScript core answers everything, diagnostics included, rather than nothing.
  const core = requestedCore !== "typescript" && !rustClient ? "typescript" : requestedCore;
  if (core !== requestedCore) log.warn(`sysml.core is ${requestedCore} but no sysml binary was found: using the TypeScript core.`);
  // With sysml.core rust the TypeScript index is lazy: the Model view, the Properties view and the element details read the
  // server's model through ServerIndex (#536); only the consumers not moved yet (diagrams, requirements, edits) build it on use.
  const model = new WorkspaceModel(context.extensionPath, (m) => log.warn(m), logger, { dir: context.globalStorageUri.fsPath, version: `${String(context.extension.packageJSON.version ?? "0")}+${bundleId()}` }, core === "rust" && !!rustClient);
  const serverIndex = rustClient && core === "rust"
    ? new ServerIndex({ request: (m, p) => rustClient.requests.raw(m, p), onChanged: (l) => rustClient.requests.onChanged(l) }, {
      key: (u) => uriKey(vscode.Uri.parse(u)),
      include: (k) => { const u = vscode.Uri.parse(k); return model.indexable(u) || isDependencyUri(k, !!vscode.workspace.getWorkspaceFolder(u)); },
      dependency: (k) => isDependencyUri(k, !!vscode.workspace.getWorkspaceFolder(vscode.Uri.parse(k))),
      log: (m) => log.warn(m),
      readDisk: async (k) => { try { return new TextDecoder().decode(await vscode.workspace.fs.readFile(vscode.Uri.parse(k))); } catch { return undefined; } },
      editorTexts: () => new Map(vscode.workspace.textDocuments.filter((d) => !d.isClosed && d.uri.scheme === "file" && d.uri.path.toLowerCase().endsWith(".sysml")).map((d) => [uriKey(d.uri), d.getText()] as const)),
    })
    : undefined;
  if (serverIndex) {
    // A file written outside the editors reaches the server through its watcher: reads and plans wait for it (settled()).
    const w = vscode.workspace.createFileSystemWatcher("**/*.{sysml,kerml}");
    const note = (u: vscode.Uri) => serverIndex.changedOnDisk(uriKey(u));
    context.subscriptions.push(w, w.onDidChange(note), w.onDidCreate(note));
  }
  if (serverIndex) context.subscriptions.push(serverIndex.onDidChange((e) => model.forgetGone(e.uris.filter((u) => !serverIndex.getDocument(u)))));
  /** What the Model view, the Properties view and the element details read. */
  const treeIndex: ModelReader = serverIndex ?? model.index;
  const treeReady = (): Promise<void> => serverIndex?.ready ?? model.ready;
  const compare = core === "compare" && rustClient ? startCompare(model.index, rustClient, (m) => log.info(m)) : undefined;
  const provider = new ModelTreeProvider(treeIndex, undefined, context.workspaceState, model.onDidChangeFolders);
  provider.logger = logger;
  const dnd = new ModelTreeDragAndDrop(treeIndex);
  // With sysml.core rust the Model view is still the one presentation (folders, filters, sorting, diagrams, drag and drop,
  // context actions live in ModelTreeProvider), over the server's model (treeIndex, #536). rustTree is the lazy `model/tree`
  // contract the server is tested through.
  const rustTree = rustClient && core === "rust" ? new RustTreeProvider(new RustModelTree(rustClient.requests)) : undefined;
  const view = vscode.window.createTreeView<ModelNode>(VIEW_ID, { treeDataProvider: provider, dragAndDropController: dnd, canSelectMany: true, showCollapseAll: true });

  // Diagrams read the server's model with sysml.core rust (#618), so opening one builds no TypeScript index.
  const diagramReader = serverIndex ? { get ready() { return serverIndex.ready; }, index: serverIndex } : undefined;
  const diagrams = new DiagramEditorProvider(context.extensionUri, model, (m) => log.warn(m), logger, diagramReader);
  const files = new DiagramFiles();
  const modelHost = new VsCodeModelHost(model, diagrams, files, (m) => log.warn(m), logger, treeIndex);
  const edit = new ModelService(modelHost, logger);
  modelHost.service = edit;
  if (rustClient) diagrams.serverDiagramMs = async (uri) => (await rustClient.requests.raw<{ server_ms: number }>("model/diagram", { uri })).server_ms;
  // With sysml.core rust the Rust server plans the model edits (D133); the apply, save and undo path stays this one.
  if (rustClient) modelHost.dependencyFolders = () => rustClient.dependencyFolders();
  if (rustClient) modelHost.planner = new ServerPlanner((m, p) => rustClient.requests.raw(m, p), () => Object.fromEntries(vscode.workspace.textDocuments.filter((d) => !d.isClosed && d.uri.scheme === "file" && /\.(sysml|kerml)$/i.test(d.uri.path)).map((d) => [d.uri.toString(), d.version])));
  // A server plan is checked against the text the server planned from, not against the (lazy) TypeScript index.
  if (serverIndex) modelHost.serverText = (u) => serverIndex.textOf(u);
  provider.editBlocker = (uri) => edit.blockedReason(uri);
  diagrams.editBlocker = (uri) => edit.blockedReason(uri);
  const actions = new ModelActions(edit, treeIndex, () => diagrams.ui, serverIndex ? undefined : () => model.index, modelHost.serverPreview);
  dnd.drop = {
    libraryFolders: () => modelHost.libraryFolders(),
    move: async (element, owner) => actions.report(await edit.moveMember(element, { owner }), "Moved"),
    refuse: (reason) => diagrams.ui.fail({ ok: false, reason }),
  };
  diagrams.modelActions = actions;
  const requirements = new RequirementsEditor(context.extensionUri, model, edit, actions, () => diagrams.ui, logger, serverIndex ? { get ready() { return serverIndex.ready; }, index: serverIndex } : undefined);
  if (rustClient)
    requirements.exportDocumentText = async (pkg) => {
      const r = await rustClient.requests.raw<ServerToolReply>("sysml/tool", { name: "sysml_read_requirements_document", arguments: { package: pkg, export: true }, trusted: vscode.workspace.isTrusted });
      if (r.isError) throw new Error(r.text);
      return r.text;
    };
  const folders = () => (vscode.workspace.workspaceFolders ?? []).map((f) => ({ name: f.name, fsPath: f.uri.fsPath }));
  const surfaces = new SurfaceTracker((qn) => treeIndex.findByQualifiedName(qn).length > 0);
  const diagramService = new VsCodeDiagramService(diagrams, files, folders, surfaces);
  diagrams.onUserSelection = () => surfaces.noteDiagram();
  requirements.onSelection = (qn) => surfaces.setRequirements(qn);
  provider.selectionsOutsideTree = () => surfaces.outsideTreeSelections;
  const noteTreeSelection = (nodes: readonly ModelNode[], programmatic: boolean) => {
    // A structure-branch entry stands for the element it links to.
    const qns = nodes.flatMap((n) => (isLinkNode(n) ? linkTarget(treeIndex, n)?.element : resolveNode(treeIndex, n))?.qualifiedName ?? []);
    surfaces.setTree(qns, !programmatic);
  };
  /** A text selection the user made (mouse or keyboard); moves made by commands and by the extension are not theirs. */
  const noteTextSelection = async (e: { textEditor: vscode.TextEditor; selections: readonly vscode.Selection[]; kind?: vscode.TextEditorSelectionChangeKind | undefined }): Promise<void> => {
    if (e.kind !== vscode.TextEditorSelectionChangeKind.Mouse && e.kind !== vscode.TextEditorSelectionChangeKind.Keyboard) return;
    const d = e.textEditor.document;
    if (d.uri.scheme !== "file" || !d.uri.path.toLowerCase().endsWith(".sysml")) return;
    const sel = e.selections[0];
    if (!sel) return;
    const key = uriKey(d.uri);
    const version = d.version;
    // Offsets are mapped only once the index holds the text the editor shows.
    await treeReady();
    if (serverIndex) {
      // The server's model follows the editor through document sync; wait for it to hold this text.
      await serverIndex.settled();
      if (serverIndex.getDocument(key)?.text !== d.getText()) return;
    } else if (model.index.getDocument(key)?.text !== d.getText()) {
      if (!model.index.getDocument(key)) return;
      model.index.setDocument(key, d.getText());
    }
    await treeIndex.settled();
    if (d.isClosed || d.version !== version) return;
    const st = textSelectionOf(treeIndex, key, d.offsetAt(sel.active), d.offsetAt(sel.start), d.offsetAt(sel.end));
    if (st) surfaces.setText(st);
  };
  const agent = new AgentIntegration(model, (m) => log.info(m), String(context.extension.packageJSON.version ?? "0.0.1"), diagramService, {
    service: edit,
    isTrusted: () => vscode.workspace.isTrusted,
    diagramUri: (path) => diagramService.uriForPath(path),
  });
  void agent.apply();
  // The in-process read tools (DoDAF generation) read the server's model, not the TypeScript index.
  if (serverIndex) agent.useReader({ get ready() { return serverIndex.ready; }, index: serverIndex });
  // With sysml.core rust the agent channels (Language Model Tools and the MCP server, so the bridge too) send model tools to the server.
  if (rustClient && core === "rust")
    agent.useServer({
      request: (p) => rustClient.requests.raw<ServerToolReply>("sysml/tool", p),
      applyPlan: async (plan) => {
        const r = await edit.applyExternalPlan({ ...plan, ok: true });
        return r.ok ? { ok: true, ...(r.saveError?.unsaved.length ? { unsaved: r.saveError.unsaved } : {}) } : { ok: false, reason: r.reason };
      },
      trusted: () => vscode.workspace.isTrusted,
      ...(serverIndex ? { settled: () => serverIndex.settled() } : {}),
      openDiagrams: () => { const s = diagramService.editorState(); return s.active ? [...s.open, s.active.path] : s.open; },
    });
  if (rustClient)
    rustClient.reverse = {
      // The same apply path as every model edit (`model/plan` plans included): staleness, new files, saved edit, diagrams.
      applyPlan: async ({ plan }) => {
        const r = await edit.applyExternalPlan({ ...plan, ok: true });
        return r.ok ? { ok: true, ...(r.saveError?.unsaved.length ? { unsaved: r.saveError.unsaved } : {}) } : { ok: false, reason: r.reason };
      },
      uiTool: (p) => runUiTool(p, (name, input) => agent.callLocal(name, input)),
    };
  diagrams.revealInTree = (el, cause = "diagram selection", corr) => {
    const node = nodeForElement(treeIndex, el);
    const roots = (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.toString());
    const file = relPath(el.uri, roots);
    if (!node) logEvent(logger, "debug", "tree.reveal.skipped", { reason: "no tree node", cause, qn: el.qualifiedName, file }, corr);
    else if (view.selection[0]?.id === node.id) logEvent(logger, "debug", "tree.reveal.skipped", { reason: "already selected", cause, node: node.id, file }, corr);
    else return provider.revealNode(view, node, (m) => log.warn(m), false, cause, corr, file);
  };

  // A diagram selection follows only into a tree that is showing; it must not open the view (#170).
  diagrams.followInTree = (el, cause = "diagram selection", corr) => {
    const node = nodeForElement(treeIndex, el);
    const roots = (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.toString());
    const skip = (reason: string) => logEvent(logger, "debug", "tree.reveal.skipped", { reason, cause, qn: el.qualifiedName, file: relPath(el.uri, roots) }, corr);
    if (!node) skip("no tree node");
    else if (!view.visible) skip("tree not visible");
    else if (!shouldFollowInTree({ enabled: true, treeVisible: true, selectedNodeId: view.selection[0]?.id, nodeId: node.id })) skip("already selected");
    else return provider.revealNode(view, node, (m) => log.warn(m), true, cause, corr, relPath(el.uri, roots));
  };
  // The tree selection follows into the open diagrams that show it (D118). A tree selection that a diagram selection itself caused is
  // ignored: only that one node, and only briefly. Any other tree selection (a click, a reveal from elsewhere) follows at once.
  const diagramDriven = new DiagramDrivenGuard();
  // A selection the tree restores after a refresh dropped it is not a user selection either: following it would undo a diagram
  // selection made since (Escape, a click elsewhere).
  const restored = new DiagramDrivenGuard();
  const diagramRevealOf = diagrams.revealInTree;
  const diagramFollowOf = diagrams.followInTree;
  // The echo window restarts when the reveal settles: a slow reveal (a loaded machine, a parent chain still being fetched)
  // must not let its own echo through as a user selection.
  const markDriven = (el: Parameters<NonNullable<typeof diagrams.revealInTree>>[0], reveal: void | Promise<void>): Promise<void> => {
    const id = nodeForElement(treeIndex, el)?.id;
    diagramDriven.mark(id);
    const done = (): void => diagramDriven.settled(id);
    return Promise.resolve(reveal).then(done, done);
  };
  // A tree selection that found nothing to select yet (the diagrams' model has not caught up with the tree's, as with
  // sysml.core rust just after a file is written): it follows when that model changes, and a restore of it after a refresh
  // is not ignored, as it was never followed. Only briefly and a few times (PendingFollow), and a selection made in a
  // diagram ends it.
  const unfollowed = new PendingFollow();
  let unfollowedTimer: ReturnType<typeof setTimeout> | undefined;
  diagrams.revealInTree = (...a) => { unfollowed.clear(); return markDriven(a[0], diagramRevealOf?.(...a)); };
  diagrams.followInTree = (...a) => { unfollowed.clear(); return markDriven(a[0], diagramFollowOf?.(...a)); };
  const followTreeSelection = (nodes: readonly ModelNode[]): void => {
    const pending = nodes.length === 1 && nodes[0]!.id === unfollowed.pending;
    if (!pending) unfollowed.clear();
    if (diagramDriven.consume(nodes) || (restored.consume(nodes) && !pending) || !vscode.workspace.getConfiguration("sysml").get<boolean>("tree.selectInDiagrams", true)) return;
    // Nothing to select in: do not read (and, with a lazy model, build) the index the diagrams use.
    if (diagrams.openDocuments().size === 0) return;
    const hits: { uri: string; itemId: string }[] = [];
    for (const n of nodes) {
      const el = resolveNode(diagramReader?.index ?? model.index, n);
      if (!el) continue;
      const sourceOf = (uri: string) => makeSourceMapper(vscode.workspace.getWorkspaceFolder(vscode.Uri.parse(uri))?.uri.toString());
      hits.push(...files.index.showing(el, diagramReader?.index ?? model.index, sourceOf, diagrams.openDocuments()));
    }
    if (!hits.length && nodes.length === 1) {
      unfollowed.missed(nodes[0]!.id);
      // The diagram files' own index has no change event: look again shortly (within the same window and retries).
      if (unfollowedTimer) clearTimeout(unfollowedTimer);
      unfollowedTimer = setTimeout(followUnfollowed, 300);
    } else unfollowed.clear();
    for (const [uri, ids] of selectionForOpenDiagrams(hits, diagrams.openSelections())) diagrams.selectIfOpen(uri, ids);
  };
  const followUnfollowed = (): void => {
    unfollowedTimer = undefined;
    const id = unfollowed.pending;
    if (id === undefined) return;
    if (view.selection.length !== 1 || view.selection[0]!.id !== id) { unfollowed.clear(); return; }
    if (unfollowed.retry(id)) followTreeSelection(view.selection);
  };
  requirements.revealInTree = diagrams.revealInTree;
  requirements.followInTree = diagrams.followInTree;

  view.message = "Loading SysML model…";
  treeReady()
    .catch((e: unknown) => {
      log.error("loading the SysML model failed", e instanceof Error ? e : String(e));
      void showError("SysML: loading the model failed. See the SysML output channel for details.");
    })
    .finally(() => {
      view.message = undefined;
    });
  const newEntry = new NewEntryFlow(provider, view, (m) => log.warn(m), () => {
    provider.setQuery("");
    search.setText("");
  }, (uri) => model.indexFile(uri));
  // A file the extension just created reaches the server through its file watcher; model/changed refreshes the tree.
  const uiDriver = new VsCodeUiDriver({ diagrams, requirements, newEntry: () => newEntry.testApi, tree: { provider, view }, log: (m) => log.info(m), ownCommands: ((context.extension.packageJSON as { contributes?: { commands?: { command: string }[] } }).contributes?.commands ?? []).map((c) => c.command) });
  agent.ui = uiDriver;
  const search = new SearchViewProvider(context.extensionUri, (text) => provider.setQuery(text), () => provider.query);

  const propertiesView = new PropertiesViewProvider(
    context.extensionUri,
    () => ({
      index: treeIndex,
      setProperties: async (el, changes) => actions.report(await edit.setProperties({ element: el }, changes), "Changed properties"),
      redefine: (usage, member) => actions.redefine(usage, { member }),
      navigate: (node) => goToDefinition(treeIndex, node, logger, "properties panel"),
      gone: () => void showError("The element is no longer in the model."),
      stale: () => { void showError("The model changed; showing the current element."); properties.model.resend(); },
      reselect: (node) => properties.model.select(node, "tree"),
    }),
    logger,
  );
  const properties = wirePropertiesView({ index: treeIndex, provider: propertiesView, treeView: view, blocker: (uri) => edit.blockedReason(uri), logger });
  diagrams.onSelectedElement = (el) => properties.selectElement(el);

  context.subscriptions.push(
    properties.disposable,
    vscode.window.registerWebviewViewProvider(PROPERTIES_VIEW_ID, propertiesView, { webviewOptions: { retainContextWhenHidden: true } }),
    log,
    model,
    // With sysml.core rust the server owns text diagnostics; diagram diagnostics stay on the TS core for now.
    ...(core === "rust" ? [] : [registerDiagnostics(model.index)]),
    // Diagram diagnostics lint against the server's index in rust mode (never building the TypeScript one), else the TypeScript index.
    registerDiagramDiagnostics(treeIndex, ...(serverIndex ? [() => serverIndex.ready] : [])),
    promptReloadOnCoreChange(requestedCore),
    ...(rustClient ? [rustClient] : []),
    ...(rustTree ? [rustTree] : []),
    ...(serverIndex ? [serverIndex] : []),
    ...(compare ? [compare] : []),
    agent,
    uiDriver,
    provider,
    view,
    keepSelectionAcrossRefresh(treeIndex, view, provider, (m) => log.warn(m), (n) => restored.mark(n.id), (n) => restored.settled(n.id)),
    view.onDidChangeSelection((e) => followTreeSelection(e.selection)),
    { dispose: () => { if (unfollowedTimer) clearTimeout(unfollowedTimer); unfollowed.clear(); } },
    (diagramReader?.index ?? model.index).onDidChange(followUnfollowed),
    view.onDidChangeSelection((e) => noteTreeSelection(e.selection, provider.takeProgrammatic(e.selection))),
    vscode.window.onDidChangeTextEditorSelection((e) => void noteTextSelection(e)),
    vscode.workspace.onDidCloseTextDocument((d) => surfaces.clearText(uriKey(d.uri))),
    vscode.workspace.onDidDeleteFiles((e) => { for (const f of e.files) surfaces.clearText(uriKey(f)); }),
    ...registerLibraryCommands(),
    view.onDidExpandElement((e) => provider.setExpanded(e.element, true)),
    view.onDidCollapseElement((e) => provider.setExpanded(e.element, false)),
    vscode.window.registerWebviewViewProvider(SEARCH_VIEW_ID, search, { webviewOptions: { retainContextWhenHidden: true } }),
    registerCursorSync(treeIndex, view, provider, (m) => log.warn(m)),
    diagrams,
    requirements,
    files,
    ...registerDiagramCommands({ model, ...(diagramReader ? { reader: diagramReader } : {}), diagrams, files }),
    ...registerModelCommands({ model, ...(serverIndex ? { reader: { get ready() { return serverIndex.ready; }, index: serverIndex } } : {}), actions, diagrams, selection: () => view.selection, blockedReason: (uri) => edit.blockedReason(uri) }),
    ...registerRequirementsCommands({ model, ...(serverIndex ? { reader: { get ready() { return serverIndex.ready; }, index: serverIndex } } : {}), editor: requirements, extensionUri: context.extensionUri, selection: () => view.selection }),
    vscode.window.registerCustomEditorProvider(DIAGRAM_VIEW_TYPE, diagrams, {
      webviewOptions: { retainContextWhenHidden: true },
      supportsMultipleEditorsPerDocument: true,
    }),
    registerDodafCommands(context.extensionUri, agent, () => treeIndex, treeReady),
    registerProjectCommands(rustClient),
    registerCommand("sysml.tree.openRelated", (node?: ModelNode) => goToDefinition(treeIndex, node, logger, "sysml.tree.openRelated command")),
    registerCommand("sysml.goToDefinition", (node?: ModelNode) => goToDefinition(treeIndex, node, logger, "sysml.goToDefinition command")),
    registerCommand("sysml.tree.changeView", async (arg?: unknown) => {
      let filter: TreeFilter | undefined = arg === "elements" || arg === "diagrams" || arg === "all" ? arg : undefined;
      if (filter === undefined) {
        const items: { label: string; description?: string; filter: TreeFilter }[] = [
          { label: "Elements", filter: "elements" },
          { label: "Diagrams", filter: "diagrams" },
          { label: "All", filter: "all" },
        ];
        for (const i of items) if (i.filter === provider.filter) i.description = "current";
        filter = (await diagrams.ui.pick(items, { placeHolder: "Show in the SysML Model view", title: "Show in the SysML Model view" }))?.filter;
      }
      if (filter) await provider.setFilter(filter);
    }),
    registerCommand("sysml.searchUnder", (node?: ModelNode) => {
      const el = node ? resolveNode(treeIndex, node) : undefined;
      if (!el?.qualifiedName) return void showInfo("Select an element in the Model view to search within it.");
      if (el.qualifiedName.includes('"')) return void showInfo("Search Within is not available for a name that contains a double quote.");
      const text = `under:${/\s/.test(el.qualifiedName) ? `"${el.qualifiedName}"` : el.qualifiedName} `;
      provider.setQuery(text);
      search.setText(text);
    }),
    registerCommand("sysml.search.next", () => provider.stepMatch(view, 1, (m) => log.warn(m))),
    registerCommand("sysml.search.previous", () => provider.stepMatch(view, -1, (m) => log.warn(m))),
    ...(core === "rust" ? [] : [vscode.languages.registerWorkspaceSymbolProvider({
      provideWorkspaceSymbols: (query) =>
        workspaceSymbols(model.index, query).map(
          (s) => new vscode.SymbolInformation(s.name, vscode.SymbolKind[s.symbolKind as keyof typeof vscode.SymbolKind] ?? vscode.SymbolKind.Object, s.container, new vscode.Location(vscode.Uri.parse(s.uri), new vscode.Position(s.line, s.column))),
        ),
    })]),
    registerCommand("sysml.tree.clearSearch", () => {
      provider.setQuery("");
      search.setText("");
    }),
    { dispose: () => newEntry.dispose() },
    registerCommand("sysml.tree.newFile", (node?: ModelNode) => newEntry.start("file", node && isFolderNode(node) ? node.uri : newEntryTarget(provider.roots, view.selection))),
    registerCommand("sysml.tree.newFolder", (node?: ModelNode) => newEntry.start("folder", node && isFolderNode(node) ? node.uri : newEntryTarget(provider.roots, view.selection))),
    registerCommand("sysml.tree.refresh", async () => {
      if (model.indexBuilt) await model.rescan();
      if (serverIndex) await serverIndex.reload();
      await provider.refreshAll();
    }),
    provider.onDidChangeQuery((q) => {
      view.description = q ? `Filter: ${q}` : undefined;
    }),
  );
  // Tests read the tree directly; their objects are not the ones VS Code knows, so only `viewGetChildren` records.
  const testProvider = {
    getChildren: (n?: ModelNode) => provider.children(n, false),
    viewGetChildren: (n?: ModelNode) => provider.getChildren(n),
    reveal: (n: ModelNode) => provider.revealNode(view, n, (m) => log.warn(m)),
    getParent: (n: ModelNode) => provider.getParent(n),
    get filter() {
      return provider.filter;
    },
    setFilter: (f: TreeFilter) => provider.setFilter(f),
    getTreeItem: (n: ModelNode) => provider.getTreeItem(n),
    isHanded: (n: ModelNode) => provider.isHanded(n),
    viewKnows: (id: string) => provider.viewKnows(id),
    onDidChangeTreeData: provider.onDidChangeTreeData,
    get ioCalls() {
      return provider.ioCalls;
    },
    get pendingFolderRescans() {
      return provider.pendingFolderRescans;
    },
    get diagramUris() {
      return provider.diagramUris;
    },
    get diagramLog() {
      return provider.diagramLog;
    },
    get query() {
      return provider.query;
    },
    setExpanded: (n: ModelNode, e: boolean) => provider.setExpanded(n, e),
  };
  const markdown = new MarkdownPreview(model, serverIndex ? { index: serverIndex, ready: () => serverIndex.whenReady() } : undefined);
  context.subscriptions.push(markdown);
  // With the server's model the tests read it where they read the TypeScript index (`model.index`, `model.ready`).
  const testModel = serverIndex
    ? new Proxy(model, { get: (t, p) => (p === "index" ? serverIndex : p === "ready" ? serverIndex.ready : Reflect.get(t, p, t) as unknown) })
    : model;
  return { rustClient, compare, rustTree, serverIndex, planCount: () => modelHost.planner?.count ?? 0, indexBuilds: () => model.lazyBuilds, localPlans: () => [...modelHost.localPlans], extendMarkdownIt: (md) => markdown.extendMarkdownIt(md), markdownPreview: markdown, model: testModel, provider: testProvider, view, agent, diagram: diagrams.testApi, dnd, edit, requirements: requirements.testApi, search: { post: (m) => search.handle(m), query: () => provider.query }, properties: { post: (m) => propertiesView.handle(m), state: () => propertiesView.lastState, select: (n) => properties.model.select(n, "tree") }, newEntry: newEntry.testApi, ui: uiDriver, surfaces: { noteTree: (nodes) => noteTreeSelection(nodes, false), noteText: noteTextSelection } };
}

export function deactivate(): void {}


/** Identity of this build of the extension bundle, so development builds with an unchanged version do not share a library cache. */
function bundleId(): string {
  try {
    return createHash("sha256").update(readFileSync(__filename)).digest("hex").slice(0, 16);
  } catch {
    return "unknown";
  }
}
