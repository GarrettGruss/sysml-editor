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
        doc /* The modeler opens a window on a workspace and the editor starts its language server, shows its model, and starts it again if it stops. */
        subject editor : SysMLEditor;
        actor modeler : Modeler;
        perform action steps : StartAndSuperviseLanguageServerFlow;
    }
    #UserFlow action def StartAndSuperviseLanguageServerFlow {
        doc /* The extension finds the sysml program, starts it as sysml server --stdio with the settings the server reads once, the server loads the workspace and opens its local socket, the command publishes the discovery record, and the extension reads the projects; when the server stops by itself the extension starts it again with growing delays. */
        attribute binaryFound : Boolean;
        attribute serverStaysUp : Boolean;
        part extensionHost : ExtensionHost {
            perform action activate : FnExtensionHost::Lifecycle::ActivateExtension;
            perform action findBinary : FnExtensionHost::Server::LocateServerBinary;
            perform action showInstallLink : FnExtensionHost::Server::LocateServerBinary;
            perform action passSettings : FnExtensionHost::Server::PassServerOptions;
            perform action startClient : FnExtensionHost::Server::StartLanguageClient;
            perform action readProjects : FnExtensionHost::Server::ReadServerProjects;
            perform action mirrorModel : FnExtensionHost::Mirror::MirrorServerModel;
            perform action restartWithDelay : FnExtensionHost::Server::SuperviseServer;
        }
        part cli : Cli {
            perform action runServerCommand : FnCli::Servers::RunServerCommand;
            perform action publishRecord : FnCli::Access::WriteServerRecord;
        }
        part languageServer : LanguageServer {
            perform action loadWorkspace : FnLanguageServer::Serving::RunLanguageServer;
            perform action openSocket : FnLanguageServer::Sockets::ListenOnLocalSocket;
        }
        first start then extensionHost.activate;
        first extensionHost.activate then extensionHost.findBinary;
        decide binaryCheck;
        first extensionHost.findBinary then binaryCheck;
        first binaryCheck if binaryFound then extensionHost.passSettings;
        first binaryCheck if not binaryFound then extensionHost.showInstallLink;
        first extensionHost.passSettings then extensionHost.startClient;
        flow spawnServer of CommandArguments from extensionHost.startClient to cli.runServerCommand {
            @Via { interfaceName = "commandLineInvocation"; }
        }
        flow runServer of ServerStartRequest from cli.runServerCommand to languageServer.loadWorkspace {
            @Via { interfaceName = "cliServerCalls"; }
        }
        first languageServer.loadWorkspace then languageServer.openSocket;
        flow socketListens of ServerListening from languageServer.openSocket to cli.publishRecord {
            @Via { interfaceName = "cliServerCalls"; }
        }
        flow serverReady of LspReply from languageServer.openSocket to extensionHost.readProjects {
            @Via { interfaceName = "languageServerProtocol"; }
        }
        first extensionHost.readProjects then extensionHost.mirrorModel;
        decide serverCheck;
        first extensionHost.mirrorModel then serverCheck;
        first serverCheck if serverStaysUp then done;
        first serverCheck if not serverStaysUp then extensionHost.restartWithDelay;
        first cli.publishRecord then done;
        first extensionHost.restartWithDelay then done;
        first extensionHost.showInstallLink then done;
    }
    part def StartAndSuperviseLanguageServerSequence {
        doc /* The order of the messages from the start of the extension to a server that answers. */
        part extensionHost : ExtensionHost;
        part cli : Cli;
        part languageServer : LanguageServer;
        message spawnServer of CommandArguments from extensionHost to cli;
        message runServer of ServerStartRequest from cli to languageServer;
        message socketListens of ServerListening from languageServer to cli;
        message serverReady of LspReply from languageServer to extensionHost;
    }

    #OperationalActivity use case def DiscoverMcpBridge {
        doc /* An AI agent starts the Node bridge and it finds the MCP server that the open editor hosts for the workspace. */
        subject editor : SysMLEditor;
        actor aiAgent : AiAgent;
        perform action steps : DiscoverMcpBridgeFlow;
    }
    #UserFlow action def DiscoverMcpBridgeFlow {
        doc /* The editor starts a loopback server with a secret token and writes a record that names its port; the bridge reads the record of the workspace and connects to that server, and refuses with a clear message when no editor is open or the record is stale. */
        attribute recordIsLive : Boolean;
        part integration : Integration {
            perform action chooseChannels : FnMcpServer::AgentHosting::RegisterAgentChannels;
            perform action startHostedServer : FnMcpServer::AgentHosting::RegisterHostedMcpServer;
        }
        part httpServer : HttpServer {
            perform action orderStartAndStop : FnMcpServer::Hosting::SequenceServerStartStop;
            perform action readToolContract : FnMcpServer::Hosting::LoadToolContract;
            perform action listenOnLoopback : FnMcpServer::Hosting::ServeMcpTools;
            perform action writeRecord : FnMcpServer::Hosting::PublishServerDiscovery;
            perform action acceptBridge : FnMcpServer::Hosting::ServeAgentGuides;
        }
        part nodeBridge : NodeBridge {
            perform action startBridge : FnMcpServer::Bridging::BridgeMcpOverStdio;
            perform action readRecord : FnMcpServer::Bridging::FindLiveServer;
            perform action sayNoEditorIsOpen : FnMcpServer::Bridging::FindLiveServer;
        }
        first start then integration.chooseChannels;
        first integration.chooseChannels then integration.startHostedServer;
        flow hostOptions of McpHostOptions from integration.startHostedServer to httpServer.orderStartAndStop {
            @Via { interfaceName = "mcpServerHosting"; }
        }
        first httpServer.orderStartAndStop then httpServer.readToolContract;
        first httpServer.readToolContract then httpServer.listenOnLoopback;
        first httpServer.listenOnLoopback then httpServer.writeRecord;
        first nodeBridge.startBridge then nodeBridge.readRecord;
        flow discoveryRecord of McpDiscoveryRecord from httpServer.writeRecord to nodeBridge.readRecord {
            @Via { interfaceName = "hostedServerLink"; }
        }
        decide recordCheck;
        first nodeBridge.readRecord then recordCheck;
        first recordCheck if recordIsLive then httpServer.acceptBridge;
        first recordCheck if not recordIsLive then nodeBridge.sayNoEditorIsOpen;
        flow openConnection of ToolCall from nodeBridge.readRecord to httpServer.acceptBridge {
            @Via { interfaceName = "hostedServerLink"; }
        }
        flow staleRecord of McpDiscoveryRecord from httpServer.writeRecord to nodeBridge.sayNoEditorIsOpen {
            @Via { interfaceName = "hostedServerLink"; }
        }
        first httpServer.acceptBridge then done;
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
