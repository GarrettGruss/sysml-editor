import { execFile, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { CloseAction, ErrorAction, LanguageClient, State, type LanguageClientOptions, type ServerOptions } from "vscode-languageclient/node";
import { parseCore, serverCandidates, serverEnv, type Core } from "./core-setting.js";
import { RestartPolicy, versionMatches } from "./restart-policy.js";

export function configuredCore(): Core {
  return parseCore(vscode.workspace.getConfiguration("sysml").get("core"));
}

export interface RustClient extends vscode.Disposable {
  /** The current client; a restart replaces it. */
  readonly client: LanguageClient;
  ready(): Promise<void>;
  /** Process id of the running server, if any. */
  pid(): number | undefined;
  state(): "starting" | "running" | "restarting" | "failed" | "stopped";
  /** Number of automatic restarts so far. */
  restarts(): number;
  /** Starts a fresh server after a failure (the "Restart" action). */
  restart(): void;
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

/**
 * Starts `sysml server --stdio` under supervision (D127): a crash restarts it with backoff (the new client re-sends the open
 * buffers), and the fourth crash within 60 s stops restarting, shows "Open log" and "Restart", and leaves plain text editing.
 */
export function startRustClient(context: vscode.ExtensionContext, log: (m: string) => void): RustClient | undefined {
  const setting = vscode.workspace.getConfiguration("sysml").get<string>("server.path");
  const exe = process.platform === "win32" ? ".exe" : "";
  const command = serverCandidates(setting, context.extensionPath, path.join, exe).find((p) => existsSync(p));
  if (!command) {
    void vscode.window.showErrorMessage("sysml.core is rust but no sysml binary was found. Set sysml.server.path or build with cargo build --release.");
    return undefined;
  }
  const version = String(context.extension.packageJSON.version ?? "0");
  const env = serverEnv(process.env, version, context.extensionMode === vscode.ExtensionMode.Development);
  const channel = vscode.window.createOutputChannel("SysML Language Server");
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 0);
  status.name = "SysML Language Server";
  status.command = "workbench.action.output.toggleOutput";
  const policy = new RestartPolicy();
  let client: LanguageClient | undefined;
  let pid: number | undefined;
  let state: RustClient["state"] extends () => infer S ? S : never = "starting";
  let restarts = 0;
  let disposed = false;
  let timer: NodeJS.Timeout | undefined;
  let current: Promise<void> = Promise.resolve();
  const say = (m: string): void => {
    channel.appendLine(m);
    log(m);
  };
  const setState = (s: typeof state, detail = ""): void => {
    state = s;
    const icon = { starting: "$(sync~spin)", running: "$(check)", restarting: "$(sync~spin)", failed: "$(error)", stopped: "$(circle-slash)" }[s];
    status.text = `${icon} SysML ${s}`;
    status.tooltip = detail || `SysML language server: ${s}`;
    status.show();
  };

  const giveUp = (crashes: number): void => {
    setState("failed", "The language server crashed repeatedly; text editing only.");
    say(`server crashed ${crashes} times in 60 s; giving up (plain text editing, no custom features)`);
    void vscode.window.showErrorMessage(`The SysML language server crashed ${crashes} times in 60 seconds and was not restarted.`, "Open log", "Restart").then((a) => {
      if (a === "Open log") channel.show();
      else if (a === "Restart") api.restart();
    });
  };

  const onClosed = (): void => {
    if (disposed) return;
    pid = undefined;
    const d = policy.onCrash(Date.now());
    if (d.action === "giveUp") return giveUp(d.crashes);
    setState("restarting", `Restarting in ${d.delayMs} ms (attempt ${d.attempt} of 3)`);
    say(`server exited unexpectedly; restart ${d.attempt} of 3 in ${d.delayMs} ms`);
    timer = setTimeout(() => {
      restarts++;
      launch();
    }, d.delayMs);
  };

  const launch = (): void => {
    setState("starting");
    const serverOptions: ServerOptions = () => {
      const cp = spawn(command, ["server", "--stdio"], { env, stdio: ["pipe", "pipe", "pipe"] });
      pid = cp.pid;
      cp.stderr.on("data", (b: Buffer) => channel.append(b.toString()));
      return Promise.resolve(cp);
    };
    const clientOptions: LanguageClientOptions = {
      documentSelector: [{ language: "sysml" }, { language: "kerml" }],
      synchronize: { fileEvents: vscode.workspace.createFileSystemWatcher("**/*.{sysml,kerml}") },
      outputChannel: channel,
      errorHandler: {
        error: () => ({ action: ErrorAction.Continue }),
        closed: () => {
          onClosed();
          return { action: CloseAction.DoNotRestart, handled: true };
        },
      },
    };
    const c = new LanguageClient("sysml", "SysML Language Server", serverOptions, clientOptions);
    client = c;
    say(`starting ${command} server --stdio`);
    current = c.start().then(
      () => {
        if (client === c && c.state === State.Running) setState("running");
      },
      (e: unknown) => {
        say(`server failed to start: ${String(e)}`);
        if (client === c) onClosed();
      },
    );
  };

  const api: RustClient = {
    get client() {
      return client as LanguageClient;
    },
    ready: async () => {
      await current;
      if (state !== "running") throw new Error(`server not running (${state})`);
    },
    pid: () => pid,
    state: () => state,
    restarts: () => restarts,
    restart: () => {
      if (timer) clearTimeout(timer);
      policy.reset();
      launch();
    },
    dispose: () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      setState("stopped");
      void client?.stop().catch(() => undefined);
      status.dispose();
      channel.dispose();
    },
  };

  setState("starting");
  execFile(command, ["--version"], (err, stdout) => {
    if (disposed) return;
    if (err || !versionMatches(stdout, version)) {
      const found = err ? String(err) : stdout.trim();
      say(`server version check failed: expected sysml ${version}, got ${found}`);
      setState("failed", "Server version does not match the extension.");
      void vscode.window.showErrorMessage(`The sysml binary at ${command} does not match the extension version ${version} (got: ${found}). Update sysml.server.path or rebuild the server.`, "Open log").then((a) => {
        if (a) channel.show();
      });
      return;
    }
    launch();
  });
  return api;
}
