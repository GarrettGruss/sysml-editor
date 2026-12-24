package FlowActivation {
    private import Arch::*;
    private import DoDAF::*;
    private import ScalarValues::*;
    private import InterfacesL1::*;
    private import InnerMcpServer::*;
    private import Context::*;
    private import SystemStructure::*;
    private import CliStructure::Cli;
    private import LanguageServerStructure::LanguageServer;
    private import ExtensionHostStructure::ExtensionHost;
    private import McpServerStructure::Integration;
    private import McpServerStructure::HttpServer;
    private import McpServerStructure::NodeBridge;
    doc /* The flows that start the parts of the editor: the language server under the supervision of the extension, and the hosted MCP server that an agent's bridge finds. */

    #OperationalActivity use case def StartAndSuperviseLanguageServer {
        doc /* The modeler opens a window on a workspace and the editor starts its language server, shows its state, and starts it again if it stops. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : StartAndSuperviseLanguageServerFlow;
    }
    #UserFlow action def StartAndSuperviseLanguageServerFlow {
        doc /* The extension finds the sysml program and checks that it reports the version of the extension; a missing or foreign program is not started and the user gets a message. Otherwise it starts sysml server --stdio with the settings the server reads once; the server answers initialize, opens its local socket at once and the command publishes the discovery record, and only then loads the workspace, so that a command that comes in meanwhile finds the server and waits for it; the extension watches the server: when it stops by itself the extension starts it again with growing delays (see LanguageServerLifecycle). */
        attribute programIsUsable : Boolean;
        attribute serverStaysUp : Boolean;
        part modeler : Context::Modeler {
            perform action openWindow {
                doc /* The modeler opens a window on a folder with SysML files. */
            }
            perform action seeStatus {
                doc /* The modeler sees SysML running in the status bar and gets the language features, or sees the message. */
            }
        }
        part extensionHost : ExtensionHost {
            perform action checkVersion : FnExtensionHost::Server::CheckServerVersion {
                doc /* The extension looks for the sysml program (the setting sysml.server.path, the platform build in the package, or in a development window the cargo build), runs it with --version and compares the answer with its own version. */
            }
            perform action refuseProgram : FnExtensionHost::Server::CheckServerVersion {
                doc /* No program, or one of another version: the server is not started, the status bar says so, and the user gets the install link or Open log. */
            }
            perform action startClient : FnExtensionHost::Server::StartLanguageClient {
                doc /* The extension passes the settings the server reads once, spawns sysml server --stdio and opens the language client on it. */
            }
            perform action watchServer : FnExtensionHost::Server::SuperviseServer {
                doc /* The extension watches the server process and its state. */
            }
            perform action restartWithDelay : FnExtensionHost::Server::SuperviseServer {
                doc /* The server stopped by itself: the extension waits 0.5, 1 or 2 seconds and starts it again, up to three times in 60 seconds. */
            }
        }
        part cli : Cli {
            perform action runServerCommand : FnCli::Servers::RunServerCommand {
                doc /* The command sysml server runs the language server inside its own process on standard input and output. */
            }
            perform action publishRecord : FnCli::Access::WriteServerRecord {
                doc /* Once the socket listens the command writes the discovery record of the workspace: process, socket, version. A second server at the same moment keeps a record of its own name, and no server removes the record of another; each removes its own when it leaves. */
            }
        }
        part languageServer : LanguageServer {
            perform action answerInitialize : FnLanguageServer::Serving::RunLanguageServer {
                doc /* The server takes the options of the client and answers initialize at once, before any file is loaded; the client may ask for the model and is answered when the files are there. */
            }
            perform action loadWorkspace : FnLanguageServer::Serving::RunLanguageServer {
                doc /* After the socket and its record are there, the server loads the files of the workspace folders and indexes them; this can take seconds for a large workspace, and the record is written again with the projects it found. */
            }
            perform action openSocket : FnLanguageServer::Sockets::ListenOnLocalSocket {
                doc /* Before it loads any file, the server opens a socket for the user only (a named pipe with a time limit on Windows), on which sysml mcp and the command line reach it and wait for the model. */
            }
        }
        first start then modeler.openWindow;
        succession flow openedFolder of ContextInterfaces::UserAction from modeler.openWindow to extensionHost.checkVersion {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        decide programCheck;
        first extensionHost.checkVersion then programCheck;
        first programCheck if programIsUsable then extensionHost.startClient;
        first programCheck if not programIsUsable then extensionHost.refuseProgram;
        succession flow spawnServer of CommandArguments from extensionHost.startClient to cli.runServerCommand {
            @Via { interfaceName = "commandLineInvocation"; }
        }
        succession flow runServer of ServerStartRequest from cli.runServerCommand to languageServer.answerInitialize {
            @Via { interfaceName = "cliServerCalls"; }
        }
        first languageServer.answerInitialize then languageServer.openSocket;
        first languageServer.openSocket then languageServer.loadWorkspace;
        succession flow socketListens of ServerListening from languageServer.openSocket to cli.publishRecord {
            @Via { interfaceName = "cliServerCalls"; }
        }
        succession flow serverReady of LspReply from languageServer.answerInitialize to extensionHost.watchServer {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        decide serverCheck;
        first extensionHost.watchServer then serverCheck;
        first serverCheck if serverStaysUp then modeler.seeStatus;
        first serverCheck if not serverStaysUp then extensionHost.restartWithDelay;
        flow statusShown of ContextInterfaces::ScreenUpdate from extensionHost.watchServer to modeler.seeStatus {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        succession flow messageShown of ContextInterfaces::ScreenUpdate from extensionHost.refuseProgram to modeler.seeStatus {
            @Via { interfaceName = "modelerWorkbench"; }
        }
        first cli.publishRecord then done;
        first extensionHost.restartWithDelay then done;
        first modeler.seeStatus then done;
    }
    part def StartAndSuperviseLanguageServerSequence {
        doc /* The order of the messages from the start of the extension to a server that answers: initialize is answered first; the socket opens and its record is published before the files are loaded. */
        part extensionHost : ExtensionHost;
        part cli : Cli;
        part languageServer : LanguageServer;
        message spawnServer of CommandArguments from extensionHost to cli;
        message runServer of ServerStartRequest from cli to languageServer;
        message serverReady of LspReply from languageServer to extensionHost;
        message socketListens of ServerListening from languageServer to cli;
    }

    #OperationalActivity use case def DiscoverMcpBridge {
        doc /* An AI agent starts the Node bridge and it finds the MCP server that the open editor hosts for the workspace. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        perform action steps : DiscoverMcpBridgeFlow;
    }
    #UserFlow action def DiscoverMcpBridgeFlow {
        doc /* The editor starts a loopback server with a secret token and writes a record that names its port. The bridge reads the records of the workspace itself, drops the ones whose process is gone, and connects to the live server; with no live server it says that VS Code must be open, and with several editor windows (not folders: one window with several folders counts once) it asks for --workspace. */
        attribute recordIsLive : Boolean;
        part aiAgent : Context::AiAgent {
            perform action startBridge {
                doc /* The agent starts the bridge program that its configuration names. */
            }
        }
        part integration : Integration {
            perform action startHostedServer : FnMcpServer::AgentHosting::RegisterHostedMcpServer {
                doc /* The extension starts the hosted server for the workspace folders when the agent channels setting allows it, and stops it with the window. */
            }
        }
        part httpServer : HttpServer {
            perform action orderStartAndStop : FnMcpServer::Hosting::SequenceServerStartStop {
                doc /* The server orders its start and stop, so that a stop that comes in during a slow start leaves no server and no record behind. */
            }
            perform action listenOnLoopback : FnMcpServer::Hosting::ServeMcpTools {
                doc /* The server listens on the loopback address with a secret token. */
            }
            perform action writeRecord : FnMcpServer::Hosting::PublishServerDiscovery {
                doc /* The server writes the record with port, token and process for the workspace folder, readable by its owner only. */
            }
            perform action acceptConnection : FnMcpServer::Hosting::ServeMcpTools {
                doc /* The server accepts the call only from the loopback address, with the right host name and the token, and not from a browser. */
            }
            perform action sendGuides : FnMcpServer::Hosting::ServeAgentGuides {
                doc /* On initialize and on the list of prompts the server gives its instructions and the bundled skills. */
            }
        }
        part nodeBridge : NodeBridge {
            perform action forwardMessages : FnMcpServer::Bridging::BridgeMcpOverStdio {
                doc /* With a live server found, the bridge reads the agent's messages on standard input and forwards each to the server over HTTP. */
            }
            perform action lookForServer : FnMcpServer::Bridging::FindLiveServer {
                doc /* The bridge looks for the server first: it reads the records, deletes those of dead processes, and picks the one of the workspace, before it reads a single message. */
            }
            perform action sayNoEditorIsOpen : FnMcpServer::Bridging::FindLiveServer {
                doc /* No live record: the bridge prints that VS Code must be open on the workspace, or that several editors are open and --workspace must name one, and exits before it reads a message. */
            }
        }
        first start then integration.startHostedServer;
        succession flow hostOptions of McpHostOptions from integration.startHostedServer to httpServer.orderStartAndStop {
            @Via { interfaceName = "mcpServerHosting"; }
        }
        first httpServer.orderStartAndStop then httpServer.listenOnLoopback;
        first httpServer.listenOnLoopback then httpServer.writeRecord;
        first httpServer.writeRecord then aiAgent.startBridge;
        succession flow startedByAgent of ToolCall from aiAgent.startBridge to nodeBridge.lookForServer {
            @Via { interfaceName = "agentToolBridge"; }
        }
        succession flow discoveryRecord of McpDiscoveryRecord from httpServer.writeRecord to nodeBridge.lookForServer {
            @Via { interfaceName = "hostedServerLink"; }
        }
        decide recordCheck;
        first nodeBridge.lookForServer then recordCheck;
        first recordCheck if recordIsLive then nodeBridge.forwardMessages;
        first recordCheck if not recordIsLive then nodeBridge.sayNoEditorIsOpen;
        succession flow openConnection of ToolCall from nodeBridge.forwardMessages to httpServer.acceptConnection {
            @Via { interfaceName = "hostedServerLink"; }
        }
        first httpServer.acceptConnection then httpServer.sendGuides;
        first httpServer.sendGuides then done;
        first nodeBridge.sayNoEditorIsOpen then done;
    }
    part def DiscoverMcpBridgeSequence {
        doc /* The order of the steps: the editor publishes the record before the bridge looks for it, and the bridge connects only to a record that is alive. */
        part integration : Integration;
        part httpServer : HttpServer;
        part nodeBridge : NodeBridge;
        message hostOptions of McpHostOptions from integration to httpServer;
        message discoveryRecord of McpDiscoveryRecord from httpServer to nodeBridge;
        message openConnection of ToolCall from nodeBridge to httpServer;
    }
}
