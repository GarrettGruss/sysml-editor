import { DiagramOutlineProvider } from "./tree/outline-view.js";
import { OpenDocumentSync, type OpenText } from "./client/sync-open-documents.js";
import { DiskChangeNotice } from "./client/disk-change-notice.js";
import { reportMessage, showWarning } from "./ui-messages.js";
import { stat as statFile, readFile as readFileBytes } from "node:fs/promises";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerFormatCommands } from "./client/format-host.js";
import { registerProjectCommands } from "./client/project-commands.js";
import { registerDodafCommands } from "./dodaf/commands.js";
import { registerBuildCommand } from "./diagram/build-command.js";
import * as vscode from "vscode";
import { logEvent, relPath, type Logger, type LogLevel } from "./logger.js";
import { registerCommand } from "./command-events.js";
import { DiagramDrivenGuard, ignoreRestoredSelection, PendingFollow, selectionForOpenDiagrams, shouldFollowInTree } from "./diagram/selection-follow.js";
import { treeRoots } from "./tree/project-roots.js";
import { ModelTreeDragAndDrop, ModelTreeProvider, workspaceFolderEnv, type TreeFilter, VIEW_ID, goToDefinition, goToTarget, registerCursorSync, keepSelectionAcrossRefresh } from "./tree/tree-provider.js";
import { NewEntryFlow, type NewEntryTestApi } from "./tree/new-entry-flow.js";
import { newEntryTarget } from "./tree/new-entry.js";
import { SEARCH_VIEW_ID, SearchViewProvider } from "./tree/search-view.js";
import { placeKey } from "./model-service/properties.js";
import { PROPERTIES_VIEW_ID, PropertiesViewProvider, wirePropertiesView } from "./tree/properties-view.js";
import { registerLibraryCommands } from "./tree/library-commands.js";
import { setNamedProjects, workspaceSourceMapper } from "./diagram/source-mapper.js";
import { isFolderNode, isLinkNode, linkTarget, nodeForElement, resolveNode, type ModelNode } from "./tree/tree-model.js";
import { SurfaceTracker, textSelectionOf } from "./agent-tools/editor-surfaces.js";
import { existsSync } from "node:fs";
import { uriKey } from "./uri-key.js";
import { isLibraryUri } from "./shared/model/library-uri.js";
import { DiagramFiles, openShownPlace, registerDiagramCommands, shownPlaces } from "./diagram/commands.js";
import { VsCodeDiagramService } from "./diagram/agent-service.js";
import { AgentIntegration } from "./agent-integration.js";
import { VsCodeUiDriver } from "./agent-ui-driver.js";
import { DiagramEditorProvider, VIEW_TYPE as DIAGRAM_VIEW_TYPE, type DiagramTestApi } from "./diagram/diagram-editor.js";
import { WorkspaceFiles } from "./client/workspace-files.js";
import { ModelService, STALE_PLAN } from "./model-service/service.js";
import { VsCodeModelHost } from "./model-service/vscode-host.js";
import { ModelActions } from "./model-service/interactive.js";
import { registerModelCommands } from "./model-service/commands.js";
import { RequirementsEditor, type RequirementsTestApi } from "./requirements/editor.js";
import { registerRequirementsCommands } from "./requirements/commands.js";
import { registerDiagramDiagnostics } from "./diagnostics/diagram-publisher.js";
import { MarkdownPreview } from "./markdown/preview.js";
import { showError, showInfo } from "./ui-messages.js";
import { RustTreeProvider } from "./client/model-tree.js";
import { RustModelTree, type TreeNodeDto } from "./client/model-requests.js";
import { ServerPlanner } from "./client/plan-requests.js";
import { runUiTool } from "./client/reverse-requests.js";
import { refusePlan, type ServerToolReply, type SyncReport } from "./client/tool-routing.js";
import { startRustClient, type RustClient } from "./client/index.js";
import { isDependencyUri } from "./client/project-options.js";
import { toolPathToFsPath } from "./agent-paths.js";
import { ModelReaders } from "./client/model-readers.js";
import type { ModelReader } from "./shared/model/reader.js";

/** Returned from `activate` so integration tests can reach the internals. */
export interface TestApi {
  rustClient: RustClient;
  /** The Model view's provider (the server's `model/tree`). */
  rustTree: RustTreeProvider | undefined;
  /** The client's mirror of the server's model: what the Model and Properties views read. */
  serverIndex: ModelReaders | undefined;
  model: WorkspaceFiles;
  provider: Pick<ModelTreeProvider, "getParent" | "filter" | "setFilter" | "getTreeItem" | "isHanded" | "viewKnows" | "onDidChangeTreeData" | "ioCalls" | "pendingFolderRescans" | "diagramUris" | "diagramLog" | "query" | "setExpanded"> & { getChildren: ModelTreeProvider["getChildren"]; viewGetChildren: ModelTreeProvider["getChildren"]; /** The product reveal (an explicit one, held through refreshes). */ reveal(n: ModelNode): Promise<void> };
  view: vscode.TreeView<ModelNode>;
  agent: AgentIntegration;
  diagram: DiagramTestApi;
  /** The Diagram Outline view. */
  outline: DiagramOutlineProvider["testApi"];
  /** How many model/plan requests the Rust planner has sent (rust core only). */
  planCount(): number;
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
  // No sysml binary: the extension cannot run (the error with the install link is shown), there is no fallback (D4).
  const rustClient = startRustClient(context, (m) => log.info(m));
  if (!rustClient) throw new Error("SysML: no sysml binary was found. Set sysml.server.path or install the platform build of the extension.");
  // Every consumer reads the server's model through ModelReaders (one ServerIndex per project).
  const model = new WorkspaceFiles();
  const serverIndex = new ModelReaders({ request: (m, p) => rustClient.requests.raw(m, p), onChanged: (l) => rustClient.requests.onChanged(l) }, {
      // Several projects only when the option is on: one reader, no `project` sent otherwise (D250).
      ...(rustClient.projects ? { listProjects: async () => (await rustClient.listProjects()).models } : {}),
      rootKey: (root) => uriKey(vscode.Uri.file(root)),
      key: (u) => uriKey(vscode.Uri.parse(u)),
      include: (k) => { const u = vscode.Uri.parse(k); return model.indexable(u) || isDependencyUri(k, !!vscode.workspace.getWorkspaceFolder(u)); },
      dependency: (k) => isDependencyUri(k, !!vscode.workspace.getWorkspaceFolder(vscode.Uri.parse(k))),
      log: (m) => log.warn(m),
      readDisk: async (k) => { try { return new TextDecoder().decode(await vscode.workspace.fs.readFile(vscode.Uri.parse(k))); } catch { return undefined; } },
      editorTexts: () => new Map(vscode.workspace.textDocuments.filter((d) => !d.isClosed && d.uri.scheme === "file" && d.uri.path.toLowerCase().endsWith(".sysml")).map((d) => [uriKey(d.uri), d.getText()] as const)),
    });
  {
    // A file written outside the editors reaches the server through its watcher: reads and plans wait for it (settled()).
    const w = vscode.workspace.createFileSystemWatcher("**/*.{sysml,kerml}");
    const note = (u: vscode.Uri) => serverIndex.changedOnDisk(uriKey(u));
    context.subscriptions.push(w, w.onDidChange(note), w.onDidCreate(note));
  }
  if (rustClient.projects) {
    // Folders and manifests change while the server runs (D248): the readers ask for the projects again.
    const manifests = vscode.workspace.createFileSystemWatcher("**/sysml.toml");
    const again = () => void serverIndex.refreshProjects();
    context.subscriptions.push(manifests, manifests.onDidCreate(again), manifests.onDidDelete(again), vscode.workspace.onDidChangeWorkspaceFolders(again));
  }
  /** What the Model view, the Properties view and the element details read. */
  const treeIndex: ModelReader = serverIndex;
  const treeReady = (): Promise<void> => serverIndex.ready;
  const files = new DiagramFiles();
  const outside = (folder: string, projects: readonly string[]): boolean =>
    [...serverIndex.uris(), ...files.index.allUris()].some((u) => u.startsWith(folder + "/") && !projects.some((p) => u.startsWith(p + "/")));
  const shownRoots = (folders: { name: string; uri: string }[]) => treeRoots(folders, serverIndex.projects(), (r) => uriKey(vscode.Uri.file(r)), outside);
  const provider = new ModelTreeProvider(treeIndex, workspaceFolderEnv(shownRoots), context.workspaceState, model.onDidChangeFolders);
  provider.logger = logger;
  // The projects are known once the server answers: the Model view then shows one node for each (D249).
  if (rustClient.projects) {
    let shown = "";
    const check = () => {
      const now = serverIndex.projectCount > 1 || shown ? provider.roots.map((r) => `${r.name}\n${r.uri}`).join("\n\n") : "";
      if (now !== shown) { shown = now; provider.refreshTree(); }
    };
    void serverIndex.whenReady().then(check);
    context.subscriptions.push(serverIndex.onDidChange(check), files.onDidChange(check));
  }
  const dnd = new ModelTreeDragAndDrop(treeIndex);
  // The Model view is still the one presentation (folders, filters, sorting, diagrams, drag and drop,
  // context actions live in ModelTreeProvider), over the server's model (treeIndex, #536). rustTree is the lazy `model/tree`
  // contract the server is tested through.
  const rustTree = new RustTreeProvider(new RustModelTree(rustClient.requests));
  const view = vscode.window.createTreeView<ModelNode>(VIEW_ID, { treeDataProvider: provider, dragAndDropController: dnd, canSelectMany: true, showCollapseAll: true });

  // Diagrams read the server's model (#618), so opening one needs no local index.
  const diagramReader = { get ready() { return serverIndex.ready; }, index: serverIndex };
  const diagrams = new DiagramEditorProvider(context.extensionUri, (m) => log.warn(m), logger, diagramReader);
  diagrams.draggedRows = (handles) => dnd.draggedRows(handles);
  diagrams.panelViews = {
    get: () => context.globalState.get("sysml.diagram.panels", {}),
    save: (v) => void context.globalState.update("sysml.diagram.panels", v),
  };
  const outline = new DiagramOutlineProvider(diagrams);
  context.subscriptions.push(outline, outline.attach());
  const diagramDeps = { reader: diagramReader, diagrams, files };
  const modelHost = new VsCodeModelHost(diagrams, files, (m) => log.warn(m), logger, treeIndex);
  const edit = new ModelService(modelHost, logger);
  modelHost.service = edit;
  diagrams.serverDiagramMs = async (uri) => (await rustClient.requests.raw<{ server_ms: number }>("model/diagram", { uri })).server_ms;
  // The Rust server plans the model edits (D133); the apply, save and undo path stays this one.
  modelHost.dependencyFolders = () => rustClient.dependencyFolders();
  setNamedProjects(() => rustClient.namedProjects());
  modelHost.planner = new ServerPlanner((m, p) => rustClient.requests.raw(m, p), () => Object.fromEntries(vscode.workspace.textDocuments.filter((d) => !d.isClosed && d.uri.scheme === "file" && /\.(sysml|kerml)$/i.test(d.uri.path)).map((d) => [d.uri.toString(), d.version])));
  // A server plan is checked against the text the server planned from, not against a local index.
  modelHost.serverText = (u) => serverIndex.textOf(u);
  provider.editBlocker = (uri) => edit.blockedReason(uri);
  diagrams.editBlocker = (uri) => edit.blockedReason(uri);
  const actions = new ModelActions(edit, treeIndex, () => diagrams.ui, modelHost.serverPreview);
  dnd.drop = {
    libraryFolders: () => modelHost.libraryFolders(),
    move: async (element, owner) => actions.report(await edit.moveMember(element, { owner }), "Moved"),
    refuse: (reason) => diagrams.ui.fail({ ok: false, reason }),
  };
  diagrams.modelActions = actions;
  const requirements = new RequirementsEditor(context.extensionUri, edit, actions, () => diagrams.ui, logger, diagramReader);
  if (rustClient)
    requirements.exportDocumentText = async (pkg, project) => {
      const r = await rustClient.requests.raw<ServerToolReply>("sysml/tool", { name: "sysml_read_requirements_document", arguments: { package: pkg, export: true, ...(project !== undefined ? { project } : {}) }, trusted: vscode.workspace.isTrusted });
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
    // A selection a command placed (Go to Definition) counts too (#854); a move with no kind (an edit, undo) does not.
    if (e.kind !== vscode.TextEditorSelectionChangeKind.Mouse && e.kind !== vscode.TextEditorSelectionChangeKind.Keyboard && e.kind !== vscode.TextEditorSelectionChangeKind.Command) return;
    const d = e.textEditor.document;
    if (d.uri.scheme !== "file" || !d.uri.path.toLowerCase().endsWith(".sysml")) return;
    const sel = e.selections[0];
    if (!sel) return;
    const key = uriKey(d.uri);
    const version = d.version;
    // Offsets are mapped only once the index holds the text the editor shows.
    await treeReady();
    // The server's model follows the editor through document sync; wait for it to hold this text.
    await serverIndex.settled();
    if (serverIndex.getDocument(key)?.text !== d.getText()) return;
    await treeIndex.settled();
    if (d.isClosed || d.version !== version) return;
    const st = textSelectionOf(treeIndex, key, d.offsetAt(sel.active), d.offsetAt(sel.start), d.offsetAt(sel.end));
    if (st) surfaces.setText(st);
  };
  const agent = new AgentIntegration((m) => log.info(m), String(context.extension.packageJSON.version ?? "0.0.1"), diagramService, {
    service: edit,
    isTrusted: () => vscode.workspace.isTrusted,
    diagramUri: (path) => diagramService.uriForPath(path),
  });
  void agent.apply();
  // The in-process read tools (DoDAF generation) read the server's model.
  agent.useReader({ get ready() { return serverIndex.ready; }, index: serverIndex });
  // Files an agent writes from outside are picked up before each tool call (#874).
  const isSysmlFile = (d: vscode.TextDocument): boolean => d.uri.scheme === "file" && /\.(sysml|kerml)$/i.test(d.uri.fsPath);
  const openText = (d: vscode.TextDocument): OpenText => ({ uri: d.uri.toString(), path: d.uri.fsPath, get isDirty() { return d.isDirty; }, text: () => d.getText() });
  const docSync = new OpenDocumentSync({
    documents: () => vscode.workspace.textDocuments.filter((d) => !d.isClosed && isSysmlFile(d)).map(openText),
    stat: async (p) => { try { const s = await statFile(p); return { mtimeMs: s.mtimeMs, ctimeMs: s.ctimeMs, size: s.size }; } catch { return undefined; } },
    readFile: async (p) => { try { return new TextDecoder("utf-8", { fatal: true }).decode(await readFileBytes(p)); } catch { return undefined; } },
    hashFile: async (p) => { try { return createHash("sha256").update(await readFileBytes(p)).digest("hex"); } catch { return undefined; } },
    idle: () => edit.idle(),
    settle: () => serverIndex.settled(),
  });
  // A file with unsaved edits that another program changed on disk: a notice with Compare, Keep Mine and Use the File on Disk (#983).
  const findDoc = (uri: string) => vscode.workspace.textDocuments.find((d) => !d.isClosed && isSysmlFile(d) && d.uri.toString() === uri);
  const diskText = new vscode.EventEmitter<vscode.Uri>();
  const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const diskNotice = new DiskChangeNotice({
    document: (uri) => { const d = findDoc(uri); return d ? openText(d) : undefined; },
    inConflict: (doc) => docSync.inConflict(doc),
    diskSignature: (p) => docSync.diskSignature(p),
    autoSaves: (uri) => vscode.workspace.getConfiguration("files", vscode.Uri.parse(uri)).get<string>("autoSave", "off") !== "off",
    // An edit that waits on a prompt never becomes idle.
    idle: () => Promise.race([edit.idle(), pause(2000)]),
    show: async (text, again) => {
      if (!again) reportMessage("warning", text);
      const pick = await vscode.window.showWarningMessage(text, "Compare", "Keep Mine", "Use the File on Disk");
      return pick === "Compare" ? "compare" : pick === "Keep Mine" ? "keep-mine" : pick === "Use the File on Disk" ? "use-disk" : undefined;
    },
    showGroup: async (text) => {
      reportMessage("warning", text);
      const pick = await vscode.window.showWarningMessage(text, "Review One by One", "Keep Mine");
      return pick === "Review One by One" ? "review" : pick === "Keep Mine" ? "keep-mine" : undefined;
    },
    compare: async (doc) => {
      const uri = vscode.Uri.parse(doc.uri);
      const disk = uri.with({ scheme: "sysml-disk" });
      // A comparison still open from an earlier change must read the file again.
      diskText.fire(disk);
      await vscode.commands.executeCommand("vscode.diff", disk, uri, `${doc.path.replace(/\\/g, "/").split("/").pop()} (file on disk, editor)`);
    },
    // File > Revert acts on the active editor, so it runs only when that is this file. Undo brings the discarded text back.
    useDisk: async (doc) => {
      const d = findDoc(doc.uri);
      if (!d) return;
      const isTab = (t: vscode.Tab | undefined) => t?.input instanceof vscode.TabInputText && t.input.uri.toString() === doc.uri;
      const groups = vscode.window.tabGroups;
      const group = [groups.activeTabGroup, ...groups.all].find((g) => g.tabs.some(isTab));
      await vscode.window.showTextDocument(d, { preserveFocus: false, preview: false, ...(group ? { viewColumn: group.viewColumn } : {}) });
      for (let i = 0; i < 20 && !isTab(groups.activeTabGroup.activeTab); i++) await pause(50);
      if (isTab(groups.activeTabGroup.activeTab) && vscode.window.activeTextEditor?.document === d) await vscode.commands.executeCommand("workbench.action.files.revert");
      for (let i = 0; i < 20 && d.isDirty; i++) await pause(50);
      if (d.isDirty) void showWarning(`${doc.path.replace(/\\/g, "/").split("/").pop()} still has your unsaved edits: the file on disk was not loaded. Open it and run File > Revert File.`);
    },
    sleep: pause,
    now: () => Date.now(),
  });
  // Created too: git and many editors replace a file by deleting it and writing a new one.
  const diskWatcher = vscode.workspace.createFileSystemWatcher("**/*.{sysml,kerml}", false, false, true);
  const diskChanged = (u: vscode.Uri) => { void diskNotice.changed(u.toString()).catch((e: unknown) => log.warn(`checking a file changed on disk failed: ${String(e)}`)); };
  context.subscriptions.push(
    diskText,
    vscode.workspace.registerTextDocumentContentProvider("sysml-disk", { onDidChange: diskText.event, provideTextDocumentContent: async (uri) => { try { return new TextDecoder("utf-8").decode(await readFileBytes(uri.with({ scheme: "file" }).fsPath)); } catch { return ""; } } }),
    diskWatcher,
    diskWatcher.onDidChange(diskChanged),
    diskWatcher.onDidCreate(diskChanged),
  );
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((d) => { if (isSysmlFile(d)) void docSync.noteOpened(openText(d)); }),
    vscode.workspace.onDidSaveTextDocument((d) => { if (isSysmlFile(d)) { diskNotice.forget(d.uri.toString()); void docSync.noteSaved(openText(d)); void edit.followSavedText(uriKey(d.uri)).catch((e: unknown) => log.warn(`following a saved undo failed: ${String(e)}`)); } }),
    vscode.workspace.onDidChangeTextDocument((e) => { if (!e.document.isDirty && isSysmlFile(e.document)) void docSync.noteChanged(openText(e.document)); }),
    vscode.workspace.onDidCloseTextDocument((d) => { diskNotice.forget(d.uri.toString()); docSync.noteClosed(d.uri.toString()); }),
  );
  vscode.workspace.textDocuments.filter(isSysmlFile).forEach((d) => void docSync.noteOpened(openText(d)));
  const syncDocuments = async (): Promise<SyncReport> => {
    const r = await docSync.sync();
    return r.ok ? { conflicts: (r.conflicts ?? []).map((c) => ({ uri: uriKey(vscode.Uri.parse(c.uri)), name: c.path.replace(/\\/g, "/").split("/").pop() ?? c.path })), notComparable: r.notComparable ?? [] } : { refused: r.reason };
  };
  /** The project of the diagram or text the user works in. */
  const activeProject = () => {
    const folders = (vscode.workspace.workspaceFolders ?? []).map((f) => ({ name: f.name, fsPath: f.uri.fsPath }));
    const active = diagramService.editorState().active?.path;
    const fs = active !== undefined ? toolPathToFsPath(folders, active) : vscode.window.activeTextEditor?.document.uri.fsPath;
    const root = fs === undefined ? undefined : serverIndex.projectOf(uriKey(vscode.Uri.file(fs)));
    return serverIndex.projects().find((p) => p.root === root);
  };
  // The agent channels (Language Model Tools and the MCP server, so the bridge too) send model tools to the server.
  agent.useServer({
      request: (p) => rustClient.requests.raw<ServerToolReply>("sysml/tool", p),
      applyPlan: async (plan, opts) => {
        const place = opts?.place ? { diagram: await diagramService.uriForPath(opts.place), ...(opts.created ? { created: opts.created } : {}) } : undefined;
        const r = await edit.applyExternalPlan({ ...plan, ok: true }, { memoryDiagrams: true, ...(place ? { place } : {}) });
        return r.ok ? { ok: true, ...(place ? { placed: r.diagramChange !== undefined } : {}), ...(r.saveError?.unsaved.length ? { unsaved: r.saveError.unsaved } : {}) } : { ok: false, reason: r.reason, ...(r.reason === STALE_PLAN ? { stale: true } : {}) };
      },
      trusted: () => vscode.workspace.isTrusted,
      // Edits queued before (and the open diagrams they change) finish first; then the server must hold the editors' text.
      settled: async () => { await edit.idle(); await serverIndex.settled(); },
      syncDocuments,
      openDiagrams: () => { const s = diagramService.editorState(); return s.active ? [...s.open, s.active.path] : s.open; },
      openContents: () => diagrams.openContents(),
      openFiles: (saved) => diagramService.openContents(saved),
      // Several projects: tools that run here name their project like those in the server (D244), and UI answers say which one they act on.
      projects: () => {
        const folders = (vscode.workspace.workspaceFolders ?? []).map((f) => ({ name: f.name, fsPath: f.uri.fsPath }));
        return {
          projects: serverIndex.projects(),
          folders,
          exists: existsSync,
          projectOfFile: (fs) => serverIndex.projectOf(uriKey(vscode.Uri.file(fs))),
          projectsOfElement: (qn) => [...new Set(serverIndex.findByQualifiedName(qn).flatMap((e) => (isLibraryUri(e.uri) ? [] : (serverIndex.projectOf(e) ?? []))))],
        };
      },
      activeProject,
    });
  if (rustClient)
    rustClient.reverse = {
      // The same apply path as every model edit (`model/plan` plans included): staleness, new files, saved edit, diagrams.
      applyPlan: async ({ tool, plan }) => {
        const refused = await refusePlan(tool, plan, syncDocuments);
        if (refused) return { ok: false, reason: refused };
        const r = await edit.applyExternalPlan({ ...plan, ok: true });
        return r.ok ? { ok: true, ...(r.saveError?.unsaved.length ? { unsaved: r.saveError.unsaved } : {}) } : { ok: false, reason: r.reason };
      },
      uiTool: (p) => runUiTool(p, (name, input) => agent.callHere(name, input)),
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
  // The tree node the open diagrams last followed (a followed tree selection, or a node the diagram selected itself).
  let followedId: string | undefined;
  const selectedIs = (id: string | undefined): boolean => id !== undefined && view.selection.length === 1 && view.selection[0]!.id === id;
  const diagramRevealOf = diagrams.revealInTree;
  const diagramFollowOf = diagrams.followInTree;
  // The echo window restarts when the reveal settles: a slow reveal (a loaded machine, a parent chain still being fetched)
  // must not let its own echo through as a user selection.
  const markDriven = (el: Parameters<NonNullable<typeof diagrams.revealInTree>>[0], reveal: void | Promise<void>): Promise<void> => {
    // Only a reveal that was made has an echo: a skipped one (already selected, tree hidden) must not swallow the next selection.
    const id = nodeForElement(treeIndex, el)?.id;
    // The diagram selected this element itself, so the diagrams are following its node.
    followedId = id;
    if (!reveal) return Promise.resolve();
    diagramDriven.mark(id);
    console.log(`[sel1075] ${Date.now()} reveal start ${id} tree has ${JSON.stringify(view.selection.map((n) => n.id))}`);
    const done = (): void => { console.log(`[sel1075] ${Date.now()} reveal settled ${id} tree has ${JSON.stringify(view.selection.map((n) => n.id))}`); diagramDriven.settled(id, undefined, selectedIs(id)); };
    return Promise.resolve(reveal).then(done, done);
  };
  // A tree selection that found nothing to select yet (the diagrams' model has not caught up with the tree's, as
  // just after a file is written): it follows when that model changes, and a restore of it after a refresh
  // is not ignored, as it was never followed. Only briefly and a few times (PendingFollow), and a selection made in a
  // diagram ends it.
  const unfollowed = new PendingFollow();
  let unfollowedTimer: ReturnType<typeof setTimeout> | undefined;
  diagrams.revealInTree = (...a) => { unfollowed.clear(); return markDriven(a[0], diagramRevealOf?.(...a)); };
  diagrams.followInTree = (...a) => { unfollowed.clear(); return markDriven(a[0], diagramFollowOf?.(...a)); };
  const followTreeSelection = (nodes: readonly ModelNode[]): void => {
    const pending = nodes.length === 1 && nodes[0]!.id === unfollowed.pending;
    if (!pending) unfollowed.clear();
    const restoredEcho = restored.consume(nodes);
    console.log(`[sel1075] ${Date.now()} tree event ${JSON.stringify(nodes.map((n) => n.id))} echo=${diagramDriven.isEcho(nodes)} restored=${restoredEcho} pendingFollow=${pending} followed=${followedId} guard=${JSON.stringify([...(diagramDriven as unknown as { pending: Map<string, object> }).pending])}`);
    if (diagramDriven.consume(nodes) || (ignoreRestoredSelection({ restoredEcho, selection: nodes, followedId }) && !pending) || !vscode.workspace.getConfiguration("sysml").get<boolean>("tree.selectInDiagrams", true)) return;
    // Nothing to select in: do not read (and, with a lazy model, build) the index the diagrams use.
    if (diagrams.openDocuments().size === 0) { followedId = undefined; return; }
    const hits: { uri: string; itemId: string }[] = [];
    for (const n of nodes) {
      const el = resolveNode(diagramReader.index, n);
      if (!el) continue;
      const sourceOf = (uri: string) => workspaceSourceMapper(uri);
      hits.push(...files.index.showing(el, diagramReader.index, sourceOf, diagrams.openDocuments()));
    }
    if (!hits.length && nodes.length === 1) {
      unfollowed.missed(nodes[0]!.id);
      // The diagram files' own index has no change event: look again shortly (within the same window and retries).
      if (unfollowedTimer) clearTimeout(unfollowedTimer);
      unfollowedTimer = setTimeout(followUnfollowed, 300);
    } else unfollowed.clear();
    followedId = nodes.length === 1 && hits.length ? nodes[0]!.id : undefined;
    for (const [uri, ids] of selectionForOpenDiagrams(hits, diagrams.openSelections())) diagrams.selectIfOpen(uri, ids);
  };
  const followUnfollowed = (): void => {
    unfollowedTimer = undefined;
    const id = unfollowed.pending;
    if (id === undefined) return;
    if (view.selection.length !== 1 || view.selection[0]!.id !== id) { unfollowed.clear(); return; }
    console.log(`[sel1075] ${Date.now()} retry follow ${id}`);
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
  });
  // A file the extension just created reaches the server through its file watcher; model/changed refreshes the tree.
  const uiDriver = new VsCodeUiDriver({ reader: diagramReader, diagrams, requirements, newEntry: () => newEntry.testApi, tree: { provider, view }, noteTreeSelection: (nodes) => noteTreeSelection(nodes, false), log: (m) => log.info(m), ownCommands: ((context.extension.packageJSON as { contributes?: { commands?: { command: string }[] } }).contributes?.commands ?? []).map((c) => c.command) });
  agent.ui = uiDriver;
  const search = new SearchViewProvider(context.extensionUri, (text) => provider.setQuery(text), () => provider.query);

  const propertiesView = new PropertiesViewProvider(
    context.extensionUri,
    () => ({
      index: treeIndex,
      setProperties: async (el, changes) => actions.report(await edit.setProperties({ element: el }, changes), "Changed properties"),
      redefine: (usage, member) => actions.redefine(usage, { member }),
      navigate: (node) => goToDefinition(treeIndex, node, logger, "properties panel"),
      openShown: async (el, place) => {
        const hit = shownPlaces(diagramDeps, el).find((h) => placeKey(h) === place);
        if (hit) await openShownPlace(diagramDeps, hit, el);
        else void showError("The element is no longer shown there.");
      },
      gone: () => void showError("The element is no longer in the model."),
      stale: () => { void showError("The model changed; showing the current element."); properties.model.resend(); },
      reselect: (node) => properties.model.select(node, "tree"),
    }),
    logger,
  );
  const properties = wirePropertiesView({ index: treeIndex, provider: propertiesView, treeView: view, blocker: (uri) => edit.blockedReason(uri), shown: { of: (el) => shownPlaces(diagramDeps, el), file: (uri) => vscode.workspace.asRelativePath(vscode.Uri.parse(uri)) }, logger });
  diagrams.onShownChange = () => properties.model.shownChanged();
  void files.ready.then(() => properties.model.shownChanged());
  diagrams.onSelectedElement = (el) => properties.selectElement(el);

  context.subscriptions.push(
    properties.disposable,
    vscode.window.registerWebviewViewProvider(PROPERTIES_VIEW_ID, propertiesView, { webviewOptions: { retainContextWhenHidden: true } }),
    log,
    model,
    // The server owns text diagnostics; diagram diagnostics lint against the server's index.
    registerDiagramDiagnostics(treeIndex, () => serverIndex.ready),
    rustClient,
    rustTree,
    serverIndex,
    agent,
    uiDriver,
    provider,
    view,
    keepSelectionAcrossRefresh(treeIndex, view, provider, (m) => log.warn(m), (n) => restored.mark(n.id), (n) => restored.settled(n.id, undefined, selectedIs(n.id))),
    view.onDidChangeSelection((e) => followTreeSelection(e.selection)),
    { dispose: () => { if (unfollowedTimer) clearTimeout(unfollowedTimer); unfollowed.clear(); } },
    (diagramReader.index).onDidChange(followUnfollowed),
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
    ...registerDiagramCommands(diagramDeps),
    ...registerModelCommands({ reader: diagramReader, actions, diagrams, selection: () => view.selection, blockedReason: (uri) => edit.blockedReason(uri) }),
    ...registerRequirementsCommands({ reader: diagramReader, editor: requirements, extensionUri: context.extensionUri, selection: () => view.selection }),
    vscode.window.registerCustomEditorProvider(DIAGRAM_VIEW_TYPE, diagrams, {
      webviewOptions: { retainContextWhenHidden: true },
      supportsMultipleEditorsPerDocument: true,
    }),
    registerDodafCommands(context.extensionUri, agent, () => treeIndex, treeReady),
    registerBuildCommand(agent, (p) => diagramService.uriForPath(p), (project) => { const f = project ?? vscode.workspace.workspaceFolders?.[0]?.uri.fsPath; return f ? { command: rustClient.command, folder: f } : undefined; }, async () => {
      const all = serverIndex.projects().flatMap((p) => (p.root === null ? [] : [p.root]));
      if (all.length < 2) return { project: undefined };
      const open = activeProject()?.root;
      const root = open ?? (await vscode.window.showQuickPick(all.map((r) => ({ label: serverIndex.projectNameOf(r) ?? r, description: r })), { title: "Project to build the diagrams of" }))?.description;
      return root === undefined ? undefined : { project: root };
    }),
    registerProjectCommands(rustClient),
    registerFormatCommands(rustClient, async () => { const r = await syncDocuments(); return r.refused ? { refused: r.refused } : {}; }),
    registerCommand("sysml.tree.openRelated", (node?: ModelNode) => goToDefinition(treeIndex, node, logger, "sysml.tree.openRelated command")),
    registerCommand("sysml.goToDefinition", (arg?: ModelNode | string) => goToDefinition(treeIndex, goToTarget(treeIndex, arg), logger, "sysml.goToDefinition command")),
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
    registerCommand("sysml.tree.clearSearch", () => {
      provider.setQuery("");
      search.setText("");
    }),
    { dispose: () => newEntry.dispose() },
    registerCommand("sysml.tree.newFile", (node?: ModelNode) => newEntry.start("file", node && isFolderNode(node) ? node.uri : newEntryTarget(provider.roots, view.selection))),
    registerCommand("sysml.tree.newFolder", (node?: ModelNode) => newEntry.start("folder", node && isFolderNode(node) ? node.uri : newEntryTarget(provider.roots, view.selection))),
    registerCommand("sysml.tree.refresh", async () => {
      await serverIndex.reload();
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
  const markdown = new MarkdownPreview({ index: serverIndex, ready: () => serverIndex.whenReady() });
  context.subscriptions.push(markdown);
  // With the server's model the tests read it through `model.index` and `model.ready`.
  const testModel = new Proxy(model, { get: (t, p) => (p === "index" ? serverIndex : p === "ready" ? serverIndex.ready : Reflect.get(t, p, t) as unknown) });
  return { rustClient, rustTree, serverIndex, planCount: () => modelHost.planner?.count ?? 0, extendMarkdownIt: (md) => markdown.extendMarkdownIt(md), markdownPreview: markdown, model: testModel, provider: testProvider, view, agent, diagram: diagrams.testApi, outline: outline.testApi, dnd, edit, requirements: requirements.testApi, search: { post: (m) => search.handle(m), query: () => provider.query }, properties: { post: (m) => propertiesView.handle(m), state: () => propertiesView.lastState, select: (n) => properties.model.select(n, "tree") }, newEntry: newEntry.testApi, ui: uiDriver, surfaces: { noteTree: (nodes) => noteTreeSelection(nodes, false), noteText: noteTextSelection } };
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
