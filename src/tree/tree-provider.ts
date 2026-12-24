/** VS Code adapter for the model tree: renders what tree-model.ts computes. */
import { type RevealBy, SelectionOrder } from "../diagram/selection-follow.js";
import * as vscode from "vscode";
import { holdSelection } from "./hold-selection.js";
import { readTreeOptions, TREE_OPTION_KEYS, type TreeOptions } from "./options.js";
import {
  DEFAULT_TREE_FILTERS, LIBRARIES_ID, TREE_FILTER_KEYS, hideLibraryNodes, isLibrariesNode, libraryFolderUris, librariesChildren, librariesContent, librariesLabel, librariesParent, librariesRoot, readTreeFilters, type TreeFilters,
} from "./filters.js";
import { logEvent, noopLogger, type Logger } from "../logger.js";
import { uriKey } from "../uri-key.js";
import type { Element } from "../shared/model/types.js";
import { projectName, type ModelReader } from "../shared/model/reader.js";
import { planTreeDrop } from "./drop.js";
import { ELEMENT_MIME, draggedOf, type Dragged } from "../diagram/protocol.js";
import { PLACEHOLDER_ID, effectiveName, placeholderNode, withPlaceholder, type NewEntryKind } from "./new-entry.js";
import { RescanScheduler } from "./rescan-scheduler.js";
import { HIDDEN_FOLDERS_GLOB, makeExcludeFilter, patternsFromObject } from "../util/exclude.js";
import { folderNode, NO_MATCHES_NODE, allChildren, allFolderInfo, buildAllFilter, MAX_AUTO_EXPAND, messageText, tooManyMatchesNode, buildDiagramFilter, buildElementFilter, isMessageNode, keepElementNodes, keepFolderNodes, isExcludedPath, keepIdentity, revealTarget, affectedDiagramNodes, affectedFolderNodes, childNodes, diagramChildren, diagramFolderInfo, diagramKindLabel, draggedElements, fileChildren, fileName, firstErrorPosition, firstErrorText, diagramRoots, folderChildren, folderInfo, folderParent, folderRoots, isDiagramNode, isErrorNode, isFileNode, isFolderNode, isGroupNode, isLinkNode, isRelationsNode, linkTarget, nodeAtOffset, nodeForElement, nodeInfo, resolveNode, elementContextValue, visibleDiagrams, workspaceUris, setMembershipsVisible, type DiagramFilter, type ElementFilter, type FolderEnv, type ModelNode } from "./tree-model.js";
import { type FolderChange } from "../shared/folder-change.js";

export type TreeFilter = "elements" | "diagrams" | "all";
const FILTER_KEY = "sysml.treeFilter";
export const DIAGRAM_VIEW_TYPE_ID = "sysml.diagram";

/** The directory listing and exclusion rules of the tree, backed by the workspace. */
export function workspaceFolderEnv(projectRoots?: (folders: { name: string; uri: string }[]) => { name: string; uri: string }[]): FolderEnv {
  let key = "";
  let filter: (rel: string) => boolean = () => false;
  return {
    get roots() {
      const folders = (vscode.workspace.workspaceFolders ?? []).map((f) => ({ name: f.name, uri: uriKey(f.uri) }));
      return projectRoots ? projectRoots(folders) : folders;
    },
    async list(folderUri) {
      const entries = await vscode.workspace.fs.readDirectory(vscode.Uri.parse(folderUri));
      return entries.map(([name, type]) => ({ name, isDir: (type & vscode.FileType.Directory) !== 0 }));
    },
    child: (folderUri, name) => uriKey(vscode.Uri.joinPath(vscode.Uri.parse(folderUri), name)),
    excluded(rel) {
      const sysml = vscode.workspace.getConfiguration("sysml").get<string[]>("exclude", ["**/node_modules/**"]);
      const files = vscode.workspace.getConfiguration("files").get<Record<string, unknown>>("exclude");
      const k = JSON.stringify([sysml, files]);
      if (k !== key) {
        key = k;
        filter = makeExcludeFilter([...sysml, ...patternsFromObject(files)]);
      }
      return filter(rel);
    },
  };
}

export const VIEW_ID = "sysmlModel";
/** Seconds after a folder is created at which its subtree is read again for diagrams (watchers may have missed some). */
const SUBTREE_RESCAN_MS = [1000, 3000, 10000];
/** Created folders re-read at once per workspace folder; more collapse into their common folder. */
const MAX_SCHEDULED_FOLDERS = 20;
/** Event order entries kept before the ones no re-read can still need are dropped. */
const MAX_EVENTS = 1000;

const ICONS: Record<string, string> = {
  package: "package",
  "part-def": "symbol-class",
  "part-usage": "symbol-field",
  "port-def": "plug",
  "port-usage": "symbol-event",
  "attribute-def": "symbol-struct",
  "attribute-usage": "symbol-property",
  "item-def": "symbol-interface",
  "item-usage": "symbol-variable",
  "action-def": "symbol-method",
  "action-usage": "play",
  "state-def": "circle-large-filled",
  "state-usage": "circle-large-outline",
  "requirement-def": "checklist",
  "requirement-usage": "check",
  "connection-def": "git-merge",
  "connection-usage": "link",
  element: "symbol-misc",
};

export class ModelTreeProvider implements vscode.TreeDataProvider<ModelNode>, vscode.Disposable {
  private readonly emitter = new vscode.EventEmitter<ModelNode | ModelNode[] | undefined>();
  readonly onDidChangeTreeData = this.emitter.event;
  private files = new Set<string>();
  private filterValue: TreeFilter = "elements";
  /** The `.sysmld` files shown in the Diagrams view, and their kind labels (undefined when unreadable). */
  private diagrams: ReadonlySet<string> = new Set();
  private readonly kinds = new Map<string, string | undefined>();
  private diagramsReady: Promise<void> = Promise.resolve();
  private readonly subs: vscode.Disposable[] = [];
  private readonly env: FolderEnv;
  /** Workspace searches and directory reads done for the tree (a test hook: an idle workspace does none). */
  private io = 0;
  /** The few re-reads of newly created folders: skipped below a scheduled folder, collapsed in bursts. */
  private readonly rescans = new RescanScheduler<vscode.Uri>(
    (_path, uri) => void this.rescanSubtree(uri),
    SUBTREE_RESCAN_MS,
    {
      max: MAX_SCHEDULED_FOLDERS,
      bucketOf: (path) => this.env.roots.find((r) => path === r.uri || path.startsWith(r.uri + "/"))?.uri,
      // The common folder is above the original URI by the difference in segments; walk up from it.
      merge: (common, from) => {
        const f = from[0]!;
        const up = f.path.split("/").length - common.split("/").length;
        return up <= 0 ? f.payload : vscode.Uri.joinPath(f.payload, ...Array<string>(up).fill(".."));
      },
    },
  );
  private readonly emitterQuery = new vscode.EventEmitter<string>();
  /** Fires with the new query text whenever the search changes. */
  readonly onDidChangeQuery = this.emitterQuery.event;
  private queryValue = "";
  private queryGeneration = 0;
  private elementFilterCache: ElementFilter | undefined;
  private diagramFilterCache: DiagramFilter | undefined;
  private allFilterCache: ElementFilter | undefined;
  private filterTimer: ReturnType<typeof setTimeout> | undefined;
  /** Nodes the user expanded in the unfiltered tree, so their state returns when a search is cleared. */
  private readonly expandedIds = new Set<string>();
  /** Why a document cannot be edited (workspace boundary, `sysml.exclude`, not a file); such nodes get no Add Child, Rename or Delete. */
  editBlocker?: (uri: string) => string | undefined;

  /** The filter toggles (D118) and the `sysml.libraries.folders` entries, read from the settings with the options. */
  filters: TreeFilters = DEFAULT_TREE_FILTERS;
  private libEntries: string[] = [];

  /** The user library folders (URIs). */
  get libFolders(): string[] {
    return libraryFolderUris(this.libEntries, this.env.roots);
  }

  /** The tree options (sort order, qualified names, relations branch); reloaded when a `sysml.tree.*` setting changes. */
  private options: TreeOptions = this.loadOptions();

  private loadOptions(): TreeOptions {
    const cfg = vscode.workspace.getConfiguration("sysml");
    this.filters = readTreeFilters((key, fallback) => cfg.get(key, fallback));
    setMembershipsVisible(this.filters.memberships);
    this.libEntries = cfg.get<string[]>("libraries.folders", []);
    return { ...readTreeOptions((key, fallback) => cfg.get(key, fallback)), rootNamespaces: this.filters.rootNamespaces, structure: cfg.get<boolean>("tree.structure", false) === true };
  }

  /** The files under the Libraries category, by group. */
  private librariesContent() {
    return librariesContent(this.index.uris(), this.libFolders, this.filters);
  }

  constructor(
    readonly index: ModelReader,
    env: FolderEnv = workspaceFolderEnv(),
    private readonly state?: vscode.Memento,
    folderChanges?: vscode.Event<FolderChange>,
  ) {
    this.env = Object.create(env, {
      list: {
        value: (folderUri: string) => {
          this.io++;
          return env.list(folderUri);
        },
      },
    }) as FolderEnv;
    this.filterValue = (["diagrams", "all"] as const).find((f) => f === state?.get<TreeFilter>(FILTER_KEY)) ?? "elements";
    this.files = new Set(workspaceUris(index));
    void vscode.commands.executeCommand("setContext", "sysml.treeFilter", this.filterValue);
    this.diagramsReady = this.scanDiagrams();
    const watcher = vscode.workspace.createFileSystemWatcher("**/*.sysmld");
    this.subs.push(
      watcher,
      watcher.onDidCreate((u) => this.onDiagramFile(uriKey(u), true)),
      watcher.onDidDelete((u) => void this.onDiagramDeleted(u)),
      watcher.onDidChange((u) => this.onDiagramChanged(uriKey(u))),
      index.onDidChange((e) => this.onModelChange(e.uris)),
      vscode.workspace.onDidChangeWorkspaceFolders(() => this.rescanAll()),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (["sysml.exclude", "files.exclude"].some((k) => e.affectsConfiguration(k))) this.rescanAll();
        if ([...TREE_OPTION_KEYS, ...TREE_FILTER_KEYS, "tree.structure"].some((k) => e.affectsConfiguration("sysml." + k))) {
          this.options = this.loadOptions();
          this.elementFilterCache = undefined;
          this.allFilterCache = undefined;
          this.fullRefresh();
        }
      }),
    );
    if (folderChanges) this.subs.push(folderChanges((parent) => this.onFolderChange(parent)));
  }

  /** The diagram set may be wrong everywhere (configuration or workspace folders changed): rescan now if shown, else when shown. */
  private rescanAll(): void {
    this.trace("rescanAll (workspace folders or exclude settings changed)");
    this.diagramsDirty = true;
    if (this.filterValue !== "elements") this.diagramsReady = this.scanDiagrams().then(() => this.fullRefresh());
    this.fullRefresh();
  }

  /** A full refresh, for a reveal that VS Code could not resolve from the children it holds. */
  refreshTree(): void {
    this.fullRefresh();
  }

  /** Refresh everything; VS Code asks for the children again, so what was handed out is forgotten. */
  private fullRefresh(): void {
    this.handed.clear();
    this.emitter.fire(undefined);
  }

  /**
   * Fire a targeted refresh. VS Code keys the nodes it knows by object identity and ignores others, so
   * each node is replaced by the object getChildren handed out under that id, or by its nearest handed
   * ancestor (nothing when none was ever shown).
   */
  private fireTargeted(nodes: readonly ModelNode[]): void {
    const out = new Set<ModelNode>();
    for (const n of nodes) {
      let cur: ModelNode | undefined = n;
      for (let i = 0; cur && i < 1000; i++, cur = this.getParent(cur)) {
        const h = this.handed.get(cur.id);
        if (h) {
          out.add(h);
          break;
        }
      }
    }
    if (out.size) this.emitter.fire([...out]);
  }

  /** Every node getChildren handed to VS Code (id to the last object). */
  private readonly handed = new Map<string, ModelNode>();

  /** Whether `node` is the object last handed out under its id (not one built afresh). */
  /** Whether VS Code has been handed a node with this id: it can reveal into it. */
  viewKnows(id: string): boolean {
    return this.handed.has(id);
  }

  isHanded(node: ModelNode): boolean {
    return this.handed.get(node.id) === node;
  }

  get filter(): TreeFilter {
    return this.filterValue;
  }

  async setFilter(filter: TreeFilter): Promise<void> {
    if (filter === this.filterValue) return;
    this.filterValue = filter;
    if (filter !== "elements" && this.diagramsDirty) this.diagramsReady = this.scanDiagrams();
    await this.state?.update(FILTER_KEY, filter);
    await vscode.commands.executeCommand("setContext", "sysml.treeFilter", filter);
    this.fullRefresh();
  }

  /** Scan the workspace for `.sysmld` files (files.exclude applies to the search, sysml.exclude to the result) and refresh the affected nodes. */
  private async scanDiagrams(): Promise<void> {
    const generation = ++this.scanGeneration;
    this.diagramsDirty = false;
    this.trace(`scan #${generation} starts`);
    this.scanEvents.clear();
    this.lastEvent.clear(); // reads started before this scan give way to it anyway
    this.scanning++;
    try {
      await this.runScan(generation);
    } finally {
      this.scanning--;
    }
  }

  private scanGeneration = 0;
  private scanning = 0;
  /** File events seen while a full scan runs (the scan may have read the disk before them), replayed on its result. */
  private readonly scanEvents = new Map<string, boolean>();
  /** Order of the file events applied, so a folder re-read that started before an event does not undo it. */
  private eventSeq = 0;
  private readonly lastEvent = new Map<string, number>();
  /** Start orders of the folder re-reads in flight. */
  private readonly readsInFlight = new Set<number>();

  /** Forget events no folder re-read in flight can compare against. */
  private pruneEvents(): void {
    if (this.lastEvent.size <= MAX_EVENTS) return;
    const oldest = this.readsInFlight.size ? Math.min(...this.readsInFlight) : Infinity;
    for (const [u, seq] of this.lastEvent) if (seq <= oldest) this.lastEvent.delete(u);
  }

  /** The diagram set may be stale (changes seen while the Elements view was shown); rescanned when switching to Diagrams. */
  private diagramsDirty = false;

  private async runScan(generation: number): Promise<void> {
    let found: vscode.Uri[];
    this.io++;
    try {
      found = await vscode.workspace.findFiles("**/*.sysmld", HIDDEN_FOLDERS_GLOB);
    } catch {
      return;
    }
    if (generation !== this.scanGeneration) return;
    const next = visibleDiagrams(this.env, found.map(uriKey));
    this.trace(`scan #${generation} read ${found.length} files, replaying ${this.scanEvents.size} events`);
    for (const [u, created] of this.scanEvents) {
      if (created && visibleDiagrams(this.env, [u]).size > 0) next.add(u);
      else if (!created) next.delete(u);
    }
    this.scanEvents.clear();
    this.applyDiagrams(next, `scan #${generation}`);
  }

  /** The last changes to the diagram set, with their cause (failure diagnostics for tests). */
  private readonly diagramTrace: string[] = [];
  private trace(what: string): void {
    this.diagramTrace.push(`${Date.now() % 100000} ${what}`);
    if (this.diagramTrace.length > 80) this.diagramTrace.shift();
  }

  get diagramLog(): string[] {
    return [...this.diagramTrace];
  }

  private applyDiagrams(next: ReadonlySet<string>, cause = "?"): void {
    const previous = this.diagrams;
    this.trace(`${cause}: ${previous.size} -> ${next.size}`);
    this.diagrams = next;
    for (const u of this.kinds.keys()) if (!next.has(u)) this.kinds.delete(u);
    this.diagramFilterCache = undefined;
    if (this.filterValue === "elements") return;
    this.allFilterCache = undefined;
    if (this.queryValue) {
      this.scheduleFilterRefresh();
      return;
    }
    const nodes = affectedDiagramNodes(this.env, previous, next);
    if (nodes.length) this.fireTargeted(nodes);
  }

  /** Whether the path is gone from the disk now (watcher events can arrive late, after a same-named path was created again). */
  private async isGone(uri: vscode.Uri): Promise<boolean> {
    try {
      await vscode.workspace.fs.stat(uri);
      return false;
    } catch {
      return true;
    }
  }

  /** A delete event for a `.sysmld`: applied only if the file is still gone and no newer event touched it meanwhile. */
  private async onDiagramDeleted(uri: vscode.Uri): Promise<void> {
    const key = uriKey(uri);
    const seq = this.eventSeq;
    if (!(await this.isGone(uri)) || (this.lastEvent.get(key) ?? 0) > seq) return;
    this.onDiagramFile(key, false);
  }

  /** A single `.sysmld` was created or deleted: apply it to the diagram set without scanning the workspace. */
  private onDiagramFile(uri: string, created: boolean): void {
    if (this.filterValue === "elements") {
      this.diagramsDirty = true;
      return;
    }
    if (this.scanning > 0) this.scanEvents.set(uri, created);
    this.lastEvent.set(uri, ++this.eventSeq);
    this.pruneEvents();
    const next = new Set(this.diagrams);
    if (created) {
      if (visibleDiagrams(this.env, [uri]).size === 0) return;
      next.add(uri);
    } else if (!next.delete(uri)) return;
    this.applyDiagrams(next, `${created ? "create" : "delete"} ${uri.split("/").slice(-1)[0]}`);
  }

  /**
   * File watchers can miss changes inside a folder created moments earlier (the watch is added late), so
   * that one folder's subtree is read again at about 1 s, 3 s and 10 s, then never again. Only directories.
   */
  private async rescanCreatedFolder(path: string, uri: vscode.Uri): Promise<void> {
    if (this.filterValue === "elements" || isExcludedPath(this.env, path)) return;
    try {
      if (((await vscode.workspace.fs.stat(uri)).type & vscode.FileType.Directory) === 0) return;
    } catch {
      return; // gone again
    }
    this.rescans.schedule(path, uri);
  }

  /** Reconcile the diagram entries below `path` (adds and removes) with the disk and refresh the affected folders. */
  private async rescanSubtree(uri: vscode.Uri): Promise<void> {
    if (this.filterValue === "elements") return;
    const path = uriKey(uri);
    const generation = this.scanGeneration;
    const start = this.eventSeq;
    this.io++;
    let found: vscode.Uri[];
    this.readsInFlight.add(start);
    // Entries added after the read began (by a scan or another folder's re-read) are newer than this read and are not removed by it.
    const before = this.diagrams;
    try {
      found = await vscode.workspace.findFiles(new vscode.RelativePattern(uri, "**/*.sysmld"));
    } catch {
      return;
    } finally {
      this.readsInFlight.delete(start);
    }
    // A full scan started meanwhile has the newer word.
    if (generation !== this.scanGeneration || (this.filterValue as TreeFilter) === "elements") return;
    const prefix = path + "/";
    const fresh = (u: string) => (this.lastEvent.get(u) ?? 0) > start;
    // Entries an event touched after the read began keep the event's word.
    const next = new Set([...this.diagrams].filter((u) => !u.startsWith(prefix) || fresh(u) || !before.has(u)));
    for (const u of visibleDiagrams(this.env, found.map(uriKey))) if (!fresh(u) || this.diagrams.has(u)) next.add(u);
    if (next.size === this.diagrams.size && [...next].every((u) => this.diagrams.has(u))) return;
    // A full scan still running may have read the disk before these files existed and would overwrite them when it ends: it replays them.
    if (this.scanning > 0) for (const u of next) if (!this.diagrams.has(u)) this.scanEvents.set(u, true);
    this.applyDiagrams(next, `re-read of ${path.split("/").slice(-2).join("/")}`);
  }

  /** A deleted folder takes the diagrams below it out of the set. */
  private dropDiagramsBelow(path: string): void {
    const prefix = path + "/";
    const next = new Set([...this.diagrams].filter((u) => !u.startsWith(prefix)));
    if (next.size !== this.diagrams.size) this.applyDiagrams(next, `folder delete ${path.split("/").slice(-2).join("/")}`);
  }

  /** Test hooks: how many workspace searches and directory reads the tree did, and how many folder re-reads are still due. */
  get ioCalls(): number {
    return this.io;
  }

  /** Test hook: the diagram set, for failure diagnostics. */
  get diagramUris(): string[] {
    return [...this.diagrams].sort();
  }

  get pendingFolderRescans(): number {
    return this.rescans.pending;
  }

  private onDiagramChanged(uri: string): void {
    this.kinds.delete(uri);
    if (this.filterValue === "elements" || !this.diagrams.has(uri)) return;
    void this.loadKind(uri).then(() => this.fireTargeted([{ id: uri, uri, kind: "diagram" }]));
  }

  /** The kind label of a diagram file, cached; read from the first bytes of the file. */
  private async loadKind(uri: string): Promise<void> {
    if (this.kinds.has(uri)) return;
    let label: string | undefined;
    this.io++;
    try {
      const bytes = await vscode.workspace.fs.readFile(vscode.Uri.parse(uri));
      label = diagramKindLabel(new TextDecoder().decode(bytes.subarray(0, 4096)));
    } catch {
      label = undefined;
    }
    this.kinds.set(uri, label);
  }

  private pendingFolders = new Set<string>();
  private folderTimer: ReturnType<typeof setTimeout> | undefined;

  /** A path was created or deleted below `parent` (a folder URI key): refresh that node only, batched. */
  private onFolderChange({ parent, path, deleted, uri }: FolderChange): void {
    if (deleted) {
      this.rescans.cancel(path);
      const prefix = path + "/";
      // A late delete event may belong to a folder created again since: only a folder still gone forgets its expansion.
      const gone0 = uri as vscode.Uri | undefined;
      void (gone0 ? this.isGone(gone0) : Promise.resolve(true)).then((g) => {
        if (g) for (const id of [...this.expandedIds]) if (id === path || id.startsWith(prefix)) this.expandedIds.delete(id);
      });
    }
    if (this.filterValue !== "elements") {
      if (deleted) {
        const gone = uri as vscode.Uri | undefined;
        // A late delete event may belong to a folder created again since: only a folder still gone drops its diagrams.
        void (gone ? this.isGone(gone) : Promise.resolve(true)).then((g) => {
          if (g) this.dropDiagramsBelow(path);
          else if (!g) void this.rescanCreatedFolder(path, gone!);
        });
      } else void this.rescanCreatedFolder(path, (uri as vscode.Uri | undefined) ?? vscode.Uri.parse(path));
    } else this.diagramsDirty = true;
    this.leafFolders.delete(parent);
    if (!this.handed.has(parent)) return;
    const root = this.env.roots.find((r) => parent === r.uri || parent.startsWith(r.uri + "/"));
    if (!root || this.env.excluded(parent.slice(root.uri.length + 1))) return;
    this.pendingFolders.add(parent);
    clearTimeout(this.folderTimer);
    this.folderTimer = setTimeout(() => {
      const parents = [...this.pendingFolders];
      this.pendingFolders.clear();
      const roots = this.env.roots;
      const nodes: ModelNode[] = [];
      for (const p of parents) {
        const root = roots.find((r) => p === r.uri || p.startsWith(r.uri + "/"));
        if (!root || this.env.excluded(p.slice(root.uri.length + 1))) continue;
        nodes.push({ id: p, uri: p, kind: "folder" });
      }
      if (nodes.length) this.fireTargeted(nodes);
    }, 150);
  }

  private onModelChange(uris: string[]): void {
    this.modelChanges++;
    const nodes = this.filterValue !== "diagrams" ? affectedFolderNodes(this.index, this.env, this.files, uris) : [];
    this.files = new Set(workspaceUris(this.index));
    this.elementFilterCache = undefined;
    this.allFilterCache = undefined;
    if (this.queryValue) this.scheduleFilterRefresh();
    else if (nodes.length) this.fireTargeted(nodes);
  }

  /** What VS Code calls; the nodes returned are the ones it will know. */
  getChildren(node?: ModelNode): ModelNode[] | Promise<ModelNode[]> {
    return this.children(node, true);
  }

  /** The children of a node; `record` false for callers other than VS Code (tests), whose objects VS Code does not know. */
  children(node: ModelNode | undefined, recordAsked: boolean): ModelNode[] | Promise<ModelNode[]> {
    // VS Code drops a children fetch that a refresh of the same node overtook, and folder listings are async, so an older fetch can
    // finish last. Only the newest fetch per node records: recording a dropped one would hand fireTargeted objects VS Code never
    // registered, and it ignores a refresh of those, leaving that branch stale (a new file never shows, a reveal into it does nothing).
    const key = node?.id ?? "";
    const seq = recordAsked ? (this.fetchSeq.get(key) ?? 0) + 1 : 0;
    if (recordAsked) this.fetchSeq.set(key, seq);
    const record = () => recordAsked && this.fetchSeq.get(key) === seq;
    const track = (kids: ModelNode[]) => {
      if (record()) kids = keepIdentity(this.handed, kids);
      return kids;
    };
    if (node?.kind === "placeholder") return [];
    if (node && isLibrariesNode(node)) return track(librariesChildren(node, this.librariesContent()));
    // A model change while this fetch is pending (folder listings are async) refreshes only the nodes VS Code was handed,
    // so its children may already be stale when they arrive and nothing would refresh them: VS Code then holds an old
    // branch, and a reveal into it fails or does nothing. Refresh the node again once the fetch is recorded.
    const changeAt = this.modelChanges;
    const settle = <T>(r: T[] | Promise<T[]>): T[] | Promise<T[]> => {
      if (!recordAsked || !(r instanceof Promise)) return r;
      return r.then((kids) => {
        if (record() && this.modelChanges !== changeAt) setTimeout(() => this.refetch(node), 0);
        return kids;
      });
    };
    if (this.filterValue !== "diagrams" && !this.queryValue && !node) {
      const base = this.childrenOf(node, record);
      const cat = librariesRoot(this.librariesContent());
      if (!cat) return settle(base);
      return settle(Promise.resolve(base).then((roots) => track([...roots, cat])));
    }
    return settle(this.childrenOf(node, record));
  }

  /** Model changes seen; a children fetch compares it before and after. */
  private modelChanges = 0;

  /** Ask VS Code for a node's children again (the roots: a full refresh). */
  private refetch(node: ModelNode | undefined): void {
    if (!node) this.fullRefresh();
    else this.fireTargeted([node]);
  }

  /** The latest children fetch by VS Code, by parent id ("" for the roots). */
  private readonly fetchSeq = new Map<string, number>();

  private childrenOf(node: ModelNode | undefined, record: () => boolean): ModelNode[] | Promise<ModelNode[]> {
    const hide = (kids: ModelNode[]) => hideLibraryNodes(kids, this.libFolders);
    const track = (kids: ModelNode[]) => {
      kids = hide(kids);
      if (record()) kids = keepIdentity(this.handed, kids);
      return kids;
    };
    if (this.filterValue === "diagrams") {
      return this.diagramsReady.then(async () => {
        const f = this.queryValue ? this.diagramFilterNow() : undefined;
        if (!node) {
          const roots = diagramRoots(this.env, this.diagrams);
          if (!f) return track(roots);
          const kept = keepFolderNodes(roots, f);
          return track(this.withTooMany(kept));
        }
        if (!isFolderNode(node)) return [];
        let kids = await diagramChildren(this.diagrams, this.env, node);
        this.noteSubfolders(node, kids);
        if (f) kids = keepFolderNodes(kids, f);
        await Promise.all(kids.filter(isDiagramNode).map((k) => this.loadKind(k.uri)));
        return track(kids);
      });
    }
    if (this.filterValue === "all") {
      return this.diagramsReady.then(async () => {
        const f = this.queryValue ? this.allFilterNow() : undefined;
        if (!node) {
          const roots = folderRoots(this.index, this.env);
          return track(f ? this.withTooMany(keepFolderNodes(roots, f)) : roots);
        }
        if (isMessageNode(node) || isDiagramNode(node) || isLinkNode(node)) return [];
        if (isFolderNode(node)) {
          let kids = await allChildren(this.index, this.diagrams, this.env, node);
          this.noteSubfolders(node, kids);
          if (f) kids = keepFolderNodes(kids, f);
          await Promise.all(kids.filter(isDiagramNode).map((k) => this.loadKind(k.uri)));
          return track(f ? kids : this.withNewEntry(node, kids));
        }
        const kids = isFileNode(node) ? fileChildren(this.index, node, this.options) : childNodes(this.index, node, f ? { ...this.options, relations: false, structure: false } : this.options);
        return track(f ? keepElementNodes(kids, f) : kids);
      });
    }
    const f = this.queryValue ? this.elementFilterNow() : undefined;
    if (!node) {
      const roots = folderRoots(this.index, this.env);
      if (!f) return track(roots);
      const kept = keepFolderNodes(roots, f);
      return track(this.withTooMany(kept));
    }
    if (isMessageNode(node) || isLinkNode(node)) return [];
    if (isFolderNode(node)) {
      return folderChildren(this.index, this.env, node).then((k) => {
        this.noteSubfolders(node, k);
        return track(f ? keepFolderNodes(k, f) : this.withNewEntry(node, k));
      });
    }
    const kids = isFileNode(node) ? fileChildren(this.index, node, this.options) : childNodes(this.index, node, f ? { ...this.options, relations: false, structure: false } : this.options);
    return track(f ? keepElementNodes(kids, f) : kids);
  }

  /** The roots of a filtered view: "no matches" for none, a "refine the search" item first when there are too many to expand. */
  private withTooMany(kept: ModelNode[]): ModelNode[] {
    if (!kept.length) return [NO_MATCHES_NODE];
    return this.tooManyMatches() ? [tooManyMatchesNode(this.matchCount()), ...kept] : kept;
  }

  /** The row being named by New File or New Folder (nothing is on disk yet). */
  private newEntry: { folderUri: string; kind: NewEntryKind; text: string; id: string } | undefined;
  private newEntrySeq = 0;

  private withNewEntry(node: ModelNode, kids: ModelNode[]): ModelNode[] {
    const e = this.newEntry;
    return e && e.folderUri === node.uri ? withPlaceholder(kids, node.uri, e.kind, e.id) : kids;
  }

  /** The workspace folders as index keys. */
  get roots(): readonly { name: string; uri: string }[] {
    return this.env.roots;
  }

  /** Show the placeholder row in the folder; returns the node to reveal. */
  startNewEntry(folderUri: string, kind: NewEntryKind): ModelNode {
    const id = `${PLACEHOLDER_ID}:${++this.newEntrySeq}`;
    this.newEntry = { folderUri, kind, text: "", id };
    this.leafFolders.delete(folderUri);
    this.fireTargeted([folderNode(folderUri)]);
    return placeholderNode(folderUri, id);
  }

  /** The placeholder label follows the typed text (one targeted refresh of the row). */
  updateNewEntry(text: string): void {
    if (!this.newEntry) return;
    this.newEntry.text = text;
    this.fireTargeted([placeholderNode(this.newEntry.folderUri, this.newEntry.id)]);
  }

  /** Remove the placeholder row and refresh its folder. */
  endNewEntry(): void {
    const e = this.newEntry;
    if (!e) return;
    this.newEntry = undefined;
    this.handed.delete(e.id);
    this.leafFolders.delete(e.folderUri);
    this.fireTargeted([folderNode(e.folderUri)]);
  }

  /** The label of the placeholder row, if one is shown. */
  get newEntryLabel(): string | undefined {
    return this.newEntry && effectiveName(this.newEntry.kind, this.newEntry.text);
  }

  /** The Refresh button: forget what is cached and read everything again. */
  async refreshAll(): Promise<void> {
    this.leafFolders.clear();
    this.diagramsDirty = true;
    if (this.filterValue !== "elements") this.diagramsReady = this.scanDiagrams();
    await this.diagramsReady;
    this.elementFilterCache = undefined;
    this.allFilterCache = undefined;
    this.diagramFilterCache = undefined;
    this.fullRefresh();
  }

  /** Empty folders without subfolders found when last listed: shown as leaves. */
  private readonly leafFolders = new Set<string>();

  private noteSubfolders(node: ModelNode, kids: readonly ModelNode[]): void {
    if (kids.length === 0) this.leafFolders.add(node.uri);
    else this.leafFolders.delete(node.uri);
  }

  private elementFilterNow(): ElementFilter {
    return (this.elementFilterCache ??= buildElementFilter(this.index, this.queryValue));
  }

  /** The filter of the Elements or All view, whichever is shown. */
  private activeElementFilter(): ElementFilter {
    return this.filterValue === "all" ? this.allFilterNow() : this.elementFilterNow();
  }

  private allFilterNow(): ElementFilter {
    return (this.allFilterCache ??= buildAllFilter(this.index, this.diagrams, this.queryValue));
  }

  private diagramFilterNow(): DiagramFilter {
    return (this.diagramFilterCache ??= buildDiagramFilter(this.diagrams, this.queryValue));
  }

  get query(): string {
    return this.queryValue;
  }

  /** Filter the active view to the nodes matching `text` (and the path to them); an empty text restores the tree. */
  setQuery(text: string): void {
    const q = text.trim();
    if (q === this.queryValue) return;
    this.queryValue = q;
    this.queryGeneration++;
    this.elementFilterCache = undefined;
    this.diagramFilterCache = undefined;
    this.allFilterCache = undefined;
    clearTimeout(this.filterTimer);
    this.emitterQuery.fire(q);
    void vscode.commands.executeCommand("setContext", "sysml.searchActive", q.length > 0);
    this.fullRefresh();
  }

  /** Select the next or previous matching element of the active search, wrapping around; returns whether one was shown. */
  async stepMatch(view: vscode.TreeView<ModelNode>, dir: 1 | -1, log?: (m: string) => void): Promise<boolean> {
    if (!this.queryValue || this.filterValue === "diagrams") return false;
    const order = this.activeElementFilter().order;
    if (order.length === 0) return false;
    const cur = view.selection[0]?.id;
    const at = cur === undefined ? -1 : order.indexOf(cur);
    const next = at < 0 ? (dir === 1 ? 0 : order.length - 1) : (at + dir + order.length) % order.length;
    const id = order[next]!;
    const node: ModelNode = { id, uri: id.slice(0, id.lastIndexOf("|")) };
    await this.revealNode(view, node, log, false, "search step");
    await goToDefinition(this.index, node, this.logger, "search step");
    return true;
  }

  /** How many nodes match the active query (0 without one). */
  private matchCount(): number {
    if (!this.queryValue) return 0;
    if (this.filterValue === "diagrams") return this.diagramFilterNow().files.size;
    return this.activeElementFilter().matches;
  }

  private tooManyMatches(): boolean {
    return this.matchCount() > MAX_AUTO_EXPAND;
  }

  /** The model or the diagram set changed while a query is active: recompute the matches once the changes settle. */
  private scheduleFilterRefresh(): void {
    clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => this.fullRefresh(), 150);
  }

  /** The user expanded or collapsed a node in the unfiltered tree; remembered so the state returns after a search. */
  setExpanded(node: ModelNode, expanded: boolean): void {
    if (this.queryValue) return;
    if (expanded) this.expandedIds.add(node.id);
    else this.expandedIds.delete(node.id);
  }

  /** Whether the node is part of the filtered tree (always true without a query). */
  private isShown(node: ModelNode): boolean {
    if (!this.queryValue) return true;
    if (this.filterValue === "diagrams") {
      const f = this.diagramFilterNow();
      return isFolderNode(node) ? f.folders.has(node.uri) : f.files.has(node.uri);
    }
    const f = this.activeElementFilter();
    if (isFolderNode(node)) return f.folders.has(node.uri);
    if (isFileNode(node) || isDiagramNode(node)) return f.files.has(node.uri);
    return f.elements.has(node.id);
  }

  /** Select a node; VS Code resolves it through getParent/getChildren. Failures are logged. */
  /** When an explicit reveal (Show in Tree, navigation) last ran; editor activation that follows it must not override it. */
  lastExplicitReveal = 0;
  /** When the extension itself last selected a node (cursor sync, reveal); selection events right after it are not the user's. */
  private revealTargets = new Map<string, number>();
  /** True when this selection is the one the extension just made by revealing the node (one answer per reveal). */
  takeProgrammatic(nodes: readonly { id: string }[]): boolean {
    const now = Date.now();
    for (const [id, at] of this.revealTargets) if (now - at > 2000) this.revealTargets.delete(id);
    return nodes.length === 1 && this.revealTargets.delete(nodes[0]!.id);
  }
  /** Which selection is the newest, here or in the diagrams (#1075); every reveal is entered in it. */
  readonly order = new SelectionOrder<ModelNode>();
  /** Debug log of reveals and opens; set by the extension. */
  logger: Logger = noopLogger;

  async revealNode(view: vscode.TreeView<ModelNode>, node: ModelNode, log?: (m: string) => void, follow = false, cause = "reveal", corr?: string, file?: string, by: RevealBy = "other"): Promise<void> {
    logEvent(this.logger, "debug", "tree.reveal", { cause, node: node.id, file: file ?? (node.uri ? node.uri.split("/").pop() : undefined) }, corr);
    if (!follow) this.lastExplicitReveal = Date.now();
    // While a new entry is being named its placeholder holds the selection: automatic reveals (cursor sync, selection
    // restore after a refresh) must not move it.
    if (follow && this.newEntry) return;
    const say = log ?? ((m: string) => console.warn(m));
    if (!this.isShown(node)) {
      say(`SysML tree: ${node.id} is hidden by the filter "${this.queryValue}"`);
      return;
    }
    this.revealTargets.set(node.id, Date.now());
    const turn = this.order.reveal(node.id, by);
    try {
      await view.reveal(revealTarget(this.handed, node), { select: true, focus: false, expand: false });
      setTimeout(() => this.revealTargets.delete(node.id), 300);
    } catch (e) {
      this.revealTargets.delete(node.id);
      say(`SysML tree: reveal of ${node.id} failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      this.order.settled(turn);
    }
    if (!follow) this.settleReveal(view, node, say, by, turn.at);
  }

  /** When the tree last asked VS Code to refresh; a reveal is applied once it has been quiet (#776). */
  private treeChangedAt = Date.now();
  private readonly trackChanges = this.onDidChangeTreeData(() => { this.treeChangedAt = Date.now(); });

  /** Counts the user's selections outside the tree (diagram, requirements, text); set by the extension. A held reveal stops when it changes. */
  selectionsOutsideTree: () => number = () => 0;

  /** A refresh around an explicit reveal drops its selection without an event; poll and reveal again until it holds (see holdSelection). Only the latest reveal is held. */
  private settleReveal(view: vscode.TreeView<ModelNode>, node: ModelNode, say: (m: string) => void, by: RevealBy, at: number): void {
    this.settling?.dispose();
    let moved = false;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wake: (() => void) | undefined;
    const outsideAt = this.selectionsOutsideTree();
    const sub = view.onDidChangeSelection((e) => { if (e.selection.length && e.selection[0]!.id !== node.id) moved = true; });
    const handle = { dispose: () => { cancelled = true; sub.dispose(); if (timer) clearTimeout(timer); wake?.(); } };
    this.settling = handle;
    void holdSelection({
      isSelected: () => view.selection.length === 1 && view.selection[0]!.id === node.id,
      moved: () => moved || this.selectionsOutsideTree() !== outsideAt,
      cancelled: () => cancelled,
      canShow: () => this.isShown(node),
      changedAt: () => this.treeChangedAt,
      reveal: () => {
        // The selection this reveal makes is the extension's, not the user's (lastSurface, follow).
        this.revealTargets.set(node.id, Date.now());
        const turn = this.order.reveal(node.id, by, at);
        return Promise.resolve(view.reveal(revealTarget(this.handed, node), { select: true, focus: false, expand: false })).then(undefined, (e: unknown) => say(`SysML tree: reveal of ${node.id} failed: ${e instanceof Error ? e.message : String(e)}`)).finally(() => this.order.settled(turn));
      },
      recover: () => { say(`SysML tree: reveal of ${node.id} resolved without a selection; refreshing the tree once`); this.fullRefresh(); },
      now: () => Date.now(),
      sleep: (ms) => new Promise<void>((r) => { wake = r; timer = setTimeout(() => { timer = undefined; r(); }, ms); }),
    }).finally(() => { sub.dispose(); if (timer) clearTimeout(timer); if (this.settling === handle) this.settling = undefined; });
  }
  private settling?: { dispose(): void };

  getParent(node: ModelNode): ModelNode | undefined {
    if (isLibrariesNode(node)) return node.id === LIBRARIES_ID ? undefined : { id: LIBRARIES_ID, uri: "", kind: "libraries" };
    if (isFileNode(node)) {
      const lib = librariesParent(node.uri, this.libFolders);
      if (lib) return lib;
    }
    return folderParent(this.env, node);
  }

  private folderItem(node: ModelNode): vscode.TreeItem {
    if (isDiagramNode(node)) {
      const item = new vscode.TreeItem(fileName(node.uri), vscode.TreeItemCollapsibleState.None);
      item.id = node.id;
      item.description = this.kinds.get(node.uri);
      item.iconPath = new vscode.ThemeIcon("type-hierarchy");
      item.contextValue = "sysmlDiagram";
      item.tooltip = vscode.Uri.parse(node.uri).fsPath;
      item.command = { command: "vscode.openWith", title: "Open Diagram", arguments: [vscode.Uri.parse(node.uri), DIAGRAM_VIEW_TYPE_ID] };
      return item;
    }
    if (isFolderNode(node)) {
      const f = this.filterValue === "diagrams" ? diagramFolderInfo(this.diagrams, this.env, node) : this.filterValue === "all" ? allFolderInfo(this.index, this.diagrams, this.env, node) : folderInfo(this.index, this.env, node);
      // An empty folder expands to its subfolders; it is a leaf once a listing found none (read lazily).
      const leaf = f.empty && this.leafFolders.has(node.uri);
      const item = new vscode.TreeItem(f.label, leaf ? vscode.TreeItemCollapsibleState.None : vscode.TreeItemCollapsibleState.Collapsed);
      item.id = node.id;
      item.description = f.description;
      item.iconPath = f.empty ? new vscode.ThemeIcon("folder", new vscode.ThemeColor("disabledForeground")) : new vscode.ThemeIcon("folder");
      item.contextValue = f.empty ? "sysmlFolderEmpty" : "sysmlFolder";
      item.tooltip = vscode.Uri.parse(node.uri).fsPath;
      return item;
    }
    const kids = fileChildren(this.index, node).length > 0;
    const item = new vscode.TreeItem(fileName(node.uri), kids ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
    item.id = node.id;
    item.iconPath = new vscode.ThemeIcon("file-code");
    item.contextValue = node.uri.startsWith("sysml-library:") || this.editBlocker?.(node.uri) ? "sysmlLibraryFile" : "sysmlFile";
    item.tooltip = vscode.Uri.parse(node.uri).fsPath;
    item.command = { command: "vscode.open", title: "Open File", arguments: [vscode.Uri.parse(node.uri)] };
    return item;
  }

  getTreeItem(node: ModelNode): vscode.TreeItem {
    if (node.kind === "placeholder") {
      const e = this.newEntry;
      const item = new vscode.TreeItem(this.newEntryLabel ?? "", vscode.TreeItemCollapsibleState.None);
      item.id = node.id;
      item.iconPath = new vscode.ThemeIcon(e?.kind === "folder" ? "new-folder" : "new-file", new vscode.ThemeColor("charts.blue"));
      item.contextValue = "sysmlNewEntry";
      item.tooltip = "Type a name in the input box above and press Enter";
      return item;
    }
    const item = this.buildItem(node);
    if (isMessageNode(node)) return item;
    if (!this.queryValue) {
      if (item.collapsibleState === vscode.TreeItemCollapsibleState.Collapsed && this.expandedIds.has(node.id)) item.collapsibleState = vscode.TreeItemCollapsibleState.Expanded;
      return item;
    }
    // While searching, the ids differ from the normal ones so VS Code applies the expanded state given here
    // instead of the one it remembers for the unfiltered tree, which returns when the search is cleared.
    item.id = `q${this.queryGeneration}:${node.id}`;
    // A search with many matches shows its path nodes collapsed: expanding them all would render nearly the whole model.
    const open = this.tooManyMatches() ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.Expanded;
    if (this.filterValue === "diagrams" || isFolderNode(node) || isDiagramNode(node)) {
      if (item.collapsibleState === vscode.TreeItemCollapsibleState.Collapsed) item.collapsibleState = open;
    } else if (isFileNode(node)) {
      // A file matching only by name has no matching children to show.
      item.collapsibleState = this.activeElementFilter().contentFiles.has(node.uri) ? open : vscode.TreeItemCollapsibleState.None;
    } else {
      const f = this.activeElementFilter();
      // Elements that only match have their children hidden: no twistie.
      item.collapsibleState = f.expanded.has(node.id) ? open : vscode.TreeItemCollapsibleState.None;
    }
    return item;
  }

  private buildItem(node: ModelNode): vscode.TreeItem {
    if (isMessageNode(node)) {
      const item = new vscode.TreeItem(messageText(node), vscode.TreeItemCollapsibleState.None);
      item.id = node.id;
      item.contextValue = node === NO_MATCHES_NODE ? "sysmlNoMatches" : "sysmlMessage";
      return item;
    }
    if (isLibrariesNode(node)) {
      const item = new vscode.TreeItem(librariesLabel(node), vscode.TreeItemCollapsibleState.Collapsed);
      item.id = node.id;
      item.iconPath = new vscode.ThemeIcon("library");
      item.contextValue = "sysmlLibraries";
      item.tooltip = "Read-only libraries";
      return item;
    }
    if (isFolderNode(node) || isFileNode(node) || isDiagramNode(node)) return this.folderItem(node);
    const info = nodeInfo(this.index, node, this.options);
    const item = new vscode.TreeItem(info?.label ?? "<gone>");
    item.id = node.id;
    if (!info) return item;
    item.collapsibleState = info.hasChildren ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None;
    item.description = info.description;
    if (isGroupNode(node)) {
      item.iconPath = new vscode.ThemeIcon("type-hierarchy");
      item.contextValue = "sysmlStructureGroup";
      return item;
    }
    if (isLinkNode(node)) {
      const t = linkTarget(this.index, node);
      item.iconPath = new vscode.ThemeIcon(ICONS[info.icon] ?? ICONS.element!);
      item.contextValue = "sysmlRelatedLink";
      if (t) item.command = { command: "sysml.tree.openRelated", title: "Go to Source", arguments: [node] };
      return item;
    }
    if (isRelationsNode(node)) {
      item.iconPath = new vscode.ThemeIcon("references");
      item.contextValue = "sysmlRelations";
      return item;
    }
    item.iconPath = new vscode.ThemeIcon(ICONS[info.icon] ?? ICONS.element!);
    const el = resolveNode(this.index, node);
    item.contextValue = el ? elementContextValue(this.index, el, !!this.editBlocker?.(node.uri)) : this.editBlocker?.(node.uri) ? "sysmlElementReadOnly" : "sysmlElement";
    if (isErrorNode(node)) {
      item.contextValue = "sysmlSyntaxError";
      item.iconPath = new vscode.ThemeIcon("error", new vscode.ThemeColor("problemsErrorIcon.foreground"));
      item.tooltip = `Syntax error at ${firstErrorText(this.index, node.uri)}`;
      return item;
    }
    const error = info.isRoot ? firstErrorText(this.index, node.uri) : undefined;
    if (error) {
      item.iconPath = new vscode.ThemeIcon("error", new vscode.ThemeColor("problemsErrorIcon.foreground"));
      item.tooltip = `Syntax error, showing the last good model. First error at ${error}`;
    }
    return item;
  }

  dispose(): void {
    this.settling?.dispose();
    this.trackChanges.dispose();
    clearTimeout(this.folderTimer);
    clearTimeout(this.filterTimer);
    this.rescans.clear();
    this.emitterQuery.dispose();
    for (const s of this.subs) s.dispose();
    this.emitter.dispose();
  }
}

/**
 * Dragging elements out of the tree. The elements travel as a JSON array of qualified names under
 * a custom MIME type (and as plain text for other drop targets); a diagram's drop handler adds them.
 */
export class ModelTreeDragAndDrop implements vscode.TreeDragAndDropController<ModelNode> {
  readonly dragMimeTypes = [ELEMENT_MIME, "text/plain"];
  /** Dropping a tree element (or a diagram's) onto another element moves its declaration (D118). */
  readonly dropMimeTypes: string[] = [ELEMENT_MIME];
  /** Set by the extension: the user library folders, and how a move and a refusal reach the model service and the user. */
  drop?: {
    libraryFolders(): string[];
    move(element: Element, owner: Element): Promise<{ ok: boolean }>;
    refuse(reason: string): Promise<unknown>;
  };

  /** The last drag that left the tree: the IDs of its rows and the elements they stand for. */
  private last: { ids: string[]; names: Dragged[] } = { ids: [], names: [] };

  constructor(private readonly index: ModelReader) {}

  /** The elements of the last drag, when the row handles VS Code gives a webview (`1/<row id>`) are its rows; else nothing. */
  draggedRows(handles: readonly string[]): readonly Dragged[] {
    return handles.length && handles.every((h) => this.last.ids.some((id) => h.endsWith(id))) ? this.last.names : [];
  }

  async handleDrop(target: ModelNode | undefined, data: vscode.DataTransfer): Promise<void> {
    const item = data.get(ELEMENT_MIME);
    if (!item || !this.drop) return;
    let names: Dragged[] = [];
    try {
      names = draggedOf(JSON.parse(String(await item.asString())));
    } catch {
      return;
    }
    await this.dropElements(target, names);
  }

  /** The drop itself: plan every move first (any refusal refuses all), then move one element after another, each saved at once. */
  async dropElements(target: ModelNode | undefined, names: readonly Dragged[]): Promise<{ ok: boolean; reason?: string }> {
    const d = this.drop;
    if (!d) return { ok: false, reason: "Drop is not available." };
    const plan = planTreeDrop(this.index, names, target, d.libraryFolders());
    if (!plan.ok) {
      await d.refuse(plan.reason);
      return plan;
    }
    for (const m of plan.moves) {
      const r = await d.move(m.element, m.owner);
      if (!r.ok) return { ok: false };
    }
    return { ok: true };
  }

  handleDrag(source: readonly ModelNode[], data: vscode.DataTransfer): void {
    const names = draggedElements(this.index, source);
    this.last = { ids: source.map((n) => n.id), names };
    if (!names.length) return;
    data.set(ELEMENT_MIME, new vscode.DataTransferItem(JSON.stringify(names)));
    data.set("text/plain", new vscode.DataTransferItem(names.map((n) => (typeof n === "string" ? n : n.name)).join("\n")));
  }
}

/** The tree node a `sysml.goToDefinition` argument names: a node, or the qualified name of an element. Throws a clear message for anything else. */
export function goToTarget(index: ModelReader, arg: unknown): ModelNode | undefined {
  if (arg === undefined || arg === null) return undefined;
  if (typeof arg === "string") {
    const found = index.findByQualifiedName(arg);
    const projects = new Set(found.map((e) => projectName(index, e)));
    if (projects.size > 1) throw new Error(`sysml.goToDefinition: "${arg}" exists in more than one project (${[...projects].join(", ")}). Give the tree node instead.`);
    const el = found[0];
    const node = el ? nodeForElement(index, el) : undefined;
    if (!node) throw new Error(`sysml.goToDefinition: no element has the qualified name "${arg}".`);
    return node;
  }
  if (typeof arg === "object" && typeof (arg as ModelNode).id === "string" && typeof (arg as ModelNode).uri === "string") return arg as ModelNode;
  throw new Error("sysml.goToDefinition takes a tree node or the qualified name of an element (a string).");
}

/** Open the element's file with its name (or whole declaration) selected. */
export async function goToDefinition(index: ModelReader, node: ModelNode | undefined, logger: Logger = noopLogger, cause = "goToDefinition"): Promise<void> {
  if (!node) return;
  logEvent(logger, "debug", "editor.open", { cause, node: node.id, file: node.uri.split("/").pop() });
  if (isFileNode(node)) {
    await vscode.commands.executeCommand("vscode.open", vscode.Uri.parse(node.uri));
    return;
  }
  if (isFolderNode(node)) return;
  if (isLinkNode(node)) {
    const t = linkTarget(index, node)?.element;
    if (!t) return;
    const r = t.nameRange ?? t.range;
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(t.uri));
    await vscode.window.showTextDocument(doc, { selection: new vscode.Range(r.start.line, r.start.column, r.end.line, r.end.column), preserveFocus: false });
    return;
  }
  if (isErrorNode(node)) {
    const pos = firstErrorPosition(index, node.uri);
    if (!pos) return;
    const p = new vscode.Position(pos.line, pos.column);
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(node.uri));
    await vscode.window.showTextDocument(doc, { selection: new vscode.Range(p, p), preserveFocus: false });
    return;
  }
  const el = resolveNode(index, node);
  if (!el) return;
  const r = el.nameRange ?? el.range;
  const range = new vscode.Range(r.start.line, r.start.column, r.end.line, r.end.column);
  const doc = await vscode.workspace.openTextDocument(vscode.Uri.parse(node.uri));
  await vscode.window.showTextDocument(doc, { selection: range, preserveFocus: false });
}

/** Cursor-to-tree sync. Never reveals while the view is hidden or while the index lags the editor text. */
export function registerCursorSync(index: ModelReader, view: vscode.TreeView<ModelNode>, provider: ModelTreeProvider, log?: (m: string) => void): vscode.Disposable {
  // The selection lags a reveal still in flight, so equality with it alone must not suppress the next reveal.
  let requested: string | undefined;
  const follow = (editor: vscode.TextEditor | undefined, activation = false): void => {
    if (!editor) return;
    if (activation && Date.now() - provider.lastExplicitReveal < 1500) return;
    if (!vscode.workspace.getConfiguration("sysml").get<boolean>("tree.followCursor", true)) return;
    if (!view.visible) return;
    const doc = editor.document;
    const key = uriKey(doc.uri);
    // A debounce is pending: offsets in the index would not match the editor.
    if (index.getDocument(key)?.text !== doc.getText()) return;
    const node = nodeAtOffset(index, key, doc.offsetAt(editor.selections[0]!.active));
    if (!node || (requested === node.id && view.selection[0]?.id === node.id)) return;
    requested = node.id;
    void provider.revealNode(view, node, log, true, "cursor sync");
  };
  // Switching to an editor (opening a file from the Explorer restores its cursor without a selection event) follows too.
  return vscode.Disposable.from(
    vscode.window.onDidChangeTextEditorSelection((e) => follow(e.textEditor)),
    vscode.window.onDidChangeActiveTextEditor((e) => follow(e, true)),
  );
}

/**
 * A refresh replaces tree items, and VS Code then drops a selection on them although the elements still
 * exist (a re-index of an unchanged file, #77). Select them again when a refresh, not the user, cleared it.
 */
export function keepSelectionAcrossRefresh(index: ModelReader, view: vscode.TreeView<ModelNode>, provider: ModelTreeProvider, log: (m: string) => void): vscode.Disposable {
  let last: readonly ModelNode[] = [];
  let lost: readonly ModelNode[] = [];
  let lostAt = 0;
  let refreshedAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Reveal once refreshes stop (a reveal during one is dropped too); check again after it.
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      const again = lost.filter((n) => isFolderNode(n) || isFileNode(n) || isDiagramNode(n) || resolveNode(index, n));
      // A reveal made since the selection was lost (a navigation, a new entry's placeholder) wins over the old selection.
      // So does one still running: a diagram selection just asked for it.
      if (!again.length || view.selection.length || provider.order.target(undefined) !== undefined || provider.lastExplicitReveal > lostAt) { lost = []; return; }
      if (!view.visible) { lost = []; return; }
      void (async () => {
        for (const n of again) {
          await provider.revealNode(view, n, log, true, "selection restore after refresh", undefined, undefined, "restore");
        }
        if (!view.selection.length && Date.now() - refreshedAt < 1000) schedule();
        else lost = [];
      })();
    }, 300);
  };
  return vscode.Disposable.from(
    provider.onDidChangeTreeData(() => {
      refreshedAt = Date.now();
      if (lost.length) schedule();
    }),
    view.onDidChangeSelection((e) => {
      if (e.selection.length === 0 && last.length && Date.now() - refreshedAt < 1000) {
        lost = last;
        lostAt = Date.now();
        schedule();
        return;
      }
      lost = [];
      last = e.selection;
    }),
    { dispose: () => { if (timer) clearTimeout(timer); } },
  );
}
