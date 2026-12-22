/** Commands of the requirements editor and the document annotations library. */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { createFileExclusive } from "../diagram/write-file.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { projectOf, type ModelReader } from "../shared/model/reader.js";
import { resolveNode, type ModelNode } from "../tree/tree-model.js";
import { hasConfigurations } from "./configurations.js";
import type { RequirementsEditor } from "./editor.js";
import type { RequirementsScope } from "./protocol.js";
import { showError, showInfo, showWarning } from "../ui-messages.js";

export function registerRequirementsCommands(deps: { /** The server's model. */ reader: { ready: Promise<void>; index: ModelReader }; editor: RequirementsEditor; extensionUri: vscode.Uri; selection: () => readonly ModelNode[] }): vscode.Disposable[] {
  const ready = (): Promise<void> => deps.reader.ready;
  const readIndex = (): ModelReader => deps.reader.index;
  const pickPackage = async (): Promise<RequirementsScope | undefined> => {
    await ready();
    const pkgs: { label: string; description: string; qn: string; project?: string }[] = [];
    for (const u of readIndex().uris().filter((x) => !isLibraryUri(x) && !readIndex().isReadOnly(x)).sort()) {
      const walk = (e: import("../shared/model/types.js").Element) => {
        if (e.kind === "package" && e.qualifiedName !== undefined) pkgs.push({ label: e.qualifiedName, description: vscode.workspace.asRelativePath(vscode.Uri.parse(u)), qn: e.qualifiedName, ...(projectOf(readIndex(), u) !== undefined ? { project: projectOf(readIndex(), u)! } : {}) });
        e.members.forEach(walk);
      };
      readIndex().getDocument(u)?.model.roots.forEach(walk);
    }
    if (!pkgs.length) {
      void showInfo("No SysML packages were found in the workspace.");
      return undefined;
    }
    const pick = await deps.editor.questions.pick(pkgs, { title: "Open Requirements Editor", placeHolder: "Choose a package" });
    return pick ? { kind: "package", qualifiedName: pick.qn, ...(pick.project !== undefined ? { project: pick.project } : {}) } : undefined;
  };
  const scopeFrom = async (arg: unknown): Promise<RequirementsScope | undefined> => {
    await ready();
    if (arg instanceof vscode.Uri) return { kind: "file", uri: arg.toString() };
    const given = arg as { kind?: unknown; qualifiedName?: unknown } | undefined;
    // A name that several projects have does not say which one: the user is asked.
    const owners = given && typeof given.qualifiedName === "string" && typeof (given as { project?: unknown }).project !== "string" ? new Set(readIndex().findByQualifiedName(given.qualifiedName).map((e) => projectOf(readIndex(), e))) : new Set();
    if (owners.size > 1) return pickPackage();
    if (given && given.kind === "package" && typeof given.qualifiedName === "string") return { kind: "package", qualifiedName: given.qualifiedName, ...(typeof (given as { project?: unknown }).project === "string" ? { project: (given as { project: string }).project } : {}) };
    const node = (arg as ModelNode | undefined) ?? deps.selection()[0];
    if (node && typeof (node as ModelNode).id === "string") {
      const el = resolveNode(readIndex(), node as ModelNode);
      const scope = deps.editor.scopeOf(el);
      if (scope) return scope;
      if (el) {
        void showInfo("Choose a package (or a .sysml file) to open the requirements editor on.");
        return undefined;
      }
    }
    return pickPackage();
  };
  return [
    registerCommand("sysml.openRequirementsEditor", async (arg?: unknown) => {
      const scope = await scopeFrom(arg);
      const select = (arg as { select?: unknown } | undefined)?.select;
      if (scope) await deps.editor.open(scope, undefined, typeof select === "string" ? select : undefined);
    }),
    registerCommand("sysml.openConfigurationsTable", async (arg?: unknown) => {
      await ready();
      const node = (arg as ModelNode | undefined) ?? deps.selection()[0];
      const el = node && typeof (node as ModelNode).id === "string" ? resolveNode(readIndex(), node as ModelNode) : undefined;
      if (!el || !hasConfigurations(el)) {
        void showInfo("Select a part, item or other usage or definition in the Model view to open its configurations table.");
        return undefined;
      }
      const project = projectOf(readIndex(), el);
      await deps.editor.open({ kind: "configurations", qualifiedName: el.qualifiedName!, ...(project !== undefined ? { project } : {}) }, "configurations");
      return el.qualifiedName;
    }),
    registerCommand("sysml.copyDocumentAnnotations", async () => {
      const folders = vscode.workspace.workspaceFolders ?? [];
      if (folders.length === 0) {
        void showInfo("Open a folder first: the library is copied into the workspace.");
        return undefined;
      }
      let folder = folders[0]!;
      if (folders.length > 1) {
        const pick = await deps.editor.questions.pick(folders.map((f) => ({ label: f.name, description: f.uri.fsPath, folder: f })), { title: "Copy DocumentAnnotations.sysml into which folder?" });
        if (!pick) return undefined;
        folder = pick.folder;
      }
      const target = vscode.Uri.joinPath(folder.uri, "DocumentAnnotations.sysml");
      const bytes = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(deps.extensionUri, "dist", "sysml.library", "DocumentAnnotations.sysml"));
      try {
        // Exclusive: an existing file (even one created a moment ago) is never replaced.
        if (target.scheme === "file") await createFileExclusive(target.fsPath, bytes);
        else if (await vscode.workspace.fs.stat(target).then(() => true, () => false)) throw Object.assign(new Error("exists"), { code: "EEXIST" });
        else await vscode.workspace.fs.writeFile(target, bytes);
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "EEXIST") {
          void showWarning("DocumentAnnotations.sysml already exists in that folder; it was not overwritten.");
          return target.toString();
        }
        void showError(`Could not copy DocumentAnnotations.sysml: ${e instanceof Error ? e.message : String(e)}`);
        return undefined;
      }
      void showInfo("Copied DocumentAnnotations.sysml into the workspace. It replaces the bundled copy for name resolution, and other SysML tools can resolve @DocumentRoot and @Appendix.");
      return target.toString();
    }),
  ];
}
