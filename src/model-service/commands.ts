/** Tree commands for editing the model, and the diagram's "Delete from Model…" command. */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import type { DiagramEditorProvider } from "../diagram/diagram-editor.js";
import { isFileNode, resolveNode, type ModelNode } from "../tree/tree-model.js";
import { deleteFileConfirmation, referencesToFile } from "./delete-file.js";
import type { WorkspaceModel } from "../workspace/workspace-model.js";
import type { ModelReader } from "../shared/model/reader.js";
import { uriKey } from "../util/uri-key.js";
import type { ModelActions } from "./interactive.js";
import { showError, showInfo, showWarning } from "../ui-messages.js";

export function registerModelCommands(deps: { model: WorkspaceModel; reader?: { ready: Promise<void>; index: ModelReader }; actions: ModelActions; diagrams: DiagramEditorProvider; selection: () => readonly ModelNode[]; blockedReason?: (uri: string) => string | undefined }): vscode.Disposable[] {
  /** The model the Model view shows: the server's with sysml.core rust (the TypeScript index is not built for it), else the TypeScript index. */
  const view = (): { ready: Promise<void>; index: ModelReader } => deps.reader ?? { ready: deps.model.ready, index: deps.model.index };
  const elementOf = async (node?: ModelNode) => {
    const n = node ?? deps.selection()[0];
    if (!n) return undefined;
    // The node is the Model view's: resolve it in the model the view shows (the server's with sysml.core rust); the edit
    // service looks the element up again in its own index.
    const v = view();
    await v.ready;
    return resolveNode(v.index, n);
  };
  const noElement = () => void showInfo("Select an element in the SysML tree first.");
  return [
    registerCommand("sysml.tree.addChild", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.addChild(el);
    }),
    registerCommand("sysml.tree.rename", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.rename({ element: el });
    }),
    registerCommand("sysml.findReplace", async () => {
      await view().ready;
      if (!vscode.workspace.isTrusted) return void showWarning("Find and Replace in Model is not available in an untrusted workspace.");
      await deps.actions.findReplace();
    }),
    registerCommand("sysml.tree.convert", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.convert({ element: el });
    }),
    registerCommand("sysml.tree.redefine", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.redefine(el);
    }),
    registerCommand("sysml.tree.replaceReference", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.replaceReference({ element: el });
    }),
    registerCommand("sysml.tree.setType", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.setType({ element: el });
    }),
    registerCommand("sysml.tree.reverse", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.reverse({ element: el });
    }),
    registerCommand("sysml.tree.createRelationship", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.createRelationship({ element: el });
    }),
    registerCommand("sysml.tree.editExpression", async (node?: ModelNode, text?: string) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.editExpression({ element: el }, typeof text === "string" ? { text } : {});
    }),
    registerCommand("sysml.tree.duplicate", async (node?: ModelNode, selected?: readonly ModelNode[]) => {
      const v = view();
      await v.ready;
      const nodes = selected && selected.length > 1 && node && selected.some((n) => n.id === node.id) ? selected : node ? [node] : deps.selection();
      const els = nodes.map((n) => resolveNode(v.index, n)).filter((e): e is NonNullable<typeof e> => e !== undefined);
      if (!els.length) return noElement();
      await deps.actions.duplicate(els, { ask: true });
    }),
    registerCommand("sysml.tree.exportPackage", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.exportPackage(el);
    }),
    registerCommand("sysml.tree.importPackage", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.importPackage(el);
    }),
    registerCommand("sysml.tree.newFromTemplate", async (node?: ModelNode) => {
      await view().ready;
      const n = node ?? deps.selection()[0];
      const folders = vscode.workspace.workspaceFolders;
      const dir = n && (n.kind === "folder" || n.kind === "file") ? (n.kind === "file" ? vscode.Uri.joinPath(vscode.Uri.parse(n.uri), "..") : vscode.Uri.parse(n.uri)) : folders?.[0]?.uri;
      if (!dir) return void showInfo("Open a folder first.");
      const why = deps.blockedReason?.(uriKey(dir));
      if (why) return void showWarning(`New from Template: ${why}`);
      const chosen = await deps.actions.chooseTemplate();
      if (!chosen) return;
      const uri = vscode.Uri.joinPath(dir, chosen.name);
      try {
        await vscode.workspace.fs.stat(uri);
        return void showWarning(`${chosen.name} already exists.`);
      } catch {
        // free name
      }
      await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(chosen.text));
      await vscode.commands.executeCommand("vscode.open", uri);
    }),
    registerCommand("sysml.tree.delete", async (node?: ModelNode) => {
      const el = await elementOf(node);
      if (!el) return noElement();
      await deps.actions.delete({ element: el }, { alwaysConfirm: true });
    }),
    registerCommand("sysml.tree.deleteFile", async (node?: ModelNode) => {
      const n = node ?? deps.selection()[0];
      if (!n || !isFileNode(n)) return;
      const why = deps.blockedReason?.(n.uri);
      if (why) return void showWarning(`Delete File: ${why}`);
      await deleteFile(deps, n.uri);
    }),
    registerCommand("sysml.diagram.duplicate", async () => {
      const doc = deps.diagrams.activeDocument();
      if (!doc) return void showInfo("Open a diagram first: Duplicate needs a diagram editor to be active.");
      await deps.diagrams.duplicateSelection(doc);
    }),
    registerCommand("sysml.diagram.deleteImpact", async () => {
      const doc = deps.diagrams.activeDocument();
      if (!doc) return void showInfo("Open a diagram first: Deletion Impact needs a diagram editor to be active.");
      await deps.diagrams.deleteSelectionFromModel(doc, true);
    }),
    registerCommand("sysml.diagram.deleteFromModel", async () => {
      const doc = deps.diagrams.activeDocument();
      if (!doc) return void showInfo("Open a diagram first: Delete from Model needs a diagram editor to be active.");
      await deps.diagrams.deleteSelectionFromModel(doc);
    }),
  ];
}

async function deleteFile(deps: { model: WorkspaceModel; reader?: { ready: Promise<void>; index: ModelReader }; diagrams: DiagramEditorProvider }, key: string): Promise<void> {
  if (!vscode.workspace.isTrusted) return void showWarning("Delete File is not available in an untrusted workspace.");
  const uri = vscode.Uri.parse(key);
  const reader = deps.reader ?? deps.model;
  await reader.ready;
  const same = (u: vscode.Uri) => u.toString() === uri.toString() || uriKey(u) === key;
  const dirty = vscode.workspace.textDocuments.some((d) => same(d.uri) && d.isDirty);
  const { message, detail } = deleteFileConfirmation(key, referencesToFile(reader.index, key), dirty);
  if (!(await deps.diagrams.ui.confirm(message, detail, "Delete"))) return;
  // Close the file's editors without saving: revert first so VS Code does not ask.
  for (const doc of vscode.workspace.textDocuments.filter((d) => same(d.uri) && d.isDirty)) {
    await vscode.window.showTextDocument(doc);
    await vscode.commands.executeCommand("workbench.action.files.revert");
  }
  const tabs = vscode.window.tabGroups.all.flatMap((g) => g.tabs).filter((t) => t.input instanceof vscode.TabInputText && same(t.input.uri));
  if (tabs.length) await vscode.window.tabGroups.close(tabs);
  try {
    await vscode.workspace.fs.delete(uri, { useTrash: true });
  } catch {
    try {
      await vscode.workspace.fs.delete(uri, { useTrash: false });
      void showInfo(`The trash is unavailable, so ${key.split("/").pop()} was deleted permanently.`);
    } catch (e) {
      void showError(`Could not delete the file: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
