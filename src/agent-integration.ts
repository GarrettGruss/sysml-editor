/**
 * VS Code side of the agent tools: the Language Model Tools adapter, the hosted MCP server, and its registration
 * with VS Code, switched by `sysml.agent.channels`. The logic lives in `vscode`-free modules; this is wiring.
 */
import * as vscode from "vscode";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { planChannels, type ChannelPlan } from "./agent-channels.js";
import { callTool, toolDefinitions, ToolError, type BuildPlan, type BuildReport, type DiagramBuildHost, type DiagramService, type EditContext, type ToolContext, type ToolResult, type UiDriver } from "./agent-tools/index.js";
import { entryExists, fsPathToToolPath, toolPathToFsPath, type FolderInfo } from "./agent-paths.js";
import { workspaceFiles } from "./dodaf/workspace-files.js";
import { routeTool, runHere, type ToolRouter } from "./client/tool-routing.js";
import { McpServerController } from "./mcp/server-controller.js";
import { startMcpServer } from "./mcp/server.js";
import type { ModelReader } from "./shared/model/reader.js";

export const MCP_PROVIDER_ID = "sysml.mcpServer";
const CHANNELS_SETTING = "sysml.agent.channels";

export class AgentIntegration implements vscode.Disposable {
  private plan: ChannelPlan = { lmTools: false, mcpServer: false, registerWithVsCode: false };
  private lmRegistrations: vscode.Disposable[] = [];
  private readonly controller: McpServerController<string[]>;
  private providerReg: vscode.Disposable | undefined;
  private readonly definitionsChanged = new vscode.EventEmitter<void>();
  private readonly subs: vscode.Disposable[] = [];
  private queue: Promise<void> = Promise.resolve();
  private disposed = false;
  /** The UI-control driver (set by the extension once the editors exist). */
  ui?: UiDriver;

  constructor(
    private readonly log: (msg: string) => void,
    private readonly version: string,
    private readonly diagrams?: DiagramService,
    private readonly edits?: EditContext,
  ) {
    this.controller = new McpServerController<string[]>((workspaces) =>
      startMcpServer({ context: () => this.context(), call: (n, i) => this.call(n, i), workspaces, serverVersion: this.version, log: this.log }),
    );
    this.subs.push(
      this.definitionsChanged,
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration(CHANNELS_SETTING)) void this.apply();
      }),
      vscode.workspace.onDidChangeWorkspaceFolders(() => void this.apply()),
    );
  }

  /** All workspace folders; the first one defines plain relative paths. */
  get folders(): FolderInfo[] {
    return (vscode.workspace.workspaceFolders ?? []).map((f) => ({ name: f.name, fsPath: f.uri.fsPath }));
  }

  /** The first workspace folder. */
  get workspaceFolder(): string | undefined {
    return this.folders[0]?.fsPath;
  }

  currentPlan(): ChannelPlan {
    return this.plan;
  }

  /** Port and token of the running MCP server, for tests. */
  mcpEndpoint(): { url: string; port: number; token: string } | undefined {
    const s = this.controller.server;
    return s && { url: s.url, port: s.port, token: s.token };
  }

  private context(): ToolContext {
    const folders = this.folders;
    const uriToPath = (uri: string): string | undefined =>
      uri.startsWith("file:") ? fsPathToToolPath(folders, vscode.Uri.parse(uri).fsPath) : undefined;
    const reader = this.reader;
    if (!reader) throw new Error("The model is not available yet");
    return {
      index: reader.index,
      readerReady: () => reader.ready,
      uriToPath,
      pathToUri: (p) => reader.index.uris().find((u) => uriToPath(u) === p),
      ...(this.diagrams ? { diagrams: this.diagrams } : {}),
      ...(this.edits ? { edits: this.edits } : {}),
      ...(this.ui ? { ui: this.ui } : {}),
      ...(this.router ? { diagramBuild: this.buildHost(this.router, uriToPath) } : {}),
      diagramMaxElements: () => vscode.workspace.getConfiguration("sysml.diagram").get<number>("maxElements", 20),
      diagramCrossingLint: () => { const c = vscode.workspace.getConfiguration("sysml.diagram.lint"); return { severity: c.get<"off" | "info" | "warning">("crossings", "warning"), min: c.get<number>("crossingsMin", 1) }; },
      dodaf: workspaceFiles(() => this.folders, () => vscode.workspace.isTrusted),
    };
  }

  /** The file steps of the diagram build run in the server (`sysml_build_diagrams` of the core); the layout steps in the editor (D218). */
  private buildHost(router: ToolRouter, uriToPath: (uri: string) => string | undefined): DiagramBuildHost {
    return {
      plan: async (input): Promise<BuildPlan> => {
        await router.syncDocuments?.();
        await router.settled?.();
        // A document that an editor still holds for a file that is gone from the disk is not a diagram of the project: the build writes the file again.
        const diagrams = (await Promise.all((router.openContents?.() ?? []).map(async (d) => (!d.uri.startsWith("file:") || (await entryExists(vscode.Uri.parse(d.uri).fsPath)) ? [d] : [])))).flat();
        // The list of a project names its diagrams below the project's root; the editor knows them below the workspace folder.
        const root = input.project === undefined ? undefined : [{ name: "", fsPath: input.project }];
        const inProject = (p: string): string[] => { const fs = root && toolPathToFsPath(this.folders, p); const own = fs === undefined ? undefined : fsPathToToolPath(root!, fs); return root ? (own === undefined ? [] : [own]) : [p]; };
        const here = (p: string): string => { const fs = root && toolPathToFsPath(root, p); return (fs === undefined ? undefined : fsPathToToolPath(this.folders, fs)) ?? p; };
        const r = await router.request({ name: "sysml_build_diagrams", arguments: { ...input, unsaved: input.unsaved.flatMap(inProject) }, trusted: router.trusted(), ...(diagrams.length ? { diagrams } : {}) });
        if (r.isError) throw new ToolError(r.text);
        const s = (r.structured ?? {}) as { diagrams?: BuildReport[]; needsLayout?: string[] };
        const plan = (r.tsPlan ?? {}) as { newFiles?: { uri: string; text: string }[]; diagramUpdates?: { uri: string; text: string }[]; sources?: { uri: string; length: number; hash: string }[] };
        const files = [...(plan.newFiles ?? []).map((f) => ({ ...f, created: true })), ...(plan.diagramUpdates ?? []).map((f) => ({ ...f, created: false }))].flatMap((f) => {
          const path = uriToPath(f.uri) ?? (f.uri.startsWith("file:") ? fsPathToToolPath(this.folders, vscode.Uri.parse(f.uri).fsPath) : undefined);
          const source = f.created ? undefined : plan.sources?.find((x) => x.uri === f.uri);
          return path === undefined ? [] : [{ path, text: f.text, created: f.created, ...(source ? { source } : {}) }];
        });
        return { reports: (s.diagrams ?? []).map((d) => ({ ...d, path: here(d.path) })), needsLayout: (s.needsLayout ?? []).map(here), files };
      },
      withProgress: (run) =>
        Promise.resolve(
          vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Building diagrams", cancellable: true }, (progress, token) => {
            let last = 0;
            return run(
              (done, total, path) => {
                const at = total > 0 ? (done / total) * 100 : 0;
                progress.report({ message: `${done + 1} of ${total}: ${path}`, increment: Math.max(0, at - last) });
                last = Math.max(last, at);
              },
              () => token.isCancellationRequested,
            );
          }),
        ),
    };
  }

  /**
   * Run a tool as the agent channels do (used by commands that share a tool). Model tools go to the
   * server's `sysml/tool` and never touch the TypeScript index; UI and live-session tools run in-process.
   */
  call(name: string, input: object): Promise<ToolResult> {
    return this.router ? routeTool(name, input, this.router) : this.callLocal(name, input);
  }

  /** Run a tool the server hands over (a call over its socket) in-process, in the project it means. */
  callHere(name: string, input: object): Promise<ToolResult> {
    return this.router ? runHere(name, input, this.router) : this.callLocal(name, input);
  }

  /** Run a tool in-process with the TypeScript handlers. */
  async callLocal(name: string, input: object): Promise<ToolResult> {
    // Wait until the server's model has loaded and holds the editors' current text, like the DoDAF generator does.
    if (this.reader) {
      await this.reader.ready;
      await this.reader.index.settled();
    }
    return callTool(name, input, this.context());
  }

  private router: ToolRouter | undefined;
  private reader: { readonly ready: Promise<void>; readonly index: ModelReader } | undefined;

  /** The model the in-process read tools (DoDAF generation) read. */
  useReader(r: { readonly ready: Promise<void>; readonly index: ModelReader }): void {
    this.reader = r;
  }

  /** Where model tools go. */
  useServer(r: Omit<ToolRouter, "local">): void {
    this.router = { ...r, local: (n, i) => this.callLocal(n, i) };
  }

  /** (Re)apply `sysml.agent.channels`. Calls are serialised. */
  apply(): Promise<void> {
    this.queue = this.queue.then(() => this.applyNow()).catch((e: unknown) => this.log(`agent channels: ${String(e)}`));
    return this.queue;
  }

  private async applyNow(): Promise<void> {
    if (this.disposed) return;
    const next = planChannels(vscode.workspace.getConfiguration().get(CHANNELS_SETTING));

    if (next.lmTools && this.lmRegistrations.length === 0) {
      this.lmRegistrations = toolDefinitions.map((def) =>
        vscode.lm.registerTool<object>(def.name, {
          invoke: async (options) => toLmResult(await this.call(def.name, options.input)),
          // Write tools apply directly (the user can undo them): a progress message, and no confirmation prompt.
          ...(def.readOnly ? {} : { prepareInvocation: () => ({ invocationMessage: `SysML: ${def.name.replace(/^sysml_/, "").replace(/_/g, " ")}` }) }),
        }),
      );
    } else if (!next.lmTools) {
      this.lmRegistrations.forEach((d) => d.dispose());
      this.lmRegistrations = [];
    }

    const folders = this.folders.map((f) => f.fsPath);
    const want = next.mcpServer && folders.length > 0 ? folders : undefined;
    const changed = await this.controller.reconcile(want);
    if (this.disposed) return;
    if (changed) {
      const s = this.controller.server;
      if (s) this.log(`MCP server listening on ${s.url}`);
      this.definitionsChanged.fire();
    }

    const wantProvider = next.registerWithVsCode && next.mcpServer;
    if (wantProvider && !this.providerReg) {
      this.providerReg = vscode.lm.registerMcpServerDefinitionProvider(MCP_PROVIDER_ID, {
        onDidChangeMcpServerDefinitions: this.definitionsChanged.event,
        provideMcpServerDefinitions: () => {
          const s = this.controller.server;
          if (!s) return [];
          return [new vscode.McpHttpServerDefinition("SysML Editor", vscode.Uri.parse(s.url), { Authorization: `Bearer ${s.token}` }, this.version)];
        },
      });
    } else if (!wantProvider && this.providerReg) {
      this.providerReg.dispose();
      this.providerReg = undefined;
    }
    this.plan = next;
  }

  /**
   * TEST ONLY: call a tool over MCP, using an SDK client inside the bundled extension (the node16-compiled
   * integration tests cannot import the ESM SDK). Returns the text content, like the LM tools channel does.
   */
  async testCallToolOverMcp(name: string, input: object): Promise<{ text: string; isError: boolean; images: { mimeType: string; base64: string }[] }> {
    const e = this.mcpEndpoint();
    if (!e) throw new Error("MCP server is not running");
    const client = new Client({ name: "sysml-test", version: "0" });
    await client.connect(new StreamableHTTPClientTransport(new URL(e.url), { requestInit: { headers: { Authorization: `Bearer ${e.token}` } } }));
    try {
      const r = await client.callTool({ name, arguments: input as Record<string, unknown> });
      const content = r.content as Array<{ type: string; text?: string; data?: string; mimeType?: string }>;
      return {
        text: content.map((c) => c.text ?? "").join(""),
        isError: r.isError === true,
        images: content.filter((c) => c.type === "image").map((c) => ({ mimeType: c.mimeType ?? "", base64: c.data ?? "" })),
      };
    } finally {
      await client.close();
    }
  }

  dispose(): void {
    this.disposed = true;
    this.lmRegistrations.forEach((d) => d.dispose());
    this.providerReg?.dispose();
    this.subs.forEach((d) => d.dispose());
    void this.controller.dispose().catch((e: unknown) => this.log(`agent channels: ${String(e)}`));
  }
}

function toLmResult(r: ToolResult): vscode.LanguageModelToolResult {
  const parts: Array<vscode.LanguageModelTextPart | vscode.LanguageModelDataPart> = [new vscode.LanguageModelTextPart(r.text)];
  if (r.image) parts.push(vscode.LanguageModelDataPart.image(r.image.data, r.image.mimeType));
  return new vscode.LanguageModelToolResult(parts);
}
