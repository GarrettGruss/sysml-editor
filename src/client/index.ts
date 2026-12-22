import { execFile, spawn } from "node:child_process";
import { existsSync, statSync, readdirSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { CloseAction, ErrorAction, LanguageClient, State, type LanguageClientOptions, type ServerOptions } from "vscode-languageclient/node";
import { serverCandidates, serverEnv, staleBinaryWarning } from "./core-setting.js";
import { ModelRequests, type ModelChanged } from "./model-requests.js";
import type { ApplyPlanResult, ServerPlan, UiToolReply } from "./reverse-requests.js";
import { affectsServerOptions, dependencyFolders, initializationOptions, layoutNotice, namedProjects, severalProjects, type ProjectsReply } from "./project-options.js";
import { cleanBefore, saveRenamed } from "./rename-save.js";
import { versionMatches } from "./restart-policy.js";
import { Supervisor, type ServerHandle, type SupState } from "./supervisor.js";

/** Where the platform builds and the install script are published (the link of the missing-binary error). */
export const INSTALL_URL = "https://github.com/GarrettGruss/sysml-editor#install";

export interface RustClient extends vscode.Disposable {
  /** The current client; a restart replaces it. */
  readonly client: LanguageClient | undefined;
  ready(): Promise<void>;
  /** Process id of the running server, if any. */
  pid(): number | undefined;
  state(): "starting" | "running" | "restarting" | "failed" | "stopped";
  /** Number of automatic restarts so far. */
  restarts(): number;
  /** Starts a fresh server after a failure (the "Restart" action). */
  restart(): void;
  /** Path of the sysml binary the server runs from (also used by "SysML: Initialise Project"). */
  readonly command: string;
  /** Folders of the dependencies of the open projects, read-only like library content (D161). Refreshed after each model change. */
  dependencyFolders(): string[];
  /** The projects and their dependencies with their manifest names. Refreshed with `dependencyFolders`. */
  namedProjects(): { root: string; name: string }[];
  /** Whether the server was asked to divide the workspace into projects (`severalProjects`). */
  readonly projects: boolean;
  /** The server's projects (`sysml/projects`). */
  listProjects(): Promise<ProjectsReply>;
  /** The model requests (`model/tree`, `model/element`, `model/validate`) and `model/changed`. */
  readonly requests: ModelRequests;
  /** Handlers of the server's reverse requests `sysml/applyPlan` and `sysml/uiTool` (D128), set once the editors exist. */
  reverse?: ReverseHandlers;
}

export interface ReverseHandlers {
  applyPlan(params: { tool: string; plan: ServerPlan }): Promise<ApplyPlanResult>;
  uiTool(params: { name: string; arguments?: unknown }): Promise<UiToolReply>;
}

/**
 * Text rename (F2): the server returns the edit and VS Code applies it; save the changed files at once like every other
 * model edit (#746). Files with unsaved user edits from before the rename stay unsaved.
 */
async function renameAndSave(
  document: vscode.TextDocument,
  position: vscode.Position,
  newName: string,
  token: vscode.CancellationToken,
  next: (d: vscode.TextDocument, p: vscode.Position, n: string, t: vscode.CancellationToken) => vscode.ProviderResult<vscode.WorkspaceEdit>,
): Promise<vscode.WorkspaceEdit | null | undefined> {
  const edit = await next(document, position, newName, token);
  if (!edit) return edit;
  const uris = edit.entries().map(([u]) => u.toString());
  const dirtyNow = (u: string) => vscode.workspace.textDocuments.some((d) => d.uri.toString() === u && d.isDirty);
  const clean = cleanBefore(uris, { isDirty: dirtyNow });
  const host = {
    isDirty: dirtyNow,
    save: async (u: string) => {
      const d = vscode.workspace.textDocuments.find((x) => x.uri.toString() === u);
      await d?.save();
    },
  };
  // VS Code applies the returned edit after this function returns: save once the edited documents turn dirty.
  const sub = vscode.workspace.onDidChangeTextDocument((e) => {
    if (!clean.includes(e.document.uri.toString())) return;
    // Only the rename's own change (it inserts the new name): a user edit after a cancelled preview is not saved.
    if (!e.contentChanges.some((c) => c.text.includes(newName))) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      sub.dispose();
      void saveRenamed(clean, host);
    }, 150);
  });
  // The refactor preview may stay open a while; stop waiting after a minute (cancelled or applied with no change).
  let timer: ReturnType<typeof setTimeout> = setTimeout(() => sub.dispose(), 60000);
  return edit;
}

/**
 * Starts `sysml server --stdio` under supervision (D127): a crash restarts it with backoff (the new client re-sends the open
 * buffers), and the fourth crash within 60 s stops restarting, shows "Open log" and "Restart", and leaves plain text editing.
 */
export function startRustClient(context: vscode.ExtensionContext, log: (m: string) => void): RustClient | undefined {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { LanguageClient, State } = require("vscode-languageclient/node") as typeof import("vscode-languageclient/node");
  const setting = vscode.workspace.getConfiguration("sysml").get<string>("server.path");
  const exe = process.platform === "win32" ? ".exe" : "";
  const command = serverCandidates(setting, context.extensionPath, path.join, exe, context.extensionMode !== vscode.ExtensionMode.Production).find((p) => existsSync(p));
  if (!command) {
    void vscode.window.showErrorMessage("SysML: no sysml binary was found, so the extension cannot start. Set sysml.server.path, or install the platform build of the extension.", "Open install instructions").then((a) => {
      if (a) void vscode.env.openExternal(vscode.Uri.parse(INSTALL_URL));
    });
    return undefined;
  }
  const version = String(context.extension.packageJSON.version ?? "0");
  const env = serverEnv(process.env, version, context.extensionMode === vscode.ExtensionMode.Development);
  const channel = vscode.window.createOutputChannel("SysML Language Server");
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 0);
  status.name = "SysML Language Server";
  status.command = "workbench.action.output.toggleOutput";
  let client: LanguageClient | undefined;
  let pid: number | undefined;
  const say = (m: string): void => {
    channel.appendLine(m);
    log(m);
  };
  say(`server binary: ${command}`);
  if (context.extensionMode !== vscode.ExtensionMode.Production && command.startsWith(context.extensionPath)) {
    try {
      const warn = staleBinaryWarning(command, statSync(command).mtimeMs, newestSource(path.join(context.extensionPath, "crates")));
      if (warn) {
        say(`WARNING: ${warn}`);
        void vscode.window.showWarningMessage(warn);
      }
    } catch {
      // the check is advisory only
    }
  }
  const folderPaths = (): string[] => (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath);
  const wantSeveral = (): boolean =>
    severalProjects(vscode.workspace.getConfiguration("sysml").get<boolean>("project.separateModels", true) && !vscode.workspace.getConfiguration("sysml").get<boolean>("project.ignoreManifest", false), folderPaths(), (f) => existsSync(path.join(f, "sysml.toml")), (f) => { try { return readdirSync(f, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules").map((e) => path.join(f, e.name)); } catch { return []; } });
  // Fixed for the life of the extension host: the readers are built once. A change of the folders that flips it asks for a reload.
  const several = wantSeveral();
  const icons = { starting: "$(sync~spin)", running: "$(check)", restarting: "$(sync~spin)", failed: "$(error)", stopped: "$(circle-slash)" };
  const changedListeners = new Set<(e: ModelChanged) => void>();
  let depFolders: string[] = [];
  let named: { root: string; name: string }[] = [];
  const refreshProjects = (): void => {
    if (!client) return;
    void client
      .sendRequest<ProjectsReply>("sysml/projects", {})
      .then((r) => {
        depFolders = dependencyFolders(r);
        named = namedProjects(r);
      })
      .catch(() => undefined);
  };
  const emitChanged = (e: ModelChanged): void => {
    refreshProjects();
    for (const l of changedListeners) l(e);
  };
  const requests = new ModelRequests({
    request: async <T>(method: string, params: unknown): Promise<T> => {
      await sup.ready();
      if (!client) throw new Error("the SysML server is not running");
      return client.sendRequest<T>(method, params);
    },
    onChanged: (l) => {
      changedListeners.add(l);
      return () => changedListeners.delete(l);
    },
  });
  const show = (s: SupState, detail: string): void => {
    // A restarted server has rebuilt its model: views fetch again.
    if (s === "running") {
      emitChanged({ revision: 0, changed: [], affected: [] });
      // The first refresh can run before the restarted client is initialised: repeat it once the server answers (#702).
      void sup.ready().then(refreshProjects, () => undefined);
    }
    status.text = `${icons[s]} SysML ${s}`;
    status.tooltip = detail || `SysML language server: ${s}`;
    status.show();
  };

  const create = (closed: () => void): ServerHandle => {
    const cfg = vscode.workspace.getConfiguration("sysml");
    const watcher = vscode.workspace.createFileSystemWatcher("**/*.{sysml,kerml}");
    const serverOptions: ServerOptions = () => {
      const cwd = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      const cp = spawn(command, ["server", "--stdio"], { env, stdio: ["pipe", "pipe", "pipe"], ...(cwd ? { cwd } : {}) });
      pid = cp.pid;
      cp.stderr.on("data", (b: Buffer) => channel.append(b.toString()));
      return Promise.resolve(cp);
    };
    const clientOptions: LanguageClientOptions = {
      // The sysml and kerml languages are contributed (package.json); the path pattern keeps files matched when a user association maps them to another language id.
      documentSelector: [{ scheme: "file", pattern: "**/*.{sysml,kerml}" }, { language: "sysml" }, { language: "kerml" }],
      synchronize: { fileEvents: watcher },
      // This client answers the reverse requests, and socket clients (`sysml mcp`) inherit its workspace trust (D128).
      initializationOptions: initializationOptions(
        {
          exclude: cfg.get<string[]>("exclude", ["**/node_modules/**"]),
          libraryPaths: cfg.get<string[]>("libraryPaths", []),
          ignoreManifest: cfg.get<boolean>("project.ignoreManifest", false),
          projects: several,
          inlayHints: {
            inheritedTypes: cfg.get<boolean>("inlayHints.inheritedTypes", true),
            implicitSpecializations: cfg.get<boolean>("inlayHints.implicitSpecializations", true),
            defaultMultiplicities: cfg.get<boolean>("inlayHints.defaultMultiplicities", true),
            resolvedReferences: cfg.get<boolean>("inlayHints.resolvedReferences", true),
          },
        },
        { reverseRequests: true, trusted: vscode.workspace.isTrusted },
        context.extensionPath,
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
        existsSync,
      ),
      outputChannel: channel,
      // F2 rename saves the files it changed, like every other model edit (#746).
      middleware: { provideRenameEdits: renameAndSave },
      errorHandler: {
        error: () => ({ action: ErrorAction.Continue }),
        closed: () => {
          closed();
          return { action: CloseAction.DoNotRestart, handled: true };
        },
      },
    };
    const c = new LanguageClient("sysml", "SysML Language Server", serverOptions, clientOptions);
    client = c;
    c.onNotification("model/changed", (e: ModelChanged) => emitChanged(e));
    c.onRequest("sysml/applyPlan", (p: { tool: string; plan: ServerPlan }) =>
      api.reverse ? api.reverse.applyPlan(p) : { ok: false, reason: "The editor is still starting; try again." },
    );
    c.onRequest("sysml/uiTool", (p: { name: string; arguments?: unknown }) =>
      api.reverse ? api.reverse.uiTool(p) : { text: `${p.name}: the editor is still starting; try again.`, isError: true },
    );
    say(`starting ${command} server --stdio`);
    return {
      start: () => c.start(),
      stop: async () => {
        pid = undefined;
        if (c.state !== State.Stopped) await c.stop().catch(() => undefined);
      },
      dispose: () => {
        watcher.dispose();
        void c.dispose().catch(() => undefined);
      },
    };
  };

  const sup = new Supervisor({
    create,
    onState: show,
    log: say,
    now: () => Date.now(),
    onGiveUp: (crashes) => {
      say(`server crashed ${crashes} times in 60 s; giving up (plain text editing, no custom features)`);
      void vscode.window.showErrorMessage(`The SysML language server crashed ${crashes} times in 60 seconds and was not restarted.`, "Open log", "Restart").then((a) => {
        if (a === "Open log") channel.show();
        else if (a === "Restart") sup.restart();
      });
    },
  });
  let disposed = false;
  const trustSub = vscode.workspace.onDidGrantWorkspaceTrust(() => void client?.sendNotification("sysml/trust", { trusted: true }));
  // The server reads these settings once, at initialization (D161): a change starts a fresh server with the new options.
  const settingsSub = vscode.workspace.onDidChangeConfiguration((e) => {
    if (affectsServerOptions((k) => e.affectsConfiguration(k))) sup.restart();
  });

  const reloadIfChanged = layoutNotice(several, wantSeveral, () => {
    void vscode.window
      .showInformationMessage("SysML: the projects of this window (folders with a sysml.toml, or the setting sysml.project.separateModels) changed. Reload the window to " + (several ? "read them as one model." : "keep each project's model apart."), "Reload Window")
      .then((a) => (a ? vscode.commands.executeCommand("workbench.action.reloadWindow") : undefined));
  });
  // A manifest that is created or deleted makes or removes a project as a folder does. A checkout deletes and writes files in turn: wait for the end.
  let manifestTimer: NodeJS.Timeout | undefined;
  const manifestChanged = (): void => {
    clearTimeout(manifestTimer);
    manifestTimer = setTimeout(reloadIfChanged, 500);
  };
  const manifests = vscode.workspace.createFileSystemWatcher("**/sysml.toml", false, true, false);
  const manifestSubs = [manifests, manifests.onDidCreate(manifestChanged), manifests.onDidDelete(manifestChanged)];
  const foldersSub = vscode.workspace.onDidChangeWorkspaceFolders(reloadIfChanged);
  const separateSub = vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration("sysml.project.separateModels") || e.affectsConfiguration("sysml.project.ignoreManifest")) reloadIfChanged();
  });
  const api: RustClient = {
    get client() {
      return client;
    },
    command,
    dependencyFolders: () => depFolders,
    namedProjects: () => named,
    projects: several,
    listProjects: () => requests.raw<ProjectsReply>("sysml/projects", {}),
    ready: () => sup.ready(),
    pid: () => pid,
    state: () => sup.state,
    restarts: () => sup.restarts,
    restart: () => sup.restart(),
    requests,
    dispose: () => {
      disposed = true;
      trustSub.dispose();
      settingsSub.dispose();
      foldersSub.dispose();
      separateSub.dispose();
      clearTimeout(manifestTimer);
      for (const s of manifestSubs) s.dispose();
      void sup.dispose().finally(() => {
        status.dispose();
        channel.dispose();
      });
    },
  };

  show("starting", "");
  execFile(command, ["--version"], (err, stdout) => {
    if (disposed) return;
    if (err || !versionMatches(stdout, version)) {
      const found = err ? String(err) : stdout.trim();
      say(`server version check failed: expected sysml ${version}, got ${found}`);
      show("failed", "Server version does not match the extension.");
      void vscode.window.showErrorMessage(`The sysml binary at ${command} does not match the extension version ${version} (got: ${found}). Update sysml.server.path or rebuild the server.`, "Open log").then((a) => {
        if (a) channel.show();
      });
      return;
    }
    sup.start();
  });
  return api;
}

/** The newest Rust source file under `dir` (development host check only). */
function newestSource(dir: string): { path: string; mtimeMs: number } | undefined {
  let best: { path: string; mtimeMs: number } | undefined;
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".rs") || e.name === "Cargo.toml") {
        const m = statSync(p).mtimeMs;
        if (!best || m > best.mtimeMs) best = { path: p, mtimeMs: m };
      }
    }
  };
  walk(dir);
  return best;
}
