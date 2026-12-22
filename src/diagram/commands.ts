/** The VS Code side of the diagram commands: tree actions, "New Diagram…", pickers and the diagram file watcher. */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import type { Element } from "../shared/model/types.js";
import { homeElement, missingFrom, projectName, projectOf, readerFor, type ModelReader } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { ModelNode } from "../tree/tree-model.js";
import { nodeForElement, resolveNode } from "../tree/tree-model.js";
import { outlineTarget } from "../tree/outline-view.js";
import { createDiagram, diagramKindsFor } from "./create.js";
import { drillContext, insideOf, originOf, parentOf, type PathLevel } from "./inside.js";
import type { DiagramEditorProvider } from "./diagram-editor.js";
import { VIEW_TYPE } from "./diagram-editor.js";
import { DiagramFileIndex } from "./diagram-index.js";
import type { AlignCommand, NodeCommand } from "./protocol.js";
import { readSettled } from "./read-settled.js";
import { serializeDiagram, type DiagramDocument, type DiagramKind } from "../shared/diagram-format.js";
import type { Origin } from "./inside.js";
import { KIND_LABELS, defaultDiagramFileName, fileRoots, listElements, uniqueFileName } from "./new-diagram.js";
import { uriKey } from "../uri-key.js";
import { makeSourceMapper } from "./resolve.js";
import { HIDDEN_FOLDERS_GLOB, makeIndexFilter } from "../util/exclude.js";
import { reportMessage, showError, showInfo, showWarning } from "../ui-messages.js";
import { shownIn, shownInOthers, type ShownIn } from "./shown-in.js";
import { shownName } from "./connections.js";

const NEW_DIAGRAM = "New Diagram";

const decoder = new TextDecoder();
const exists = async (uri: vscode.Uri) => vscode.workspace.fs.stat(uri).then(() => true, () => false);

/** Keeps the index of diagram files current: a scan at start, then a watcher. Honours `sysml.exclude` and `files.exclude`. */
export class DiagramFiles implements vscode.Disposable {
  readonly index = new DiagramFileIndex();
  ready: Promise<void>;
  private readonly subs: vscode.Disposable[] = [];
  private readonly changed = new vscode.EventEmitter<void>();
  /** Fires when a diagram file was read, changed or dropped: what is inside an element may have changed (D187). */
  readonly onDidChange = this.changed.event;
  /** Per-URI sequence number of the latest read or delete: an older read that finishes later is discarded. */
  private readonly latest = new Map<string, number>();
  private counter = 0;
  private filterKey = "";
  private filter: (rel: string) => boolean = () => false;

  constructor() {
    const pattern = "**/*.sysmld";
    const watcher = vscode.workspace.createFileSystemWatcher(pattern);
    this.subs.push(
      this.changed,
      watcher,
      watcher.onDidCreate((u) => void this.load(u)),
      watcher.onDidChange((u) => void this.load(u)),
      watcher.onDidDelete((u) => this.drop(u)),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration("sysml.exclude") || e.affectsConfiguration("files.exclude")) this.ready = this.scan();
      }),
    );
    this.ready = this.scan();
  }

  private excluded(uri: vscode.Uri): boolean {
    const sysml = vscode.workspace.getConfiguration("sysml").get<string[]>("exclude", ["**/node_modules/**"]);
    const files = vscode.workspace.getConfiguration("files").get<Record<string, unknown>>("exclude");
    const key = JSON.stringify([sysml, files]);
    if (key !== this.filterKey) {
      this.filterKey = key;
      this.filter = makeIndexFilter(sysml, files);
    }
    return this.filter(vscode.workspace.asRelativePath(uri, false));
  }

  /** The `diagrams.toml` files of the workspace's projects, with the excludes of the diagram files. */
  async lists(): Promise<vscode.Uri[]> {
    const found = await Promise.resolve(vscode.workspace.findFiles("**/diagrams.toml", HIDDEN_FOLDERS_GLOB));
    return found.filter((u) => !this.excluded(u));
  }

  private drop(uri: vscode.Uri): void {
    this.latest.set(uri.toString(), ++this.counter);
    this.index.delete(uri.toString());
    this.changed.fire();
  }

  private async load(uri: vscode.Uri): Promise<void> {
    const key = uri.toString();
    if (this.excluded(uri)) return this.drop(uri);
    const n = ++this.counter;
    this.latest.set(key, n);
    let text: string | undefined;
    try {
      text = await readSettled(async () => decoder.decode(await vscode.workspace.fs.readFile(uri)));
    } catch {
      text = undefined;
    }
    if (this.latest.get(key) !== n) return; // a newer read or delete has been issued
    if (text === undefined) this.index.delete(key);
    else this.index.setLazy(key, text);
    this.changed.fire();
  }

  private async scan(): Promise<void> {
    // No exclude argument: VS Code's own `files.exclude` applies to the search; `sysml.exclude` is applied in `excluded`.
    const found = await Promise.resolve(vscode.workspace.findFiles("**/*.sysmld", HIDDEN_FOLDERS_GLOB));
    const wanted = new Set(found.filter((u) => !this.excluded(u)).map((u) => u.toString()));
    for (const known of this.index.allUris()) if (!wanted.has(known)) this.drop(vscode.Uri.parse(known));
    await Promise.all(found.filter((u) => wanted.has(u.toString())).map((u) => this.load(u)));
  }

  dispose(): void {
    for (const s of this.subs) s.dispose();
  }
}

export interface DiagramCommandDeps {
  /** What the commands read: the server's model. */
  reader: { readonly ready: Promise<void>; readonly index: ModelReader };
  diagrams: DiagramEditorProvider;
  files: DiagramFiles;
}

const readIndex = (deps: DiagramCommandDeps): ModelReader => deps.reader.index;
const readReady = (deps: DiagramCommandDeps): Promise<void> => deps.reader.ready;

/** Elements for a command invoked from the tree (clicked node plus the multi-selection), or chosen from a picker when invoked from the palette. */
function elementsOf(deps: DiagramCommandDeps, clicked?: ModelNode, selected?: readonly ModelNode[]): Element[] {
  const nodes = selected?.length ? selected : clicked ? [clicked] : [];
  return nodes.flatMap((n) => {
    const el = resolveNode(readIndex(deps), n);
    return el ? [el] : [];
  });
}

async function pickElement(deps: DiagramCommandDeps, title: string): Promise<Element | undefined> {
  const all = readIndex(deps);
  // With several projects the project tells equal names apart.
  const items = listElements(all).map((e) => { const project = projectName(all, e); return { label: e.name!, description: e.qualifiedName!, detail: project === undefined ? e.kind : `${e.kind}, project ${project}`, element: e }; });
  return (await deps.diagrams.ui.pick(items, { title, placeHolder: "Type the name of a model element", matchOnDescription: true }))?.element;
}

/**
 * Where a diagram of `element` goes by default: beside its source file when that lies inside a workspace
 * folder, otherwise (library element, file outside every folder, non-file source) the root of `project`, or without one the first
 * workspace folder.
 */
export function diagramTargetFolder(element: Element, project?: string): { dir: vscode.Uri; folder: vscode.WorkspaceFolder } | undefined {
  const source = vscode.Uri.parse(element.uri);
  const own = !isLibraryUri(element.uri) && source.scheme === "file" ? vscode.workspace.getWorkspaceFolder(source) : undefined;
  if (own) return { dir: vscode.Uri.joinPath(source, ".."), folder: own };
  // With several projects it must lie in one that has the element, or it would show nothing (D243).
  const root = project !== undefined ? vscode.Uri.file(project) : undefined;
  const holder = root && vscode.workspace.getWorkspaceFolder(root);
  if (root && holder) return { dir: root, folder: holder };
  const first = vscode.workspace.workspaceFolders?.[0];
  return first && { dir: first.uri, folder: first };
}

/**
 * "New Diagram…": choose the root (an element, or a file's top-level element), choose a kind, and open the diagram unsaved (D37).
 * Nothing is written until the user saves; the intended path is next to the element's file.
 */
export async function newDiagram(deps: DiagramCommandDeps, arg?: ModelNode | vscode.Uri): Promise<vscode.Uri | undefined> {
  await readReady(deps);
  let element: Element | undefined;
  const fileUri = arg instanceof vscode.Uri ? uriKey(arg) : arg && arg.kind === "file" ? arg.uri : undefined;
  if (fileUri !== undefined) {
    const found = fileRoots(readIndex(deps), fileUri);
    if (!found.ok) {
      void showWarning(`New Diagram: ${found.reason}`);
      return undefined;
    }
    element = found.roots.length === 1
      ? found.roots[0]
      : (await deps.diagrams.ui.pick(found.roots.map((e) => ({ label: e.name!, description: e.kind, detail: e.qualifiedName!, element: e })), { title: "New Diagram: choose the root", placeHolder: "Which element is the diagram of?" }))?.element;
  } else element = arg && !(arg instanceof vscode.Uri) ? resolveNode(readIndex(deps), arg) : await pickElement(deps, "New Diagram from Element");
  if (!element) return undefined;
  if (element.qualifiedName === undefined) {
    void showWarning("A diagram needs a named element as its root.");
    return undefined;
  }
  const kinds = diagramKindsFor(element).map((k) => ({ label: KIND_LABELS[k].label, detail: KIND_LABELS[k].detail, diagramKind: k }));
  const kind = (await deps.diagrams.ui.pick(kinds, { title: `New Diagram: ${element.name}`, placeHolder: "Choose the kind of diagram" }))?.diagramKind;
  if (!kind) return undefined;

  return createAndOpen(deps, element, kind);
}

/**
 * Names, creates and opens an unsaved diagram of `element` beside its file (D37); nothing is written until the user saves.
 * `inside`: for Open Inside, which also draws what a usage inherits from its definition (D183) and remembers the origin in the tab.
 */
export async function createAndOpen(deps: DiagramCommandDeps, element: Element, kind: DiagramKind, inside?: { column: vscode.ViewColumn; origin: Origin | undefined }): Promise<vscode.Uri | undefined> {
  if (element.qualifiedName === undefined) {
    void showWarning("A diagram needs a named element as its root.");
    return undefined;
  }
  const target = diagramTargetFolder(element, projectOf(readIndex(deps), inside?.origin?.uri ?? element));
  if (!target) {
    void showWarning("Open a folder to create a diagram file.");
    return undefined;
  }
  const { dir, folder } = target;
  const taken = new Set((await vscode.workspace.fs.readDirectory(dir).then((d) => d, () => [])).map(([n]) => n));
  // A diagram that is open and unsaved holds its name too.
  for (const open of deps.diagrams.openUris()) {
    const u = vscode.Uri.parse(open);
    if (u.path.startsWith(dir.path + "/")) taken.add(u.path.slice(dir.path.length + 1));
  }
  const name = uniqueFileName(defaultDiagramFileName(element.name ?? "diagram"), (n) => taken.has(n));
  const uri = vscode.Uri.joinPath(dir, name);
  const created: DiagramDocument = createDiagram(readerFor(readIndex(deps), element), homeElement(readIndex(deps), element), kind, { sourceOf: makeSourceMapper(folder?.uri.toString()), ...(inside ? { inherited: true } : {}) });
  // `sysml.diagram.quickHandles` (default on) sets the quick-handle toggle of a new diagram (#680).
  const doc: DiagramDocument = vscode.workspace.getConfiguration("sysml").get<boolean>("diagram.quickHandles", true) === false ? { ...created, style: { ...created.style, quickHandles: false } } : created;
  if (inside) await deps.diagrams.openNewInside(uri, serializeDiagram(doc), inside.column, inside.origin);
  else await deps.diagrams.openNew(uri, serializeDiagram(doc));
  return uri;
}

/** "Show in Diagram": the diagram files that show the element; pick one, open it and select the node. */
export async function showInDiagram(deps: DiagramCommandDeps, node?: ModelNode): Promise<void> {
  await Promise.all([readReady(deps), deps.files.ready]);
  const element = node ? resolveNode(readIndex(deps), node) : await pickElement(deps, "Show Element in Diagram");
  if (!element) return;
  const sourceOf = (uri: string) => makeSourceMapper(vscode.workspace.getWorkspaceFolder(vscode.Uri.parse(uri))?.uri.toString());
  const hits = deps.files.index.showing(element, readIndex(deps), sourceOf, deps.diagrams.openDocuments());
  if (!hits.length) {
    // None shows it: offer a new diagram of it (not a modal; the notification goes away by itself).
    const text = `No diagram shows ${element.qualifiedName ?? element.name ?? "this element"}.`;
    reportMessage("information", text);
    // Not awaited: the command (an agent may have run it) must not wait until the notification is closed.
    void vscode.window.showInformationMessage(text, NEW_DIAGRAM).then(async (pick) => {
      if (pick === NEW_DIAGRAM) await newDiagram(deps, node ?? nodeForElement(readIndex(deps), element));
    }).then(undefined, (e: unknown) => showError(`The diagram could not be created: ${e instanceof Error ? e.message : String(e)}`));
    return;
  }
  const items = hits.map((h) => ({ label: vscode.workspace.asRelativePath(vscode.Uri.parse(h.uri)), hit: h }));
  const chosen = hits.length === 1 ? items[0] : await deps.diagrams.ui.pick(items, { title: "Show in Diagram", placeHolder: "Choose a diagram" });
  if (!chosen) return;
  await deps.diagrams.openAndSelect(vscode.Uri.parse(chosen.hit.uri), [chosen.hit.itemId]);
}

/**
 * "Shown In...": the diagrams and requirements tables that show the element; open one, or delete a diagram
 * (after confirming; only the .sysmld file is removed, never the model).
 */
/** The requirements editor of a package, with one of its requirements selected and in view. */
async function openTable(scope: string, select: string | undefined, project: string | undefined): Promise<void> {
  await vscode.commands.executeCommand("sysml.openRequirementsEditor", { kind: "package", qualifiedName: scope, ...(project !== undefined ? { project } : {}), ...(select !== undefined ? { select } : {}) });
}

/** Where `element` is shown, for the Properties view in the sidebar: the same answer as the diagram's Properties panel gives (D198). */
export function shownPlaces(deps: DiagramCommandDeps, element: Element): ShownIn[] {
  return shownInOthers(readIndex(deps), element, deps.files.index.entries(diagramSourceOf, deps.diagrams.openDocuments()));
}

/** Open one of those places, with the element selected. */
export async function openShownPlace(deps: DiagramCommandDeps, place: ShownIn, element: Element): Promise<void> {
  if (place.kind === "table") return openTable(place.scope, element.qualifiedName, projectOf(readIndex(deps), element));
  await deps.diagrams.openAndSelect(vscode.Uri.parse(place.key), [place.itemId]);
}

export async function shownInList(deps: DiagramCommandDeps, node?: ModelNode, known?: Element): Promise<void> {
  await Promise.all([readReady(deps), deps.files.ready]);
  const element = known ?? (node ? resolveNode(readIndex(deps), node) : await pickElement(deps, "Shown In"));
  if (!element) return;
  const sourceOf = (uri: string) => makeSourceMapper(vscode.workspace.getWorkspaceFolder(vscode.Uri.parse(uri))?.uri.toString());
  const hits = shownIn(readIndex(deps), element, deps.files.index.entries(sourceOf, deps.diagrams.openDocuments()));
  const name = element.qualifiedName ?? element.name ?? "this element";
  if (!hits.length) return void showInfo(`No diagram or table shows ${name}.`);
  const items = hits.map((h) => ({ label: shownName(h, fileName), description: h.kind, hit: h }));
  const chosen = await deps.diagrams.ui.pick(items, { title: `Shown In: ${name}`, placeHolder: "Choose a diagram or table" });
  if (!chosen) return;
  const h = chosen.hit;
  const action = h.kind === "table" ? "Open" : (await deps.diagrams.ui.pick([{ label: "Open" }, { label: "Delete" }], { title: chosen.label, placeHolder: "Open or delete this diagram" }))?.label;
  if (!action) return;
  if (h.kind === "table") return openTable(h.scope, element.qualifiedName, projectOf(readIndex(deps), element));
  const uri = vscode.Uri.parse(h.key);
  if (action === "Open") return void (await deps.diagrams.openAndSelect(uri, [h.itemId]));
  if (!vscode.workspace.isTrusted) return void showWarning("Deleting a diagram is not available in an untrusted workspace.");
  if (!vscode.workspace.getWorkspaceFolder(uri)) return void showWarning("Only a diagram inside a workspace folder can be deleted here.");
  if (!(await deps.diagrams.ui.confirm(`Delete diagram ${chosen.label}?`, "Only the diagram file is deleted; the model is not changed.", "Delete"))) return;
  const tabs = vscode.window.tabGroups.all.flatMap((g) => g.tabs).filter((t) => t.input instanceof vscode.TabInputCustom && t.input.uri.toString() === uri.toString());
  // Closing asks to save a diagram with unsaved changes; cancelling stops the deletion.
  if (tabs.length && !(await vscode.window.tabGroups.close(tabs))) return;
  try {
    await vscode.workspace.fs.delete(uri, { useTrash: true });
  } catch {
    try {
      await vscode.workspace.fs.delete(uri, { useTrash: false });
    } catch (e) {
      void showError(`Could not delete the diagram: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

// ---- Open Inside and Go Up (drill-down, D183 to D186) ----------------------------------------------

const diagramSourceOf = (uri: string) => makeSourceMapper(vscode.workspace.getWorkspaceFolder(vscode.Uri.parse(uri))?.uri.toString());
const fileName = (uri: string) => vscode.workspace.asRelativePath(vscode.Uri.parse(uri));

/**
 * "Open Inside": the diagram whose root is the element (the definition's for a usage), a chooser when there are several, else a new unsaved
 * diagram with what the element inherits. `arg` is a tree node; without one the node of `doc` (default: the active diagram) with `nodeId`
 * (default: its single selected node) is used, and the origin is remembered so that Go Up and the path can lead back (D185). Writes no file.
 */
export async function openInside(deps: DiagramCommandDeps, arg?: ModelNode, doc = deps.diagrams.activeDocument(), nodeId?: string, column = deps.diagrams.activeColumn()): Promise<void> {
  const say = (message: string) => deps.diagrams.ui.notify(message);
  await Promise.all([readReady(deps), deps.files.ready]);
  let element: Element | undefined;
  let from: { uri: string; nodeId: string } | undefined;
  if (arg) element = resolveNode(readIndex(deps), arg);
  else {
    const id = nodeId ?? (doc?.selection.length === 1 ? doc.selection[0] : undefined);
    if (!doc || id === undefined) return say("Select one node in a diagram first: Open Inside needs a single node.");
    if (!doc.state.doc?.nodes.some((n) => n.id === id)) return say("Select a node, not a line: Open Inside needs a single node.");
    element = deps.diagrams.targetOf(doc, id)?.element;
    if (!element) return say("This node cannot be resolved, so nothing can be opened inside it. It stays selected.");
    from = { uri: doc.uri.toString(), nodeId: id };
  }
  if (!element) return say("This element cannot be resolved, so nothing can be opened inside it.");
  const ctx = drillContext(deps.files.index, readIndex(deps), diagramSourceOf, deps.diagrams.openDocuments());
  const inside = insideOf(readIndex(deps), element, ctx.rootedAt);
  const name = element.name ?? element.qualifiedName ?? element.kind;
  if (inside.nothing) return say(`Nothing is inside ${name}`);
  // The open diagram is not a step inwards from itself (its root's own node, or a part typed by the definition it shows).
  const candidates = inside.candidates.filter((c) => c.uri !== from?.uri);
  if (inside.candidates.length && !candidates.length) return say(`This diagram already shows the inside of ${name}`);
  const origin = from ? originOf(ctx, from.uri, from.nodeId, deps.diagrams.originAt(from.uri, column)) : undefined;
  if (candidates.length === 0) return makeInside(deps, element, inside.newKind!, column, origin);
  if (candidates.length === 1) return deps.diagrams.openInsideTab(vscode.Uri.parse(candidates[0]!.uri), column, origin);
  const items = [...candidates.map((c) => ({ label: fileName(c.uri), description: KIND_LABELS[c.kind].label, uri: c.uri as string | undefined })), { label: "New diagram…", description: "", uri: undefined }];
  const chosen = await deps.diagrams.ui.pick(items, { title: `Open Inside: ${name}`, placeHolder: "Choose a diagram" });
  if (!chosen) return;
  if (chosen.uri !== undefined) return deps.diagrams.openInsideTab(vscode.Uri.parse(chosen.uri), column, origin);
  // Rooted at the element that was opened, also when the diagrams listed are its definition's (requirement "Root of a new diagram").
  const kinds = diagramKindsFor(element).map((k) => ({ label: KIND_LABELS[k].label, detail: KIND_LABELS[k].detail, diagramKind: k }));
  const kind = (await deps.diagrams.ui.pick(kinds, { title: `New Diagram: ${name}`, placeHolder: "Choose the kind of diagram" }))?.diagramKind;
  if (kind) await makeInside(deps, element, kind, column, origin);
}

/** New diagrams of Open Inside that are being opened, by root: a second click on the marker meanwhile must not make a second diagram. */
const making = new Map<string, Promise<unknown>>();

async function makeInside(deps: DiagramCommandDeps, root: Element, kind: DiagramKind, column: vscode.ViewColumn, origin: Origin | undefined): Promise<void> {
  const key = `${root.uri}\n${root.qualifiedName}`;
  const made = making.get(key) ?? createAndOpen(deps, root, kind, { column, origin }).finally(() => making.delete(key));
  making.set(key, made);
  await made;
}

/** "Go Up": the parent diagram, with the element the user came from selected and in view (D186). Writes no file. */
export async function goUp(deps: DiagramCommandDeps, doc = deps.diagrams.activeDocument(), column = deps.diagrams.activeColumn()): Promise<void> {
  if (!doc) return deps.diagrams.ui.notify("Open a diagram first: Go Up needs a diagram editor to be active.");
  await Promise.all([readReady(deps), deps.files.ready]);
  const ctx = drillContext(deps.files.index, readIndex(deps), diagramSourceOf, deps.diagrams.openDocuments());
  const uri = doc.uri.toString();
  const parent = parentOf(ctx, ctx.diagram(uri)?.root, deps.diagrams.originAt(uri, column));
  if (!parent) return deps.diagrams.ui.notify("There is no parent diagram.");
  let to: { uri: string; nodeId?: string } | undefined;
  if ("choose" in parent) {
    const picked = await deps.diagrams.ui.pick(parent.choose.map((c) => ({ label: fileName(c.uri), description: KIND_LABELS[c.kind].label, c })), { title: "Go Up", placeHolder: "Choose a diagram" });
    to = picked?.c;
  } else to = parent;
  if (to) await deps.diagrams.goUpTo(doc.uri, vscode.Uri.parse(to.uri), to.nodeId, column);
}

/** A level of the path above the canvas (D185): open its diagram (a chooser for several) and select the element of the next level. */
export async function openLevel(deps: DiagramCommandDeps, doc: { uri: vscode.Uri }, level: PathLevel, next: PathLevel | undefined, column = deps.diagrams.activeColumn()): Promise<void> {
  await Promise.all([readReady(deps), deps.files.ready]);
  let uri = level.uri;
  if (uri === undefined && level.choose) uri = (await deps.diagrams.ui.pick(level.choose.map((c) => ({ label: fileName(c.uri), description: KIND_LABELS[c.kind].label, uri: c.uri })), { title: level.label, placeHolder: "Choose a diagram" }))?.uri;
  if (uri === undefined) return;
  const ctx = drillContext(deps.files.index, readIndex(deps), diagramSourceOf, deps.diagrams.openDocuments());
  const d = ctx.diagram(uri);
  const nodeId = level.nodeId ?? (next?.qualifiedName !== undefined ? d?.doc.nodes.find((n) => d.elementOf(n.id)?.qualifiedName === next.qualifiedName)?.id : undefined);
  await deps.diagrams.goUpTo(doc.uri, vscode.Uri.parse(uri), nodeId, column);
}

/**
 * A row of Connected to or Flows whose other end is not on the diagram (D188): the diagram the user came from when it shows the element,
 * else a diagram that does (a chooser for several), with the element selected and in view. Nothing opens when no diagram shows it.
 * `qualifiedNames`: the other end, then for a nested one the part it lies in, which counts where the end itself is not shown.
 */
export async function showRelation(deps: DiagramCommandDeps, doc: { uri: vscode.Uri }, qualifiedNames: readonly string[], column: vscode.ViewColumn): Promise<void> {
  await Promise.all([readReady(deps), deps.files.ready]);
  const index = readerFor(readIndex(deps), doc.uri.toString());
  const qualifiedName = qualifiedNames[0]!;
  const elements = qualifiedNames.flatMap((qn) => index.findByQualifiedName(qn).slice(0, 1));
  if (!elements.length) return deps.diagrams.ui.notify(`${qualifiedName} is not in the model.`);
  const here = doc.uri.toString();
  const open = deps.diagrams.openDocuments();
  const found = elements.map((e) => deps.files.index.showing(e, readIndex(deps), diagramSourceOf, open).filter((h) => h.uri !== here));
  const hits = found.find((f) => f.length);
  if (!hits) {
    // A requirement that no other diagram shows is still in the requirements table of its package (D198).
    const table = shownInOthers(index, elements[0]!, []).find((h) => h.kind === "table");
    return table ? openTable(table.scope, elements[0]!.qualifiedName, projectOf(readIndex(deps), elements[0]!)) : deps.diagrams.ui.notify(`No diagram shows ${qualifiedName}.`);
  }
  const origin = deps.diagrams.originAt(here, column);
  let hit = found.flat().find((h) => h.uri === origin?.uri);
  if (!hit) {
    const items = hits.map((h) => ({ label: fileName(h.uri), hit: h }));
    hit = hits.length === 1 ? hits[0] : (await deps.diagrams.ui.pick(items, { title: `Show in Diagram: ${elements[0]!.name ?? qualifiedName}`, placeHolder: "Choose a diagram" }))?.hit;
  }
  if (hit) await deps.diagrams.goUpTo(doc.uri, vscode.Uri.parse(hit.uri), hit.itemId, column);
}

/** "Add to Diagram": the elements become nodes of the diagram in the active editor. */
export function addToActiveDiagram(deps: DiagramCommandDeps, clicked?: ModelNode, selected?: readonly ModelNode[]): void {
  const doc = deps.diagrams.activeDocument();
  if (!doc) {
    void showInfo("Open a diagram first: Add to Diagram needs a diagram editor to be active.");
    return;
  }
  const els = elementsOf(deps, clicked, selected);
  // An element of a project the diagram's project does not depend on is refused with the reason.
  const why = els.map((e) => missingFrom(readIndex(deps), doc.uri.toString(), e)).find((r) => r !== undefined);
  if (why !== undefined) return void showWarning(why);
  if (els.length) deps.diagrams.addElementsTo(doc, els);
}

export function registerDiagramCommands(deps: DiagramCommandDeps): vscode.Disposable[] {
  const active = () => deps.diagrams.activeDocument();
  deps.diagrams.drill = {
    openInside: (doc, id, column) => openInside(deps, undefined, doc, id, column),
    goUp: (doc, column) => goUp(deps, doc, column),
    showRelation: (doc, names, column) => showRelation(deps, doc, names, column),
    shownIn: (_doc, element) => shownInList(deps, undefined, element),
    openShown: async (doc, hit, column) => {
      if (hit.table !== undefined) {
        const el = hit.element !== undefined ? readerFor(readIndex(deps), doc.uri.toString()).findByQualifiedName(hit.element)[0] : undefined;
        return openTable(hit.table, hit.element, projectOf(readIndex(deps), el ?? doc.uri.toString()));
      }
      if (hit.diagram !== undefined) await deps.diagrams.goUpTo(doc.uri, vscode.Uri.parse(hit.diagram), hit.itemId, column);
    },
    level: (doc, level, next, column) => openLevel(deps, doc, level, next, column),
  };
  deps.diagrams.drillFiles = deps.files;
  return [
    deps.files.onDidChange(() => deps.diagrams.refreshInside()),
    registerCommand("sysml.diagram.openInside", (node?: ModelNode) => openInside(deps, node)),
    registerCommand("sysml.diagram.goUp", () => goUp(deps)),
    registerCommand("sysml.newDiagram", (node?: ModelNode | vscode.Uri) => newDiagram(deps, node)),
    registerCommand("sysml.showInDiagram", (node?: ModelNode) => showInDiagram(deps, node)),
    registerCommand("sysml.shownIn", (node?: ModelNode) => shownInList(deps, node)),
    registerCommand("sysml.addToActiveDiagram", (node?: ModelNode, selected?: ModelNode[]) => addToActiveDiagram(deps, node, selected)),
    registerCommand("sysml.diagram.autoLayout", () => {
      if (!deps.diagrams.runCommand(active(), "autoLayout")) void showInfo("Open a diagram first: Auto-layout needs a diagram editor to be active.");
    }),
    ...ALIGN_COMMANDS.map(([name, command]) =>
      registerCommand(`sysml.diagram.${name}`, () => {
        if (!deps.diagrams.runCommand(active(), command)) void showInfo("Open a diagram first.");
      })),
    registerCommand("sysml.diagram.toggleSnap", () => {
      if (!deps.diagrams.runCommand(active(), "toggleSnap")) void showInfo("Open a diagram first.");
    }),
    registerCommand("sysml.diagram.toggleHelperLines", () => {
      if (!deps.diagrams.runCommand(active(), "toggleHelperLines")) void showInfo("Open a diagram first.");
    }),
    registerCommand("sysml.diagram.toggleFocus", () => {
      if (!deps.diagrams.runCommand(active(), "toggleFocus")) void showInfo("Open a diagram first.");
    }),
    registerCommand("sysml.diagram.toggleZoomDetail", () => {
      if (!deps.diagrams.runCommand(active(), "toggleZoomDetail")) void showInfo("Open a diagram first.");
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("sysml.diagram.zoomDetail") || e.affectsConfiguration("sysml.diagram.focusSelected")) deps.diagrams.sendViewSettings();
    }),
    registerCommand("sysml.diagram.togglePalette", () => {
      if (!deps.diagrams.runCommand(active(), "togglePalette")) void showInfo("Open a diagram first.");
    }),
    registerCommand("sysml.diagram.toggleProperties", () => {
      if (!deps.diagrams.runCommand(active(), "toggleProperties")) void showInfo("Open a diagram first.");
    }),
    registerCommand("sysml.diagram.showShortcuts", () => {
      if (!deps.diagrams.runCommand(active(), "showShortcuts")) void showInfo("Open a diagram first.");
    }),
    registerCommand("sysml.diagram.back", () => deps.diagrams.navigate(-1)),
    registerCommand("sysml.diagram.forward", () => deps.diagrams.navigate(1)),
    registerCommand("sysml.diagram.saveImage", () => {
      const doc = active();
      if (!doc) { void showInfo("Open a diagram first."); return; }
      return deps.diagrams.saveImage(doc);
    }),
    registerCommand("sysml.diagram.copyImage", () => {
      const doc = active();
      if (!doc) { void showInfo("Open a diagram first."); return; }
      return deps.diagrams.copyImage(doc);
    }),
    registerCommand("sysml.diagram.toggleLegend", () => {
      const doc = active();
      if (!doc) { void showInfo("Open a diagram first."); return; }
      deps.diagrams.toggleLegend(doc);
    }),
    registerCommand("sysml.diagram.toggleSwimlanes", () => {
      const doc = active();
      if (!doc) { void showInfo("Open a diagram first."); return; }
      deps.diagrams.toggleSwimlanes(doc);
    }),
    ...ASPECT_COMMANDS.map(([name, command]) =>
      registerCommand(`sysml.diagram.${name}`, () => {
        const doc = active();
        if (!doc) { void showInfo("Open a diagram first."); return; }
        return deps.diagrams.aspectCommand(doc, command);
      })),
    ...NODE_COMMANDS.map(([name, command]) =>
      registerCommand(`sysml.diagram.${name}`, (row?: unknown, rows?: unknown) => {
        // From the row menu of the Diagram Outline: the row (or the selected rows it is one of), in the diagram the outline shows.
        const target = outlineTarget(row, rows);
        const doc = target ? deps.diagrams.documentOf(target.key) : active();
        if (!doc) { void showInfo("Open a diagram first."); return; }
        return deps.diagrams.userNodeCommand(doc, command, target?.ids);
      })),
  ];
}

const NODE_COMMANDS: readonly (readonly [string, NodeCommand])[] = [
  ["showHideParts", "showHideMembers"],
  ["displayRelated", "displayRelated"],
  ["styleNodes", "nodeStyle"],
  ["setFrame", "frame"],
  ["setLegend", "legend"],
  ["setBanner", "banner"],
  ["hideNodes", "hide"],
  ["fadeNodes", "fade"],
  ["unfadeNodes", "unfade"],
  ["pinNodes", "pin"],
  ["unpinNodes", "unpin"],
  ["showHiddenNodes", "showHidden"],
  ["hideContent", "hideContent"],
  ["showValuedContent", "showValuedContent"],
  ["resetContent", "resetContent"],
  ["filterNodes", "filter"],
  ["exposePackage", "expose"],
  ["displayPaths", "displayPaths"],
  ["toggleIcons", "toggleIcons"],
  ["toggleInherited", "toggleInherited"],
  ["selectSameKind", "selectSameKind"],
  ["selectSameOwner", "selectSameOwner"],
  ["copyNodes", "copy"],
  ["pasteNodes", "paste"],
  ["groupForLayout", "groupLayout"],
  ["addToGroup", "addToGroup"],
  ["removeFromGroup", "removeFromGroup"],
  ["ungroup", "ungroup"],
  ["renameGroup", "renameGroup"],
  ["setGroupLayout", "setGroupLayout"],
  ["setLayoutStrategy", "setLayoutStrategy"],
];

const ALIGN_COMMANDS: readonly (readonly [string, AlignCommand])[] = [
  ["alignLeft", "alignLeft"], ["alignRight", "alignRight"], ["alignTop", "alignTop"], ["alignBottom", "alignBottom"],
  ["alignCenter", "alignCenter"], ["alignMiddle", "alignMiddle"],
  ["distributeHorizontally", "distributeHorizontal"], ["distributeVertically", "distributeVertical"],
  ["arrangeRow", "arrangeRow"], ["arrangeColumn", "arrangeColumn"], ["arrangeGrid", "arrangeGrid"],
  ["sameWidth", "sameWidth"], ["sameHeight", "sameHeight"], ["sameSize", "sameSize"],
];

const ASPECT_COMMANDS: readonly (readonly [string, "save" | "apply" | "clear" | "delete"])[] = [
  ["saveAspect", "save"], ["applyAspect", "apply"], ["clearAspect", "clear"], ["deleteAspect", "delete"],
];
