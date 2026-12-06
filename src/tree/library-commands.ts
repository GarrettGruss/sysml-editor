/** "Add Library Folder": records a folder as a read-only user library in the workspace setting (D118), never in the model. */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { showInfo, showWarning } from "../ui-messages.js";
import { libraryEntryFor } from "./filters.js";
import { uriKey } from "../workspace/uri-key.js";
import type { ModelNode } from "./tree-model.js";

export function registerLibraryCommands(): vscode.Disposable[] {
  return [
    registerCommand("sysml.libraries.addFolder", async (arg?: ModelNode | vscode.Uri) => {
      let uri: vscode.Uri | undefined;
      if (arg && "kind" in arg && arg.kind === "folder") uri = vscode.Uri.parse(arg.uri);
      else if (arg instanceof vscode.Uri) uri = arg;
      else uri = (await vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, canSelectMany: false, openLabel: "Add Library Folder", defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri }))?.[0];
      if (!uri) return;
      const roots = (vscode.workspace.workspaceFolders ?? []).map((f) => ({ name: f.name, uri: uriKey(f.uri) }));
      const entry = libraryEntryFor(uriKey(uri), roots);
      if (!entry) return void showWarning("The library folder must be inside a workspace folder. Add it to the workspace first (File > Add Folder to Workspace).");
      const cfg = vscode.workspace.getConfiguration("sysml");
      const now = cfg.get<string[]>("libraries.folders", []);
      if (now.includes(entry)) return void showInfo(`${entry} is already a library folder.`);
      await cfg.update("libraries.folders", [...now, entry], vscode.ConfigurationTarget.Workspace);
      void showInfo(`${entry} is now a read-only library folder (sysml.libraries.folders).`);
    }),
  ];
}
