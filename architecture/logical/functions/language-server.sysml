package FnLanguageServer {
    private import Arch::*;
    private import DoDAF::*;
    doc /* The functions of LanguageServer, grouped by capability. Each function is performed by exactly one component, which names it in a perform line. */

    package Serving {
        doc /* Functions of ServerLoop about serving. */
        #SystemFunction action def RunLanguageServer {
            doc /* Start the server on stdio, index the workspace folders and answer requests until the client leaves. */
        }
        #SystemFunction action def ApplyEditorTextChanges {
            doc /* Take the editor's opened, changed and closed text as the newest version of each file. */
        }
        #SystemFunction action def PublishDiagnostics {
            doc /* Send the problems of each changed file to the editor. */
        }
        #SystemFunction action def AnswerLanguageQuery {
            doc /* Answer hover, completion, definition, references, rename, symbols and inlay hints. */
        }
        #SystemFunction action def AnswerModelRequest {
            doc /* Answer model/tree, model/element, model/validate and model/documents and announce model/changed. */
        }
        #SystemFunction action def RunToolRequest {
            doc /* Answer sysml/tool and sysml/applyOps by running tools or operations on the live model. */
        }
    }

    package Projects {
        doc /* Functions of ProjectState about projects. */
        #SystemFunction action def RouteFileToProject {
            doc /* Decide which project a file or a tool call belongs to. */
        }
        #SystemFunction action def KeepProjectIds {
            doc /* Keep each project's ID file in step with its files. */
        }
    }

    package Planning {
        doc /* Functions of PlanService about planning. */
        #SystemFunction action def PlanEditIntent {
            doc /* Turn an edit intent from the client into a plan of text edits. */
        }
        #SystemFunction action def ServeDiagramModel {
            doc /* Answer a diagram request from the live model. */
        }
    }

    package Formatting {
        doc /* Functions of FormatService about formatting. */
        #SystemFunction action def AnswerFormatRequest {
            doc /* Compute the format edits of a file, a range or all project files. */
        }
    }

    package Following {
        doc /* Functions of FollowService about following. */
        #SystemFunction action def FollowIntoDependents {
            doc /* Find the dependent projects and plan the change in each. */
        }
    }

    package Sockets {
        doc /* Functions of SocketHub about sockets. */
        #SystemFunction action def ListenOnLocalSocket {
            doc /* Open the socket and accept local clients. */
        }
        #SystemFunction action def ServeSocketClient {
            doc /* Answer a socket client's requests on the live model. */
        }
        #SystemFunction action def RelayReverseRequest {
            doc /* Pass a request for the editor from the server to the extension and bring back the answer. */
        }
    }

    package Snapshots {
        doc /* Functions of DocumentsSnapshot about snapshots. */
        #SystemFunction action def SnapshotWorkspaceModel {
            doc /* Build the same payload as the server from files on disk. */
        }
    }
}
