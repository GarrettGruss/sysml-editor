/* State machines. Owner: B5. */
package SysMLEditorStates {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import DoDAF::*;

    doc /* State machines of the language server lifecycle, a diagram document (clean, dirty, saving, saved, stale) and the MCP bridge connection. Each machine names its owner component and the code that implements it; each signal is the event that code reacts to. See CONVENTIONS.md, section State machine. */

    /* ================= Language server lifecycle ================= */

    item def StartRequestSignal { doc /* The extension starts the server: activation with sysml.core rust or compare, the Restart action after a failure, or a change of a setting the server reads only at initialization (Supervisor.start). */ }
    item def VersionCheckedSignal { doc /* sysml --version printed the version of the extension (versionMatches in restart-policy.ts). */ }
    item def VersionMismatchSignal { doc /* sysml --version failed or named another version; the extension shows an error and does not start the server. */ }
    item def InitializeAnsweredSignal { doc /* The server answered the LSP initialize request and the client sent initialized (LanguageClient.start resolved; crates/sysml-ls/src/lib.rs conn.initialize). */ }
    item def WorkspaceLoadedSignal { doc /* The server loaded and indexed the project files, published the first diagnostics and entered serve_loop; it now answers requests, and model/documents can be fetched. */ }
    item def ServerExitedSignal { doc /* The server process or its connection ended unexpectedly (the closed handler of the client, or start failed) and fewer than four crashes happened in 60 seconds (RestartPolicy.onCrash returned restart). */ }
    item def CrashLimitSignal { doc /* The fourth crash within 60 seconds (RestartPolicy.onCrash returned giveUp). */ }
    item def RestartTimerSignal { doc /* The backoff delay passed: 500 ms, then 1 s, then 2 s (Supervisor.closed sets the timer). */ }
    item def ShutdownSignal { doc /* The extension deactivates: Supervisor.dispose stops the client; the server saves the ID sidecar on shutdown and exit. */ }

    state def LanguageServerLifecycle {
        doc /* Lifecycle of the language server as the extension supervises it (src/client/supervisor.ts, restart-policy.ts, index.ts startRustClient), refined with the server's own start-up (crates/sysml-ls/src/lib.rs run_with, serve_loop). The extension tracks five states (starting, running, restarting, failed, stopped) and shows them in the status bar; initialising and indexing split the extension's starting and running around the LSP handshake and the server's workspace load. Owner: ExtensionHost (the Supervisor); the server side is LspRouter. After a failure the extension keeps plain text editing without the custom features. */
        entry; then stopped;

        state stopped {
            doc /* No server. Initial state, and the state after deactivation. */
        }
        state starting {
            doc /* Supervisor state starting: the binary is found (sysml.server.path, bin/sysml, development builds) and its version is checked, then the process is spawned as sysml server --stdio. */
            entry action spawn : SuperviseServer;
        }
        state initialising {
            doc /* The LSP initialize handshake: the server reads the roots, the initialization options (exclude, libraryPaths, ignoreManifest, reverse requests, trust) and its capabilities. */
        }
        state indexing {
            doc /* The server loads the project files (nearest sysml.toml and dependencies), parses, resolves and validates them, reconciles the element IDs, listens on the local socket and writes its discovery record, then publishes the first diagnostics. */
            entry action load : HoldWorkspace;
        }
        state ready {
            doc /* Supervisor state running: serve_loop answers requests, applies document changes, reloads watched files after a debounce and sends model/changed. */
            entry action serve : RouteLspRequest;
        }
        state restarting {
            doc /* Supervisor state restarting: the process exited; the client waits for the backoff delay and then starts a new server, which re-reads the open buffers. */
        }
        state failed {
            doc /* Supervisor state failed: a version mismatch, or more than three crashes in 60 seconds. The extension offers Open log and Restart. */
        }

        transition first stopped accept StartRequestSignal then starting;
        transition first starting accept VersionCheckedSignal then initialising;
        transition first starting accept VersionMismatchSignal then failed;
        transition first initialising accept InitializeAnsweredSignal then indexing;
        transition first initialising accept ServerExitedSignal then restarting;
        transition first initialising accept CrashLimitSignal then failed;
        transition first indexing accept WorkspaceLoadedSignal then ready;
        transition first indexing accept ServerExitedSignal then restarting;
        transition first indexing accept CrashLimitSignal then failed;
        transition first ready accept ServerExitedSignal then restarting;
        transition first ready accept CrashLimitSignal then failed;
        transition first ready accept StartRequestSignal then starting;
        transition first restarting accept RestartTimerSignal then starting;
        transition first failed accept StartRequestSignal then starting;
        transition first starting accept ShutdownSignal then stopped;
        transition first ready accept ShutdownSignal then stopped;
        transition first restarting accept ShutdownSignal then stopped;
        transition first failed accept ShutdownSignal then stopped;
    }

    /* ================= Diagram document ================= */

    item def DiagramOpenedSignal { doc /* The file was read and parsed (DiagramState.load with a document). */ }
    item def DiagramUnparsedSignal { doc /* The file does not parse: the editor shows an error page, nothing is rewritten, saving is refused (decideSave returns unparsed). */ }
    item def UserEditSignal { doc /* One undoable edit of the diagram file: layout, style, nodes added or removed (DiagramState.apply raises the version). */ }
    item def UndoToSavedSignal { doc /* Undo or redo returned the version to the last saved one, so the document is not dirty any more. */ }
    item def SaveRequestedSignal { doc /* The user saves (saveCustomDocument); for a new diagram this is the first write (saveNew). */ }
    item def WriteDoneSignal { doc /* The file was written and the document marked saved (DiagramState.markSaved). */ }
    item def WriteFailedSignal { doc /* The write failed; the document keeps its unsaved changes. */ }
    item def DiskChangedSignal { doc /* The file changed on disk behind an open, unmodified document: it is reloaded (noteExternalChange returns reload). */ }
    item def DiskConflictSignal { doc /* The file changed on disk while the document has unsaved changes (noteExternalChange returns conflict, or decideSave finds a different disk text). */ }
    item def ConflictResolvedSignal { doc /* The user chose Overwrite or Revert to file on disk in the modal warning. */ }
    item def OverwriteChosenSignal { doc /* The user chose Overwrite: the save goes on. */ }
    item def ModelChangedSignal { doc /* The model changed (the read index fired onDidChange): the open diagram schedules a refresh after REFRESH_DEBOUNCE_MS. */ }
    item def RefreshDoneSignal { doc /* The refresh re-resolved the references, followed renames and moves (followRename writes them at once for a clean document) and sent a new render to the webview. */ }
    item def RevertSignal { doc /* The user reverts the document (revertCustomDocument): it is reloaded from disk. */ }

    state def DiagramDocumentLifecycle {
        doc /* Lifecycle of one open .sysmld document (src/diagram/session.ts DiagramState, diagram-editor.ts saveCustomDocument, revertCustomDocument and the refresh after a model change). The dirty flag is version != savedVersion. A model edit never writes or dirties a diagram document: a clean document that a model edit forces to change is written at once, a dirty one keeps the change in memory with its own edits. Layout merges (layoutChanged) do not change state. Owner: DiagramHost. The states clean and saved are the same in the code (version equals savedVersion); the machine keeps them apart to show a document as opened and a document the user saved. */
        entry; then opening;

        state opening {
            doc /* The file is being read; a backup is restored first when VS Code kept one (hot exit). */
        }
        state errorPage {
            doc /* The file is not a valid diagram: the page offers Open as Text; the file is never rewritten. */
        }
        state clean {
            doc /* Opened and unchanged: no unsaved change, the render matches the document. */
        }
        state dirty {
            doc /* Unsaved edits: VS Code shows the dot on the tab; hot exit backs the text up (backupCustomDocument). */
        }
        state saving {
            doc /* The file is being written (writeOwn); the document's own write must not look like an external change. */
            entry action write : SerializeDiagram;
        }
        state conflicted {
            doc /* The disk text differs from the text the document last read or wrote while it has unsaved changes: the user must choose Overwrite or Revert. */
        }
        state saved {
            doc /* Written by this session: the dirty flag is cleared, the disk text equals the document text. */
        }
        state stale {
            doc /* The model changed and the drawn diagram is behind it until the debounced refresh runs; edits sent from the webview with an older generation are dropped. */
        }

        transition first opening accept DiagramOpenedSignal then clean;
        transition first opening accept DiagramUnparsedSignal then errorPage;
        transition first clean accept UserEditSignal then dirty;
        transition first saved accept UserEditSignal then dirty;
        transition first stale accept UserEditSignal then dirty;
        transition first dirty accept UndoToSavedSignal then clean;
        transition first dirty accept SaveRequestedSignal then saving;
        transition first saving accept WriteDoneSignal then saved;
        transition first saving accept WriteFailedSignal then dirty;
        transition first saving accept DiskConflictSignal then conflicted;
        transition first dirty accept DiskConflictSignal then conflicted;
        transition first conflicted accept OverwriteChosenSignal then saving;
        transition first conflicted accept RevertSignal then clean;
        transition first dirty accept RevertSignal then clean;
        transition first clean accept DiskChangedSignal then clean;
        transition first saved accept DiskChangedSignal then clean;
        transition first clean accept ModelChangedSignal then stale;
        transition first saved accept ModelChangedSignal then stale;
        transition first stale accept RefreshDoneSignal then clean;
    }

    /* ================= MCP bridge connection ================= */

    item def BridgeStartedSignal { doc /* The agent started the stdio bridge (runBridge calls Bridge.open). */ }
    item def ServerFoundSignal { doc /* resolveServer found a live server in the discovery files and the HTTP transport started. */ }
    item def NoServerSignal { doc /* No live server for the workspace, or several and none chosen: the message VS Code must be open on this workspace; at start the bridge exits with code 1. */ }
    item def UpstreamLostSignal { doc /* The HTTP connection closed or failed, or a send failed (Upstream onclose or onerror); the bridge keeps running. */ }
    item def ClientMessageSignal { doc /* The agent sent another message while the bridge had no upstream (Bridge.fromClient). */ }
    item def ReplayDoneSignal { doc /* The new server answered the replayed initialize; the bridge sent initialized, refreshed the tool and prompt lists and now sends the waiting message. */ }
    item def ReconnectFailedSignal { doc /* Resolving or replaying failed twice for one message: the agent gets a JSON-RPC error and the bridge waits for the next message. */ }
    item def StdioClosedSignal { doc /* The agent closed the stdio streams (stdio.onclose): the bridge closes the upstream and exits with code 0. */ }

    state def McpBridgeConnection {
        doc /* Connection of the stdio bridge an agent starts to the MCP server of its workspace (src/mcp/bridge-core.ts Bridge, bridge-main.ts, discovery.ts). A restart of the editor, or a second window on the workspace, changes the port and token; the bridge finds the new server on the next message and replays the client's initialize, so the agent does not restart. Owner: McpBridge. */
        entry; then closed;

        state closed {
            doc /* No upstream and no process: before start, and after the agent closed stdio or the first connect failed. */
        }
        state discovering {
            doc /* Reading the discovery files of the workspace (~/.sysml-editor/servers) and choosing a live server by the workspace argument or the working folder; entries whose process is gone are ignored. */
            entry action resolve : BridgeMcp;
        }
        state connected {
            doc /* Messages flow: stdio from the agent to HTTP POST /mcp with the bearer token, and responses back. */
        }
        state disconnected {
            doc /* The upstream is gone; the bridge process keeps running and waits for the next client message. */
        }
        state reconnecting {
            doc /* Resolving the server again and replaying initialize and notifications/initialized to the new server, which has no session. */
        }

        transition first closed accept BridgeStartedSignal then discovering;
        transition first discovering accept ServerFoundSignal then connected;
        transition first discovering accept NoServerSignal then closed;
        transition first connected accept UpstreamLostSignal then disconnected;
        transition first disconnected accept ClientMessageSignal then reconnecting;
        transition first reconnecting accept ReplayDoneSignal then connected;
        transition first reconnecting accept ReconnectFailedSignal then disconnected;
        transition first connected accept StdioClosedSignal then closed;
        transition first disconnected accept StdioClosedSignal then closed;
    }
}
