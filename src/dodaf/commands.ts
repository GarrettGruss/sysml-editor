/** The VS Code side of the DoDAF commands. */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { showInfo, showWarning } from "../ui-messages.js";
import type { AgentIntegration } from "../agent-integration.js";
import type { ModelReader } from "../shared/model/reader.js";
import { runGenerateCommand } from "./command-flow.js";
import { addLibrary, DODAF_FILE_NAME, NASA_SE_FILE_NAME, type LibraryFs } from "./library.js";

const decoder = new TextDecoder();
const encoder = new TextEncoder();
const uri = (p: string) => vscode.Uri.file(p);

const vscodeFs: LibraryFs = {
  exists: (p) => Promise.resolve(vscode.workspace.fs.stat(uri(p))).then(() => true, () => false),
  readText: async (p) => decoder.decode(await vscode.workspace.fs.readFile(uri(p))),
  writeText: (p, t) => Promise.resolve(vscode.workspace.fs.writeFile(uri(p), encoder.encode(t))),
  mkdirs: (p) => Promise.resolve(vscode.workspace.fs.createDirectory(uri(p))),
};

export function registerDodafCommands(extensionUri: vscode.Uri, agent: AgentIntegration, index: () => ModelReader, ready: () => Promise<void> = () => Promise.resolve()): vscode.Disposable {
  const generate = registerCommand("sysml.dodaf.generate", async () => {
    await ready();
    return runGenerateCommand(index(), {
      pickRoot: async (items) => (await vscode.window.showQuickPick(items, { title: "DoDAF architecture root", placeHolder: "Package to describe" }))?.label,
      inputFolder: async (initial) => vscode.window.showInputBox({ title: "Output folder (relative to the workspace)", value: initial }),
      run: (input) => agent.call("sysml_dodaf_generate", input),
      info: (m) => void showInfo(m),
      warn: (m) => void showWarning(m),
      offerAddLibrary: async (m) => {
        if ((await vscode.window.showErrorMessage(m, "Add DoDAF Library")) !== "Add DoDAF Library") return false;
        await vscode.commands.executeCommand("sysml.dodaf.addLibrary");
        return true;
      },
    });
  });
  const add = registerCommand("sysml.dodaf.addLibrary", async () => {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) {
      void showWarning("Open a folder first: the DoDAF library is copied into the workspace.");
      return undefined;
    }
    const source = vscode.Uri.joinPath(extensionUri, "dist", "resources", "dodaf", DODAF_FILE_NAME).fsPath;
    const result = await addLibrary(vscodeFs, source, folder.uri.fsPath);
    void showInfo(
      result.status === "copied"
        ? `Added ${DODAF_FILE_NAME} to the workspace root.`
        : `${DODAF_FILE_NAME} already exists in the workspace root; it was not changed.`,
    );
    return { library: result.status, path: result.path };
  });
  const addNasa = registerCommand("sysml.nasaSe.addLibrary", async () => {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) {
      void showWarning("Open a folder first: the NASA SE library is copied into the workspace.");
      return undefined;
    }
    const source = vscode.Uri.joinPath(extensionUri, "dist", "resources", "nasa-se", NASA_SE_FILE_NAME).fsPath;
    const result = await addLibrary(vscodeFs, source, folder.uri.fsPath, NASA_SE_FILE_NAME);
    void showInfo(
      result.status === "copied"
        ? `Added ${NASA_SE_FILE_NAME} to the workspace root. Type a requirement with NasaSE::NasaRequirement to get the Table D-1 columns in the verification matrix.`
        : `${NASA_SE_FILE_NAME} already exists in the workspace root; it was not changed.`,
    );
    return { library: result.status, path: result.path };
  });
  return vscode.Disposable.from(add, addNasa, generate);
}
