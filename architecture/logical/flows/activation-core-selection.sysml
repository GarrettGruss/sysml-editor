/* User flow: activation and core selection (Rust or TypeScript server, binary check, agent channels and the hosted MCP server). */
package FlowActivationCoreSelection {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: the extension starts, chooses its core, finds and checks the language server binary, starts the language server and the hosted MCP server and publishes the endpoints that the command line and the MCP bridge discover later.
        Traced through package.json activationEvents (workspaceContains for any .sysml or .kerml file, onCustomEditor sysml.diagram, onWebviewPanel sysml.requirements), src/extension.ts activate, src/client/core-setting.ts (coreSettingWarning, serverCandidates), src/client/index.ts (startRustClient: version check, Supervisor), src/client/supervisor.ts, src/agent-integration.ts (applyNow) and agent-channels.ts (planChannels), src/mcp/server-controller.ts, server.ts and discovery.ts, crates/sysml-ls/src/lib.rs (run_with, OnListen) and socket.rs, and crates/sysml-cli/src/discovery.rs.
        Binary selection: the setting sysml.core is deprecated and ignored (a value other than rust logs a warning); the Rust core is the only core. startRustClient looks for the binary in this order: the setting sysml.server.path, bin/sysml in the extension (the per-platform VSIX), and, in a development host only, target/release and target/debug of the repository; it runs sysml --version and requires the extension version, otherwise the server state becomes failed and an error offers the log. If no binary is found, an error with the install link is shown and activation stops: there is no TypeScript fallback and no platform-neutral VSIX.
        Agent channels: extension.ts creates AgentIntegration and calls apply, which reads sysml.agent.channels (planChannels), registers the language model tools, and, when the setting is both or mcp, makes the McpServerController start the hosted MCP server; startMcpServer listens on 127.0.0.1 with a random port and a bearer token and writes the discovery file in the same step. The server is not a separate later step.
        Discovery for outside clients, two mechanisms: the language server's on_listen callback, which the CLI passes in (sysml server, discovery.rs write_record), writes a record .sysml/server.json (pid, extension, version, socket) that sysml server status, sysml apply and sysml mcp read to reach a live server over its local socket; the MCP server hosted in the extension host writes ~/.sysml-editor/servers/HASH.json (port, bearer token, pid, workspace) that the stdio bridge reads. Both readers run later, when an agent or the command line starts, and are shown in flows FlowAgentSessionMcp and FlowHeadlessCheckCi, not here. */

    #Capability use case def StartEditor {
        doc /* The extension starts when a workspace holds SysML files, picks its core and publishes its endpoints. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        actor agent : AiAgent;
        objective { doc /* A running language server of the matching version with endpoints that the command line and agents find. */ }
    }

    part def StartEditorFlow {
        doc /* Action flow of StartEditor, in the order the code runs. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Activation and core selection, binary and bridge discovery"; }

        part vscode : VsCode;
        part files : WorkspaceFiles;
        part host : ExtensionHost {
            doc /* activate in src/extension.ts and the client in src/client. stepSelectCore logs the deprecated sysml.core value and finds the binary (core-setting.ts serverCandidates); stepCheckVersion runs sysml --version and compares it with the extension version (startRustClient, restart-policy.ts versionMatches), failing the server state on a mismatch; stepSupervise starts the server under the supervisor. */
            perform action stepActivate : ActivateExtension;
            perform action stepSelectCore : SelectCore;
            perform action stepCheckVersion : SuperviseServer;
            perform action stepSupervise : SuperviseServer;
        }
        part transport : ServerTransport {
            doc /* Opens the local socket and reports the endpoint to the on_listen callback (crates/sysml-ls/src/socket.rs, lib.rs). */
            perform action stepPublishServer : PublishServerEndpoint;
        }
        part backend : CliBackend {
            doc /* ServerDiscovery in crates/sysml-cli/src/discovery.rs: the on_listen callback that sysml server passes to the language server calls write_record, which writes .sysml/server.json. */
            perform action stepWriteRecord : WriteServerRecord;
        }
        part channels : AgentChannels {
            doc /* AgentIntegration in src/agent-integration.ts: applyNow plans the channels, registers the language model tools and has the controller start the hosted MCP server. */
            perform action stepPlan : PlanAgentChannels;
            perform action stepRegister : RegisterAgentChannels;
        }
        part server : McpServer {
            doc /* The hosted MCP server: the controller starts it (a node:http server on 127.0.0.1, random port, bearer token) and the same start writes the discovery file. */
            perform action stepStartMcp : ControlMcpServer;
            perform action stepPublishDiscovery : PublishMcpDiscovery;
        }

        part languageServer : LanguageServer { doc /* The language server process; carries the LSP port. */ }

        interface lspLink : LspLink connect host.lsp to languageServer.lsp;
        interface apiLink : VsCodeApiLink connect host.vscodeApi to vscode.api;
        interface mcpDiscovery : FileLink connect server.files to files.store;
        interface serverRecordFile : FileLink connect backend.files to files.store;

        first host.stepActivate then host.stepSelectCore;
        first host.stepSelectCore then host.stepCheckVersion;
        first host.stepCheckVersion then host.stepSupervise;
        first host.stepSupervise then transport.stepPublishServer;
        first transport.stepPublishServer then backend.stepWriteRecord;
        first backend.stepWriteRecord then channels.stepPlan;
        first channels.stepPlan then channels.stepRegister;
        first channels.stepRegister then server.stepStartMcp;
        first server.stepStartMcp then server.stepPublishDiscovery;

        /* Wire names: activation event, setting sysml.core, process spawn sysml server --stdio, record .sysml/server.json, vscode.lm.registerTool and registerMcpServerDefinitionProvider, file ~/.sysml-editor/servers/HASH.json. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgActivationEvent of ActivationEvent from vscode to host.stepActivate;
        message msgCoreSetting of CoreSetting from host.stepActivate to host.stepSelectCore;
        message msgServerBinary of ServerBinary from host.stepSelectCore to host.stepCheckVersion;
        message msgVersionChecked of ServerBinary from host.stepCheckVersion to host.stepSupervise;
        message msgSpawnServer of SysMLEditorLsp::'initialize' from host.stepSupervise to transport.stepPublishServer;
        message msgListening of ServerEndpoint from transport.stepPublishServer to backend.stepWriteRecord;
        message msgServerRecord of SysMLEditorFormats::ServerDiscoveryRecord from backend.stepWriteRecord to files;
        message msgChannelSetting of ChannelSetting from host.stepSupervise to channels.stepPlan;
        message msgChannelPlan of ChannelPlan from channels.stepPlan to channels.stepRegister;
        message msgRegisterTools of ToolRegistration from channels.stepRegister to vscode;
        message msgStartMcp of McpServerStart from channels.stepRegister to server.stepStartMcp;
        message msgMcpEndpoint of SysMLEditorFormats::McpDiscoveryRecord from server.stepStartMcp to server.stepPublishDiscovery;
        message msgMcpDiscoveryFile of SysMLEditorFormats::McpDiscoveryRecord from server.stepPublishDiscovery to files;

        first msgActivationEvent then msgCoreSetting;
        first msgCoreSetting then msgServerBinary;
        first msgServerBinary then msgVersionChecked;
        first msgVersionChecked then msgSpawnServer;
        first msgSpawnServer then msgListening;
        first msgListening then msgServerRecord;
        first msgServerRecord then msgChannelSetting;
        first msgChannelSetting then msgChannelPlan;
        first msgChannelPlan then msgRegisterTools;
        first msgRegisterTools then msgStartMcp;
        first msgStartMcp then msgMcpEndpoint;
        first msgMcpEndpoint then msgMcpDiscoveryFile;
    }
}
