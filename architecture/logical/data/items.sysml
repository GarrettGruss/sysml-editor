/* Shared items, ports and interface definitions of the SysML Editor (what flows between components). */
package SysMLEditorData {
    private import ScalarValues::*;

    doc /* Items, ports and interfaces shared by the logical components of the SysML Editor. */

    /* Items that flow between components. */
    item def SysmlText { doc /* SysML v2 or KerML source text of one file. */ }
    item def SyntaxTree { doc /* Lossless concrete syntax tree of one source file. */ }
    item def ModelSnapshot { doc /* Resolved element graph with stable element IDs. */ }
    item def Diagnostic { doc /* One problem: file, position, severity, code and message. */ }
    item def EditIntent { doc /* A user or agent request to change the model, such as rename, delete or create. */ }
    item def EditPlan { doc /* Text edits that realise an EditIntent, computed by the server and applied by the client. */ }
    item def DiagramDocument { doc /* A diagram file: nodes, edges, layout and style. */ }
    item def DiagramScene { doc /* Laid-out and styled drawing of a diagram, held in the webview. */ }
    item def ToolCall { doc /* One agent tool invocation with JSON arguments. */ }
    item def ToolResult { doc /* The JSON result of a ToolCall. */ }
    item def DoDAFDocument { doc /* A generated DoDAF 2.02 architecture description. */ }
    item def ProjectManifest { doc /* The sysml.toml project description with its lock file. */ }
    item def PhysicalModel { doc /* SysML text generated from source code, anchored by CodeRef metadata. */ }
    item def AllocationFile { doc /* Reviewed allocations from logical elements to physical elements, keyed by element ID. */ }
    item def WebviewMessage { doc /* A postMessage payload between the extension host and a webview. */ }
    item def MarkdownDocument { doc /* A Markdown file that links to diagram files. */ }
    item def LspMessage { doc /* A Language Server Protocol or custom sysml/* request, response or notification. */ }
    item def TokenStream { doc /* The lossless tokens of one source text: every byte belongs to exactly one token. */ }
    item def IdSidecar { doc /* The contents of .sysml/ids.json: element IDs with file, owner path, kind, ordinal and content hash, plus tombstones. */ }
    item def SourceFacts { doc /* Modules, exports and call edges extracted from source code of one file by the physical extractor. */ }
    item def TestReport { doc /* The outcome of a test, gate or check run: passed and failed items with messages. */ }

    /* Items that move between components in the user flows (flows/*.sysml). Each specialises what a generic payload would only name. */
    item def CliInvocation { doc /* One run of the sysml command line: the verb, its arguments and flags, and the global flags (--format, --project). The process spawned by sysml.initProject, a shell command of the modeler, an agent or CI, or the call that the physical verbs pass on. */ }
    item def CommandOutcome { doc /* The result of one command before it is written: the data of the command, its diagnostics and its exit status. CliEnvelope writes it as text or as the JSON envelope. */ }
    item def ProjectInitRequest { doc /* The request of sysml init: project name, folder and whether to infer the scope globs from the folder. InitProject turns it into a sysml.toml. */ }
    item def ProjectScope { doc /* The files of a project: the scope globs of sysml.toml resolved to a list of source files, with the roots of the dependencies from sysml.lock. */ }
    item def ActivationEvent { doc /* A VS Code activation event of the extension (workspaceContains for a .sysml or .kerml file, onCustomEditor, onWebviewPanel). */ }
    item def CoreSetting { doc /* The deprecated, ignored setting sysml.core (only rust has meaning) and the server candidates (no binary: an error with the install link, no fallback) (sysml.server.path, the bin/sysml of the extension, a development build). */ }
    item def ServerBinary { doc /* A language server binary found for the extension: its path and the version it reports, which must match the extension's version. */ }
    item def ChannelSetting { doc /* The value of sysml.agent.channels (both, tools, mcp or off) that selects which agent channels run. */ }
    item def ChannelPlan { doc /* The agent channels to start for a channel setting: language model tools, the hosted MCP server, or both, and the folder paths agents see. */ }
    item def ToolRegistration { doc /* The registration of the agent tools with VS Code: vscode.lm.registerTool for every tool and the MCP server definition provider. */ }
    item def McpServerStart { doc /* The request to start or stop the hosted MCP server, issued by the controller so that a stop that races a slow start never leaves a server running. */ }
    item def VsCodeCommandCall { doc /* A call of a VS Code command through the extension API (vscode.commands.executeCommand) with its arguments, for example sysml.diagram.saveImage or markdown.preview.refresh. */ }
    item def WorkspaceEditCall { doc /* A workspace edit applied through the VS Code API (workspace.applyEdit) followed by the saving of the changed documents. */ }
    item def DocumentSave { doc /* A save of a text document or of a custom editor document in VS Code (the user, or a save request of the editor). */ }
    item def DiagramChange { doc /* A change that a model edit forces on diagram documents: a node for a new element, entries removed on delete, a retargeted reference. It carries its own revert so one undo reverses both. */ }
    item def DiagramViewModel { doc /* The nodes and edges of a diagram resolved against the model (labels, kinds, references), before layout and drawing. */ }
    item def DiagramLink { doc /* A Markdown link to a .sysmld diagram file, with the optional element to show, found by the preview plugin. */ }
    item def SourceCodeFile { doc /* A TypeScript or Rust source file that the physical extractor reads to produce modules, entry points and call edges. */ }
    item def AllocationRequest { doc /* The arguments of sysml physical allocate: the logical element, the physical targets (paths, symbols, element IDs or globs) and whether to remove the allocation. */ }
    item def WorkflowRun { doc /* A GitHub Actions run of a workflow (ci.yml, deploy-branch-only.yml, release.yml) started by a push, a pull request or a tag. */ }
    item def PullRequest { doc /* A GitHub pull request, for example the deploy pull request from deploy/vX.Y.Z into main, its checks and its merge by a human. */ }
    item def GitTag { doc /* An annotated tag vX.Y.Z pushed to GitHub, which starts the release workflow. */ }
    item def ReleaseAsset { doc /* A file of a release: the VSIX packages and the per-platform command line binaries that the release workflow builds and attaches to the GitHub release. */ }
    item def ServerEndpoint { doc /* The endpoint a language server reports once it listens (the on_listen callback of crates/sysml-ls): its transport and local socket or pipe path, from which the record .sysml/server.json is written. */ }
    item def BuildScriptRun { doc /* One run of a build script by a workflow: npm run package or scripts/package-targets.ts called by the release job, with its arguments and the binaries it packages. */ }
    item def PagesDeployment { doc /* The gallery site that actions/deploy-pages publishes to GitHub Pages. */ }

    /* Items that cross the system boundary to external systems. */
    item def UserGesture { doc /* A click, key press, drag or text input of a human user in VS Code. */ }
    item def VsCodeApiCall { doc /* A call or event of the VS Code extension API (commands, workspace edits, webviews, diagnostics, file watchers). */ }
    item def GitHubRequest { doc /* A request to or response from GitHub: workflow run, release asset, Pages deployment, pull request. */ }

    /* Ports at the component boundaries. */
    port def LspPort {
        doc /* Language Server Protocol over stdio or a local socket. */
        in item request : LspMessage;
        out item response : LspMessage;
    }
    port def WebviewPort {
        doc /* postMessage channel between the extension host and one webview. */
        in item fromHost : WebviewMessage;
        out item intent : WebviewMessage;
    }
    port def McpStdioPort {
        doc /* Model Context Protocol over stdio. Only the leg between an agent and the bridge process (src/mcp/bridge-main.ts) or sysml mcp; the hosted MCP server of the extension host is reached over HTTP (McpHttpPort). */
        in item call : ToolCall;
        out item result : ToolResult;
    }
    port def CliPort {
        doc /* Command-line invocation: arguments in, text or JSON and an exit code out. */
        in item args : ToolCall;
        out item output : ToolResult;
    }
    port def FilePort {
        doc /* Reading and writing project files on disk. */
        in item content : SysmlText;
        out item edit : SysmlText;
    }
    port def PhysicalPort {
        doc /* Physical model verbs: extract and check, from the command line or an agent tool. */
        in item request : ToolCall;
        out item report : Diagnostic;
    }
    port def CallPort {
        doc /* In-process call between two components of one process (a function or method call, not a message). */
        in item request : ToolCall;
        out item response : ToolResult;
    }
    port def WorkerPort {
        doc /* postMessage channel between the extension host and its parse worker thread (worker_threads). */
        in item fromHost : WebviewMessage;
        out item reply : WebviewMessage;
    }
    port def McpHttpPort {
        doc /* Model Context Protocol over Streamable HTTP on the loopback interface, with a bearer token. */
        in item call : ToolCall;
        out item result : ToolResult;
    }
    port def EmbedPort {
        doc /* A view model embedded in rendered HTML (the data-sysml-vm attribute of the Markdown preview); one direction, no messages. */
        out item viewModel : DiagramScene;
    }
    port def ModelPort {
        doc /* In-process access to the model for callers inside one process. */
        in item request : EditIntent;
        out item current : ModelSnapshot;
    }

    port def UiPort {
        doc /* The user interface in VS Code: gestures in, drawn views and messages out. */
        in item gesture : UserGesture;
        out item display : UserGesture;
    }
    port def VsCodeApiPort {
        doc /* The VS Code extension API between the extension host process and VS Code. */
        out item call : VsCodeApiCall;
        in item incoming : VsCodeApiCall;
    }
    port def GitHubPort {
        doc /* GitHub: Actions workflows, Releases, Pages and pull requests. */
        out item request : GitHubRequest;
        in item response : GitHubRequest;
    }

    /* Interfaces. The first end is the client side, the second the provider side. */
    interface def LspLink {
        doc /* Language Server Protocol between a client and a server process: a run-time protocol, so every interface typed by it (or by a pair def that specialises it) is realised without a code edge. */
        @Physical::Protocol;
        end client : LspPort;
        end server : ~LspPort;
    }
    interface def PostMessageLink {
        end host : WebviewPort;
        end view : ~WebviewPort;
    }
    interface def McpLink {
        end agent : McpStdioPort;
        end server : ~McpStdioPort;
    }
    interface def CliLink {
        end caller : CliPort;
        end tool : ~CliPort;
    }
    interface def FileLink {
        end user : FilePort;
        end store : ~FilePort;
    }
    interface def CallLink {
        doc /* In-process call: the caller invokes the callee. */
        end caller : CallPort;
        end callee : ~CallPort;
    }
    interface def WorkerLink {
        doc /* The parse worker channel. */
        end host : WorkerPort;
        end worker : ~WorkerPort;
    }
    interface def McpHttpLink {
        doc /* MCP over loopback HTTP between the stdio bridge and the hosted server. */
        end client : McpHttpPort;
        end server : ~McpHttpPort;
    }
    interface def EmbedLink {
        doc /* The HTML the Markdown plugin writes and the preview script reads. */
        end writer : EmbedPort;
        end reader : ~EmbedPort;
    }
    interface def ModelLink {
        end caller : ModelPort;
        end model : ~ModelPort;
    }
    interface def PhysicalLink {
        end caller : PhysicalPort;
        end modeler : ~PhysicalPort;
    }
    interface def UiLink {
        end person : UiPort;
        end surface : ~UiPort;
    }
    interface def VsCodeApiLink {
        end extension : VsCodeApiPort;
        end host : ~VsCodeApiPort;
    }
    interface def GitHubLink {
        end client : GitHubPort;
        end service : ~GitHubPort;
    }
}
