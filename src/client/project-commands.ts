/** "SysML: Initialise Project": runs `sysml init` of the bundled binary, the same logic as the CLI (D159, D161). */
import { execFile } from "node:child_process";
import * as path from "node:path";
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { showError, showInfo, showWarning } from "../ui-messages.js";
import type { RustClient } from "./index.js";
import { defaultProjectName, initArgs, initExtensionLines, initFailure } from "./project-options.js";

export function registerProjectCommands(rust: RustClient | undefined): vscode.Disposable {
  return registerCommand("sysml.initProject", async (arg?: unknown) => {
    if (!vscode.workspace.isTrusted) {
      void showWarning("Initialise Project is not available in an untrusted workspace.");
      return undefined;
    }
    if (!rust) {
      void showError("Initialise SysML Project needs the sysml language server, which is not running.");
      return undefined;
    }
    const folders = vscode.workspace.workspaceFolders ?? [];
    let dir = arg instanceof vscode.Uri ? arg.fsPath : undefined;
    if (!dir) {
      if (folders.length === 0) {
        void showError("Open a folder first.");
        return undefined;
      }
      dir = folders.length === 1 ? folders[0]!.uri.fsPath : (await vscode.window.showQuickPick(folders.map((f) => ({ label: f.name, description: f.uri.fsPath })), { title: "Folder to initialise" }))?.description;
      if (!dir) return undefined;
    }
    const name = await vscode.window.showInputBox({ title: "Project name", value: defaultProjectName(path.basename(dir)), prompt: "The [project].name written to sysml.toml" });
    if (name === undefined) return undefined;
    const infer = await vscode.window.showQuickPick(["Include every .sysml file", "Infer [scope].include globs from the existing files"], { title: "Scope" });
    if (infer === undefined) return undefined;
    const target = dir;
    let added: string[] = [];
    const err = await new Promise<string | undefined>((resolve) => {
      execFile(rust.command, initArgs(target, name.trim(), infer.startsWith("Infer")), (e, out, stderr) => {
        added = initExtensionLines(String(out));
        resolve(e ? initFailure(String(out), String(stderr), e.message) : undefined);
      });
    });
    if (err) {
      void showError(`sysml init failed: ${err}`);
      return undefined;
    }
    const manifest = vscode.Uri.file(path.join(target, "sysml.toml"));
    await vscode.window.showTextDocument(manifest);
    void showInfo(`Initialised the SysML project in ${target}.${added.length ? ` Extensions: ${added.join("; ")}.` : ""}`);
    return manifest.toString();
  });
}
