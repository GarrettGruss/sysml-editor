/* User flow: activation and core selection (Rust or TypeScript server, binary discovery, MCP bridge discovery). Owner: B5. */
package FlowActivationCoreSelection {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: the extension starts, chooses its core, finds and checks the language server binary, and publishes the endpoints that the command line and the MCP bridge discover.
        Traced through package.json activationEvents (workspaceContains for any .sysml or .kerml file, onCustomEditor sysml.diagram, onWebviewPanel sysml.requirements), src/extension.ts activate, src/client/core-setting.ts (parseCore, serverCandidates), src/client/index.ts (startRustClient: version check, Supervisor), src/client/supervisor.ts, src/agent-integration.ts and agent-channels.ts (planChannels), src/mcp/server.ts and discovery.ts, crates/sysml-ls/src/lib.rs (run_with, OnListen) and socket.rs, and crates/sysml-cli/src/discovery.rs.
        Core selection: the setting sysml.core is rust (default), typescript or compare. With rust or compare, startRustClient looks for the binary in this order: the setting sysml.server.path, bin/sysml in the extension (the per-platform VSIX), and, in a development host only, target/release and target/debug of the repository; it runs sysml --version and requires the extension version, otherwise the server state becomes failed and an error offers the log. If no binary is found, activate falls back to the TypeScript core and logs a warning (a platform-neutral VSIX works this way). A change of sysml.core asks for a window reload.
        Discovery for outside clients, two mechanisms: the language server writes a record .sysml/server.json (pid, extension, version, socket) that sysml server status, sysml apply and sysml mcp read to reach a live server over its local socket; the MCP server hosted in the extension host (started when sysml.agent.channels is both or mcp) writes ~/.sysml-editor/servers/HASH.json (port, bearer token, pid, workspace) that the stdio bridge reads. */

    #Capability use case def StartEditor {
        doc /* The extension starts when a workspace holds SysML files, picks its core and publishes its endpoints. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor agent : AiAgent;
        objective { doc /* A running language server of the matching version, or the TypeScript fallback, with endpoints that the command line and agents find. */ }
    }

    part def StartEditorFlow {
        doc /* Action flow of StartEditor, in the order the code runs. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Activation and core selection, binary and bridge discovery"; }

        part vscode : VsCode;
        part files : WorkspaceFiles;
        part host : ExtensionHost {
            doc /* activate in src/extension.ts and the client in src/client. */
            perform action stepActivate : ActivateExtension;
            perform action stepSelectCore : SelectCore;
            perform action stepSupervise : SuperviseServer;
        }
        part transport : ServerTransport {
            doc /* Opens the local socket and writes the discovery record of the server. */
            perform action stepPublishServer : PublishServerEndpoint;
        }
        part channels : AgentChannels { perform action stepRegister : RegisterAgentChannels; }
        part server : McpServer {
            doc /* Listens on 127.0.0.1 with a random port and token and writes the discovery file. */
            perform action stepStartMcp : ServeMcpSession;
        }
        part bridge : McpBridge {
            doc /* Started later by an agent; reads the discovery file of its workspace. */
            perform action stepResolveServer : BridgeMcp;
        }
        part backend : CliBackend {
            doc /* The command line reads .sysml/server.json to find a live language server. */
            perform action stepDiscoverServer : SelectBackend;
        }

        part languageServer : LanguageServer { doc /* The language server process; carries the LSP port. */ }

        interface lspLink : LspLink connect host.lsp to languageServer.lsp;
        interface apiLink : VsCodeApiLink connect host.vscodeApi to vscode.api;
        interface mcpDiscovery : FileLink connect server.files to files.store;
        interface bridgeDiscovery : FileLink connect bridge.files to files.store;
        interface bridgeLink : McpHttpLink connect bridge.server to server.mcp;

        first host.stepActivate then host.stepSelectCore;
        first host.stepSelectCore then host.stepSupervise;
        first host.stepSupervise then transport.stepPublishServer;
        first transport.stepPublishServer then channels.stepRegister;
        first channels.stepRegister then server.stepStartMcp;
        first server.stepStartMcp then bridge.stepResolveServer;
        first bridge.stepResolveServer then backend.stepDiscoverServer;

        /* Wire names: activation event, setting sysml.core, process spawn sysml server --stdio, record .sysml/server.json, vscode.lm.registerTool and registerMcpServerDefinitionProvider, file ~/.sysml-editor/servers/HASH.json. */
        message msgActivationEvent of VsCodeApiCall from vscode to host.stepActivate;
        message msgSpawnServer of SysMLEditorLsp::'initialize' from host.stepSupervise to transport.stepPublishServer;
        message msgServerRecord of ProjectManifest from transport.stepPublishServer to files;
        message msgRegisterTools of VsCodeApiCall from channels.stepRegister to vscode;
        message msgMcpDiscoveryFile of ProjectManifest from server.stepStartMcp to files;
        message msgReadDiscovery of ProjectManifest from files to bridge.stepResolveServer;
        message msgReadServerRecord of ProjectManifest from files to backend.stepDiscoverServer;
    }
}
