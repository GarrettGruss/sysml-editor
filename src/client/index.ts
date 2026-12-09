import { existsSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { LanguageClient, State, type LanguageClientOptions, type ServerOptions } from "vscode-languageclient/node";
import { parseCore, serverCandidates, serverEnv, type Core } from "./core-setting.js";

export function configuredCore(): Core {
  return parseCore(vscode.workspace.getConfiguration("sysml").get("core"));
}

export interface RustClient extends vscode.Disposable {
  readonly client: LanguageClient;
  ready(): Promise<void>;
}

/** Asks for a reload when `sysml.core` changes, because the registered providers depend on it. */
export function promptReloadOnCoreChange(active: Core): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((e) => {
    if (!e.affectsConfiguration("sysml.core") || configuredCore() === active) return;
    void vscode.window.showInformationMessage("Changing sysml.core needs a window reload.", "Reload Window").then((a) => {
      if (a === "Reload Window") void vscode.commands.executeCommand("workbench.action.reloadWindow");
    });
  });
}

/** Starts `sysml server --stdio`; it serves diagnostics, definition, references, rename, symbols, hover and completion (task 2.2). */
export function startRustClient(context: vscode.ExtensionContext, log: (m: string) => void): RustClient | undefined {
  const setting = vscode.workspace.getConfiguration("sysml").get<string>("server.path");
  const exe = process.platform === "win32" ? ".exe" : "";
  const command = serverCandidates(setting, context.extensionPath, path.join, exe).find((p) => existsSync(p));
  if (!command) {
    void vscode.window.showErrorMessage("sysml.core is rust but no sysml binary was found. Set sysml.server.path or build with cargo build --release.");
    return undefined;
  }
  const env = serverEnv(process.env, String(context.extension.packageJSON.version ?? "0"), context.extensionMode === vscode.ExtensionMode.Development);
  const serverOptions: ServerOptions = { command, args: ["server", "--stdio"], options: { env } };
  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ language: "sysml" }, { language: "kerml" }],
    synchronize: { fileEvents: vscode.workspace.createFileSystemWatcher("**/*.{sysml,kerml}") },
  };
  const client = new LanguageClient("sysml", "SysML Language Server", serverOptions, clientOptions);
  log(`starting ${command} server --stdio`);
  const started = client.start();
  return {
    client,
    ready: async () => {
      await started;
      if (client.state !== State.Running) throw new Error("server not running");
    },
    dispose: () => void client.stop().catch(() => undefined),
  };
}
