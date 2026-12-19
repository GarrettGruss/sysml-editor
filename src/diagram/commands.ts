/** The VS Code side of the diagram commands: tree actions, "New Diagram…", pickers and the diagram file watcher. */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { ModelNode } from "../tree/tree-model.js";
import { resolveNode } from "../tree/tree-model.js";
import type { WorkspaceModel } from "../workspace/workspace-model.js";
import { createDiagram, diagramKindsFor } from "./create.js";
import type { DiagramEditorProvider } from "./diagram-editor.js";
import { VIEW_TYPE } from "./diagram-editor.js";
import { DiagramFileIndex } from "./diagram-index.js";
import type { AlignCommand, NodeCommand } from "./protocol.js";
import { readSettled } from "./read-settled.js";
import { serializeDiagram, type DiagramDocument, type DiagramKind } from "../shared/diagram-format.js";
import { KIND_LABELS, defaultDiagramFileName, fileRoots, listElements, uniqueFileName } from "./new-diagram.js";
import { uriKey } from "../uri-key.js";
import { makeSourceMapper } from "./resolve.js";
import { HIDDEN_FOLDERS_GLOB, makeIndexFilter } from "../util/exclude.js";
import { showError, showInfo, showWarning } from "../ui-messages.js";
import { shownIn } from "./shown-in.js";

const decoder = new TextDecoder();
const exists = async (uri: vscode.Uri) => vscode.workspace.fs.stat(uri).then(() => true, () => false);

/** Keeps the index of diagram files current: a scan at start, then a watcher. Honours `sysml.exclude` and `files.exclude`. */
export class DiagramFiles implements vscode.Disposable {
  readonly index = new DiagramFileIndex();
  ready: Promise<void>;
  private readonly subs: vscode.Disposable[] = [];
  /** Per-URI sequence number of the latest read or delete: an older read that finishes later is discarded. */
  private readonly latest = new Map<string, number>();
  private counter = 0;
  private filterKey = "";
  private filter: (rel: string) => boolean = () => false;

  constructor() {
    const pattern = "**/*.sysmld";
    const watcher = vscode.workspace.createFileSystemWatcher(pattern);
    this.subs.push(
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

  private drop(uri: vscode.Uri): void {
    this.latest.set(uri.toString(), ++this.counter);
    this.index.delete(uri.toString());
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
  model: WorkspaceModel;
  /** What the commands read; with `sysml.core` rust the server's model, so no TypeScript index is built. */
  reader?: { readonly ready: Promise<void>; readonly index: ModelReader };
  diagrams: DiagramEditorProvider;
  files: DiagramFiles;
}

const readIndex = (deps: DiagramCommandDeps): ModelReader => deps.reader?.index ?? deps.model.index;
const readReady = (deps: DiagramCommandDeps): Promise<void> => deps.reader?.ready ?? deps.model.ready;

/** Elements for a command invoked from the tree (clicked node plus the multi-selection), or chosen from a picker when invoked from the palette. */
function elementsOf(deps: DiagramCommandDeps, clicked?: ModelNode, selected?: readonly ModelNode[]): Element[] {
  const nodes = selected?.length ? selected : clicked ? [clicked] : [];
  return nodes.flatMap((n) => {
    const el = resolveNode(readIndex(deps), n);
    return el ? [el] : [];
  });
}

async function pickElement(deps: DiagramCommandDeps, title: string): Promise<Element | undefined> {
  const items = listElements(readIndex(deps)).map((e) => ({ label: e.name!, description: e.qualifiedName!, detail: e.kind, element: e }));
  return (await deps.diagrams.ui.pick(items, { title, placeHolder: "Type the name of a model element", matchOnDescription: true }))?.element;
}

/**
 * Where a diagram of `element` goes by default: beside its source file when that lies inside a workspace
 * folder, otherwise (library element, file outside every folder, non-file source) the first workspace folder.
 */
export function diagramTargetFolder(element: Element): { dir: vscode.Uri; folder: vscode.WorkspaceFolder } | undefined {
  const source = vscode.Uri.parse(element.uri);
  const own = !isLibraryUri(element.uri) && source.scheme === "file" ? vscode.workspace.getWorkspaceFolder(source) : undefined;
  if (own) return { dir: vscode.Uri.joinPath(source, ".."), folder: own };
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

  const target = diagramTargetFolder(element);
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
  const created: DiagramDocument = createDiagram(readIndex(deps), element.qualifiedName, kind, { sourceOf: makeSourceMapper(folder?.uri.toString()) });
  // `sysml.diagram.quickHandles` (default on) sets the quick-handle toggle of a new diagram (#680).
  const doc: DiagramDocument = vscode.workspace.getConfiguration("sysml").get<boolean>("diagram.quickHandles", true) === false ? { ...created, style: { ...created.style, quickHandles: false } } : created;
  await deps.diagrams.openNew(uri, serializeDiagram(doc));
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
    void showInfo(`No diagram shows ${element.qualifiedName ?? element.name ?? "this element"}.`);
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
export async function shownInList(deps: DiagramCommandDeps, node?: ModelNode): Promise<void> {
  await Promise.all([readReady(deps), deps.files.ready]);
  const element = node ? resolveNode(readIndex(deps), node) : await pickElement(deps, "Shown In");
  if (!element) return;
  const sourceOf = (uri: string) => makeSourceMapper(vscode.workspace.getWorkspaceFolder(vscode.Uri.parse(uri))?.uri.toString());
  const hits = shownIn(readIndex(deps), element, deps.files.index.entries(sourceOf, deps.diagrams.openDocuments()));
  const name = element.qualifiedName ?? element.name ?? "this element";
  if (!hits.length) return void showInfo(`No diagram or table shows ${name}.`);
  const items = hits.map((h) => ({ label: h.kind === "diagram" ? vscode.workspace.asRelativePath(vscode.Uri.parse(h.key)) : `Requirements table of ${h.scope}`, description: h.kind, hit: h }));
  const chosen = await deps.diagrams.ui.pick(items, { title: `Shown In: ${name}`, placeHolder: "Choose a diagram or table" });
  if (!chosen) return;
  const h = chosen.hit;
  const action = h.kind === "table" ? "Open" : (await deps.diagrams.ui.pick([{ label: "Open" }, { label: "Delete" }], { title: chosen.label, placeHolder: "Open or delete this diagram" }))?.label;
  if (!action) return;
  if (h.kind === "table") return void (await vscode.commands.executeCommand("sysml.openRequirementsEditor", { kind: "package", qualifiedName: h.scope }));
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

/** "Add to Diagram": the elements become nodes of the diagram in the active editor. */
export function addToActiveDiagram(deps: DiagramCommandDeps, clicked?: ModelNode, selected?: readonly ModelNode[]): void {
  const doc = deps.diagrams.activeDocument();
  if (!doc) {
    void showInfo("Open a diagram first: Add to Diagram needs a diagram editor to be active.");
    return;
  }
  const els = elementsOf(deps, clicked, selected);
  if (els.length) deps.diagrams.addElementsTo(doc, els);
}

export function registerDiagramCommands(deps: DiagramCommandDeps): vscode.Disposable[] {
  const active = () => deps.diagrams.activeDocument();
  return [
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
    ...ASPECT_COMMANDS.map(([name, command]) =>
      registerCommand(`sysml.diagram.${name}`, () => {
        const doc = active();
        if (!doc) { void showInfo("Open a diagram first."); return; }
        return deps.diagrams.aspectCommand(doc, command);
      })),
    ...NODE_COMMANDS.map(([name, command]) =>
      registerCommand(`sysml.diagram.${name}`, () => {
        const doc = active();
        if (!doc) { void showInfo("Open a diagram first."); return; }
        return deps.diagrams.nodeCommand(doc, command);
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
