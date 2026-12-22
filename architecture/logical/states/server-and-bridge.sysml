package StateServerAndBridge {
    private import ScalarValues::*;
    doc /* The state machines of the language server as the extension supervises it, and of the connection of the MCP bridge to the server that the editor hosts. */

    state def LanguageServerLifecycle {
        doc /* The life of the language server in a window: the extension starts it, it loads the workspace and answers, a crash starts it again with growing delays up to three times in 60 seconds, and the fourth crash leaves plain text editing until the user chooses Restart. */
        attribute crashesInWindow : Integer;
        entry action activateExtension : FnExtensionHost::Lifecycle::ActivateExtension;
        then starting;
        state starting {
            doc /* The extension has found the program and checked that it reports the version of the extension; it spawns sysml server --stdio and the language client has not finished its start-up exchange yet. */
            do action startClient : FnExtensionHost::Server::StartLanguageClient;
        }
        state running {
            doc /* The server answers the editor. It first loads the workspace and publishes the first problems, then serves requests until the client asks it to shut down. */
            entry action loadWorkspace : FnLanguageServer::Serving::RunLanguageServer;
            do action keepModelInStep : FnExtensionHost::Mirror::MirrorServerModel;
            exit action saveIdFiles : FnLanguageServer::Projects::KeepProjectIds;
        }
        state restarting {
            doc /* The server has exited by itself; the extension waits 0.5 s, 1 s or 2 s and then starts a new one, which receives the open text again. */
            do action waitAndRestart : FnExtensionHost::Server::SuperviseServer;
        }
        state failed {
            doc /* The extension does not run a server: either the program reports another version than the extension and is not started, or the server crashed four times within 60 seconds and is not restarted. The user gets Open log, and after crashes also Restart, and edits plain text without the model features. */
            do action offerRestart : FnExtensionHost::Server::SuperviseServer;
        }
        state stopped {
            doc /* The window is closing; the extension has stopped the server (shutdown, then exit) and released everything it owns. */
            entry action disposeExtension : FnExtensionHost::Lifecycle::DisposeExtension;
        }
        transition clientStarted first starting accept initializeAnswered then running;
        transition wrongVersion first starting accept versionMismatch then failed;
        transition startFailsAgain first starting accept serverExited if crashesInWindow <= 3 then restarting;
        transition startFailsForGood first starting accept serverExited if crashesInWindow > 3 then failed;
        transition crash first running accept serverExited if crashesInWindow <= 3 then restarting;
        transition crashesTooOften first running accept serverExited if crashesInWindow > 3 then failed;
        transition delayElapsed first restarting accept delayEnded then starting;
        transition userRestarts first failed accept restartChosen then starting;
        transition settingChanged first running accept serverOptionChanged then starting;
        transition closeWhileStarting first starting accept windowClosed then stopped;
        transition closeWhileRunning first running accept windowClosed then stopped;
        transition closeWhileRestarting first restarting accept windowClosed then stopped;
        transition closeWhileFailed first failed accept windowClosed then stopped;
    }

    state def McpBridgeConnection {
        doc /* The connection of the Node bridge to the MCP server that the editor hosts: it must find the server at its start, stays up when the server goes away, and finds the live server again on the next message of the agent, replaying the agent's start-up messages to it. */
        entry action searchForServer : FnMcpServer::Bridging::FindLiveServer;
        then searching;
        state searching {
            doc /* The bridge has started and reads the discovery record of the workspace to find the server. */
        }
        state connected {
            doc /* An upstream connection is open; each message of the agent is forwarded and each answer comes back. */
            do action forwardMessages : FnMcpServer::Bridging::BridgeMcpOverStdio;
        }
        state disconnected {
            doc /* The server went away or the last send failed; the bridge keeps running and waits for the next message of the agent. */
            do action keepRunning : FnMcpServer::Bridging::BridgeMcpOverStdio;
        }
        state reconnecting {
            doc /* The bridge looks for the live server of the workspace again, opens a new connection and replays the agent's initialize to it before it sends the waiting message. */
            do action findServerAgain : FnMcpServer::Bridging::FindLiveServer;
        }
        state closed {
            doc /* The bridge has ended: the agent closed its input, or no server could be found at the start. */
        }
        transition firstConnect first searching accept serverFound then connected;
        transition noServerAtStart first searching accept noServerFound then closed;
        transition upstreamLost first connected accept upstreamClosed then disconnected;
        transition sendFails first connected accept sendFailed then disconnected;
        transition nextMessage first disconnected accept agentMessage then reconnecting;
        transition reconnected first reconnecting accept initializeReplayed then connected;
        transition stillNoServer first reconnecting accept noServerFound then disconnected;
        transition agentLeavesConnected first connected accept agentClosedInput then closed;
        transition agentLeavesDisconnected first disconnected accept agentClosedInput then closed;
    }
}
