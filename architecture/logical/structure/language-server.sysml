/* Structure of the LanguageServer: level 3 subcomponents, ports and their code. */
package StructureLanguageServer {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of LanguageServer and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- ServerTransport ---- */
    #System part def SocketListener {
        doc /* Listens on a local socket (Unix socket) so socket clients such as sysml mcp share the model, and reports the endpoint to the on_listen callback, which writes the discovery record (WriteServerRecord, ServerDiscovery).
            Code: crates/sysml-ls/src/socket.rs. */
        perform action publish : PublishServerEndpoint;
        port fromWorkspaceHub : ~CallPort;
    }
    #System part def WindowsPipeTransport {
        doc /* The Windows named-pipe listener and client connect that replace the Unix socket on Windows.
            Code: crates/sysml-ls/src/winpipe.rs. */
        perform action listenPipe : ListenOnWindowsPipe;
    }

}
