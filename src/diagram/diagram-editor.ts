/**
 * The `.sysmld` custom editor: the VS Code adapter around `DiagramState`. Layout and drawing
 * happen in the webview (design D7); this file only owns documents, messages and files.
 */
import { layoutSaid } from "./layout-routes.js";
import { crossingStore } from "./crossing-store.js";
import { commandDone, edgeName, elementName, itemsName, propertiesDone, shortNode } from "./spoken.js";
import { lastNames } from "../shared/model/names.js";
import { badConnectIntent } from "./intent-check.js";
import { looksLikeShorthand } from "../shared/edit/shorthand.js";
import { relationshipKinds } from "../shared/edit/relationship-kinds.js";
import { stateActionOf } from "../shared/edit/behavior.js";
import { chooseKind } from "../tree/create-relationship.js";
import { randomBytes } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { sidecarResolverCache } from "./allocation-lines.js";
import { describeWebviewMessage, logEvent, newId, noopLogger, relPath, startTimer, type Logger } from "../logger.js";
import * as vscode from "vscode";
import { interactionOf, isStateKind, isStateNode, isSynthetic, participantName, virtualNode } from "../shared/model/behavior.js";
import { isInheritedIn } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { elementFor, missingFrom, readerFor, type ModelReader } from "../shared/model/reader.js";
import { type Element } from "../shared/model/types.js";
import type { ModelActions } from "../model-service/interactive.js";
import { showFailure } from "../model-service/vscode-host.js";
import type { OpFailure, OpResult } from "../model-service/service.js";
import { commonOwner, type Target } from "../model-service/service.js";
import { nameProblem, typeCandidates } from "../model-service/support.js";
import { readSettled } from "./read-settled.js";
import { elementOfRowAddress } from "./row-address.js";
import { createDiagramFile, writeDiagramFile, writeExistingDiagramFile } from "./write-uri.js";
import { exportWithinLimit, IMAGE_TOO_LARGE, MAX_IMAGE_BYTES, RenderQueue } from "./agent-guards.js";
import { addElement, addElements, rootProblem } from "./create.js";
import { copyNodes, pasteNodes, type DiagramClip } from "./clipboard.js";
import { RELATED_LABELS, displayRelated, memberChoices, missingRelated, setMembers, FREE_KINDS, type RelatedKind } from "./related.js";
import { GROUP_COMMANDS, groupCommand, type GroupChange } from "./group-commands.js";
import { applyGroups } from "./groups.js";
import { applyAutoLayout, applyBoxPatches, applyDiagramStyle, applyEdgeLayout, materializePins, removeItems } from "./edits.js";
import { STYLE_COMMANDS, styleCommand } from "./style-commands.js";
import { setNodeFlag } from "./visibility.js";
import { VISIBILITY_COMMANDS, visibilityCommand } from "./visibility-commands.js";
import { activeAspect, applyAspect, applyCompartments, applyFramePart, aspectsOf, deleteAspect, saveAspect } from "./style.js";
import { defaultNameFor } from "./naming.js";
import { directedKind } from "./authoring.js";
import { listElements, relinkCandidates } from "./new-diagram.js";
import { NavHistory } from "./nav-history.js";
import { followRenames, originAfterGoUp, Origins } from "./origins.js";
import { drillContext, insideCandidates, insideOf, openedNode, parentOf, pathOf, type Origin, type PathLevel } from "./inside.js";
import type { DiagramFileIndex } from "./diagram-index.js";
import { draggedOf, type Dragged, type InsideState, type RelationsState } from "./protocol.js";
import { connectionsOf, insideLine, openInsideAnswer, relationshipGroups } from "./connections.js";
import { shownInOthers } from "./shown-in.js";
import type { BarSummary, DiagramCommand, DiagramEdit, HostToWebview, ModelIntent, NodeCommand, PanelView, PngTheme, TestGesture, WebviewToHost } from "./protocol.js";
import type { DragReport } from "../ui-gestures.js";
import { applyUpdates, relink, type ReferenceUpdate } from "./reconcile.js";
import { OpenPhases } from "./open-phases.js";
import { noLanesReason } from "./lane-plan.js";
import { type ViewModel, buildViewModel } from "./view-model.js";
import { workspaceSourceMapper } from "./source-mapper.js";
import { resolveDiagram, resolveReference, shadowedBy } from "./resolve.js";
import { HostTurns } from "./selection-turns.js";
import { referenceKey } from "../shared/reference-key.js";
import { type Edit, DiagramState, decideSave, followRename, forceChange, hashViewModel, noteExternalChange, owedText, refresh, unforceChange, forceOnText } from "./session.js";
import { dropEntriesChange, type DiagramChange } from "../model-service/diagram-changes.js";
import type { DiagramDocument as FileDoc, DiagramDocument as DiagramFile, DiagramProblem, ElementReference } from "../shared/diagram-format.js";
import { parseDiagram, serializeDiagram, VERSION_2_MESSAGE } from "../shared/diagram-format.js";
import { withoutGroupMembers } from "../shared/diagram-groups.js";
import { baseOf, plannedFollow, structuralChange } from "./planned-change.js";
import { reportMessage, showError, showInfo, showWarning } from "../ui-messages.js";
import { runGestureReportingDrops } from "./gesture-drop.js";

export const VIEW_TYPE = "sysml.diagram";
const REFRESH_DEBOUNCE_MS = 50;
const REQUEST_TIMEOUT_MS = 30_000;
export const MAX_DROPPED_NAMES = 200;
const RENDER_TIMEOUT_MS = 20_000;
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((i): i is string => typeof i === "string") : []);

const decoder = new TextDecoder();
const encoder = new TextEncoder();

/** The questions the editor asks the user; replaced in tests, which cannot click a quick pick. */
export interface DiagramUi {
  pick<T extends vscode.QuickPickItem>(items: readonly T[], options: vscode.QuickPickOptions): Promise<T | undefined>;
  input(options: vscode.InputBoxOptions): Promise<string | undefined>;
  /** A modal confirmation; true when the user chose `action`. */
  confirm(message: string, detail: string, action: string): Promise<boolean>;
  /** Show a refused or failed model edit, with "Go to error" or "Go to Definition" when it offers them. */
  fail(failure: OpFailure): Promise<void>;
  /** Several choices, those with `picked` ticked first; the ticked ones as chosen, or undefined when cancelled. */
  pickMany<T extends vscode.QuickPickItem>(items: readonly T[], options: vscode.QuickPickOptions): Promise<T[] | undefined>;
  /** A plain message (nothing to do, a result worth telling). */
  notify(message: string): void;
  /** A message with action buttons; resolves to the chosen action, or undefined when dismissed. */
  choose(message: string, actions: readonly string[], detail?: string): Promise<string | undefined>;
  /** Ask where to save a new diagram whose intended path is taken. */
  saveAs(suggested: vscode.Uri): Promise<vscode.Uri | undefined>;
  /** Ask where to save the diagram image; the extension (`.png` or `.svg`) picks the format. */
  saveImage(suggested: vscode.Uri): Promise<vscode.Uri | undefined>;
  /** Ask where to save an exported file (the requirements matrix). */
  saveFile(suggested: vscode.Uri | undefined, title: string, filters: Record<string, string[]>): Promise<vscode.Uri | undefined>;
  /** An error the user must see (an image that could not be written). */
  error(message: string): void;
}

export const defaultUi: DiagramUi = {
  pick: (items, options) => Promise.resolve(vscode.window.showQuickPick(items, options)),
  input: (options) => Promise.resolve(vscode.window.showInputBox(options)),
  pickMany: async (items, options) => {
    const r = await vscode.window.showQuickPick(items, { ...options, canPickMany: true });
    return r ? [...r] : undefined;
  },
  notify: (message) => void showInfo(message),
  fail: (f) => showFailure(f),
  choose: (message, actions, detail) => Promise.resolve(detail ? vscode.window.showWarningMessage(message, { modal: true, detail }, ...actions) : vscode.window.showWarningMessage(message, ...actions)),
  confirm: async (message, detail, action) => (await vscode.window.showWarningMessage(message, { modal: true, detail }, action)) === action,
  saveAs: async (suggested) => Promise.resolve(vscode.window.showSaveDialog({ defaultUri: suggested, filters: { "SysML diagram": ["sysmld"] }, title: "Save Diagram" })),
  saveImage: async (suggested) => Promise.resolve(vscode.window.showSaveDialog({ defaultUri: suggested, filters: { PNG: ["png"], SVG: ["svg"] }, title: "Save Diagram as Image" })),
  saveFile: async (suggested, title, filters) => Promise.resolve(vscode.window.showSaveDialog({ ...(suggested ? { defaultUri: suggested } : {}), filters, title, saveLabel: title })),
  error: (message) => void showError(message),
};

export class SysmlDiagramDocument implements vscode.CustomDocument {
  readonly changed = new vscode.EventEmitter<void>();
  /** Ids selected in the editor, as last reported by the webview. */
  selection: string[] = [];
  /** Correlation id of the diagram session, set when its editor is resolved. */
  logId?: string;
  /** Kind and root at the last render, to notice a change that concerns the other open diagrams (D187). */
  insideRoot?: string;
  /** Ids to select once the next render has reached the webview. */
  pendingSelect?: string[];
  /** Resolvers of callers waiting for the webview's answer to an Auto-layout command. */
  layoutWaiters: Array<() => void> = [];
  /** The edit that the next Auto-layout belongs to (turning swimlanes on or off). */
  joinLayout?: Edit;
  /** While an agent layout waits: decides whether the webview's Auto-layout result is applied (false: rejected, nothing changes, #769). */
  layoutGate?: (next: FileDoc, bar?: BarSummary) => boolean;
  /** The bar of the last Auto-layout result (D217). */
  layoutBar?: BarSummary;
  /** The bar of the last drawing in a render-only panel (D217). */
  drawnBar?: BarSummary;
  /** Whether the root has been checked against the kind since the document was opened. */
  rootChecked = false;
  /** Count of webview model edits dropped for a stale generation; a driven gesture compares it to report the drop. */
  droppedModelEdits = 0;
  /** A new diagram that has no file yet (D37): its URI is the intended path, it is written when saved. */
  pending = false;
  /** The generated text of a pending diagram, for Revert. */
  initialText = "";
  /** Own writes of the file in flight (state.disk already has their text); file watcher events during them are stale. */
  writing = 0;
  /** Set when a watcher event was skipped during an own write: the file is read once more afterwards. */
  recheck?: () => void;
  /** Model edits that are in memory but not in the file, because it was deleted (#1040): written when the file comes back as it was. */
  unwritten: ((d: FileDoc) => FileDoc)[] = [];
  private readonly disposables: vscode.Disposable[] = [];
  /**
   * `key` names the document's panels; it is the URI for a document open in an editor. A `renderOnly` document backs a
   * short-lived panel that only produces an image: it never writes files, edits or follows the selection.
   */
  constructor(readonly uri: vscode.Uri, readonly state: DiagramState, readonly key: string = uri.toString(), readonly renderOnly = false) {}
  onDispose(...d: vscode.Disposable[]): void {
    this.disposables.push(...d);
  }
  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.changed.dispose();
  }
}

interface Panel {
  panel: vscode.WebviewPanel;
  ready: boolean;
  /** Which page is loaded (diagram or error page, with the problems shown), so it is rebuilt when that changes. */
  pageKey?: string;
  /** Hash of the last view model posted. */
  lastHash?: string;
  /** Node or edge id under the pointer, as last reported by this panel's webview. */
  hover?: string;
  /** The levels of the path last sent in `inside`, for `openLevel`. */
  levels?: PathLevel[];
  /** Correlation id of this diagram session; on every log line from it. */
  logId: string;
  /** Measures the open from resolveCustomEditor; undefined once `rendered` was logged. */
  phases?: OpenPhases;
  /** Kept after `ready` to time the first drawing (`rendered`). */
  sinceOpen?: OpenPhases;
  /** The resolved line of diagram.open is logged once. */
  resolvedLogged?: boolean;
  /** The model finished loading (the first render may resolve). */
  modelReady?: boolean;
  /** Ids selected in this panel, as last reported. */
  selection: string[];
  /** The edit of a name or description field that is open in this panel; made when the tab is closed (#1059). */
  draft?: ModelIntent;
  /** Who selected last, the page or the extension. */
  turns: HostTurns;
  /** A row of a compartment (the qualified name of its element) or the description of the selected node, when that is what the user selected (#1034). */
  row?: { row?: string; doc?: true };
  /** The page finished its first drawing: `inside` is not sent before that (D187). */
  drawn?: boolean;
  /** The last `inside` sent, to leave out one that says the same. */
  lastInside?: string;
  /** The last `relations` sent, likewise. */
  lastRelations?: string;
  /** What the page's live region last said (D195). */
  lastAnnouncement?: string;
  /** What to select, reveal and focus once this panel has its first render (D186). */
  pendingShow?: Shown;
}

/** How a tab that Open Inside or Go Up opened is shown: this tab only, never another tab of the same diagram. */
interface Shown { ids: string[]; reveal?: boolean; focus?: boolean }

interface Pending {
  resolve(m: WebviewToHost): void;
  reject(e: Error): void;
}

export interface DiagramTestApi {
  /** Phases of the latest open (D104): the `webview-ready` fields and, once drawn, the webview's `rendered` times. */
  openTiming(uri: vscode.Uri): { ready: Record<string, number>; rendered?: { layout_ms: number; render_ms: number; total_ms: number } } | undefined;
  /** Closes every editor and forgets the open timings. */
  closeAll(): Promise<void>;
  open(uri: vscode.Uri): Promise<void>;
  metrics(uri: vscode.Uri): Promise<Extract<WebviewToHost, { type: "metricsResult" }>>;
  /** Base64 PNG of the diagram. */
  png(uri: vscode.Uri): Promise<string>;
  /** Base64 PNG of the editor appearance (selection and handles included) in a fixed dark palette. */
  pngEditor(uri: vscode.Uri): Promise<string>;
  /** Base64 PNG of the editor window with the palette and properties panel, in the editor's own theme (light or dark). */
  pngWindow(uri: vscode.Uri, theme: "editor-dark" | "editor-light"): Promise<string>;
  /** Replays a gesture in the webview as DOM events; resolves when it has been handled. */
  gesture(uri: vscode.Uri, g: TestGesture): Promise<{ move?: DragReport } | void>;
  /** Replaces the questions the editor asks the user. */
  setUi(ui: Partial<DiagramUi> | undefined): void;
  /** The value of the `sysml.diagramSelection` context key (the selection size of the active diagram). */
  selectionKey(): number;
  /** The diagram editor that is active now. */
  activeUri(): string | undefined;
  /** Open Inside, Go Up or a path level is still running (a chooser waiting for its answer counts). */
  drilling(): boolean;
  /** How many such steps were started; a gesture that started one did so before its result arrived. */
  drillCount(): number;
  /** The drill-down state the page of this diagram last got (path, Go Up, markers, unsaved), when it has one. */
  inside(uri: vscode.Uri): InsideState | undefined;
  /** The id the panel's webview last reported under the pointer. */
  hoverOf(uri: vscode.Uri): string | undefined;
  /** Writes the in-memory document in canonical form, as Save would. */
  save(uri: vscode.Uri): Promise<void>;
  /** Applies a move of nodes as one user edit (undoable, dirties the document). */
  edit(uri: vscode.Uri, moves: { id: string; x: number; y: number }[]): void;
  state(uri: vscode.Uri): { errorPage: boolean; dirty: boolean; pending: boolean; problems: DiagramProblem[]; doc?: DiagramFile };
  errors(): string[];
  /** Runs a model intent as if the webview had sent it (the rename, delete and add the editor offers). */
  intent(uri: vscode.Uri, intent: ModelIntent): Promise<void>;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export class DiagramEditorProvider implements vscode.CustomEditorProvider<SysmlDiagramDocument>, vscode.Disposable {
  private readonly _onDidChange = new vscode.EventEmitter<vscode.CustomDocumentEditEvent<SysmlDiagramDocument> | vscode.CustomDocumentContentChangeEvent<SysmlDiagramDocument>>();
  readonly onDidChangeCustomDocument = this._onDidChange.event;
  private readonly _onOutline = new vscode.EventEmitter<void>();
  /** The diagram on show, its drawing or its selection may have changed: the Diagram Outline follows (D197). */
  readonly onDidChangeOutline = this._onOutline.event;
  private readonly docs = new Map<string, SysmlDiagramDocument>();
  /** The uri a diagram was opened at, to where its file was moved or renamed since: a model edit made for the old path goes there, also when the editor there has closed (#1048). */
  private readonly moved = new Map<string, string>();
  private readonly panels = new Map<string, Set<Panel>>();
  private readonly pending = new Map<number, Pending>();
  private readonly subs: vscode.Disposable[] = [];
  private readonly errorLog: string[] = [];
  private requestId = 0;
  /** The diagram panel that was active last, for when the active tab is not a diagram (the user is in the chat). */
  private lastActive?: { doc: SysmlDiagramDocument; p: Panel };
  private renderCount = 0;
  /** New diagrams waiting to be opened with no file: intended URI to generated text (D37). */
  private readonly newDocs = new Map<string, string>();
  private timer?: ReturnType<typeof setTimeout>;
  private baseUi: DiagramUi = defaultUi;
  /** A layer over the questions asked of the user: the agent UI driver answers them while an agent drives the window (D57). */
  uiLayer?: (base: DiagramUi) => DiagramUi;
  get ui(): DiagramUi { return this.uiLayer ? this.uiLayer(this.baseUi) : this.baseUi; }
  set ui(v: DiagramUi) { this.baseUi = v; }
  /** The elements the rows of the last drag from the Model tree stand for (set by the extension). */
  draggedRows?: (handles: readonly string[]) => readonly Dragged[];
  /** Called when a node is selected in a diagram and the tree should follow (set by the extension). */
  revealInTree?: (element: Element, cause?: string, corr?: string) => void | Promise<void>;
  /** Select the element in the tree when a diagram selection changes, without opening the view or an editor (#170). */
  followInTree?: (element: Element, cause?: string, corr?: string) => void | Promise<void>;
  /** The element of the last node selected in a diagram (feeds the Properties view, D98). */
  onSelectedElement?: (element: Element) => void;
  /** A diagram file or an open diagram changed: other views that say where an element is shown look again. */
  onShownChange?: () => void;
  /** Why a document cannot be edited (library aside); nodes of such elements are locked in the view model. Set by the extension. */
  editBlocker?: (uri: string) => string | undefined;
  /** Model edits (palette, connection tool, delete from model, rename, properties); set by the extension. */
  modelActions?: ModelActions;

  /** Where Open Inside came from, by tab (D185). */
  private readonly origins = new Origins();
  /** The diagram files, for what is inside an element (set by the extension): the index and its change event (D187). */
  drillFiles?: { readonly index: DiagramFileIndex; readonly ready: Promise<void>; readonly onDidChange: vscode.Event<void> };
  /** Open Inside and Go Up for a diagram, for the messages of its webview; set where the commands are registered. */
  drill?: {
    openInside(doc: SysmlDiagramDocument, nodeId: string | undefined, column: vscode.ViewColumn): Promise<void>;
    goUp(doc: SysmlDiagramDocument, column: vscode.ViewColumn): Promise<void>;
    shownIn(doc: SysmlDiagramDocument, element: Element): Promise<void>;
    /** A Shown in row: the diagram that shows the element with its node selected, or the requirements table. */
    openShown(doc: SysmlDiagramDocument, hit: { diagram?: string; itemId?: string; table?: string; element?: string }, column: vscode.ViewColumn): Promise<void>;
    level(doc: SysmlDiagramDocument, level: PathLevel, next: PathLevel | undefined, column: vscode.ViewColumn): Promise<void>;
    /** A row of Connected to or Flows: open a diagram that shows the element (else the part it lies in), selected and in view (D188). */
    showRelation(doc: SysmlDiagramDocument, qualifiedNames: readonly string[], column: vscode.ViewColumn): Promise<void>;
  };
  private readonly insideTimers = new Map<string, ReturnType<typeof setTimeout>>();

  /** What the diagrams read: the server's model. */
  private get readIndex(): ModelReader { return this.reader.index; }
  /** The model of the project that holds the diagram's file: a diagram resolves there, dependencies included (D243). */
  private ix(doc: { uri: vscode.Uri }): ModelReader { return readerFor(this.reader.index, doc.uri.toString()); }
  private get readReady(): Promise<void> { return this.reader.ready; }

  /** The user's palette and Properties choices, for all diagrams and across restarts (D199); set by the extension. */
  panelViews?: { get(): PanelView; save(view: PanelView): void };

  constructor(private readonly extensionUri: vscode.Uri, private readonly log: (m: string) => void = () => {}, private readonly logger: Logger = noopLogger, private readonly reader: { readonly ready: Promise<void>; readonly index: ModelReader }) {
    this.subs.push(this.readIndex.onDidChange(() => this.scheduleRefresh()), this._onDidChange, this._onOutline);
    const sync = () => this.syncActive();
    this.subs.push(vscode.window.tabGroups.onDidChangeTabs(sync), vscode.window.tabGroups.onDidChangeTabGroups(sync));
    // A tab group with no tab left (closed, or emptied) forgets its Back and Forward entries.
    this.subs.push(vscode.window.tabGroups.onDidChangeTabs(() => this.history.retain(vscode.window.tabGroups.all.filter((g) => g.tabs.length > 0).map((g) => String(g.viewColumn)))));
    // A diagram the user came from is still that diagram after a rename or move of its file or folder (D185).
    this.subs.push(vscode.workspace.onDidRenameFiles((e) => {
      const renamed = (uri: string): string | undefined => {
        for (const f of e.files) {
          const old = f.oldUri.toString();
          if (uri === old || uri.startsWith(old + "/")) return f.newUri.toString() + uri.slice(old.length);
        }
        return undefined;
      };
      // A second move goes on from where the first one led, and moving the file back ends it.
      for (const [key, at] of [...this.moved]) {
        const to = renamed(at);
        if (to === key) this.moved.delete(key);
        else if (to !== undefined) this.moved.set(key, to);
      }
      for (const key of this.docs.keys()) {
        const to = renamed(key);
        if (to !== undefined && to !== key && !this.moved.has(key)) this.moved.set(key, to);
      }
      this.moveOrigins(renamed);
    }));
    sync();
  }

  /** The column of the active editor group: where a command without a panel of its own works. */
  activeColumn(): vscode.ViewColumn {
    return vscode.window.tabGroups.activeTabGroup.viewColumn;
  }

  /** The tab of a diagram in one editor group. The same diagram can be open in several groups, each with its own origin. */
  private panelAt(uri: string, column: vscode.ViewColumn): Panel | undefined {
    return [...(this.panels.get(uri) ?? [])].find((p) => p.panel.viewColumn === column);
  }

  /** Where the user came from in the tab of `uri` in `column` (D185). */
  originAt(uri: string, column: vscode.ViewColumn): Origin | undefined {
    const p = this.panelAt(uri, column);
    return p && this.origins.get(p);
  }

  private moveOrigins(renamed: (uri: string) => string | undefined): void {
    for (const set of this.panels.values()) for (const p of set) {
      const origin = this.origins.get(p);
      if (origin) this.origins.set(p, followRenames(origin, renamed));
    }
    this.refreshInside();
  }

  /** The in-memory content of the diagrams that are open, for finding which diagrams show an element. */
  openDocuments(): Map<string, FileDoc> {
    const out = new Map<string, FileDoc>();
    for (const [uri, d] of this.docs) if (d.state.doc) out.set(uri, d.state.doc);
    return out;
  }

  /** The current selection of each open diagram, by URI. */
  openSelections(): Map<string, string[]> {
    const out = new Map<string, string[]>();
    for (const [uri, d] of this.docs) if (d.state.doc) out.set(uri, [...d.selection]);
    return out;
  }

  /** The tree selection follows into an open diagram (D118): selects the nodes there. Selection only; no save, no layout change. */
  selectIfOpen(uri: string, ids: string[]): void {
    const doc = this.docs.get(uri);
    if (doc) this.selectIds(doc, ids, true);
  }

  /**
   * The context keys of the diagram commands and of the outline. VS Code reports the tab of a diagram before it asks for the document, so
   * the tab events alone leave `sysml.diagramActive` false for a diagram that was just opened: `openCustomDocument` calls this too.
   */
  private syncActive(): void {
    void vscode.commands.executeCommand("setContext", "sysml.diagramActive", this.activeDocument() !== undefined);
    void vscode.commands.executeCommand("setContext", "sysml.diagramVisible", this.outlinedDocument() !== undefined);
    this.syncSelectionKey();
  }

  /** The diagram the outline is about: the active one, else the last active one that is still visible, else any visible one (D197). */
  private outlinedDocument(): SysmlDiagramDocument | undefined {
    const active = this.activeDocument();
    if (active) return active;
    const last = this.lastActive;
    if (last && this.panels.get(last.doc.key)?.has(last.p) && last.p.panel.visible) return last.doc;
    for (const [key, doc] of this.docs) if ([...(this.panels.get(key) ?? [])].some((p) => p.panel.visible)) return doc;
    return undefined;
  }

  /** What the Diagram Outline shows, and what is selected in it. No `viewModel`: the diagram is not drawn (yet), or its file cannot be read. */
  outlineState(): { key: string; viewModel?: ViewModel; selection: readonly string[] } | undefined {
    const doc = this.outlinedDocument();
    if (!doc) return undefined;
    const viewModel = doc.state.doc ? doc.state.viewModel : undefined;
    return { key: doc.key, ...(viewModel ? { viewModel } : {}), selection: doc.selection };
  }

  /** Rows of the Diagram Outline of diagram `key` were chosen: select the items there and bring them into view. The focus stays in the outline. */
  selectFromOutline(key: string, ids: string[]): void {
    const doc = this.docs.get(key);
    if (!doc || !ids.length) return;
    this.onSelected?.();
    this.onUserEvent?.("selection", ids[0]);
    this.onUserSelection?.();
    doc.selection = ids;
    doc.pendingSelect = undefined;
    this.syncSelectionKey();
    for (const p of this.panels.get(doc.key) ?? []) {
      if (!p.ready || p.lastHash === undefined) { p.pendingShow = { ids, reveal: true }; continue; }
      p.selection = ids;
      p.row = undefined;
      this.scheduleRelations(doc, p);
      this.post(p, { type: "select", ids, reveal: true, ...p.turns.ask() });
    }
    this.followSelection(doc);
  }

  /** The diagram document shown in the active editor group, if any. */
  activeDocument(): SysmlDiagramDocument | undefined {
    const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
    return input instanceof vscode.TabInputCustom && input.viewType === VIEW_TYPE ? this.docs.get(input.uri.toString()) : undefined;
  }

  private selectionKey = 0;

  /** Align needs two selected nodes and distribute three: the commands' `enablement` reads this key. */
  private syncSelectionKey(): void {
    this.selectionKey = this.activeDocument()?.selection.length ?? 0;
    void vscode.commands.executeCommand("setContext", "sysml.diagramSelection", this.selectionKey);
    this._onOutline.fire();
  }

  dispose(): void {
    clearTimeout(this.timer);
    for (const t of this.insideTimers.values()) clearTimeout(t);
    this.insideTimers.clear();
    for (const s of this.subs) s.dispose();
  }

  // ---- documents -------------------------------------------------------------------------

  /** Open a new diagram without writing it (D37): the tab shows `uri`, the file is created when the user saves. */
  async openNew(uri: vscode.Uri, text: string): Promise<void> {
    this.newDocs.set(uri.toString(), text);
    logEvent(this.logger, "debug", "editor.open", { cause: "new diagram", file: this.rel(uri.toString()) });
    await vscode.commands.executeCommand("vscode.openWith", uri, VIEW_TYPE);
  }

  /**
   * The new diagram Open Inside makes: as `openNew`, with its origin, the canvas focused, and the tab marked unsaved from the start, so that
   * closing it asks and a reload of the window brings it back.
   */
  async openNewInside(uri: vscode.Uri, text: string, column: vscode.ViewColumn, origin: Origin | undefined): Promise<void> {
    this.newDocs.set(uri.toString(), text);
    logEvent(this.logger, "debug", "editor.open", { cause: "open inside", file: this.rel(uri.toString()) });
    const { doc, p } = await this.openTab(uri, column, origin);
    if (doc.pending && !doc.state.dirty) {
      doc.state.touch();
      this._onDidChange.fire({ document: doc });
    }
    this.show(doc, p, { ids: [...doc.selection], focus: true });
  }

  async openCustomDocument(uri: vscode.Uri, ctx: vscode.CustomDocumentOpenContext): Promise<SysmlDiagramDocument> {
    const read = async (u: vscode.Uri) => decoder.decode(await vscode.workspace.fs.readFile(u));
    let state: DiagramState;
    let pendingText = this.newDocs.get(uri.toString());
    this.newDocs.delete(uri.toString());
    if (pendingText !== undefined) {
      state = new DiagramState(pendingText);
      state.disk = "";
    } else if (ctx.backupId) {
      const disk = await read(uri).then((t) => t, () => undefined);
      state = new DiagramState("");
      state.loadDirty(await read(vscode.Uri.parse(ctx.backupId)), disk ?? "");
      // A backup of a new diagram that was never saved comes back as one.
      if (disk === undefined) pendingText = await read(vscode.Uri.parse(ctx.backupId + ".initial")).then((t) => t, () => "");
    } else {
      state = new DiagramState(await read(uri));
    }
    const doc = new SysmlDiagramDocument(uri, state);
    if (pendingText !== undefined) {
      doc.pending = true;
      doc.initialText = pendingText;
    }
    this.docs.set(uri.toString(), doc);
    this.moved.delete(uri.toString());
    this.syncActive();
    const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.joinPath(uri, ".."), uri.path.split("/").pop()!));
    const onDisk = async () => {
      try {
        if (doc.pending) return; // no file of its own yet
        if (doc.writing > 0) {
          // state.disk is ahead of the file while our own write is in flight: reading now would mistake the older text for an
          // external change and reload it over what the model edit just put in memory. Look again when the write is done.
          doc.recheck = () => void onDisk();
          return;
        }
        const diskBefore = doc.state.disk;
        const text = (await readSettled(() => read(uri))) as string;
        if (doc.writing > 0 || doc.state.disk !== diskBefore) {
          // An own write started or finished while reading: the text read may be older than state.disk.
          if (doc.writing > 0) doc.recheck = () => void onDisk();
          else void onDisk();
          return;
        }
        const change = noteExternalChange(doc.state, text);
        if (change === "ignore" && text === doc.state.disk) await this.writeOwed(doc);
        // Another content came back (a checkout, a new file): it is taken as it is.
        else doc.unwritten = [];
        if (change === "reload") this.rerender(doc);
        else if (change === "conflict") {
          void showWarning(`${uri.path.split("/").pop()} changed on disk while it has unsaved changes. Saving will ask whether to overwrite it.`);
        }
      } catch {
        /* deleted: keep what is open */
      }
    };
    doc.onDispose(watcher, watcher.onDidChange(() => void onDisk()), watcher.onDidCreate(() => void onDisk()), {
      // A document closed a moment ago must not unregister the one opened in its place.
      dispose: () => {
        if (this.docs.get(uri.toString()) !== doc) return;
        this.docs.delete(uri.toString());
        clearTimeout(this.insideTimers.get(doc.key));
        this.insideTimers.delete(doc.key);
        this.refreshInside(); // an unsaved diagram that closed is no longer inside anything
      },
    });
    // The file may have been written (by a model edit, as a closed file) after it was read above and before the watcher existed.
    void onDisk();
    return doc;
  }

  /** Writes the diagram file of an open document; watcher events meanwhile are not taken for external changes. */
  private async writeOwn(doc: SysmlDiagramDocument, text: string, existingOnly = false): Promise<boolean> {
    doc.writing++;
    try {
      // A model edit never makes a diagram file again that was deleted (#1040); the user's own save does.
      if (existingOnly) return await writeExistingDiagramFile(doc.uri, encoder.encode(text));
      await writeDiagramFile(doc.uri, encoder.encode(text));
      return true;
    } finally {
      doc.writing--;
      if (doc.writing === 0 && doc.recheck) {
        const again = doc.recheck;
        doc.recheck = undefined;
        again();
      }
    }
  }

  /** The file is back as it was (its deletion was undone): the model edits made while it was gone go into it now (#1040). */
  private async writeOwed(doc: SysmlDiagramDocument): Promise<void> {
    if (!doc.unwritten.length) return;
    const owed = doc.unwritten;
    doc.unwritten = [];
    const text = owedText(doc.state, owed);
    if (text === undefined) return;
    const prev = { disk: doc.state.disk, raw: doc.state.raw };
    doc.state.raw = doc.state.disk = text;
    let written = false;
    try {
      written = await this.writeOwn(doc, text, true);
    } catch (e) {
      this.log(`diagram: writing the model edits made while ${doc.uri.path.split("/").pop()} was deleted failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (written) return;
    doc.state.disk = prev.disk;
    doc.state.raw = prev.raw;
    doc.unwritten = [...owed, ...doc.unwritten];
  }

  /** Save a new diagram: create the file at the intended path, or ask for another path when one exists there (never overwrite). */
  private async saveNew(doc: SysmlDiagramDocument): Promise<void> {
    const s = doc.state;
    if (!s.doc) throw new Error(`${doc.uri.path.split("/").pop()} cannot be saved: it is not a valid diagram file.`);
    const bytes = encoder.encode(s.text());
    let dest = doc.uri;
    if (await vscode.workspace.fs.stat(dest).then(() => true, () => false)) {
      const picked = await this.ui.saveAs(doc.uri);
      if (!picked) throw new Error(`Save cancelled: ${doc.uri.path.split("/").pop()} already exists.`);
      dest = picked;
    }
    doc.writing++;
    try {
      await createDiagramFile(dest, bytes);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "EEXIST") throw new Error(`${dest.path.split("/").pop()} was created by something else in the meantime, so nothing was written.`);
      throw e;
    } finally {
      doc.writing--;
    }
    s.markSaved();
    if (dest.toString() === doc.uri.toString()) {
      doc.pending = false;
      doc.initialText = "";
      this.scheduleInside(doc);
    } else {
      // The new tab is the same diagram: it keeps where the user came from, and so do the diagrams opened from it.
      for (const p of this.panels.get(doc.key) ?? []) if (p.panel.viewColumn !== undefined) this.origins.expect(String(p.panel.viewColumn), dest.toString(), this.origins.get(p));
      this.moveOrigins((u) => (u === doc.uri.toString() ? dest.toString() : undefined));
      // Saved under another name: that file is the diagram now. Open it, and close this tab (it is clean) so no editor stays on the old path.
      this.logger.debug(`open ${dest.path.split("/").pop()} (save diagram as)`);
      await vscode.commands.executeCommand("vscode.openWith", dest, VIEW_TYPE);
      for (const group of vscode.window.tabGroups.all) {
        for (const tab of group.tabs) if (tab.input instanceof vscode.TabInputCustom && tab.input.viewType === VIEW_TYPE && tab.input.uri.toString() === doc.uri.toString()) void vscode.window.tabGroups.close(tab);
      }
    }
  }

  async saveCustomDocument(doc: SysmlDiagramDocument): Promise<void> {
    if (doc.pending) return this.saveNew(doc);
    const s = doc.state;
    const name = doc.uri.path.split("/").pop();
    const disk = await vscode.workspace.fs.readFile(doc.uri).then((b) => decoder.decode(b), () => undefined);
    const decision = decideSave(s, disk);
    if (decision === "unparsed") {
      throw new Error(`${name} cannot be saved: it is not a valid diagram file, and it was not changed. Open it as text to fix it.`);
    }
    if (decision === "conflict") {
      const overwrite = "Overwrite";
      const revert = "Revert to file on disk";
      // Through the UI seam so an agent driving the editor sees it in `prompts` (#740).
      const pick = await this.ui.choose(`${name} was changed on disk since it was opened or last saved.`, [overwrite, revert], "Overwrite replaces the file with this diagram. Revert discards the unsaved changes and shows the file on disk.");
      if (pick === revert) {
        await this.revertCustomDocument(doc);
        return;
      }
      if (pick !== overwrite) throw new Error(`Save cancelled: ${name} was changed on disk.`);
    }
    const previous = s.disk;
    s.disk = s.text(); // our own write must not look like an external change
    try {
      await this.writeOwn(doc, s.text());
    } catch (e) {
      s.disk = previous;
      throw e;
    }
    s.markSaved();
    doc.unwritten = [];
  }

  async saveCustomDocumentAs(doc: SysmlDiagramDocument, dest: vscode.Uri): Promise<void> {
    await writeDiagramFile(dest, encoder.encode(doc.state.text()));
  }

  async revertCustomDocument(doc: SysmlDiagramDocument): Promise<void> {
    if (doc.pending) {
      doc.state.load(doc.initialText);
      doc.state.disk = "";
      this.rerender(doc);
      return;
    }
    let text: string;
    try {
      text = decoder.decode(await vscode.workspace.fs.readFile(doc.uri));
    } catch {
      return; // the file was deleted meanwhile (#776): keep what is shown, nothing to revert to
    }
    doc.state.load(text);
    doc.unwritten = [];
    this.rerender(doc);
  }

  async backupCustomDocument(doc: SysmlDiagramDocument, ctx: vscode.CustomDocumentBackupContext): Promise<vscode.CustomDocumentBackup> {
    await vscode.workspace.fs.writeFile(ctx.destination, encoder.encode(doc.state.text()));
    // A new diagram also keeps its generated text, which Revert restores after the window was reloaded.
    const initial = vscode.Uri.parse(ctx.destination.toString() + ".initial");
    if (doc.pending) await vscode.workspace.fs.writeFile(initial, encoder.encode(doc.initialText));
    return { id: ctx.destination.toString(), delete: () => { void vscode.workspace.fs.delete(ctx.destination).then(undefined, () => {}); if (doc.pending) void vscode.workspace.fs.delete(initial).then(undefined, () => {}); } };
  }

  // ---- editor ----------------------------------------------------------------------------

  async resolveCustomEditor(doc: SysmlDiagramDocument, webviewPanel: vscode.WebviewPanel): Promise<void> {
    const root = vscode.Uri.joinPath(this.extensionUri, "dist", "webview");
    const webview = webviewPanel.webview;
    webview.options = { enableScripts: true, localResourceRoots: [root] };
    const key = doc.key;
    const logId = newId("d");
    const p: Panel = { panel: webviewPanel, ready: false, selection: [], turns: new HostTurns(), logId, phases: new OpenPhases(undefined, true) };
    doc.logId = logId;
    if (this.serverDiagramMs && doc.uri.scheme === "file") void this.serverDiagramMs(doc.uri.toString()).then((ms) => p.phases?.note("server_ms", Math.round(ms * 10) / 10), () => undefined);
    const file = this.rel(doc.uri.toString());
    logEvent(this.logger, "debug", "diagram.open start", { file, visible: webviewPanel.visible }, logId);
    this.panels.set(key, (this.panels.get(key) ?? new Set()).add(p));
    if (webviewPanel.viewColumn !== undefined) this.origins.arrived(p, String(webviewPanel.viewColumn), doc.uri.toString());
    webviewPanel.onDidDispose(() => {
      logEvent(this.logger, "debug", "diagram.close", { file }, logId);
      const set = this.panels.get(key);
      set?.delete(p);
      if (set && !set.size) this.panels.delete(key);
      this.syncActive();
      const draft = p.draft;
      p.draft = undefined;
      // After the document has closed too: the edit must not take it for an open diagram.
      if (draft) setTimeout(() => void this.saveDraft(doc, draft).catch((e) => this.fail("Edit", e)), 0);
    });
    // Hover belongs to the pointer: a hidden or inactive panel has none.
    webviewPanel.onDidChangeViewState(() => {
      if (webviewPanel.active) { this.lastActive = { doc, p }; this.visited(doc, webviewPanel); }
      if (!webviewPanel.visible && p.hover !== undefined) { p.hover = undefined; this.post(p, { type: "resetHover" }); }
      this.syncActive();
    });
    if (webviewPanel.active) { this.lastActive = { doc, p }; this.visited(doc, webviewPanel); }
    webview.onDidReceiveMessage((m: WebviewToHost) => this.onMessage(doc, p, m));
    this.syncPage(doc, p);
    // The model must have loaded before references can resolve.
    const waited = startTimer(this.logger, "debug", "diagram.open model-ready", { file }, logId);
    const ready = (): void => { p.modelReady = true; p.phases?.mark("model"); this.rerender(doc); };
    void this.readReady.then(
      () => { waited.end(); ready(); },
      (e: unknown) => {
        logEvent(this.logger, "error", "diagram.open failed", { file, reason: "model load failed", error: e instanceof Error ? e.message : String(e) }, logId);
        ready();
      },
    );
  }

  /** Workspace-relative path of a URI string, for log lines. */
  private rel(uri: string): string {
    return relPath(uri, (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.toString()));
  }

  /** Load the diagram page or the error page, whichever fits the document now; rebuilt when that changes. */
  private syncPage(doc: SysmlDiagramDocument, p: Panel): void {
    const key = doc.state.doc ? "diagram" : "error:" + JSON.stringify(doc.state.problems ?? []);
    if (p.pageKey === key) return;
    p.pageKey = key;
    p.ready = false;
    p.lastHash = undefined;
    const webview = p.panel.webview;
    const root = vscode.Uri.joinPath(this.extensionUri, "dist", "webview");
    const nonce = randomBytes(16).toString("base64");
    webview.html = doc.state.doc
      ? this.page(webview, root, nonce, `<script nonce="${nonce}" src="${webview.asWebviewUri(vscode.Uri.joinPath(root, "diagram.js"))}"></script>`)
      : this.page(webview, root, nonce, this.errorBody(doc, nonce));
  }

  private page(webview: vscode.Webview, root: vscode.Uri, nonce: string, body: string): string {
    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource}`,
      `script-src 'nonce-${nonce}'`,
      `img-src ${webview.cspSource} data:`,
      `font-src ${webview.cspSource}`,
    ].join("; ");
    const css = webview.asWebviewUri(vscode.Uri.joinPath(root, "diagram.css"));
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${css}"><title>SysML Diagram</title></head><body>${body}</body></html>`;
  }

  private errorBody(doc: SysmlDiagramDocument, nonce: string): string {
    const items = (doc.state.problems ?? []).map((p) => `<li><code>${esc(p.path)}</code> ${esc(p.message)}</li>`).join("");
    const v2 = (doc.state.problems ?? []).some((p) => p.message === VERSION_2_MESSAGE);
    const advice = v2 ? "This file uses diagram format version 2, which the editor cannot read yet. The file was not changed. Go back as described below, or open it as text." : "The file was not changed. Fix the problems below, or open it as text.";
    return (
      `<div class="error-page"><h1>This diagram file cannot be shown</h1><p>${advice}</p><ul>${items}</ul>` +
      `<button id="open-text">Open as text</button></div>` +
      `<script nonce="${nonce}">const vscode = acquireVsCodeApi();document.getElementById("open-text").addEventListener("click", () => vscode.postMessage({ type: "openAsText" }));vscode.postMessage({ type: "ready" });</script>`
    );
  }

  /** Satisfy, verify and derivation from the Requirements View palette: the same service operations as the requirements editor. */
  private async drawRequirementRelation(actions: ModelActions, relation: "satisfy" | "verify" | "derivation", a: Element, b: Element, origin: { diagram: string }): Promise<OpResult> {
    const isReq = (e: Element) => e.kind === "requirement" || e.kind === "requirement def";
    const isCase = (e: Element) => e.kind === "verification" || e.kind === "verification def";
    const bad = (m: string): OpResult => ({ ok: false, reason: m });
    if (relation === "derivation") {
      if (!isReq(a) || !isReq(b)) return bad("A derivation connects two requirements: click the original requirement, then the derived one.");
      return actions.service.derive(a, [b], undefined, origin);
    }
    // Either order is accepted: the requirement is the one that is a requirement.
    if (relation === "satisfy") {
      if (isReq(a) === isReq(b)) return bad("A satisfy relationship connects a requirement and the element that satisfies it.");
      return isReq(a) ? actions.service.satisfy(a, b, undefined, origin) : actions.service.satisfy(b, a, undefined, origin);
    }
    const [req, vc] = isReq(a) ? [a, b] : [b, a];
    if (!isReq(req) || !isCase(vc)) return bad("A verify relationship connects a requirement and a verification case.");
    return actions.service.verify(req, vc, origin);
  }

  private onMessage(doc: SysmlDiagramDocument, p: Panel, m: WebviewToHost): void {
    logEvent(this.logger, m.type === "hover" || m.type === "layoutChanged" ? "trace" : "debug", "diagram.message", () => ({ msg: describeWebviewMessage(m) }), p.logId);
    if (doc.renderOnly && !["ready", "layoutChanged", "crossings", "pngResult", "copyResult", "metricsResult", "gestureResult", "error", "edit"].includes(m.type)) return;
    switch (m.type) {
      case "ready":
        p.ready = true;
        p.lastHash = undefined;
        p.turns.reset();
        p.drawn = false;
        p.lastInside = undefined;
        p.lastRelations = undefined;
        if (p.phases) { const fields = p.phases.fields(); logEvent(this.logger, "debug", "diagram.open webview-ready", { file: this.rel(doc.uri.toString()), ...fields, visible: p.panel.visible }, p.logId); this.openTimings.set(doc.uri.toString(), { ready: fields as Record<string, number> }); p.sinceOpen = p.phases; p.phases = undefined; }
        if (this.panelViews) this.post(p, { type: "panels", view: this.panelViews.get() });
        this.post(p, this.viewSettings());
        this.rerender(doc);
        break;
      case "panels":
        this.panelViews?.save(m.view);
        for (const set of this.panels.values()) for (const q of set) if (q !== p && q.ready) this.post(q, { type: "panels", view: m.view });
        break;
      case "openInside":
        this.drilling(this.drill?.openInside(doc, m.id, p.panel.viewColumn ?? this.activeColumn()), "Open Inside");
        break;
      case "goUp":
        this.drilling(this.drill?.goUp(doc, p.panel.viewColumn ?? this.activeColumn()), "Go Up");
        break;
      case "saveDiagram":
        // VS Code's own save, not `saveCustomDocument`: only then does the tab lose its unsaved mark. It saves the active editor and shows its own errors.
        if (!p.panel.active) p.panel.reveal();
        // One from New Diagram is not marked unsaved until it is edited; marked, so that VS Code has something to save.
        if (doc.pending && !doc.state.dirty) { doc.state.touch(); this._onDidChange.fire({ document: doc }); }
        void Promise.resolve(vscode.commands.executeCommand("workbench.action.files.save")).then(() => this.scheduleInside(doc)).catch((e) => this.fail("Save", e));
        break;
      case "openRelation":
        if (typeof m.qualifiedName === "string") this.drilling(this.drill?.showRelation(doc, [m.qualifiedName, ...(typeof m.within === "string" ? [m.within] : [])], p.panel.viewColumn ?? this.activeColumn()), "Open");
        break;
      case "openShown":
        this.drilling(this.drill?.openShown(doc, { ...(typeof m.diagram === "string" ? { diagram: m.diagram } : {}), ...(typeof m.itemId === "string" ? { itemId: m.itemId } : {}), ...(typeof m.table === "string" ? { table: m.table } : {}), ...(typeof m.qualifiedName === "string" ? { element: m.qualifiedName } : {}) }, p.panel.viewColumn ?? this.activeColumn()), "Open");
        break;
      case "openLevel":
        this.drilling(this.openLevel(doc, p, m.index), "Open");
        break;
      case "rendered":
        p.drawn = true;
        this.scheduleInside(doc);
        // The first drawing finished in the webview: its own layout and render time, measured from the open request.
        if (p.sinceOpen) { logEvent(this.logger, "debug", "diagram.open rendered", { file: this.rel(doc.uri.toString()), layout_ms: m.layoutMs, render_ms: m.renderMs, total_ms: p.sinceOpen.elapsed() }, p.logId); const t = this.openTimings.get(doc.uri.toString()); if (t) t.rendered = { layout_ms: m.layoutMs, render_ms: m.renderMs, total_ms: p.sinceOpen.elapsed() }; p.sinceOpen = undefined; }
        break;
      case "crossings":
        doc.drawnBar = m.bar;
        // Measured by the webview from its routed paths; kept for the lint and the agent tools. Not an edit: nothing is saved.
        if (typeof m.edgeCrossings === "number" && Array.isArray(m.pairs)) crossingStore.set(doc.uri.toString(), m.edgeCrossings, m.pairs, Array.isArray(m.intents) ? m.intents : [], m.bar);
        break;
      case "layoutChanged":
        // Held in memory until the next save: automatic layout is not an edit.
        doc.state.mergeLayout(Array.isArray(m.nodes) ? m.nodes : [], Array.isArray(m.edges) ? m.edges : []);
        break;
      case "edit":
        if (doc.renderOnly) {
          // Only the layout of a closed diagram (D217): kept in the panel's own document, no undo entry; the caller writes the file.
          if (m.edit?.kind !== "autoLayout" || !doc.layoutGate) break;
          if (this.layoutAccepted(doc, m.edit) && doc.state.doc && Array.isArray(m.edit.boxes)) doc.state.doc = applyAutoLayout(doc.state.doc, m.edit.boxes, Array.isArray(m.edit.edges) ? m.edit.edges : [], strings(m.edit.replaced), m.edit.direction, strings(m.edit.keptRoutes)) ?? doc.state.doc;
          doc.layoutBar = m.edit.bar;
          this.layoutDone(doc);
          break;
        }
        // An edit made on a render of an earlier load (revert, external change) must not be applied to the document now.
        if (m.generation !== doc.state.generation) {
          this.log(`diagram: dropped an edit from generation ${String(m.generation)} (document is at ${doc.state.generation})`);
          this.post(p, { type: "editRejected" });
        } else if (m.edit?.kind === "autoLayout" && doc.layoutGate && !this.layoutAccepted(doc, m.edit)) {
          this.post(p, { type: "editRejected" });
        } else {
          const applied = this.userEdit(doc, m.edit);
          this.post(p, { type: applied ? "editApplied" : "editRejected" });
          // The user is told what happened to the lines routed by hand (#1073); an agent reads it in the answer of the tool.
          const said = applied && m.edit && !doc.layoutGate ? layoutSaid(m.edit) : undefined;
          if (said) this.notice(doc, said);
        }
        if (m.edit?.kind === "autoLayout") {
          doc.layoutBar = m.edit.bar;
          this.layoutDone(doc);
        }
        break;
      case "announced":
        if (typeof m.text === "string") p.lastAnnouncement = m.text;
        break;
      case "hover":
        p.hover = typeof m.id === "string" && this.inView(doc, m.id) ? m.id : undefined;
        break;
      case "selection": {
        const made = p.turns.receive(m);
        if (made === "stale") break;
        p.selection = Array.isArray(m.ids) ? m.ids.filter((i) => typeof i === "string" && this.inView(doc, i)) : [];
        p.row = typeof m.row === "string" && p.selection.length === 1 ? { row: m.row } : m.doc === true && p.selection.length === 1 ? { doc: true } : undefined;
        doc.selection = Array.isArray(m.ids) ? m.ids.filter((i) => typeof i === "string") : [];
        this.syncSelectionKey();
        this.logSelect(doc, p);
        if (made === "user") { doc.pendingSelect = undefined; this.onSelected?.(); }
        this.followSelection(doc, p.logId, made === "user");
        this.scheduleRelations(doc, p);
        if (made !== "user") break;
        this.onUserEvent?.("selection", doc.selection[0]);
        if (p.panel.active) this.onUserSelection?.();
        break;
      }
      case "model":
        if (m.generation !== undefined && m.generation !== doc.state.generation) {
          // Never silent: the diagram was reloaded after the webview's last render, so the gesture is not applied; say so and redraw.
          doc.droppedModelEdits++;
          this.log(`diagram: dropped a model edit from generation ${String(m.generation)}`);
          this.notice(doc, "The diagram was reloaded while you were editing, so that action was not applied. Try it again.");
          p.lastHash = undefined;
          this.rerender(doc);
        } else void this.onModelIntent(doc, m.intent).then((text) => this.sayDone(doc, text, p)).catch((e) => this.fail("Edit", e));
        break;
      case "draft":
        p.draft = m.intent?.kind === "rename" || m.intent?.kind === "setProperties" ? m.intent : undefined;
        break;
      case "typeSuggestions": {
        const t = this.targetOf(doc, m.id);
        const items = t ? typeCandidates(this.ix(doc), t.element, typeof m.query === "string" ? m.query : "") : [];
        // To the panel that asked: the same diagram can be open in two.
        this.post(p, { type: "typeSuggestionsResult", requestId: m.requestId, items });
        break;
      }
      case "nameCheck": {
        const r = this.checkName(doc, m);
        this.post(p, { type: "nameCheckResult", requestId: m.requestId, ...r });
        break;
      }
      case "nodeCommand":
        void this.sayCommand(doc, p, m.id !== undefined && !m.ids?.length ? [m.id] : (m.ids ?? doc.selection), () => this.nodeCommand(doc, m.command, m.id, m.ids, m.arg)).catch((e) => this.fail("Diagram command", e));
        break;
      case "relink":
        void this.sayCommand(doc, p, [m.id], () => this.relinkInteractive(doc, m.id)).catch((e) => this.fail("Re-link", e));
        break;
      case "dropElements":
        void this.sayCommand(doc, p, [], () => this.addByName(doc, draggedOf(m.names), typeof m.x === "number" && typeof m.y === "number" && Number.isFinite(m.x) && Number.isFinite(m.y) ? { x: m.x, y: m.y } : undefined));
        break;
      case "dropTreeRows": {
        const names = this.draggedRows?.(Array.isArray(m.handles) ? m.handles.filter((h) => typeof h === "string") : []) ?? [];
        const at = Number.isFinite(m.x) && Number.isFinite(m.y) ? { x: m.x!, y: m.y! } : undefined;
        void this.sayCommand(doc, p, [], () => (names.length ? this.addByName(doc, names, at) : this.notice(doc, "Nothing was added: drop an element of the model, not a file or folder.")));
        break;
      }
      case "gestureResult":
      case "copyResult":
      case "pngResult":
      case "metricsResult":
        this.pending.get(m.requestId)?.resolve(m);
        break;
      case "openAsText":
        this.logger.debug(`open ${doc.uri.path.split("/").pop()} as text (openAsText from diagram)`);
        void vscode.commands.executeCommand("vscode.openWith", doc.uri, "default");
        break;
      case "error":
        this.errorLog.push(m.message);
        this.log(`diagram webview error: ${m.message}`);
        break;
    }
  }

  /**
   * Apply `next` as one undoable, dirtying edit (user actions and agent tool calls; layout and
   * rename follow are not edits). Undo and redo do nothing once the document was reloaded. With `thenLayout` the Auto-layout that
   * follows belongs to the edit: one undo takes back both.
   */
  edit(doc: SysmlDiagramDocument, next: FileDoc, label: string, thenLayout = false): void {
    const e = doc.state.apply(next);
    doc.joinLayout = thenLayout ? e : undefined;
    const redraw = (applied: boolean) => {
      if (!applied) return;
      doc.state.snapshot = undefined; // an undone rename must not be detected again
      this.rerender(doc);
    };
    this.fireEdit(doc, label, () => redraw(e.undo()), () => redraw(e.redo()));
    this.rerender(doc);
  }

  /**
   * A change a model edit forces on an open diagram: applied to memory (not dirty, no undo entry) and to the file's last
   * saved state, which is written at once. Returns whether the file was written. `as` is the uri the change knows the diagram
   * by when its file was moved since.
   */
  async forceOpen(doc: SysmlDiagramDocument, change: DiagramChange, mode: "apply" | "revert", as = doc.uri.toString()): Promise<boolean> {
    const stat = () => vscode.workspace.fs.stat(doc.uri).then((x) => `${x.mtime}:${x.size}`, () => undefined);
    const ctx = { uri: as, sourceOf: this.opts(doc).sourceOf };
    if (doc.pending) {
      // No file yet: the change goes into memory only (it is not an edit of the diagram, so the document stays clean).
      const st = doc.state;
      if (st.doc) {
        const fn = (d: FileDoc) => (mode === "apply" ? change.apply(d, ctx) : change.revert(d, ctx));
        if (mode === "apply") {
          st.doc = fn(st.doc);
          if (!st.forced.some((f) => f.token === change)) st.forced.push({ token: change, fn: (d) => change.apply(d, ctx) });
          for (const k of change.createdKeys?.() ?? []) st.created.add(k);
          for (const [k, u] of change.createdIn?.() ?? []) st.createdIn.set(k, u);
        } else {
          st.forced = st.forced.filter((f) => f.token !== change);
          st.doc = fn(st.doc);
        }
        st.snapshot = undefined;
        // A new diagram has no file to hold the change: it is now content the user would lose, so it is dirty (close asks, hot exit backs it up).
        st.touch();
        this._onDidChange.fire({ document: doc });
      }
      this.rerender(doc);
      return false;
    }
    let wrote = false;
    for (let attempt = 0; ; attempt++) {
      const before = await stat();
      const disk = await vscode.workspace.fs.readFile(doc.uri).then((b) => decoder.decode(b), () => undefined);
      const prev = { disk: doc.state.disk, raw: doc.state.raw };
      const r =
        mode === "apply"
          ? forceChange(doc.state, change, (d) => change.apply(d, ctx), disk)
          : unforceChange(doc.state, change, (d) => change.revert(d, ctx), disk);
      if (mode === "apply") {
        for (const k of change.createdKeys?.() ?? []) doc.state.created.add(k);
        for (const [k, u] of change.createdIn?.() ?? []) doc.state.createdIn.set(k, u);
      }
      doc.state.snapshot = undefined;
      if (before === undefined) {
        // The file is not where this editor has it because it was moved or renamed: the edit follows it (#1048).
        const followed = await this.followMove(doc, change, mode, as);
        if (followed !== undefined) {
          doc.state.disk = prev.disk;
          doc.state.raw = prev.raw;
          this.rerender(doc);
          return followed;
        }
      }
      if (r.kind === "write") {
        // The file may have changed since it was read: do not overwrite an external change unseen.
        if ((await stat()) !== before) {
          doc.state.disk = prev.disk;
          doc.state.raw = prev.raw;
          if (attempt < 2) continue; // read again and re-apply the change to the new text
          void showWarning(`${doc.uri.path.split("/").pop()} changed on disk while the model edit was being saved to it. The diagram file was not updated.`);
          this.rerender(doc);
          return false;
        }
        try {
          if (!(await this.writeOwn(doc, r.text, true))) {
            doc.state.disk = prev.disk;
            doc.state.raw = prev.raw;
            // Moved or renamed meanwhile: the edit follows the file (#1048).
            const followed = await this.followMove(doc, change, mode, as);
            if (followed !== undefined) {
              this.rerender(doc);
              return followed;
            }
            // Deleted meanwhile: the change stays in memory, the file is not made again.
            doc.unwritten.push((d) => (mode === "apply" ? change.apply(d, ctx) : change.revert(d, ctx)));
            this.rerender(doc);
            return false;
          }
        } catch (e) {
          doc.state.disk = prev.disk; // the text never landed
          doc.state.raw = prev.raw;
          throw e;
        }
        wrote = true;
      }
      break;
    }
    this.rerender(doc);
    return wrote;
  }

  /**
   * Where the diagram file that was at `uri` is now, when it was moved or renamed in VS Code and nothing is at the old path.
   * Not a place outside the workspace (when it was inside): files there are not edited.
   */
  async movedTo(uri: vscode.Uri): Promise<vscode.Uri | undefined> {
    const at = this.moved.get(uri.toString());
    if (at === undefined || (await vscode.workspace.fs.stat(uri).then(() => true, () => false))) return undefined;
    const to = vscode.Uri.parse(at);
    return vscode.workspace.getWorkspaceFolder(uri) && !vscode.workspace.getWorkspaceFolder(to) ? undefined : to;
  }

  /**
   * A model edit for an open diagram whose file was moved: into the editor open at the new path, else into the file as a
   * closed diagram's is. `undefined` when it was not moved, or the moved file cannot be edited (it is gone too, or no diagram).
   */
  private async followMove(doc: SysmlDiagramDocument, change: DiagramChange, mode: "apply" | "revert", as: string): Promise<boolean | undefined> {
    const to = await this.movedTo(doc.uri);
    if (!to) return undefined;
    const open = this.docs.get(to.toString());
    if (open && open !== doc) return this.forceOpen(open, change, mode, as);
    try {
      const text = decoder.decode(await vscode.workspace.fs.readFile(to));
      if (!parseDiagram(text).ok) return undefined;
      const ctx = { uri: as, sourceOf: workspaceSourceMapper(to) };
      const next = forceOnText(text, (d) => (mode === "apply" ? change.apply(d, ctx) : change.revert(d, ctx)));
      if (next === undefined) return false;
      return (await writeExistingDiagramFile(to, encoder.encode(next))) ? true : undefined;
    } catch {
      return undefined;
    }
  }

  /** One undo entry for a model edit made from this diagram; its undo and redo reverse and repeat text and diagram together. */
  recordModelEdit(uri: vscode.Uri, label: string, undo: () => Promise<void>, redo: () => Promise<void>): void {
    const doc = this.docs.get(uri.toString());
    if (!doc) return;
    this.fireEdit(doc, label, async () => { await undo(); this.rerender(doc); }, async () => { await redo(); this.rerender(doc); });
  }

  /** Per diagram, the labels of the edits Undo and Redo would act on next (last entry first), for the agent UI state. */
  private readonly editLabels = new Map<string, { undo: string[]; redo: string[] }>();

  /** Fire an edit event and keep its label where `undoLabels` can find it. */
  private fireEdit(doc: SysmlDiagramDocument, label: string, undo: () => unknown, redo: () => unknown): void {
    const h = this.editLabels.get(doc.uri.toString()) ?? { undo: [], redo: [] };
    this.editLabels.set(doc.uri.toString(), h);
    h.undo.push(label);
    h.redo.length = 0;
    const wrap = (run: () => unknown, from: string[], to: string[], word: string) => (): unknown => {
      const r = run();
      const move = () => { const l = from.pop(); if (l !== undefined) to.push(l); this.sayDone(doc, `${word}: ${lastNames(label)}`); };
      return r instanceof Promise ? r.then((v) => { move(); return v; }) : (move(), r);
    };
    this._onDidChange.fire({ document: doc, label, undo: wrap(undo, h.undo, h.redo, "Undone") as () => void, redo: wrap(redo, h.redo, h.undo, "Redone") as () => void });
  }

  /** The labels Undo and Redo would act on for each open diagram (D58). */
  undoLabels(): { uri: string; undo?: string; redo?: string }[] {
    return [...this.editLabels].filter(([k]) => this.docs.has(k)).map(([uri, h]) => ({ uri, ...(h.undo.length ? { undo: h.undo[h.undo.length - 1]! } : {}), ...(h.redo.length ? { redo: h.redo[h.redo.length - 1]! } : {}) }));
  }

  /** What the last copy in a diagram put on the clipboard: node references, or an image. For the agent UI state. */
  lastCopy?: "elements" | "image";

  private fail(what: string, e: unknown): void {
    const msg = e instanceof Error ? e.message : String(e);
    this.log(`diagram ${what} failed: ${msg}`);
    void showError(`${what} failed: ${msg}`);
  }

  /** A layout or remove edit from the webview: one undoable edit of the diagram file, never of the model. */
  /** Whether the edit was applied (otherwise the webview is told to draw the committed state again). */
  private userEdit(doc: SysmlDiagramDocument, edit: DiagramEdit): boolean {
    const cur = doc.state.doc;
    if (!cur || !edit || typeof edit !== "object") return false;
    let next: FileDoc | undefined;
    let label = "Edit diagram";
    switch (edit.kind) {
      case "layout": {
        // Sliding a pin the diagram does not store yet: the pin's node is added (parent: its action) and takes the position.
        let base = cur;
        let boxes = Array.isArray(edit.boxes) ? edit.boxes : undefined;
        // Only what the user placed is marked (D217), not a container that grew round it.
        let placed = edit.placed === undefined ? (boxes ?? []).map((b) => b?.id) : strings(edit.placed);
        if (boxes?.some((b) => typeof b?.id === "string" && b.id.startsWith("pin:"))) {
          const m = materializePins(cur, boxes, doc.state.viewModel, this.ix(doc), this.opts(doc).sourceOf);
          base = m.doc;
          // A pin that was not stored yet has a new id.
          if (placed.some((i) => i.startsWith("pin:"))) placed = [...placed, ...m.boxes.filter((b) => !cur.nodes.some((n) => n.id === b.id)).map((b) => b.id)];
          boxes = m.boxes;
        }
        edit = { ...edit, boxes: boxes ?? [] };
        next = Array.isArray(edit.boxes) ? applyBoxPatches(base, edit.boxes, { routes: Array.isArray(edit.routes) ? edit.routes : [], drop: Array.isArray(edit.drop) ? edit.drop.filter((i) => typeof i === "string") : [] }, doc.state.viewModel) : undefined;
        if (next) next = setNodeFlag(next, placed, "placed", true) ?? next;
        if (next && Array.isArray(edit.pin)) next = setNodeFlag(next, edit.pin.filter((i) => typeof i === "string"), "pinned", true) ?? next;
        label = edit.label === "Resize" ? "Resize" : edit.label === "Nudge" ? "Nudge" : edit.label === "Align" ? "Align" : "Move";
        break;
      }
      case "autoLayout":
        next = Array.isArray(edit.boxes) ? applyAutoLayout(cur, edit.boxes, Array.isArray(edit.edges) ? edit.edges : [], strings(edit.replaced), edit.direction, strings(edit.keptRoutes)) : undefined;
        label = "Auto-layout";
        break;
      case "style":
        next = applyDiagramStyle(cur, edit);
        label = edit.swimlanes !== undefined ? (edit.swimlanes ? "Show Swimlanes" : "Hide Swimlanes") : edit.quickHandles !== undefined ? (edit.quickHandles ? "Show Quick Handles" : "Hide Quick Handles") : edit.sequenceContext !== undefined ? (edit.sequenceContext ? "Show Context" : "Hide Context") : edit.layoutDirection !== undefined ? "Layout Direction" : edit.containment !== undefined ? (edit.containment ? "Show Containment" : "Hide Containment") : edit.legend !== undefined ? (edit.legend ? "Show Legend" : "Hide Legend") : edit.descriptions ? "Show Descriptions" : "Hide Descriptions";
        break;
      case "compartments":
        next = typeof edit.id === "string" ? applyCompartments(cur, edit.id, edit.hidden) : undefined;
        label = "Show/Hide Compartments";
        break;
      case "edgeLayout":
        next = Array.isArray(edit.edges) ? applyEdgeLayout(cur, edit.edges, doc.state.viewModel) : undefined;
        label = edit.label === "Label" ? "Edit Label" : edit.label === "Reset" ? "Reset Route" : "Edit Route";
        break;
      case "frameText":
        next = typeof edit.text === "string" && ["frame", "title", "kind", "legend", "banner"].includes(edit.part) ? applyFramePart(cur, edit.part, edit.text) : undefined;
        label = edit.part === "banner" ? (edit.text.trim() ? "Set Banner" : "Remove Banner") : edit.text.trim() ? "Set Frame" : "Remove Frame";
        break;
      case "groups": {
        const grouped = Array.isArray(edit.boxes) && Array.isArray(edit.edges) ? applyGroups(cur, edit.groups, edit.strategy) : undefined;
        next = grouped ? (edit.boxes.length ? applyAutoLayout(grouped, edit.boxes, edit.edges, strings(edit.replaced), edit.direction, strings(edit.keptRoutes)) : undefined) ?? grouped : undefined;
        label = typeof edit.label === "string" ? edit.label : "Group for Layout";
        break;
      }
      case "remove": {
        const ids = Array.isArray(edit.ids) ? edit.ids.filter((i) => typeof i === "string" && i !== doc.state.viewModel?.context?.id) : [];
        const removed = removeItems(cur, ids, doc.state.viewModel);
        next = removed === cur ? undefined : removed;
        label = "Remove from Diagram";
        doc.selection = doc.selection.filter((i) => !ids.includes(i));
        break;
      }
    }
    if (edit.kind === "style" && edit.swimlanes !== undefined) {
      if (next) this.showSwimlanes(doc, next, label);
      return next !== undefined;
    }
    const join = edit.kind === "autoLayout" ? doc.joinLayout : undefined;
    if (next && join?.amend(next)) this.rerender(doc);
    else if (next) this.edit(doc, next, label);
    if (join) doc.joinLayout = undefined;
    return next !== undefined;
  }

  // ---- model edits ------------------------------------------------------------------------

  /** The element a node shows, and the node's container element when it only inherits the feature from there. */
  targetOf(doc: SysmlDiagramDocument, id: string): Target | undefined {
    const d = doc.state.doc;
    const edge = d?.edges.find((e) => e.id === id);
    const node = d?.nodes.find((n) => n.id === id) ?? edge;
    const index = this.ix(doc);
    if (d && !node && id.startsWith("pin:")) {
      // A parameter pin drawn from the model (#793): its element by qualified name, its action as context when inherited.
      const pin = doc.state.viewModel?.nodes.find((n) => n.id === id);
      const element = pin?.pin?.qualifiedName !== undefined ? index.findByQualifiedName(pin.pin.qualifiedName)[0] : undefined;
      if (!pin || !element) return undefined;
      const action = pin.attachedTo !== undefined ? this.targetOf(doc, pin.attachedTo)?.element : undefined;
      return action && isInheritedIn(index, element, action) ? { element, context: action } : { element };
    }
    if (d && !node && id.startsWith("row:")) {
      // A row of a parts compartment (#681): `row:<node id>:<qualified name of the part usage>`; its node's element is the context when the part is inherited.
      const rest = id.slice(4), cut = rest.indexOf(":");
      const element = cut > 0 ? elementOfRowAddress(index, rest.slice(cut + 1)) : undefined;
      if (!element) return undefined;
      const at = this.targetOf(doc, rest.slice(0, cut));
      if (at && isInheritedIn(index, element, at.element)) return { element, context: at.element };
      // A row of a node that is itself inherited, or lies beneath an inherited feature, belongs to that definition too.
      return at?.context && isInheritedIn(index, element, at.context) ? { element, context: at.context } : { element };
    }
    if (!d || !node) return undefined;
    const element = resolveReference(node, d, index, this.opts(doc));
    if (!element) return undefined;
    if (edge) {
      // A line that a node around its source only inherits belongs to the definition that declares it.
      for (const anc of this.ancestry(doc, edge.source)) {
        const ancNode = d.nodes.find((n) => n.id === anc);
        const ancEl = ancNode ? resolveReference(ancNode, d, index, this.opts(doc)) : undefined;
        if (ancEl && isInheritedIn(index, element, ancEl)) return { element, context: ancEl };
      }
      return { element };
    }
    // Any container up the node ancestry that inherits the feature (or a feature it lies beneath) is its context.
    for (const anc of this.ancestry(doc, id).slice(1)) {
      const ancNode = d.nodes.find((n) => n.id === anc);
      const ancEl = ancNode ? resolveReference(ancNode, d, index, this.opts(doc)) : undefined;
      if (ancEl && isInheritedIn(index, element, ancEl)) return { element, context: ancEl };
    }
    // What a use case inherits stands beside its oval, without a node around it.
    const root = d.kind === "general" ? resolveReference({ ref: d.root }, d, index, this.opts(doc)) : undefined;
    if (root?.kind === "use case" && isInheritedIn(index, element, root)) return { element, context: root };
    return { element };
  }

  /** An action on a row whose element changed in the model since it was selected does nothing, and says so. */
  private rowGone(doc: SysmlDiagramDocument, id: string): undefined {
    return id.startsWith("row:") ? this.notice(doc, "The element of the selected row changed in the model meanwhile. Select the row again.") : undefined;
  }

  /** Whether a name can be used for a new or renamed element, and the default name of the kind (what the inline input asks before it writes). */
  private checkName(doc: SysmlDiagramDocument, m: Extract<WebviewToHost, { type: "nameCheck" }>): { problem?: string; suggested?: string } {
    const d = doc.state.doc;
    const index = this.ix(doc);
    if (!d || typeof m.name !== "string") return {};
    let owner: Element | undefined;
    let renaming: Element | undefined;
    if (typeof m.siblingOf === "string") {
      const el = this.targetOf(doc, m.siblingOf)?.element;
      owner = el?.owner;
      if (m.rename === true) renaming = el;
    } else if (typeof m.ownerId === "string") owner = this.targetOf(doc, m.ownerId)?.element;
    else owner = resolveReference({ ref: d.root }, d, index, this.opts(doc));
    if (!owner) return {};
    const problem = nameProblem(m.name, owner, renaming, index);
    return { ...(problem ? { problem } : {}), ...(typeof m.kind === "string" ? { suggested: defaultNameFor(index, owner, m.kind) } : {}) };
  }

  /** The tab was closed with a changed name or description in an open field: it is saved, as by a click elsewhere, or the user is told why not. */
  private async saveDraft(doc: SysmlDiagramDocument, intent: ModelIntent): Promise<void> {
    if (intent.kind !== "rename" && intent.kind !== "setProperties") return;
    const text = intent.kind === "rename" ? intent.name : intent.changes.documentation;
    const problem = !this.targetOf(doc, intent.id) ? "the element is no longer on the diagram"
      : intent.kind === "rename" && !looksLikeShorthand(intent.name) ? this.checkName(doc, { type: "nameCheck", requestId: 0, name: intent.name, siblingOf: intent.id, rename: true }).problem
      : undefined;
    if (problem) return void showWarning(`The diagram was closed before "${text ?? ""}" was saved: ${problem}`);
    await this.onModelIntent(doc, intent);
  }

  /** Show a refusal in every view of the diagram; only the active one speaks it when there are several. */
  private notice(doc: SysmlDiagramDocument, message: string): undefined {
    const ready = [...(this.panels.get(doc.key) ?? [])].filter((p) => p.ready);
    for (const p of ready) this.post(p, { type: "notice", message, ...(ready.length > 1 && !p.panel.active ? { quiet: true } : {}) });
  }

  /** Tell the view the user acted in (`p`, else the active one) what was done, for its live region (D195). Nothing when it was cancelled or refused. */
  private sayDone(doc: SysmlDiagramDocument, text: string | undefined, p?: Panel): void {
    const to = p ?? [...(this.panels.get(doc.key) ?? [])].find((x) => x.panel.active);
    if (text && to?.ready) this.post(to, { type: "editDone", text });
  }

  /**
   * A node command chosen from the command palette, a key or a menu of VS Code: it acts on `ids` (rows of the outline), else on the
   * selection, and the active view says the result.
   */
  async userNodeCommand(doc: SysmlDiagramDocument, command: NodeCommand, ids?: string[]): Promise<void> {
    const on = ids?.filter((i) => i !== doc.state.viewModel?.context?.id);
    await this.sayCommand(doc, undefined, on ?? doc.selection, () => this.nodeCommand(doc, command, undefined, on));
  }

  /** The open diagram with this key. */
  documentOf(key: string): SysmlDiagramDocument | undefined { return this.docs.get(key); }

  /** Run a command of the user on the nodes `ids` and say what it did, from the label of the edit it made. */
  private async sayCommand(doc: SysmlDiagramDocument, p: Panel | undefined, ids: readonly string[], run: () => unknown): Promise<void> {
    const who = itemsName(doc.state.viewModel, ids);
    const undo = () => this.editLabels.get(doc.uri.toString())?.undo ?? [];
    const before = undo().length, clip = this.clipboard;
    await run();
    const label = undo().length > before ? undo()[undo().length - 1] : undefined;
    this.sayDone(doc, label !== undefined ? commandDone(label, who) : this.clipboard !== clip ? `${who} copied` : undefined, p);
  }

  /** The node ancestry from a node up (`parent` or, for ports, the owner node). */
  private ancestry(doc: SysmlDiagramDocument, id: string): string[] {
    const vm = doc.state.viewModel?.nodes ?? [];
    const out: string[] = [];
    for (let cur: string | undefined = id, i = 0; cur !== undefined && i < 100; i++) {
      out.push(cur);
      const n = vm.find((x) => x.id === cur);
      cur = n ? (n.attachedTo ?? n.parent) : doc.state.doc?.nodes.find((x) => x.id === cur)?.parent;
    }
    return out;
  }

  /** Run a model edit of the page. Resolves to what was done, in words for a screen reader, or to nothing when it was cancelled or refused. */
  private async onModelIntent(doc: SysmlDiagramDocument, intent: ModelIntent): Promise<string | undefined> {
    const actions = this.modelActions;
    const d = doc.state.doc;
    if (!actions || !d || doc.renderOnly) return;
    const origin = { diagram: doc.uri.toString(), ...(doc.logId !== undefined ? { logId: doc.logId } : {}) };
    // Named before the edit: afterwards the element may be gone or have another name.
    const nameOf = (id: string): string => itemsName(doc.state.viewModel, [id]);
    const between = (kind: string, from: Element, to: Element): string => `${kind} from ${from.name ?? from.kind} to ${to.name ?? to.kind} added`;
    switch (intent.kind) {
      case "add": {
        const ownerT = intent.ownerId !== undefined ? this.targetOf(doc, intent.ownerId) : undefined;
        const refusal = ownerT ? actions.service.refuseIfInherited(ownerT, "extended") : undefined;
        if (refusal) {
          void actions.report(refusal, "");
          return this.notice(doc, refusal.reason);
        }
        const owner = ownerT?.element ?? (intent.ownerId === undefined ? resolveReference({ ref: d.root }, d, this.ix(doc), this.opts(doc)) : undefined);
        if (!owner) return this.notice(doc, "The element to add to could not be found; it may be unresolved.");
        if (intent.paletteKind === "start" || intent.paletteKind === "done") {
          // The start and done nodes of an action have no name: `first start;` and `then done;`, once each.
          // The start of a state leads into one of its states: ask which when there is a choice.
          let leadsInto: string | undefined;
          if (intent.paletteKind === "start" && isStateKind(owner.kind)) {
            const states = owner.members.filter((m) => isStateNode(m) && m.name !== undefined);
            if (states.length > 1) {
              const pick = await this.ui.pick(states.map((m) => ({ label: m.name!, description: m.kind })), { title: "The start leads into", placeHolder: "Choose the first state" });
              if (!pick) return;
              leadsInto = pick.label;
            }
          }
          const r = await actions.service.addElement(owner, { kind: intent.paletteKind, ...(leadsInto !== undefined ? { target: leadsInto } : {}) }, { ...origin, placement: { diagram: origin.diagram, ...(intent.ownerId !== undefined ? { parentNode: intent.ownerId } : {}), x: intent.x, y: intent.y } });
          const shown = await actions.report(r, `Added ${intent.paletteKind} node`);
          return shown.ok ? `${intent.paletteKind} node added` : this.notice(doc, shown.reason);
        }
        // The name was confirmed in the inline input (no quick input); a name missing from an older caller is the default one.
        const name = typeof intent.name === "string" ? intent.name : defaultNameFor(this.ix(doc), owner, intent.paletteKind);
        const problem = nameProblem(name, owner, undefined, this.ix(doc));
        if (problem) return this.notice(doc, problem);
        // `in port`, `out port` and `inout port` create a port with that direction.
        const directed = directedKind(intent.paletteKind);
        const r = await actions.addChild(owner, { kind: directed.kind, ...(directed.direction ? { direction: directed.direction } : {}), name, origin, placement: { diagram: origin.diagram, ...(intent.ownerId !== undefined ? { parentNode: intent.ownerId } : {}), x: intent.x, y: intent.y } });
        if (r && !r.ok) this.notice(doc, r.reason);
        else if (r?.ok && r.element?.qualifiedName) {
          const id = doc.state.doc?.nodes.find((n) => n.ref === r.element!.qualifiedName)?.id;
          if (id) this.selectIds(doc, [id]);
        }
        return r?.ok ? `${elementName(r.element ?? { kind: directed.kind, name })} added` : undefined;
      }
      case "connect": {
        if (intent.relation === "flow") return this.drawFlow(doc, actions, intent.sourceId, intent.targetId, origin);
        const a = this.targetOf(doc, intent.sourceId);
        const b = this.targetOf(doc, intent.targetId);
        if (!a || !b) return this.notice(doc, "Both ends of a connection must be resolved elements.");
        if (intent.relation === "succession" || intent.relation === "transition" || intent.relation === "message") return this.drawBehaviorEdge(doc, actions, intent.relation, a, b, origin, intent.after);
        if (intent.relation === "specialization" || intent.relation === "dependency") {
          // Both are model edits saved at once (D51): `:>` on the source definition, or a `dependency` statement placed on this diagram.
          const refusal = actions.service.refuseIfInherited(a, intent.relation === "specialization" ? "specialized" : "made a dependency client");
          const r = refusal ?? (intent.relation === "specialization" ? await actions.service.specialize(a.element, b.element, origin) : await actions.service.dependency(a.element, b.element, undefined, origin));
          const shown = await actions.report(r, `Added ${intent.relation}`);
          return shown.ok ? between(intent.relation, a.element, b.element) : this.notice(doc, shown.reason);
        }
        if (intent.relation === "include") {
          // `include use case i : U;` in the including use case: a model edit saved at once; the include line is derived from it.
          const refusal = actions.service.refuseIfInherited(a, "extended");
          const r = refusal ?? (await actions.service.relate(a.element, b.element, "include", origin));
          const shown = await actions.report(r, "Added include");
          return shown.ok ? between("include", a.element, b.element) : this.notice(doc, shown.reason);
        }
        if (intent.relation && intent.relation !== "interface" && intent.relation !== "binding") {
          const r = await this.drawRequirementRelation(actions, intent.relation, a.element, b.element, origin);
          const shown = await actions.report(r, `Added ${intent.relation}`);
          return shown.ok ? between(intent.relation, a.element, b.element) : this.notice(doc, shown.reason);
        }
        const chainA = this.ancestry(doc, intent.sourceId);
        const chainB = this.ancestry(doc, intent.targetId);
        const ownerNode = chainA.slice(1).find((n) => chainB.slice(1).includes(n));
        let owner: Element | undefined;
        let endA: Target | string = a;
        let endB: Target | string = b;
        if (ownerNode !== undefined) {
          const ot = this.targetOf(doc, ownerNode);
          owner = ot?.element;
          const pathTo = (chain: string[]) => chain.slice(0, chain.indexOf(ownerNode)).reverse().map((n) => this.targetOf(doc, n)?.element.name);
          const pa = pathTo(chainA);
          const pb = pathTo(chainB);
          if (pa.every((x) => x !== undefined) && pb.every((x) => x !== undefined)) {
            const quote = (n: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(n) ? n : `'${n.replace(/[\\']/g, (c) => "\\" + c)}'`);
            endA = pa.map((n) => quote(n!)).join(".");
            endB = pb.map((n) => quote(n!)).join(".");
          }
        } else owner = commonOwner(a.element, b.element);
        if (!owner) return this.notice(doc, "These two elements have no common owner on this diagram, so there is nowhere to put the connection.");
        // An interface usage or a binding is written in the common owner like a connection: `interface a.o to b.i;`, `bind a.o = b.i;`.
        const form = intent.relation === "interface" ? "interface" : intent.relation === "binding" ? "bind" : "connect";
        const r = await actions.service.connect(owner, endA, endB, { ...origin, form, placement: { diagram: origin.diagram } });
        const shown = await actions.report(r, form === "bind" ? "Added binding" : form === "interface" ? "Added interface usage" : "Added connection");
        return shown.ok ? between(form === "bind" ? "binding" : form === "interface" ? "interface" : "connection", a.element, b.element) : this.notice(doc, shown.reason);
      }
      case "relate": {
        const bad = badConnectIntent(intent);
        if (bad) return this.notice(doc, bad);
        const a = this.targetOf(doc, intent.sourceId);
        const b = this.targetOf(doc, intent.targetId);
        if (!a || !b) return this.notice(doc, "Both elements must be resolved to create a relationship.");
        const chosen = await chooseKind((items, o) => this.ui.pick(items as never, o) as never, a.element, b.element, relationshipKinds(this.ix(doc), a.element, b.element, { deep: true }), intent.relation);
        if (!chosen) return;
        if ("problem" in chosen) return this.notice(doc, chosen.problem);
        // The kinds the connect gesture already draws go through it (placement on this diagram, one undo entry); allocate is a plain model edit.
        if (chosen.kind === "allocate") {
          const refusal = actions.service.refuseIfInherited(a, "allocated");
          const r = refusal ?? (await actions.service.allocate(a.element, b.element, undefined, { ...origin }));
          const shown = await actions.report(r, "Added allocate");
          return shown.ok ? between("allocation", a.element, b.element) : this.notice(doc, shown.reason);
        }
        // Interface usage and binding are written in the common owner by the connect gesture; a subsetting is a model edit on the source (a derived line).
        if (chosen.kind === "subsetting") {
          const refusal = actions.service.refuseIfInherited(a, "made to subset another feature");
          const r = refusal ?? (await actions.service.relate(a.element, b.element, chosen.kind, { ...origin }));
          const shown = await actions.report(r, "Added subsetting");
          return shown.ok ? between("subsetting", a.element, b.element) : this.notice(doc, shown.reason);
        }
        const relation = chosen.kind === "connection" ? undefined : chosen.kind;
        return this.onModelIntent(doc, { kind: "connect", sourceId: intent.sourceId, targetId: intent.targetId, ...(relation ? { relation } : {}) });
      }
      case "connectNew": {
        const bad = badConnectIntent(intent);
        if (bad) return this.notice(doc, bad);
        const a = this.targetOf(doc, intent.sourceId);
        if (!a) return this.notice(doc, "The source of the line must be a resolved element.");
        const refusal = actions.service.refuseIfInherited(a, "connected");
        if (refusal) {
          void actions.report(refusal, "");
          return this.notice(doc, refusal.reason);
        }
        const root = resolveReference({ ref: d.root }, d, this.ix(doc), this.opts(doc));
        const parent = d.nodes.find((n) => n.id === intent.sourceId)?.parent;
        const known = new Set(d.edges.map((e) => e.id));
        const knownNodes = new Set(d.nodes.map((n) => n.id));
        if (typeof intent.name === "string" && a.element.owner) {
          const problem = nameProblem(intent.name, a.element.owner, undefined, this.ix(doc));
          if (problem) return this.notice(doc, problem);
        }
        const r = await actions.service.addConnectedNode(a.element, intent.paletteKind, intent.relation, { ...origin, ...(typeof intent.name === "string" ? { name: intent.name } : {}), ...(root ? { context: root } : {}), placement: { diagram: origin.diagram, ...(parent !== undefined ? { parentNode: parent } : {}), x: intent.x, y: intent.y } });
        const shown = await actions.report(r, `Added ${intent.paletteKind} and ${intent.relation}`);
        if (!shown.ok) return this.notice(doc, shown.reason);
        // A handle gesture (D152) selects the new node so the chain continues from it; the palette's quick bar selects the line.
        const freshNodes = intent.focus === "node" ? (doc.state.doc?.nodes ?? []).filter((n) => !knownNodes.has(n.id)).map((n) => n.id) : [];
        const fresh = freshNodes.length ? freshNodes : (doc.state.doc?.edges ?? []).filter((e) => !known.has(e.id)).map((e) => e.id);
        if (fresh.length) this.selectIds(doc, [fresh[fresh.length - 1]!]);
        const made = (doc.state.viewModel?.nodes ?? []).find((n) => !knownNodes.has(n.id));
        return `${made ? shortNode(made) : intent.paletteKind} added, with a ${intent.relation} from ${a.element.name ?? a.element.kind}`;
      }
      case "connectNewLifeline": {
        // D154: a handle dragged to empty canvas in a Sequence View. Choose the part to show (parts of the interaction not yet shown, or a new one), show it, write the message after the last one.
        const bad = badConnectIntent(intent);
        if (bad) return this.notice(doc, bad);
        const a = this.targetOf(doc, intent.sourceId);
        const owner = resolveReference({ ref: d.root }, d, this.ix(doc), this.opts(doc));
        if (!a || !owner) return this.notice(doc, "A message goes between two named lifelines of a resolved interaction.");
        const refusal = actions.service.refuseIfInherited(a, "connected");
        if (refusal) {
          void actions.report(refusal, "");
          return this.notice(doc, refusal.reason);
        }
        const from = participantName(a.element) ?? a.element.name;
        if (!from) return this.notice(doc, "A message goes between two named lifelines of a resolved interaction.");
        const shown = new Set(d.nodes.map((n) => n.ref));
        const candidates = interactionOf(this.ix(doc), owner).participants.filter((p) => p.element?.qualifiedName !== undefined && !shown.has(p.element.qualifiedName));
        const NEW = "New part usage";
        const pick = await this.ui.pick([...candidates.map((p) => ({ label: p.name, description: p.element!.kind, element: p.element! })), { label: NEW, description: "add a part to the interaction", element: undefined }] as never[], { title: "Message to a new lifeline", placeHolder: "Choose the part to show" }) as { label: string; element?: Element } | undefined;
        if (!pick) return;
        const known = new Set((doc.state.doc?.edges ?? []).map((e) => e.id));
        const makeNew = pick.label === NEW && pick.element === undefined;
        // A new part is written with the message in one plan (one edit, one undo step); when it is refused nothing is left behind.
        // An existing part is shown first: that is a layout change only, and it stays harmlessly if the message is refused.
        const to = makeNew ? defaultNameFor(this.ix(doc), owner, "part") : pick.label;
        if (!makeNew) this.addElementsTo(doc, [pick.element!], { x: intent.x, y: intent.y });
        const r = await actions.service.addMessage(owner, from, to, { ...(makeNew ? { newPart: true } : {}), ...(intent.after !== undefined ? { after: intent.after } : {}) }, { ...origin, placement: { diagram: origin.diagram } });
        const done = await actions.report(r, "Added message");
        if (!done.ok) return this.notice(doc, done.reason);
        if (makeNew) {
          const made = owner.qualifiedName !== undefined ? this.ix(doc).findByQualifiedName(`${owner.qualifiedName}::${to}`)[0] : undefined;
          if (made) this.addElementsTo(doc, [made], { x: intent.x, y: intent.y });
        }
        const fresh = (doc.state.doc?.edges ?? []).filter((e) => !known.has(e.id)).map((e) => e.id);
        if (fresh.length) this.selectIds(doc, [fresh[fresh.length - 1]!]);
        return `message from ${from} to ${to} added`;
      }
      case "reconnect": {
        const bad = badConnectIntent(intent);
        if (bad) return this.notice(doc, bad);
        const e = d.edges.find((x) => x.id === intent.id);
        const stmt = e ? resolveReference(e, d, this.ix(doc), this.opts(doc)) : undefined;
        const b = this.targetOf(doc, intent.nodeId);
        if (!e || !stmt || !b) return this.notice(doc, "The line or the element could not be found; it may be unresolved.");
        const root = resolveReference({ ref: d.root }, d, this.ix(doc), this.opts(doc));
        // Without the root the inherited check cannot be made (D18): refuse.
        if (!root) return this.notice(doc, "The diagram's root element could not be found, so it cannot be checked whether this end is inherited; the line was not changed.");
        const was = nameOf(intent.id);
        const r = await actions.service.reconnect(stmt, intent.end, b.element, { ...origin, context: root });
        const shown = await actions.report(r, "Moved the end of the line");
        if (!shown.ok) return this.notice(doc, shown.reason);
        this.selectIds(doc, [intent.id]);
        return `${was}, ${intent.end} moved to ${b.element.name ?? b.element.kind}`;
      }
      case "deleteFromModel": {
        const deleted: string[] = [];
        for (const id of intent.ids) {
          const was = nameOf(id);
          let t = this.targetOf(doc, id);
          if (!t) {
            // The model may be behind the text for a moment (an edit that was just saved): look again when it has caught up.
            await actions.service.ready();
            t = this.targetOf(doc, id);
          }
          if (!t) {
            // Never a delete that asks nothing and does nothing (#1059): say that the model does not know the item.
            const why = `${was} was not found in the model (it may have been renamed, moved or deleted there), so nothing was deleted. Use Remove from Diagram to take it off the diagram.`;
            this.notice(doc, why);
            reportMessage("warning", why); // an agent reads it in sysml_ui_state
            continue;
          }
          // An edge (succession, transition, message) is an unnamed statement: always ask, naming its text.
          const r = await actions.delete(t, { origin, ...(intent.impact || d.edges.some((e) => e.id === id) ? { alwaysConfirm: true } : {}) });
          if (r?.ok) deleted.push(was);
          else if (r) this.notice(doc, r.reason);
        }
        return deleted.length ? `${deleted.length === 1 ? deleted[0] : `${deleted.length} items`} deleted from the model` : undefined;
      }
      case "redefine": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return;
        const refusal = actions.service.refuseIfInherited(t, "redefined");
        if (refusal) { void actions.report(refusal, ""); return this.notice(doc, refusal.reason); }
        const r = await actions.redefine(t.element, { origin });
        if (r && !r.ok) return this.notice(doc, r.reason);
        return r ? `${elementName(t.element)}, inherited feature redefined` : undefined;
      }
      case "stateAction": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return;
        const kind = intent.action;
        if (kind !== "entry" && kind !== "do" && kind !== "exit") return;
        const current = stateActionOf(this.ix(doc), t.element, kind);
        let text: string | undefined;
        if (intent.op !== "remove") {
          text = await this.ui.input({ title: `${intent.op === "add" ? "Add" : "Edit"} ${kind} action`, prompt: `The ${kind} action of ${t.element.name ?? t.element.kind}: a name, or \`action name\``, ...(current !== undefined ? { value: current } : {}) });
          if (text === undefined) return;
        }
        const r = await actions.service.stateAction(t, intent.op, kind, text, origin);
        const shown = await actions.report(r, `${intent.op === "remove" ? "Removed" : intent.op === "add" ? "Added" : "Changed"} the ${kind} action`);
        return shown.ok ? `${elementName(t.element)}, ${kind} action ${intent.op === "remove" ? "removed" : intent.op === "add" ? "added" : "changed"}` : this.notice(doc, shown.reason);
      }
      case "addTransition": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return;
        const refusal = actions.service.refuseIfInherited(t, "extended");
        if (refusal) { void actions.report(refusal, ""); return this.notice(doc, refusal.reason); }
        const state = t.element;
        const nodes = state.members.filter((m) => isStateNode(m) && m.name !== undefined);
        const from = await this.ui.pick([...nodes.map((m) => ({ label: m.name!, description: m.kind })), { label: "start", description: "the start of the state" }], { title: "Transition from", placeHolder: "Choose the source" });
        if (!from) return;
        const to = await this.ui.pick([...nodes.map((m) => ({ label: m.name!, description: m.kind })), { label: "done", description: "the end of the state" }], { title: "Transition to", placeHolder: "Choose the target" });
        if (!to) return;
        const find = (label: string): Element | undefined => (label === "start" || label === "done" ? virtualNode(state, label) : nodes.find((m) => m.name === label));
        const a = find(from.label), b = find(to.label);
        if (!a || !b) return;
        const trigger = await this.ui.input({ title: "New transition", prompt: `Trigger of the transition from ${from.label} to ${to.label} (optional; leave empty for none; guard and effect are in the Properties)` });
        if (trigger === undefined) return;
        const r = await actions.service.addTransition(state, a, b, trigger.trim() === "" ? {} : { trigger: trigger.trim() }, { ...origin, placement: { diagram: origin.diagram } });
        const shown = await actions.report(r, "Added transition");
        return shown.ok ? `transition from ${from.label} to ${to.label} added` : this.notice(doc, shown.reason);
      }
      case "setDirection": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return;
        const refusal = actions.service.refuseIfInherited(t, "given another direction");
        if (refusal) { void actions.report(refusal, ""); return this.notice(doc, refusal.reason); }
        const dir = await this.ui.pick([{ label: "in" }, { label: "out" }, { label: "inout" }, { label: "none", description: "remove the direction" }], { title: `Direction of ${t.element.name ?? t.element.kind}`, placeHolder: "in, out, inout or none" });
        if (!dir) return;
        const r = await actions.service.setProperties(t, { direction: dir.label === "none" ? null : (dir.label as "in" | "out" | "inout") }, origin);
        const shown = await actions.report(r, `Set the direction of ${t.element.name ?? t.element.kind}`);
        return shown.ok ? `${elementName(t.element)}, direction ${dir.label === "none" ? "removed" : `set to ${dir.label}`}` : this.notice(doc, shown.reason);
      }
      case "addItem": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return;
        const refusal = actions.service.refuseIfInherited(t, "extended");
        if (refusal) { void actions.report(refusal, ""); return this.notice(doc, refusal.reason); }
        const owner = t.element;
        const name = await this.ui.input({ title: "New item", prompt: `Name of the new item in ${owner.name ?? owner.kind}`, validateInput: (v) => nameProblem(v, owner, undefined, this.ix(doc)) });
        if (name === undefined) return;
        const problem = nameProblem(name, owner, undefined, this.ix(doc));
        if (problem) return this.notice(doc, problem);
        const dir = await this.ui.pick([{ label: "in", description: "an input item" }, { label: "out", description: "an output item" }, { label: "inout", description: "an item in and out" }, { label: "none", description: "no direction" }], { title: "Direction of the item", placeHolder: "in, out, inout or none" });
        if (!dir) return;
        const types = typeCandidates(this.ix(doc), { kind: "item" } as Element, "");
        const type = await this.ui.pick([{ label: "(no type)", description: "" }, ...types.map((x) => ({ label: x.name, description: x.qualifiedName }))], { title: "Type of the item", placeHolder: "Choose an item definition, or no type", matchOnDescription: true });
        if (!type) return;
        const r = await actions.service.addElement(owner, { kind: "item", name, ...(dir.label !== "none" ? { direction: dir.label as "in" | "out" | "inout" } : {}), ...(type.description ? { type: type.description } : {}) }, { ...origin });
        const shown = await actions.report(r, `Added item ${name}`);
        return shown.ok ? `item ${name} added` : this.notice(doc, shown.reason);
      }
      case "duplicate": {
        const els: Element[] = [];
        const at = new Map<Element, { x?: number; y?: number; parentNode?: string }>();
        for (const id of Array.isArray(intent.ids) ? intent.ids : []) {
          const t = typeof id === "string" ? this.targetOf(doc, id) : undefined;
          if (!t) continue;
          const refusal = actions.service.refuseIfInherited(t, "duplicated");
          if (refusal) {
            void actions.report(refusal, "");
            return this.notice(doc, refusal.reason);
          }
          if (d.edges.some((e) => e.id === id)) continue;
          const node = d.nodes.find((n) => n.id === id);
          els.push(t.element);
          if (node) at.set(t.element, { ...(node.x !== undefined ? { x: node.x + 30 } : {}), ...(node.y !== undefined ? { y: node.y + 30 } : {}), ...(node.parent !== undefined ? { parentNode: node.parent } : {}) });
        }
        if (!els.length) return this.notice(doc, "Select an element to duplicate.");
        const r = await actions.duplicate(els, { origin, at });
        if (r && !r.ok) return this.notice(doc, r.reason);
        return r ? `${els.length === 1 ? elementName(els[0]!) : `${els.length} elements`} duplicated` : undefined;
      }
      case "rename": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return this.rowGone(doc, intent.id);
        const was = elementName(t.element);
        // A label with shorthand (`name :> sub : Type [0..*]`, D109) sets the parts it gives; a plain label is a rename.
        if (typeof intent.name === "string" && looksLikeShorthand(intent.name)) {
          const refusal = actions.service.refuseIfInherited(t, "changed");
          if (refusal) { void actions.report(refusal, ""); return this.notice(doc, refusal.reason); }
          const sr = await actions.report(await actions.service.applyShorthand(t, intent.name, origin), "Updated from the label");
          return sr.ok ? `${was} changed to ${intent.name}` : this.notice(doc, sr.reason);
        }
        const r = await actions.rename(t, { origin, name: intent.name });
        if (r && !r.ok) return this.notice(doc, r.reason);
        return r ? `${was} renamed to ${intent.name}` : undefined;
      }
      case "setProperties": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return this.rowGone(doc, intent.id);
        const was = elementName(t.element);
        const r = await actions.report(await actions.service.setProperties(t, intent.changes, origin), "Changed properties");
        if (!r.ok) return this.notice(doc, r.reason);
        this.rerender(doc);
        return propertiesDone(was, intent.changes);
      }
      case "setTransition": {
        const e = d.edges.find((x) => x.id === intent.id);
        const el = e ? resolveReference(e, d, this.ix(doc), this.opts(doc)) : undefined;
        if (!el) return this.notice(doc, "The transition could not be found; it may be unresolved.");
        const changes = intent.changes && typeof intent.changes === "object" ? intent.changes : {};
        const parts: { trigger?: string; guard?: string; effect?: string } = {};
        for (const k of ["trigger", "guard", "effect"] as const) if (typeof changes[k] === "string") parts[k] = changes[k];
        const r = await actions.report(await actions.service.setTransition(el, parts, origin), "Changed transition");
        if (!r.ok) return this.notice(doc, r.reason);
        this.rerender(doc);
        const e2 = doc.state.viewModel?.edges.find((x) => x.id === intent.id);
        return `${e2 ? edgeName(e2, doc.state.viewModel!.nodes) : "transition"} changed`;
      }
      case "nest": {
        const t = this.targetOf(doc, intent.id);
        // Out of a parent: one level up, the parent's owner (refused when there is none).
        const owner: Element | undefined = intent.targetId !== undefined ? this.targetOf(doc, intent.targetId)?.element : t?.element.owner?.owner;
        if (t && intent.targetId === undefined && !owner) {
          this.notice(doc, `${t.element.name ?? "The element"} is not inside anything that is itself owned, so there is nowhere further out to move it.`);
          return void this.rerender(doc);
        }
        if (!t || !owner) {
          this.notice(doc, "The element or the target could not be found; it may be unresolved.");
          return void this.rerender(doc);
        }
        const was = elementName(t.element);
        const r = await actions.report(await actions.service.nest(t, owner, origin), "Moved");
        if (!r.ok) this.notice(doc, r.reason);
        this.rerender(doc);
        return r.ok ? `${was} moved into ${owner.name ?? owner.kind}` : undefined;
      }
      case "shownIn": {
        const t = this.targetOf(doc, intent.id);
        if (t) await this.drill?.shownIn(doc, t.element);
        return;
      }
      case "goToDefinition": {
        const t = this.targetOf(doc, intent.id);
        if (!t) return this.rowGone(doc, intent.id);
        const r = t.element.nameRange ?? t.element.range;
        const td = await vscode.workspace.openTextDocument(vscode.Uri.parse(t.element.uri));
        logEvent(this.logger, "debug", "editor.open", { cause: "goToDefinition from diagram", qn: t.element.qualifiedName, file: this.rel(t.element.uri) }, doc.logId);
        await vscode.window.showTextDocument(td, { selection: new vscode.Range(r.start.line, r.start.column, r.end.line, r.end.column) });
        return;
      }
    }
  }

  /**
   * A succession, transition or message drawn between two nodes. The statement goes into the element that owns both
   * (the root for a message); the same `ModelService` operations serve the agent tools.
   */
  private async drawBehaviorEdge(doc: SysmlDiagramDocument, actions: ModelActions, relation: "succession" | "transition" | "message", a: Target, b: Target, origin: { diagram: string }, after?: number): Promise<string | undefined> {
    const d = doc.state.doc;
    if (!d) return;
    const index = this.ix(doc);
    for (const t of [a, b]) {
      const refusal = actions.service.refuseIfInherited(t, "connected");
      if (refusal) {
        void actions.report(refusal, "");
        return this.notice(doc, refusal.reason);
      }
    }
    const known = new Set(d.edges.map((e) => e.id));
    let r: OpResult;
    if (relation === "message") {
      const owner = resolveReference({ ref: d.root }, d, index, this.opts(doc));
      const from = participantName(a.element) ?? a.element.name;
      const to = participantName(b.element) ?? b.element.name;
      if (!owner || !from || !to) return this.notice(doc, "A message goes between two named lifelines of a resolved interaction.");
      const typed = await this.ui.input({ title: "New message", prompt: `Name of the message from ${from} to ${to} (optional; leave empty for none)`, validateInput: (v) => (v.trim() === "" ? undefined : nameProblem(v, owner, undefined, index)) });
      if (typed === undefined) return;
      r = await actions.service.addMessage(owner, from, to, { ...(typed.trim() === "" ? {} : { name: typed.trim() }), ...(after !== undefined ? { after } : {}) }, { ...origin, placement: { diagram: origin.diagram } });
    } else {
      const owner = isSynthetic(a.element) ? a.element.owner : isSynthetic(b.element) ? b.element.owner : a.element.owner === b.element.owner ? a.element.owner : commonOwner(a.element, b.element);
      const root = resolveReference({ ref: d.root }, d, index, this.opts(doc));
      if (!owner) return this.notice(doc, "These two elements have no common owner on this diagram, so there is nowhere to put the statement.");
      r = relation === "succession"
        ? await actions.service.addSuccession(owner, a.element, b.element, { ...origin, ...(root ? { context: root } : {}), placement: { diagram: origin.diagram } })
        : await actions.service.addTransition(owner, a.element, b.element, {}, { ...origin, ...(root ? { context: root } : {}), placement: { diagram: origin.diagram } });
    }
    const shown = await actions.report(r, `Added ${relation}`);
    if (!shown.ok) return this.notice(doc, shown.reason);
    const fresh = (doc.state.doc?.edges ?? []).filter((e) => !known.has(e.id)).map((e) => e.id);
    if (fresh.length) this.selectIds(doc, [fresh[fresh.length - 1]!]);
    return `${relation} from ${a.element.name ?? a.element.kind} to ${b.element.name ?? b.element.kind} added`;
  }

  /** A flow drawn from the pin of one action to the pin of another: `flow from a.x to b.y;` in the action that holds both. */
  private async drawFlow(doc: SysmlDiagramDocument, actions: ModelActions, sourceId: string, targetId: string, origin: { diagram: string }): Promise<string | undefined> {
    const vm = doc.state.viewModel?.nodes ?? [];
    const end = (id: string): { action: Element; pin: string } | undefined => {
      const n = vm.find((x) => x.id === id);
      const action = n?.pin && n.attachedTo !== undefined ? this.targetOf(doc, n.attachedTo)?.element : undefined;
      return action && n ? { action, pin: n.label } : undefined;
    };
    const a = end(sourceId), b = end(targetId);
    if (!a || !b) return this.notice(doc, "A flow connects two parameter pins: start on an output pin and end on an input pin.");
    if (vm.find((x) => x.id === sourceId)?.pin?.direction === "in" || vm.find((x) => x.id === targetId)?.pin?.direction === "out") return this.notice(doc, "A flow runs from an output pin to an input pin.");
    const owner = commonOwner(a.action, b.action);
    if (!owner) return this.notice(doc, "These two actions have no common owner on this diagram, so there is nowhere to put the flow.");
    const path = (e: { action: Element; pin: string }): string | undefined => {
      const names: string[] = [];
      for (let x: Element | undefined = e.action; x && x !== owner; x = x.owner) {
        if (x.name === undefined) return undefined;
        names.unshift(/^[A-Za-z_][A-Za-z0-9_]*$/.test(x.name) ? x.name : `'${x.name.replace(/[\\']/g, (c) => "\\" + c)}'`);
      }
      return [...names, /^[A-Za-z_][A-Za-z0-9_]*$/.test(e.pin) ? e.pin : `'${e.pin.replace(/[\\']/g, (c) => "\\" + c)}'`].join(".");
    };
    const from = path(a), to = path(b);
    if (!from || !to) return this.notice(doc, "An action on the way has no name, so the flow end cannot be written.");
    const known = new Set((doc.state.doc?.edges ?? []).map((e) => e.id));
    const r = await actions.report(await actions.service.addFlow(owner, from, to, { ...origin, placement: { diagram: origin.diagram } }), "Added flow");
    if (!r.ok) return this.notice(doc, r.reason);
    const fresh = (doc.state.doc?.edges ?? []).filter((e) => !known.has(e.id)).map((e) => e.id);
    if (fresh.length) this.selectIds(doc, [fresh[fresh.length - 1]!]);
    return `flow from ${from} to ${to} added`;
  }

  /** The selected ids without a Sequence View's context box: it is the root, selectable but never moved, removed or deleted (#833). */
  private editableSelection(doc: SysmlDiagramDocument): string[] {
    const ctx = doc.state.viewModel?.context?.id;
    return doc.selection.filter((i) => i !== ctx);
  }

  /** With a row of a compartment selected in the active tab the commands on the selected nodes say so: the row's node is not what the user chose (#1034). */
  private rowRefused(doc: SysmlDiagramDocument): boolean {
    if (![...(this.panels.get(doc.key) ?? [])].some((p) => p.panel.active && p.row?.row !== undefined)) return false;
    void showInfo("A row is selected, not the box: click the name in the box first.");
    return true;
  }

  /** "Delete from Model…" on the selected nodes (the command and the context menu). */
  async deleteSelectionFromModel(doc: SysmlDiagramDocument, impact = false): Promise<void> {
    const ids = this.editableSelection(doc);
    if (!ids.length) {
      void showInfo(doc.selection.length ? "The context box is the diagram's root; it cannot be deleted here." : "Select an element in the diagram first.");
      return;
    }
    if (this.rowRefused(doc)) return;
    this.sayDone(doc, await this.onModelIntent(doc, { kind: "deleteFromModel", ids, ...(impact ? { impact: true } : {}) }));
  }

  /** "Duplicate" on the selected nodes (the command, the context menu and Ctrl+D). */
  async duplicateSelection(doc: SysmlDiagramDocument): Promise<void> {
    const ids = this.editableSelection(doc);
    if (!ids.length) {
      void showInfo(doc.selection.length ? "The context box is the diagram's root; it cannot be duplicated here." : "Select an element in the diagram first.");
      return;
    }
    if (this.rowRefused(doc)) return;
    this.sayDone(doc, await this.onModelIntent(doc, { kind: "duplicate", ids }));
  }

  // ---- model-aware actions ---------------------------------------------------------------

  /** `follows`: only because the tree selected it, so it is no selection of its own. */
  private selectIds(doc: SysmlDiagramDocument, ids: string[], follows = false): void {
    if (!ids.length) return;
    if (!follows) this.onSelected?.();
    doc.selection = ids;
    this.syncSelectionKey();
    let sent = false;
    for (const p of this.panels.get(doc.key) ?? []) {
      if (!p.ready || p.lastHash === undefined) { if (p.pendingShow) p.pendingShow = { ...p.pendingShow, ids }; continue; }
      p.selection = ids;
      p.row = undefined;
      this.scheduleRelations(doc, p);
      this.post(p, { type: "select", ids, ...p.turns.ask() });
      sent = true;
    }
    doc.pendingSelect = sent ? undefined : ids;
  }

  /** Select, reveal and focus in one tab (D186); at once, or after its first render. No ids with `reveal`: nothing is selected and the drawing is fitted. `late`: asked for before that render, so it is no newer selection now. */
  private show(doc: SysmlDiagramDocument, p: Panel, view: Shown, late = false): void {
    if (!late) this.onSelected?.();
    doc.selection = view.ids;
    doc.pendingSelect = undefined;
    this.syncSelectionKey();
    if (!p.ready || p.lastHash === undefined) { p.pendingShow = view; return; }
    p.pendingShow = undefined;
    p.selection = view.ids;
    p.row = undefined;
    this.scheduleRelations(doc, p);
    this.post(p, { type: "select", ids: view.ids, ...(view.reveal ? { reveal: true } : {}), ...(view.focus ? { focus: true } : {}), ...p.turns.ask() });
  }

  /** diagram.select: the selected element's qualified name and the file it resolved from. */
  private logSelect(doc: SysmlDiagramDocument, p: Panel): void {
    logEvent(this.logger, "debug", "diagram.select", () => {
      const d = doc.state.doc;
      const ids = doc.selection;
      const node = d?.nodes.find((n) => n.id === ids[ids.length - 1]);
      const el = d && node ? resolveReference(node, d, this.ix(doc), this.opts(doc)) : undefined;
      return { count: ids.length, qn: el?.qualifiedName ?? node?.ref, file: el ? this.rel(el.uri) : undefined };
    }, p.logId);
  }

  /** The tree follows a node selected in a diagram (behind `sysml.tree.followCursor`). */
  private followSelection(doc: SysmlDiagramDocument, corr?: string, inTree = true): void {
    const follow = inTree && this.followInTree && vscode.workspace.getConfiguration("sysml").get<boolean>("tree.followCursor", true);
    if (!follow && !this.onSelectedElement) return;
    const d = doc.state.doc;
    const id = doc.selection[doc.selection.length - 1];
    const node = d?.nodes.find((n) => n.id === id);
    if (!d || !node) return;
    const el = resolveReference(node, d, this.ix(doc), this.opts(doc));
    if (!el) return;
    this.onSelectedElement?.(el);
    if (follow) this.followInTree!(el, "diagram selection", corr);
  }

  /** References copied from a diagram, shared by all open diagrams (D47). */
  private clipboard?: DiagramClip;

  /**
   * A change of the layout groups (D217): the webview lays out the changed groups and answers with one `groups` edit, so
   * the change and its layout are one undo step. With no ready panel the groups alone are stored.
   */
  private applyGroupChange(doc: SysmlDiagramDocument, change: GroupChange): void {
    const p = [...(this.panels.get(doc.key) ?? [])].find((x) => x.ready);
    if (p) { this.post(p, { type: "layoutGroups", label: change.label, groups: change.groups, ...(change.strategy !== undefined ? { strategy: change.strategy } : {}) }); return; }
    const cur = this.activeDoc(doc) ?? doc.state.doc;
    const next = cur ? applyGroups(cur, change.groups, change.strategy) : undefined;
    if (next) this.edit(doc, next, change.label);
  }

  /** The node commands: Show/Hide Parts and Ports, Display Related Elements, Copy and Paste. All are layout edits. */
  async nodeCommand(doc: SysmlDiagramDocument, command: NodeCommand, id?: string, ids?: string[], arg?: unknown): Promise<void> {
    const cur = doc.state.doc;
    if (!cur) { this.ui.notify("This diagram cannot be edited: its file does not parse."); return; }
    const index = this.ix(doc);
    const opts = this.opts(doc);
    const known = (i: unknown): i is string => typeof i === "string" && cur.nodes.some((n) => n.id === i);
    const selected = (Array.isArray(ids) ? ids : this.editableSelection(doc)).filter(known);
    if ((VISIBILITY_COMMANDS as readonly string[]).includes(command)) {
      await visibilityCommand({ ui: this.ui, index, opts, doc: cur, vm: doc.state.viewModel, selected, now: () => this.activeDoc(doc), edit: (d, label) => this.edit(doc, d, label), select: (ids) => this.selectIds(doc, ids) }, command as never, id);
      return;
    }
    if ((STYLE_COMMANDS as readonly string[]).includes(command)) {
      await styleCommand({ ui: this.ui, doc: cur, selected, now: () => this.activeDoc(doc), edit: (d, label) => this.edit(doc, d, label) }, command as never);
      return;
    }
    if ((GROUP_COMMANDS as readonly string[]).includes(command)) {
      await groupCommand({ ui: this.ui, doc: cur, selected, now: () => this.activeDoc(doc), apply: (change) => this.applyGroupChange(doc, change) }, command, arg && typeof arg === "object" ? arg : undefined);
      return;
    }
    if (command === "copy") {
      const clip = copyNodes(cur, selected);
      if (!clip) { this.ui.notify("Select one or more nodes to copy."); return; }
      this.clipboard = clip;
      this.lastCopy = "elements";
      return;
    }
    if (command === "paste") {
      if (!this.clipboard) { this.ui.notify("Nothing to paste: copy nodes in a diagram first."); return; }
      const r = pasteNodes(cur, index, this.clipboard, opts);
      if (r.added) this.edit(doc, r.doc, "Paste");
      const parts: string[] = [];
      if (r.skipped) parts.push(`${r.skipped} element${r.skipped === 1 ? " was" : "s were"} skipped: this kind of diagram cannot show ${r.skipped === 1 ? "it" : "them"}`);
      if (r.missing) parts.push(`${r.missing} element${r.missing === 1 ? " was" : "s were"} skipped: ${r.missing === 1 ? "it" : "they"} no longer exist${r.missing === 1 ? "s" : ""} (renamed or deleted since the copy)`);
      if (parts.length) this.ui.notify(`${parts.join("; ")}.`);
      else if (!r.added) this.ui.notify("Everything copied is already drawn in this diagram.");
      return;
    }
    const nodeId = known(id) ? id : selected[selected.length - 1];
    if (nodeId === undefined) { this.ui.notify("Select a node first."); return; }
    if (!FREE_KINDS.includes(cur.kind)) { this.ui.notify("This command is not available in this kind of diagram."); return; }
    if (command === "showHideMembers") {
      const choices = memberChoices(cur, index, nodeId, opts);
      if (!choices.length) { this.ui.notify("This element has no parts or ports."); return; }
      const items = choices.map((c) => ({ label: c.label, description: `${c.kind}${c.inheritedFrom ? `, inherited from ${c.inheritedFrom}` : ""}`, picked: c.drawn, key: c.key }));
      const picked = await this.ui.pickMany(items, { title: "Show/Hide Parts and Ports", placeHolder: "Tick what the diagram shows" });
      if (!picked) return;
      const now = this.activeDoc(doc);
      if (!now) return;
      const r = setMembers(now, index, nodeId, new Set(picked.map((p) => p.key)), opts, doc.state.viewModel);
      if (r.added || r.removed) this.edit(doc, r.doc, "Show/Hide Parts and Ports");
      if (r.refused) this.notice(doc, r.refused);
      return;
    }
    // displayRelated
    const missing = missingRelated(cur, index, nodeId, opts);
    if (!missing.length) { this.ui.notify("Every related element is already drawn."); return; }
    const kinds = [...new Set(missing.map((m) => m.kind))];
    const items = kinds.map((k) => ({ label: RELATED_LABELS[k], description: `${missing.filter((m) => m.kind === k).length} not drawn`, picked: false, relKind: k }));
    const picked = await this.ui.pickMany(items, { title: "Display Related Elements", placeHolder: "Choose the kinds of relation to follow" });
    if (!picked?.length) return;
    const now = this.activeDoc(doc);
    if (!now) return;
    const r = displayRelated(now, index, nodeId, new Set<RelatedKind>(picked.map((p) => p.relKind)), opts);
    if (r.added) this.edit(doc, r.doc, "Display Related Elements");
    if (r.refused) this.notice(doc, r.refused);
  }

  private readonly history = new NavHistory();
  private navigating = false;

  /** A diagram is now shown in a group: record it, except when Back or Forward put it there. */
  private visited(doc: SysmlDiagramDocument, panel: vscode.WebviewPanel): void {
    if (doc.renderOnly || this.navigating || panel.viewColumn === undefined) return;
    this.history.visit(String(panel.viewColumn), doc.uri.toString());
    void this.updateNavContext(panel.viewColumn);
  }

  private async updateNavContext(column: vscode.ViewColumn | undefined): Promise<void> {
    const key = column === undefined ? undefined : String(column);
    await vscode.commands.executeCommand("setContext", "sysml.diagramCanBack", key !== undefined && this.history.canBack(key));
    await vscode.commands.executeCommand("setContext", "sysml.diagramCanForward", key !== undefined && this.history.canForward(key));
  }

  /** Back or Forward in the active diagram's tab group: reopen that diagram there (D52); a replaced preview tab is closed. Resolves to the uri shown. */
  async navigate(dir: -1 | 1): Promise<string | undefined> {
    const doc = this.activeDocument();
    const col = [...(doc ? this.panels.get(doc.key) ?? [] : [])].find((p) => p.panel.active)?.panel.viewColumn;
    if (!doc || col === undefined) { this.ui.notify("Open a diagram first."); return undefined; }
    const key = String(col);
    // A diagram that is open and unsaved has no file yet and still exists (D186).
    const exists = async (u: string) => this.docs.get(u)?.pending === true || vscode.workspace.fs.stat(vscode.Uri.parse(u)).then(() => true, () => false);
    const to = await this.history.step(key, dir, exists);
    if (!to) { this.ui.notify(dir < 0 ? "There is no earlier diagram." : "There is no later diagram."); await this.updateNavContext(col); return undefined; }
    this.navigating = true;
    try {
      const from = doc.uri.toString();
      this.logger.debug(`open ${to.split("/").pop()} (diagram history ${dir < 0 ? "back" : "forward"} from ${doc.uri.path.split("/").pop()})`);
      await vscode.commands.executeCommand("vscode.openWith", vscode.Uri.parse(to), VIEW_TYPE, { viewColumn: col, preview: false });
      // The diagram left behind is closed when it is a clean preview tab; otherwise its tab stays.
      for (const tab of vscode.window.tabGroups.all.flatMap((g) => g.tabs)) {
        if (tab.isPreview && !tab.isDirty && tab.input instanceof vscode.TabInputCustom && tab.input.viewType === VIEW_TYPE && tab.input.uri.toString() === from) void vscode.window.tabGroups.close(tab);
      }
    } finally {
      this.navigating = false;
    }
    await this.updateNavContext(col);
    return to;
  }

  /** The image theme: the fixed light one, or the editor's (setting `sysml.diagram.imageTheme`). */
  private imageTheme(): PngTheme {
    if (vscode.workspace.getConfiguration("sysml.diagram").get<string>("imageTheme") !== "editor") return "light";
    const k = vscode.window.activeColorTheme.kind;
    return k === vscode.ColorThemeKind.Light || k === vscode.ColorThemeKind.HighContrastLight ? "editor-light" : "editor-dark";
  }

  private async openPanelKey(doc: SysmlDiagramDocument): Promise<string> {
    await this.waitUntil(() => this.renderedPanel(doc.key) !== undefined, 10_000, "the diagram editor to render", doc.key);
    return doc.key;
  }

  /** Write the image to `dest`, or show the error; true when written. The whole diagram, independent of zoom. */
  private async writeImage(dest: vscode.Uri, png: string | undefined, svg: string | undefined): Promise<boolean> {
    try {
      await vscode.workspace.fs.writeFile(dest, svg !== undefined ? encoder.encode(svg) : Buffer.from(png ?? "", "base64"));
      return true;
    } catch (e) {
      this.ui.error(`The image could not be written to ${dest.fsPath || dest.toString()}: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }

  /** Save as Image: PNG or SVG by the chosen file's extension (D50); resolves to the written uri, or undefined. */
  async saveImage(doc: SysmlDiagramDocument, known?: { png: string }): Promise<vscode.Uri | undefined> {
    if (!doc.state.doc) { this.ui.notify("This diagram cannot be exported: its file does not parse."); return undefined; }
    const base = doc.uri.path.split("/").pop()?.replace(/\.sysmld$/, "") ?? "diagram";
    const dest = await this.ui.saveImage(vscode.Uri.joinPath(doc.uri, "..", `${base}.png`));
    if (!dest) return undefined;
    try {
      const key = await this.openPanelKey(doc);
      if (/\.svg$/i.test(dest.path)) {
        const r = await this.request<"pngResult">(key, (requestId) => ({ type: "exportPng", requestId, theme: this.imageTheme(), svg: true }));
        if (r.error || !r.svg) throw new Error(r.error ?? "SVG export returned nothing");
        return (await this.writeImage(dest, undefined, r.svg)) ? dest : undefined;
      }
      const png = known?.png ?? (await this.exportPng(key, this.imageTheme(), 2400));
      return (await this.writeImage(dest, png, undefined)) ? dest : undefined;
    } catch (e) {
      this.ui.error(`The diagram image could not be created: ${e instanceof Error ? e.message : String(e)}`);
      return undefined;
    }
  }

  /** Copy as Image: a PNG on the clipboard; when the webview may not write it, offer to save it as a file instead. */
  async copyImage(doc: SysmlDiagramDocument): Promise<"copied" | "saved" | "failed"> {
    if (!doc.state.doc) { this.ui.notify("This diagram cannot be exported: its file does not parse."); return "failed"; }
    try {
      const key = await this.openPanelKey(doc);
      const r = await this.request<"copyResult">(key, (requestId) => ({ type: "copyImage", requestId, theme: this.imageTheme() }));
      if (r.copied) { this.lastCopy = "image"; return "copied"; }
      if (!r.base64) throw new Error(r.error ?? "the image could not be created");
      const choice = await this.ui.choose(`The image could not be put on the clipboard (${r.error ?? "not allowed"}). Save it as a file instead?`, ["Save as Image..."]);
      return choice ? ((await this.saveImage(doc, { png: r.base64 })) ? "saved" : "failed") : "failed";
    } catch (e) {
      this.ui.error(`The diagram image could not be copied: ${e instanceof Error ? e.message : String(e)}`);
      return "failed";
    }
  }

  /** Turn the legend on or off (diagram style, a layout edit). */
  toggleLegend(doc: SysmlDiagramDocument): void {
    const cur = doc.state.doc;
    if (!cur) return;
    const on = cur.style?.legend === true;
    const next = applyDiagramStyle(cur, { legend: !on });
    if (next) this.edit(doc, next, on ? "Hide Legend" : "Show Legend");
  }

  /** Turn swimlanes on or off for an Action Flow view (a layout edit, undoable, unsaved until saved) and lay the diagram out (D226). */
  toggleSwimlanes(doc: SysmlDiagramDocument): void {
    const cur = doc.state.doc;
    if (!cur) return;
    if (cur.kind !== "actionFlow") { this.ui.notify("Swimlanes are for Action Flow views."); return; }
    const on = cur.style?.swimlanes === true;
    const next = applyDiagramStyle(cur, { swimlanes: !on });
    if (!next) return;
    this.showSwimlanes(doc, next, on ? "Hide Swimlanes" : "Show Swimlanes");
    this.sayDone(doc, on ? "swimlanes hidden" : "swimlanes shown");
  }

  /** The edit that turned lanes on or off, with the layout it asks for in one undo step, and why no lane is drawn when there is none (D223). */
  private showSwimlanes(doc: SysmlDiagramDocument, next: FileDoc, label: string): void {
    this.edit(doc, next, label, true);
    this.runCommand(doc, "autoLayout", true, false);
    const index = this.ix(doc);
    const why = noLanesReason(buildViewModel(next, resolveDiagram(next, index, this.opts(doc)), index));
    if (why) this.notice(doc, why);
  }

  /** Save the nodes drawn now as an aspect, apply or clear one, or delete one (D49); layout edits. */
  async aspectCommand(doc: SysmlDiagramDocument, command: "save" | "apply" | "clear" | "delete"): Promise<void> {
    const cur = doc.state.doc;
    if (!cur) { this.ui.notify("This diagram cannot be edited: its file does not parse."); return; }
    const names = Object.keys(aspectsOf(cur));
    if (command === "save") {
      const drawn = cur.nodes.filter((n) => doc.state.viewModel?.nodes.some((v) => v.id === n.id) ?? true).map((n) => n.id);
      if (!drawn.length) { this.ui.notify("Nothing is drawn: there is nothing to save as an aspect."); return; }
      const name = await this.ui.input({ title: "Save Aspect", prompt: "Name of the aspect (saving under an existing name replaces it)", value: names.includes(activeAspect(cur) ?? "") ? activeAspect(cur) : "" });
      const now = doc.state.doc;
      if (!name?.trim() || !now) return;
      const next = saveAspect(now, name, drawn);
      if (next) this.edit(doc, next, "Save Aspect");
      return;
    }
    if (command === "clear") {
      const next = applyAspect(cur, undefined);
      if (next) this.edit(doc, next, "Clear Aspect");
      else this.ui.notify("No aspect is applied.");
      return;
    }
    if (!names.length) { this.ui.notify("This diagram has no aspects: save the nodes drawn as one first."); return; }
    const pick = await this.ui.pick(names.map((n) => ({ label: n, description: n === activeAspect(cur) ? "applied" : `${aspectsOf(cur)[n]!.length} nodes` })), { title: command === "apply" ? "Apply Aspect" : "Delete Aspect", placeHolder: "Choose an aspect" });
    const now = doc.state.doc;
    if (!pick || !now) return;
    const next = command === "apply" ? applyAspect(now, pick.label) : deleteAspect(now, pick.label);
    if (next) this.edit(doc, next, command === "apply" ? "Apply Aspect" : "Delete Aspect");
  }

  private activeDoc(doc: SysmlDiagramDocument): FileDoc | undefined {
    return doc.state.doc;
  }

  /** Add elements to the diagram as one undoable edit; existing ones are just selected. */
  addElementsTo(doc: SysmlDiagramDocument, elements: Element[], at?: { x: number; y: number }): { ids: string[]; added: number } {
    const cur = doc.state.doc;
    if (!cur) throw new Error("This diagram cannot be edited: its file does not parse.");
    const index = this.ix(doc);
    // The diagram's project has its own copy of an element of a dependency.
    const own = elements.flatMap((e) => elementFor(this.readIndex, doc.uri.toString(), e) ?? []);
    const shadow = shadowedBy(cur, index, own, this.opts(doc));
    if (shadow) throw new Error(shadow);
    const r = addElements(cur, index, own, { ...this.opts(doc), ...(at ? { at } : {}) });
    const label = elements.length === 1 ? "Add to Diagram" : "Add elements to Diagram";
    // The first actions of a new view turned its lanes on: it is laid out in them, in the same undo step (add-action-swimlanes D226).
    if (r.doc.style?.swimlanes === true && cur.style?.swimlanes !== true) this.showSwimlanes(doc, r.doc, label);
    else if (r.added.length) this.edit(doc, r.doc, label);
    this.selectIds(doc, r.ids);
    return { ids: r.ids, added: r.added.length };
  }

  private addByName(doc: SysmlDiagramDocument, names: readonly Dragged[], at?: { x: number; y: number }): void {
    // A drop payload comes from outside the extension: bounded, and never standard library content.
    const index = this.ix(doc);
    const els: Element[] = [];
    let why: string | undefined;
    for (const d of names.slice(0, MAX_DROPPED_NAMES)) {
      const name = typeof d === "string" ? d : d.name;
      const el = index.findByQualifiedName(name).find((e) => !isLibraryUri(e.uri) && (typeof d === "string" || e.uri === d.uri));
      if (el) els.push(el);
      else {
        const other = this.readIndex.findByQualifiedName(name).find((e) => !isLibraryUri(e.uri) && (typeof d === "string" || e.uri === d.uri));
        why ??= (typeof d === "string" ? index.explainMissing?.(name) : undefined) ?? (other && missingFrom(this.readIndex, doc.uri.toString(), other));
        // Never a drop that does nothing without a word.
        why ??= `${name} is not in this diagram's project, so it was not added.`;
      }
    }
    // Nothing of a drop with an element of an unrelated project is added: a part of it would look like all of it.
    if (why !== undefined) return void this.notice(doc, why);
    if (!els.length) return;
    try {
      this.addElementsTo(doc, els, at);
    } catch (e) {
      this.fail("Add to Diagram", e);
    }
  }

  /** The "Re-link…" picker for an unresolved item: elements of the kind it had, not already shown. */
  async relinkInteractive(doc: SysmlDiagramDocument, id: string): Promise<void> {
    const cur = doc.state.doc;
    const node = cur?.nodes.find((n) => n.id === id);
    if (!cur || !node) return;
    const shown = new Set(cur.nodes.filter((n) => n.id !== id).map((n) => referenceKey(n)));
    const cands = relinkCandidates(this.ix(doc), doc.state.kinds.get(id)).filter((e) => e.qualifiedName !== undefined && !shown.has(referenceKey({ ref: e.qualifiedName })));
    const items = cands.map((e) => ({ label: e.name!, description: e.qualifiedName!, detail: e.kind, element: e }));
    const pick = await this.ui.pick(items, { title: `Re-link ${node.ref ?? "item"}`, placeHolder: "Choose the element this item should show", matchOnDescription: true });
    const now = doc.state.doc;
    if (pick && now) this.edit(doc, relink(now, id, pick.element), "Re-link");
  }

  /** Ask the active (or given) diagram's webview to run a command. */
  runCommand(doc: SysmlDiagramDocument | undefined, name: DiagramCommand, whole = false, keepPlaced = false, turn = false): boolean {
    const p = [...(this.panels.get(doc?.key ?? "") ?? [])].find((x) => x.ready);
    if (!p) return false;
    this.post(p, { type: "command", name, ...(whole ? { whole: true } : {}), ...(keepPlaced ? { keepPlaced: true } : {}), ...(turn ? { turn: true } : {}) });
    return true;
  }

  /** Open a diagram (if it is not open) and select an item in it. The tab forgets where the user came from (D185). */
  async openAndSelect(uri: vscode.Uri, ids: string[]): Promise<void> {
    this.logger.debug(`open ${uri.path.split("/").pop()} (openAndSelect, ${ids.length} id(s))`);
    const { doc } = await this.openTab(uri, this.activeColumn(), undefined);
    this.selectIds(doc, ids);
  }

  /** Open Inside reached a diagram that exists: the tab remembers `origin`, what is selected in it stays selected, and the canvas has focus. */
  async openInsideTab(uri: vscode.Uri, column: vscode.ViewColumn, origin: Origin | undefined): Promise<void> {
    const { doc, p } = await this.openTab(uri, column, origin);
    this.show(doc, p, { ids: [...doc.selection], focus: true });
  }

  /** Shows the diagram in the editor group `column` and waits for its webview. `origin`: what the tab remembers ("keep": what it did). */
  private async openTab(uri: vscode.Uri, column: vscode.ViewColumn, origin: Origin | undefined | "keep"): Promise<{ doc: SysmlDiagramDocument; p: Panel }> {
    const key = uri.toString();
    const open = this.panelAt(key, column);
    // Set before the tab opens, so that its first `inside` message already knows where the user came from.
    if (origin !== "keep") {
      if (open) this.origins.set(open, origin);
      else this.origins.expect(String(column), key, origin);
    }
    try {
      await vscode.commands.executeCommand("vscode.openWith", uri, VIEW_TYPE, column);
      const start = performance.now();
      for (;;) {
        const doc = this.docs.get(key);
        // A tab VS Code put into another group after all is taken once it has had time to appear in the one asked for.
        const p = this.panelAt(key, column) ?? (performance.now() > start + 3_000 ? [...(this.panels.get(key) ?? [])].find((x) => x.panel.active) : undefined);
        if (doc && p?.ready) {
          if (origin !== "keep") this.origins.set(p, origin);
          this.scheduleInside(doc);
          return { doc, p };
        }
        if (performance.now() > start + 60_000) throw new Error(`The diagram ${uri.path.split("/").pop()} did not open${this.errorSuffix()}`);
        await new Promise((r) => setTimeout(r, 50));
      }
    } finally {
      this.origins.expect(String(column), key, undefined);
    }
  }

  // ---- drill-down state (D185 to D187) ---------------------------------------------------------

  /** The context for the questions of one moment: the model, the diagram files and the open diagrams as they are now. */
  drillContext(): ReturnType<typeof drillContext> | undefined {
    const files = this.drillFiles;
    return files && drillContext(files.index, this.readIndex, (uri) => workspaceSourceMapper(uri), this.openDocuments());
  }

  /** Go Up or a path level reached `to` from `from`: the origin follows (D185). */
  async goUpTo(from: vscode.Uri, to: vscode.Uri, nodeId: string | undefined, column: vscode.ViewColumn): Promise<void> {
    const { doc, p } = await this.openTab(to, column, originAfterGoUp(this.originAt(from.toString(), column), to.toString()));
    this.show(doc, p, { ids: nodeId !== undefined ? [nodeId] : [], reveal: true, focus: true });
  }

  /** Drill-down steps that are running and that were ever started, so that an agent waits for the diagram that opens (D189). */
  private drillSteps = 0;
  private drillStarted = 0;

  private drilling(step: Promise<void> | undefined, what: string): void {
    if (!step) return;
    this.drillSteps++;
    this.drillStarted++;
    void step.catch((e) => this.fail(what, e)).finally(() => { this.drillSteps--; });
  }

  /** What the live region of each open diagram last said, for `sysml_ui_state` (D195). */
  announcements(): { uri: string; text: string }[] {
    const out: { uri: string; text: string }[] = [];
    for (const [key, panels] of this.panels) {
      const ps = [...panels].filter((p) => p.lastAnnouncement !== undefined);
      const p = ps.find((x) => x.panel.active) ?? ps[0];
      if (p?.lastAnnouncement !== undefined) out.push({ uri: key, text: p.lastAnnouncement });
    }
    return out;
  }

  /** The drill-down state each open diagram last sent to its page: path, whether Go Up has a parent, markers, unsaved (D189). */
  insideStates(): { uri: string; active: boolean; state: InsideState }[] {
    const out: { uri: string; active: boolean; state: InsideState }[] = [];
    for (const [key, panels] of this.panels) {
      const ps = [...panels].filter((p) => p.lastInside !== undefined);
      const p = ps.find((x) => x.panel.active) ?? ps[0];
      if (p?.lastInside !== undefined) out.push({ uri: key, active: p.panel.active, state: JSON.parse(p.lastInside) as InsideState });
    }
    return out;
  }

  private async openLevel(doc: SysmlDiagramDocument, p: Panel, index: number): Promise<void> {
    const level = p.levels?.[index];
    if (level && this.drill) await this.drill.level(doc, level, p.levels?.[index + 1], p.panel.viewColumn ?? this.activeColumn());
  }

  /** Tells the panels of `doc` the markers, path, parent and unsaved state, a moment after what they depend on changed. */
  private scheduleInside(doc: SysmlDiagramDocument): void {
    this.onShownChange?.();
    if (doc.renderOnly) return;
    clearTimeout(this.insideTimers.get(doc.key));
    this.insideTimers.set(doc.key, setTimeout(() => { this.insideTimers.delete(doc.key); for (const p of this.panels.get(doc.key) ?? []) this.scheduleRelations(doc, p); void this.sendInside(doc).catch((e) => this.log(`diagram: the drill-down state could not be read: ${e instanceof Error ? e.message : String(e)}`)); }, 50));
  }

  private readonly relationTimers = new WeakMap<Panel, ReturnType<typeof setTimeout>>();

  /** Properties lists Inside, Connected to and Flows for the selection of `p`, a moment after the selection settled (D188). */
  private scheduleRelations(doc: SysmlDiagramDocument, p: Panel): void {
    if (doc.renderOnly) return;
    clearTimeout(this.relationTimers.get(p));
    this.relationTimers.set(p, setTimeout(() => { void this.sendRelations(doc, p).catch((e) => this.log(`diagram: the relations could not be read: ${e instanceof Error ? e.message : String(e)}`)); }, 80));
  }

  private async sendRelations(doc: SysmlDiagramDocument, p: Panel): Promise<void> {
    const files = this.drillFiles;
    if (!files || !p.ready || !p.drawn || p.selection.length > 1) return;
    await Promise.all([files.ready, this.readReady]);
    const ctx = this.drillContext();
    const d = ctx?.diagram(doc.uri.toString());
    if (!ctx || !d) return;
    const shown = new Map<string, string>();
    for (const n of d.doc.nodes) {
      const qn = d.elementOf(n.id)?.qualifiedName;
      if (qn !== undefined && !shown.has(qn)) shown.set(qn, n.id);
    }
    const onDiagram = (e: Element) => (e.qualifiedName === undefined ? undefined : shown.get(e.qualifiedName));
    const node = p.selection[0];
    // What the element is connected to is read in the diagram's own project, which also has what a dependency cannot know of.
    const here = this.ix(doc);
    const inHere = (e: Element): Element => elementFor(this.readIndex, doc.uri.toString(), e) ?? e;
    let state: RelationsState;
    if (node === undefined) {
      const origin = this.origins.get(p);
      const opened = origin ? openedNode(ctx, d.root, origin)?.element : undefined;
      const el = opened ?? d.root;
      state = { groups: el ? connectionsOf(here, inHere(el), onDiagram, true) : [] };
    } else {
      const saved = d.doc.nodes.some((n) => n.id === node);
      // A line: its panel lists no relations. A pin or row drawn from the model is a node that the file does not hold.
      if (!saved && (d.doc.edges.some((e) => e.id === node) || doc.state.viewModel?.edges.some((e) => e.id === node))) return;
      const el = saved ? d.elementOf(node) : this.targetOf(doc, node)?.element;
      const answer = (e: Element) => openInsideAnswer(insideOf(ctx.index, e, ctx.rootedAt), e.name ?? e.qualifiedName ?? e.kind, doc.uri.toString());
      state = el
        ? { node, ...answer(el), inside: insideLine(insideOf(ctx.index, el, ctx.rootedAt), (uri) => vscode.workspace.asRelativePath(vscode.Uri.parse(uri)), doc.uri.toString()), groups: !saved ? [] : [...connectionsOf(here, inHere(el), onDiagram), ...relationshipGroups(here, inHere(el), onDiagram, shownInOthers(ctx.index, el, files.index.entries((uri) => workspaceSourceMapper(uri), this.openDocuments()), doc.uri.toString()), (uri) => vscode.workspace.asRelativePath(vscode.Uri.parse(uri)))] }
        : { node, canOpenInside: false, openInsideWhy: "This node cannot be resolved", groups: [] };
    }
    const text = JSON.stringify(state);
    if (text === p.lastRelations) return;
    p.lastRelations = text;
    this.post(p, { type: "relations", ...state });
  }

  /** Every open diagram again: diagram files, open diagrams or the model changed. */
  refreshInside(): void {
    this.onShownChange?.();
    for (const d of this.docs.values()) this.scheduleInside(d);
  }

  private async sendInside(doc: SysmlDiagramDocument): Promise<void> {
    const files = this.drillFiles;
    if (!files || !doc.state.doc) return;
    await Promise.all([files.ready, this.readReady]);
    for (const p of this.panels.get(doc.key) ?? []) {
      if (!p.ready || !p.drawn) continue; // `rendered` asks again
      const ctx = this.drillContext();
      const d = ctx?.diagram(doc.uri.toString());
      if (!ctx || !d) continue;
      const origin = this.origins.get(p);
      const levels = pathOf(ctx, d.root, origin, doc.uri.toString());
      p.levels = levels;
      const markers = d.doc.nodes.filter((n) => {
        const el = d.elementOf(n.id);
        return el !== undefined && el !== d.root && insideCandidates(ctx.index, el, ctx.rootedAt).some((c) => c.uri !== doc.uri.toString());
      }).map((n) => n.id);
      const state: InsideState = {
        markers,
        path: levels.map((l, i) => ({ label: l.label, button: i < levels.length - 1 && (l.uri !== undefined || l.choose !== undefined), ...(l.qualifiedName !== undefined ? { qualifiedName: l.qualifiedName } : {}) })),
        canGoUp: parentOf(ctx, d.root, origin) !== undefined,
        unsaved: doc.pending,
      };
      const text = JSON.stringify(state);
      if (text === p.lastInside) continue;
      p.lastInside = text;
      this.post(p, { type: "inside", ...state });
    }
  }

  // ---- model refresh ---------------------------------------------------------------------

  private scheduleRefresh(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { for (const d of this.docs.values()) this.rerender(d); }, REFRESH_DEBOUNCE_MS);
  }

  /** `.sysml/ids.json` resolver for `@Allocation` record lines (#731), re-read when the file's mtime changes. */
  private readonly sidecarTexts = new Map<string, { stamp: number; text: string }>();
  private readonly sidecarFor = sidecarResolverCache((path) => {
    try {
      const stamp = statSync(path).mtimeMs;
      const hit = this.sidecarTexts.get(path);
      if (hit && hit.stamp === stamp) return hit;
      const got = { stamp, text: readFileSync(path, "utf8") };
      this.sidecarTexts.set(path, got);
      return got;
    } catch {
      return undefined;
    }
  });

  private idResolver(doc: SysmlDiagramDocument) {
    return this.idResolverFor(doc.uri);
  }

  /** The `.sysml/ids.json` resolver for the diagram at `uri` (open or not), for the agent tools to derive the same allocation lines. */
  idResolverFor(uri: vscode.Uri) {
    if (uri.scheme !== "file") return undefined;
    const folder = vscode.workspace.getWorkspaceFolder(uri);
    return this.sidecarFor(uri.fsPath, folder?.uri.fsPath, this.ix({ uri }));
  }

  private opts(doc: SysmlDiagramDocument) {
    return { sourceOf: workspaceSourceMapper(doc.uri), diagramUri: doc.uri.toString() };
  }

  /** Re-resolve, write detected renames to the file, and send the view model to every ready panel. */
  private rerender(doc: SysmlDiagramDocument): void {
    for (const p of this.panels.get(doc.key) ?? []) this.syncPage(doc, p);
    const r = refresh(doc.state, this.ix(doc), this.opts(doc), this.editBlocker, this.idResolver(doc));
    if (!r) return;
    for (const p of this.panels.get(doc.key) ?? []) {
      if (p.modelReady) p.phases?.mark("resolved");
      if (!p.modelReady || p.resolvedLogged) continue;
      p.resolvedLogged = true;
      logEvent(this.logger, "debug", "diagram.open resolved", () => ({
        file: this.rel(doc.uri.toString()), kind: r.viewModel.kind, root: r.viewModel.root, nodes: r.viewModel.nodes.length, edges: r.viewModel.edges.length,
        unresolved: r.viewModel.nodes.filter((n) => !n.resolved).length, files: [...new Set((r.sourceUris?.() ?? []).map((u) => this.rel(u)))],
        resolve_ms: r.timing?.resolveMs, build_ms: r.timing?.buildMs,
      }), p.logId);
    }
    if (r.updates && !doc.renderOnly) void this.followRename(doc, r.updates);
    if (r.vanished && !doc.renderOnly) void this.dropVanished(doc, r.vanished);
    if (r.restore && !doc.renderOnly) void this.restoreDropped(doc, r.restore);
    if (!doc.renderOnly && !doc.rootChecked && [...(this.panels.get(doc.key) ?? [])].some((p) => p.ready)) {
      void this.checkRoot(doc).catch((e) => this.fail("Check root", e));
    }
    for (const p of this.panels.get(doc.key) ?? []) {
      if (!p.ready) continue;
      // The generation is part of the key: after a reload the webview must learn the new one even if the drawing is the same.
      const h = `${doc.state.generation}:${hashViewModel(r.viewModel)}`;
      if (h === p.lastHash) continue;
      p.lastHash = h;
      this.post(p, { type: "render", viewModel: r.viewModel, generation: doc.state.generation });
      p.phases?.mark("posted");
    }
    this._onOutline.fire();
    if (doc.pendingSelect) {
      const ids = doc.pendingSelect;
      doc.pendingSelect = undefined;
      for (const p of this.panels.get(doc.key) ?? []) if (p.ready && p.lastHash !== undefined) this.post(p, { type: "select", ids, ...p.turns.ask() });
    }
    for (const p of this.panels.get(doc.key) ?? []) if (p.pendingShow && p.ready && p.lastHash !== undefined) this.show(doc, p, p.pendingShow, true);
    // Another root (or a diagram that just opened) changes what is inside elements on the other open diagrams too.
    const root = `${doc.state.doc?.kind}:${doc.state.doc?.root}`;
    if (!doc.renderOnly && doc.insideRoot !== root) {
      doc.insideRoot = root;
      this.refreshInside();
    }
    this.scheduleInside(doc);
  }

  /** An open diagram whose root does not fit its kind (an Interconnection View of a package): say why and offer to fix it (D27). */
  private async checkRoot(doc: SysmlDiagramDocument): Promise<void> {
    const d = doc.state.doc;
    if (!d) return;
    const root = resolveReference({ ref: d.root }, d, this.ix(doc), this.opts(doc));
    // Not resolved yet (the model is still loading): the next render asks again.
    if (!root) return;
    doc.rootChecked = true;
    const problem = rootProblem(d.kind, root);
    if (!problem) return;
    const change = "Change root", convert = "Convert to General";
    const pick = await this.ui.choose(`${problem} Change the root or convert the diagram to a General View.`, [change, convert]);
    const cur = doc.state.doc;
    if (!cur || cur.root !== d.root) return;
    if (pick === convert) this.edit(doc, { ...cur, kind: "general" }, "Convert to General View");
    else if (pick === change) {
      const items = listElements(this.ix(doc)).filter((e) => e.qualifiedName !== undefined && !isLibraryUri(e.uri) && !rootProblem(cur.kind, e)).map((e) => ({ label: e.name ?? "", description: e.qualifiedName ?? "", detail: e.kind }));
      const chosen = await this.ui.pick(items, { title: "Change root", placeHolder: "Choose an element this diagram can show", matchOnDescription: true });
      if (!chosen) return;
      const latest = doc.state.doc;
      if (!latest || latest.root !== d.root) return;
      const index = this.ix(doc), opts = this.opts(doc);
      const oldRoot = resolveReference({ ref: latest.root }, latest, index, opts);
      // The root's own node is found by the element it resolves to, not by the stored text.
      const isRoot = (n: (typeof latest.nodes)[number]) => n.ref === latest.root || (oldRoot !== undefined && n.ref !== undefined && resolveReference(n, latest, index, opts) === oldRoot);
      this.edit(doc, { ...latest, root: chosen.description, nodes: latest.nodes.map((n) => (isRoot(n) ? { ...n, ref: chosen.description } : n)) }, "Change root");
    }
  }

  /**
   * Entries this session created for elements that have since disappeared from a CLEAN parse of their document are
   * removed (no placeholder). The removal is an ordinary forced change: if the element comes back at the same
   * qualified name in this session, the entries are restored at their previous position.
   */
  private async dropVanished(doc: SysmlDiagramDocument, keys: string[]): Promise<void> {
    // Synchronously, so a second refresh before the first finishes does not drop twice.
    for (const k of keys) doc.state.created.delete(k);
    try {
      // A later undo of an unrelated edit must not bring the dropped placement back.
      doc.state.forced = doc.state.forced.filter((f) => !((f.token as Partial<DiagramChange>).createdKeys?.() ?? []).some((k) => keys.includes(k)));
      const change = dropEntriesChange(keys, "Remove entries of vanished elements");
      doc.state.dropped.push({ change, uri: doc.uri.toString() });
      await this.forceOpen(doc, change, "apply");
    } catch (e) {
      this.log(`diagram: dropping vanished entries failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  /** The element of dropped entries is back: put the entries back where they were (and track them as session-created again). */
  private async restoreDropped(doc: SysmlDiagramDocument, changes: DiagramChange[]): Promise<void> {
    const mine = doc.state.dropped.filter((d) => changes.includes(d.change));
    doc.state.dropped = doc.state.dropped.filter((d) => !changes.includes(d.change));
    for (const d of mine) {
      try {
        const items = d.change.removedItems?.(d.uri);
        await this.forceOpen(doc, d.change, "revert");
        for (const i of [...(items?.nodes ?? []), ...(items?.edges ?? [])]) {
          const k = referenceKey(i);
          doc.state.created.add(k);
        }
      } catch (e) {
        this.log(`diagram: restoring dropped entries failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  private async followRename(doc: SysmlDiagramDocument, updates: NonNullable<ReturnType<typeof refresh>>["updates"]): Promise<void> {
    try {
      if (doc.pending) {
        if (doc.state.doc && updates?.length) {
          doc.state.doc = applyUpdates(doc.state.doc, updates);
          doc.state.follows.push([...updates]);
          this.rerender(doc);
        }
        return;
      }
      const disk = await vscode.workspace.fs.readFile(doc.uri).then((b) => decoder.decode(b), () => undefined);
      const prev = { disk: doc.state.disk, raw: doc.state.raw };
      const r = followRename(doc.state, updates ?? [], disk);
      if (r.kind === "reloaded") this.rerender(doc);
      else if (r.kind === "write") {
        try {
          if (!(await this.writeOwn(doc, r.text, true))) {
            doc.state.disk = prev.disk; // deleted meanwhile: not made again
            doc.state.raw = prev.raw;
            doc.unwritten.push((d) => applyUpdates(d, updates ?? []));
          }
        } catch (e) {
          doc.state.disk = prev.disk; // the text never landed
          doc.state.raw = prev.raw;
          throw e;
        }
      }
    } catch (e) {
      this.log(`diagram rename follow failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  /** The id names a node or line of the diagram as drawn (cheap: the view model is at hand). */
  private inView(doc: SysmlDiagramDocument, id: string): boolean {
    const vm = doc.state.viewModel;
    return id.length > 0 && id.length <= 500 && (!vm || vm.nodes.some((n) => n.id === id) || vm.edges.some((e) => e.id === id) || vm.context?.id === id);
  }

  /** The defaults of the view settings, read when a diagram opens and when a setting changes. */
  viewSettings(): HostToWebview & { type: "viewSettings" } {
    const cfg = vscode.workspace.getConfiguration("sysml.diagram");
    return { type: "viewSettings", zoomDetail: cfg.get<boolean>("zoomDetail", true), focusSelected: cfg.get<boolean>("focusSelected", false) };
  }

  /** Send the view settings to every open diagram (a setting changed). */
  sendViewSettings(): void {
    for (const set of this.panels.values()) for (const q of set) if (q.ready) this.post(q, this.viewSettings());
  }

  private post(p: Panel, m: HostToWebview): void {
    void p.panel.webview.postMessage(m);
  }

  // ---- agent support ---------------------------------------------------------------------

  /** The document open in an editor for `uri`, if any. */
  openDocument(uri: vscode.Uri): SysmlDiagramDocument | undefined {
    return this.docs.get(uri.toString());
  }

  /**
   * A planned version 1 update (`text`) of a diagram that is open: its reference changes are applied to the in-memory
   * document through the rename-follow path (written at once when the document is clean, kept in memory with the
   * unsaved layout otherwise), the nodes and lines it adds (an element the plan placed) and drops (a deleted element's) through
   * the forced-change path of a model edit (`forceOpen`: no dirty flag, no undo entry). Layout and style are not taken. False when the diagram is not open.
   * `baseText` is the diagram text the plan was computed from; only what the plan changed in it is taken.
   */
  async followPlannedUpdate(uri: vscode.Uri, text: string, baseText?: string): Promise<false | { change?: DiagramChange }> {
    const doc = this.openDocument(uri);
    if (!doc) return false;
    const cur = doc.state.doc;
    const next = parseDiagram(text);
    if (!cur || !next.ok) return {};
    const { updates, structure, change } = plannedFollow(cur, next.doc, uri.toString(), baseOf(cur, baseText));
    if (updates.length) await this.followRename(doc, updates);
    if (structure) await this.forceOpen(doc, structure, "apply");
    // What the open diagram took, for the edit's undo (reverts the references and the nodes and lines together).
    return change ? { change } : {};
  }

  /**
   * What the user is looking at: the diagram in the active tab, else the diagram panel that was active last if it is still visible
   * (`focused` says which), with its hover and selection, and the other open diagrams.
   */
  editorState(): { active?: { uri: string; focused: boolean; hover?: string; selection: string[]; row?: { row?: string; doc?: true } }; open: string[] } {
    let doc = this.activeDocument();
    let focused = true;
    let p: Panel | undefined;
    if (doc) {
      const panels = [...(this.panels.get(doc.key) ?? [])];
      p = panels.find((x) => x.panel.active && x.panel.visible) ?? panels.find((x) => x.panel.visible);
    } else {
      const last = this.lastActive;
      if (last && this.panels.get(last.doc.key)?.has(last.p) && last.p.panel.visible) { doc = last.doc; p = last.p; focused = false; }
    }
    const open = [...this.docs.keys()].filter((k) => k !== doc?.key);
    if (!doc) return { open };
    return { active: { uri: doc.key, focused, ...(p?.hover !== undefined ? { hover: p.hover } : {}), selection: [...(p?.selection ?? doc.selection)], ...(p?.row ? { row: p.row } : {}) }, open };
  }

  /** A server plan's nodes and lines to drop from an open diagram (what a delete removes), through the forced-change path. False when it is not open. */
  async followPlannedItems(uri: vscode.Uri, items: { nodes: readonly string[]; edges: readonly string[] }, baseText?: string): Promise<false | { change?: DiagramChange }> {
    const doc = this.openDocument(uri);
    if (!doc) return false;
    const cur = doc.state.doc;
    if (!cur) return {};
    const gone = new Set([...items.nodes, ...items.edges]);
    const change = structuralChange(cur, withoutGroupMembers({ ...cur, nodes: cur.nodes.filter((n) => !gone.has(n.id)), edges: cur.edges.filter((e) => !gone.has(e.id)) }, gone), uri.toString(), baseOf(cur, baseText));
    if (change) await this.forceOpen(doc, change, "apply");
    return change ? { change } : {};
  }

  /** Open version 1 diagrams with the content they hold now (unsaved layout included), for the server to plan against. */
  openContents(): { uri: string; text: string }[] {
    return [...this.docs.entries()].flatMap(([uri, d]) => (d.state.doc ? [{ uri, text: serializeDiagram(d.state.doc) }] : []));
  }

  /** URIs of the diagrams open in editors. */
  openUris(): string[] {
    return [...this.docs.keys()];
  }

  private async waitUntil(cond: () => boolean, ms: number, what: string, key?: string): Promise<void> {
    const end = performance.now() + ms;
    while (!cond()) {
      if (performance.now() > end) throw new Error(`timed out waiting for ${what}${this.errorSuffix()}`);
      if (key !== undefined && !this.panels.has(key)) throw new Error(`the diagram panel was closed while waiting for ${what}`);
      await new Promise((r) => setTimeout(r, 25));
    }
  }

  private renderedPanel(key: string): Panel | undefined {
    return [...(this.panels.get(key) ?? [])].find((p) => p.ready && p.lastHash !== undefined);
  }

  /**
   * A PNG (base64) of the diagram in the fixed light theme. If an editor shows it, that webview is used. Otherwise a
   * short-lived webview panel renders it: VS Code has no hidden or background webview (a webview in a tab that is not
   * visible is not loaded), so the panel is opened beside the active editor without taking focus (`preserveFocus`), and
   * is disposed as soon as the image is exported. `text` is the diagram's content, used when no editor shows it.
   */
  async renderImage(uri: vscode.Uri, text: string, format: "png" | "svg" = "png"): Promise<string> {
    const open = this.docs.get(uri.toString());
    if (open && !open.renderOnly) {
      try {
        await this.waitUntil(() => this.renderedPanel(open.key) !== undefined, 10_000, "the open diagram to render", open.key);
        return await this.exportImageLimited(open.key, format);
      } catch (e) {
        this.log(`diagram image from the open editor failed (${e instanceof Error ? e.message : String(e)}); rendering in a temporary panel`);
      }
    }
    // One temporary panel at a time; a bounded number of requests wait.
    return this.renderQueue.run(() => this.renderTemporarily(uri, text, format));
  }

  private readonly renderQueue = new RenderQueue();

  /** A PNG of at most 1 MB: re-exported at a lower scale when larger; throws "image too large" when it still does not fit. */
  private exportPngLimited(key: string): Promise<string> {
    return exportWithinLimit((maxWidth) => this.exportPng(key, "light", maxWidth));
  }

  /** The SVG text of the whole diagram in the light theme (at most 1 MB, like a PNG); throws "image too large" otherwise. */
  private async exportSvgLimited(key: string): Promise<string> {
    const r = await this.request<"pngResult">(key, (requestId) => ({ type: "exportPng", requestId, theme: "light", svg: true }));
    if (r.error || !r.svg) throw new Error(r.error ?? "SVG export returned nothing");
    if (Buffer.byteLength(r.svg) > MAX_IMAGE_BYTES) throw new Error(IMAGE_TOO_LARGE);
    return r.svg;
  }

  private exportImageLimited(key: string, format: "png" | "svg"): Promise<string> {
    return format === "svg" ? this.exportSvgLimited(key) : this.exportPngLimited(key);
  }

  private renderTemporarily(uri: vscode.Uri, text: string, format: "png" | "svg" = "png"): Promise<string> {
    return this.inTemporaryPanel(uri, text, (key) => this.exportImageLimited(key, format));
  }

  /**
   * Lay out a diagram that is not open in an editor (D217), in a temporary panel that is gone when this returns. `text` is the diagram
   * as it is saved. It is drawn as it is and measured, then laid out as an open one is (`autoLayout`), and `gate` decides with both bars
   * whether the new layout is taken. Returns the diagram to save (unchanged but for nodes that had no position when the gate refuses)
   * with the bar of its drawing. Nothing is written here. One panel at a time.
   */
  layoutClosed(uri: vscode.Uri, text: string, gate: (base: FileDoc, next: FileDoc, before?: BarSummary, after?: BarSummary) => boolean, keepPlaced: boolean, turn = false): Promise<{ doc: FileDoc; bar?: BarSummary }> {
    return this.renderQueue.run(() => this.inTemporaryPanel(uri, text, async (key, doc) => {
      // The webview answers in order: a flush is answered after the layout and the bar of the drawing before it.
      const drawn = () => this.request<"gestureResult">(key, (requestId) => ({ type: "testGesture", requestId, gesture: { kind: "flush" } }));
      await drawn();
      const base = doc.state.doc!, before = doc.drawnBar;
      await this.autoLayout(doc, (next, after) => gate(base, next, before, after), keepPlaced, turn);
      // The saved result is drawn once more, so the answer is the bar of what the file holds.
      if (doc.state.doc !== base) { this.rerender(doc); await drawn(); }
      return { doc: doc.state.doc!, ...(doc.drawnBar ? { bar: doc.drawnBar } : {}) };
    }));
  }

  private async inTemporaryPanel<T>(uri: vscode.Uri, text: string, use: (key: string, doc: SysmlDiagramDocument) => Promise<T>): Promise<T> {
    await this.readReady.catch(() => undefined);
    const key = `render:${++this.renderCount}:${uri.toString()}`;
    const doc = new SysmlDiagramDocument(uri, new DiagramState(text), key, true);
    if (!doc.state.doc) throw new Error("the diagram does not parse");
    const root = vscode.Uri.joinPath(this.extensionUri, "dist", "webview");
    this.logger.debug(`createWebviewPanel render diagram ${key}`);
    const panel = vscode.window.createWebviewPanel(
      "sysml.diagram.render",
      "SysML diagram (rendering)",
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
      { enableScripts: true, localResourceRoots: [root], retainContextWhenHidden: true },
    );
    const p: Panel = { panel, ready: false, selection: [], turns: new HostTurns(), logId: newId("d") };
    this.panels.set(key, new Set([p]));
    const subs = [panel.webview.onDidReceiveMessage((m: WebviewToHost) => this.onMessage(doc, p, m)), panel.onDidDispose(() => this.panels.delete(key))];
    try {
      this.syncPage(doc, p);
      await this.waitUntil(() => p.ready && p.lastHash !== undefined, RENDER_TIMEOUT_MS, "the temporary diagram panel to render", key);
      return await use(key, doc);
    } finally {
      this.panels.delete(key);
      for (const d of subs) d.dispose();
      panel.dispose();
      doc.dispose();
    }
  }

  /** The agent layout's gate on the webview's Auto-layout result: a refused layout is not applied (no edit, nothing unsaved). */
  private layoutAccepted(doc: SysmlDiagramDocument, edit: DiagramEdit): boolean {
    const cur = doc.state.doc;
    if (!cur || edit.kind !== "autoLayout" || !Array.isArray(edit.boxes)) return true;
    const next = applyAutoLayout(cur, edit.boxes, Array.isArray(edit.edges) ? edit.edges : [], strings(edit.replaced), edit.direction, strings(edit.keptRoutes));
    return !next || doc.layoutGate!(next, edit.bar);
  }

  private layoutDone(doc: SysmlDiagramDocument): void {
    const waiters = doc.layoutWaiters;
    doc.layoutWaiters = [];
    for (const w of waiters) w();
  }

  /**
   * Run the Auto-layout command in the open editor, the same code path as the command, and wait until the webview has
   * answered with its edit (or nothing changed). Rejects when the editor does not answer in time.
   */
  async autoLayout(doc: SysmlDiagramDocument, gate?: (next: FileDoc, bar?: BarSummary) => boolean, keepPlaced = false, turn = false): Promise<BarSummary | undefined> {
    await this.waitUntil(() => this.renderedPanel(doc.key) !== undefined, 10_000, "the diagram editor to render", doc.key);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = new Promise<void>((resolve, reject) => {
      doc.layoutWaiters.push(resolve);
      timer = setTimeout(() => reject(new Error(`the diagram editor did not finish the layout in ${RENDER_TIMEOUT_MS} ms${this.errorSuffix()}`)), RENDER_TIMEOUT_MS);
    });
    try {
      doc.layoutGate = gate;
      doc.layoutBar = undefined;
      if (!this.runCommand(doc, "autoLayout", true, keepPlaced, turn)) throw new Error("the diagram editor is not ready");
      await done;
      return doc.layoutBar;
    } finally {
      doc.layoutGate = undefined;
      clearTimeout(timer);
    }
  }

  /** Called for each selection the webview reports (kinds and ids only); the UI driver uses it to tell user actions from agent ones. */
  onUserEvent?: (kind: "selection" | "gesture", id?: string) => void;
  /** The user changed the selection in a diagram that is in the active tab (not a selection the extension made). */
  onUserSelection?: () => void;
  /** Something was selected in a diagram, by the user or by a command; not what only follows the Model tree, and not what a redraw left. */
  onSelected?: () => void;
  /** Asks the server for the diagram (`model/diagram`) and answers its `server_ms`; logged with the open phases. */
  serverDiagramMs?: (uri: string) => Promise<number>;

  /** The tutor (D63): bring the diagram to the front and spotlight a node or selector. Throws with the webview's reason. */
  async highlight(uri: vscode.Uri, spec: { node?: string; selector?: string }, text: string): Promise<void> {
    if (!uri.path.endsWith(".sysmld")) throw new Error("The path must name a .sysmld diagram file.");
    await this.testApi.open(uri);
    const r = await this.request<"gestureResult">(uri, (requestId) => ({ type: "highlight", requestId, ...spec, text }));
    if (r.error) throw new Error(r.error);
  }

  clearHighlights(): void {
    for (const set of this.panels.values()) for (const p of set) if (p.ready) this.post(p, { type: "clearHighlights" });
  }

  // ---- test support ----------------------------------------------------------------------

  private request<T extends WebviewToHost["type"]>(key: string | vscode.Uri, make: (id: number) => HostToWebview): Promise<Extract<WebviewToHost, { type: T }>> {
    const k = typeof key === "string" ? key : key.toString();
    const p = [...(this.panels.get(k) ?? [])].find((x) => x.ready);
    if (!p) return Promise.reject(new Error(`no ready diagram panel for ${k}`));
    const id = ++this.requestId;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { this.pending.delete(id); reject(new Error(`diagram webview did not answer within ${REQUEST_TIMEOUT_MS} ms (errors: ${this.errorLog.join(" | ")})`)); }, REQUEST_TIMEOUT_MS);
      this.pending.set(id, { resolve: (m) => { clearTimeout(t); this.pending.delete(id); resolve(m as Extract<WebviewToHost, { type: T }>); }, reject });
      this.post(p, make(id));
    });
  }

  /** The webview's logged errors, for messages about a webview that did not come up. */
  private errorSuffix(): string {
    return this.errorLog.length ? ` (webview errors: ${this.errorLog.slice(-5).join(" | ")})` : "";
  }

  private async exportPng(uri: vscode.Uri | string, theme: PngTheme, maxWidth?: number, panels = false): Promise<string> {
    const r = await this.request<"pngResult">(uri, (requestId) => ({ type: "exportPng", requestId, theme, ...(maxWidth !== undefined ? { maxWidth } : {}), ...(panels ? { panels: true } : {}) }));
    if (r.error || !r.base64) throw new Error(r.error ?? "PNG export returned an empty image");
    return r.base64;
  }

  /** The phases of the latest open of each diagram, for the budget test. */
  private readonly openTimings = new Map<string, { ready: Record<string, number>; rendered?: { layout_ms: number; render_ms: number; total_ms: number } }>();

  readonly testApi: DiagramTestApi = {
    openTiming: (uri) => this.openTimings.get(uri.toString()),
    closeAll: async () => { this.openTimings.clear(); await vscode.commands.executeCommand("workbench.action.closeAllEditors"); },
    open: async (uri) => {
      this.logger.debug(`open ${uri.path.split("/").pop()} (test api)`);
      await vscode.commands.executeCommand("vscode.openWith", uri, VIEW_TYPE);
      const end = performance.now() + 60_000;
      while (![...(this.panels.get(uri.toString()) ?? [])].some((p) => p.ready)) {
        if (performance.now() > end) throw new Error(`diagram editor for ${uri.toString()} did not become ready${this.errorSuffix()}`);
        await new Promise((r) => setTimeout(r, 50));
      }
    },
    metrics: (uri) => this.request<"metricsResult">(uri, (requestId) => ({ type: "getMetrics", requestId })),
    png: (uri) => this.exportPng(uri, "light"),
    pngEditor: (uri) => this.exportPng(uri, "editor-dark"),
    pngWindow: (uri, theme) => this.exportPng(uri, theme, 1800, true),
    gesture: async (uri, gesture) => {
      // A gesture made on a stale render is dropped by the generation check: let the webview catch up first.
      const d = this.docs.get(uri.toString());
      if (d) await this.waitUntil(() => [...(this.panels.get(d.key) ?? [])].every((p) => !p.ready || p.lastHash?.startsWith(`${d.state.generation}:`)), 10_000, "the diagram to be drawn at its latest generation", d.key);
      // Go Up, the path and the markers come a moment after the first drawing: a user can only use them once they are there.
      if (["goUp", "breadcrumb", "marker"].includes(gesture.kind)) for (let i = 0; i < 100 && this.testApi.inside(uri) === undefined; i++) await new Promise((r) => setTimeout(r, 50));
      return await runGestureReportingDrops(gesture.kind, () => d?.droppedModelEdits ?? 0, () => this.request<"gestureResult">(uri, (requestId) => ({ type: "testGesture", requestId, gesture })));
    },
    setUi: (ui) => { this.ui = ui ? { ...defaultUi, ...ui } : defaultUi; },
    selectionKey: () => this.selectionKey,
    activeUri: () => this.activeDocument()?.uri.toString(),
    drilling: () => this.drillSteps > 0,
    drillCount: () => this.drillStarted,
    inside: (uri) => this.insideStates().find((x) => x.uri === uri.toString())?.state,
    hoverOf: (uri) => [...(this.panels.get(uri.toString()) ?? [])].map((x) => x.hover).find((h) => h !== undefined),
    edit: (uri, moves) => {
      const d = this.docs.get(uri.toString());
      if (!d?.state.doc) throw new Error("diagram is not open or not parsed");
      const ids = new Map(moves.map((m) => [m.id, m] as const));
      const next = { ...d.state.doc, nodes: d.state.doc.nodes.map((n) => (ids.has(n.id) ? { ...n, x: ids.get(n.id)!.x, y: ids.get(n.id)!.y } : n)) };
      this.edit(d, next, "Move");
    },
    save: async (uri) => {
      const d = this.docs.get(uri.toString());
      if (!d) throw new Error("diagram is not open");
      await this.saveCustomDocument(d);
    },
    state: (uri) => {
      const d = this.docs.get(uri.toString());
      if (!d) throw new Error("diagram is not open");
      return { errorPage: !d.state.doc, dirty: d.state.dirty, pending: d.pending, problems: d.state.problems ?? [], ...(d.state.doc ? { doc: d.state.doc } : {}) };
    },
    errors: () => [...this.errorLog],
    intent: async (uri, intent) => {
      const d = this.docs.get(uri.toString());
      if (!d) throw new Error("diagram is not open");
      await this.onModelIntent(d, intent);
    },
  };
}


