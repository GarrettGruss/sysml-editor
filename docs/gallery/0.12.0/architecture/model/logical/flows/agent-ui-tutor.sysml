/* User flow: agent UI control and tutor. */
package FlowAgentUiTutor {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import SysMLEditorComponents::*;
    private import SysMLEditorSystemContext::*;
    private import DoDAF::*;

    doc /* Use case and action flow for: an agent drives the editor's user interface and teaches the user step by step.
        Traced through src/agent-ui-driver.ts (VsCodeUiDriver: command, gesture, screenshot, highlight, waitForUser, the userEvents list), src/command-events.ts (registerCommand records every sysml.* command that runs, for sysml_ui_wait_for_user), src/ui-gestures.ts, src/agent-tools/ui-tools.ts (the sysml_ui_* tools), src/webview/shared (the highlight drawn in a webview) and the diagram webview messages testGesture, highlight, exportPng.
        The sysml_ui_* tools are served in the extension, never by the language server (tool-routing.ts: isLocalTool). sysml_ui_command runs one allowlisted editor command (the contributed sysml.* commands) and answers any quick pick or input box that opens (sysml_ui_answer); sysml_ui_diagram and sysml_ui_requirements replay a gesture in the webview (the same code path as the user's pointer); sysml_ui_tree and sysml_ui_state read and drive the Model view; sysml_ui_screenshot returns an image of a webview. The tutor uses sysml_ui_highlight to draw a callout on an element and sysml_ui_wait_for_user to wait until the user clicks or runs a command; user events are kept as kinds and ids only, and the agent's own actions are skipped. The tools work only when the user has turned them on in user settings (sysml.agent.uiControl for control, sysml.agent.tutor for the tutor; a workspace setting cannot enable them) and the workspace is trusted. The agent reaches these tools through the MCP bridge as in flow FlowAgentSessionMcp; the bridge and server hops are shown once and repeat for every tool call. The webview side shown here is the diagram webview; the requirements webview answers the same way. */

    #Capability use case def DriveEditorUi {
        doc /* An agent runs editor commands, replays gestures, takes screenshots and teaches the user with highlights and waits. */
        subject editor : SysMLEditor;
        actor agent : AiAgent;
        actor modeler : Modeler;
        objective { doc /* The user sees the agent's actions in the real editor and is guided, one highlighted step at a time. */ }
    }

    part def DriveEditorUiFlow {
        doc /* Action flow of DriveEditorUi. Steps are nested performs, so they are not counted as top-level functions. */
        @UserFlow { title = "Agent UI control and tutor"; }

        part agent : AiAgent;
        part person : Modeler;
        part vscode : VsCode;
        part bridge : McpBridge { perform action stepBridge : BridgeMcp; }
        part server : McpServer { perform action stepServe : ServeMcpSession; }
        part uiDriver : UiDriver {
            doc /* VsCodeUiDriver and the sysml_ui_* handlers. */
            perform action stepCommand : SysMLEditorMcp::sysml_ui_command;
            perform action stepGestureTool : SysMLEditorMcp::sysml_ui_diagram;
            perform action stepScreenshot : SysMLEditorMcp::sysml_ui_screenshot;
            perform action stepHighlightTool : SysMLEditorMcp::sysml_ui_highlight;
            perform action stepWait : SysMLEditorMcp::sysml_ui_wait_for_user;
        }
        part interaction : DiagramInteraction { perform action stepGesture : HandleDiagramGesture; }
        part renderer : DiagramRenderer { perform action stepExportImage : ExportDiagramImage; }
        part highlighter : WebviewHighlighter { perform action stepHighlight : HighlightElement; }


        interface agentMcp : McpLink connect agent.mcp to bridge.agent;
        interface bridgeLink : McpHttpLink connect bridge.server to server.mcp;
        interface modelerUi : UiLink connect person.ui to vscode.ui;

        first bridge.stepBridge then server.stepServe;
        first server.stepServe then uiDriver.stepCommand;
        first uiDriver.stepCommand then uiDriver.stepGestureTool;
        first uiDriver.stepGestureTool then interaction.stepGesture;
        first interaction.stepGesture then uiDriver.stepScreenshot;
        first uiDriver.stepScreenshot then renderer.stepExportImage;
        first renderer.stepExportImage then uiDriver.stepHighlightTool;
        first uiDriver.stepHighlightTool then highlighter.stepHighlight;
        first highlighter.stepHighlight then uiDriver.stepWait;

        /* Wire names: tools/call sysml_ui_command, executeCommand, postMessage testGesture, exportPng and pngResult, postMessage highlight, then the user's click recorded as a user event and returned by sysml_ui_wait_for_user. Every agent tool call goes from the agent through the stdio bridge and the hosted MCP server to the handler in the UI driver, as the code does (bridge-main.ts, server.ts, tool-routing.ts); the replies return the same way. Every step of the action flow is the target of a message; the messages are in step order (first ... then), a step inside one part is a message from the part to itself, and each payload is the item or format def of the data that moves. */
        message msgCommandCall of SysMLEditorMcp::McpToolsCall from agent to bridge.stepBridge;
        message msgCommandForward of SysMLEditorMcp::McpToolsCall from bridge.stepBridge to server.stepServe;
        message msgCommandTool of ToolCall from server.stepServe to uiDriver.stepCommand;
        message msgRunCommand of VsCodeCommandCall from uiDriver.stepCommand to vscode;
        message msgGestureCall of SysMLEditorMcp::McpToolsCall from agent to bridge.stepBridge;
        message msgGestureForward of SysMLEditorMcp::McpToolsCall from bridge.stepBridge to server.stepServe;
        message msgGestureTool of ToolCall from server.stepServe to uiDriver.stepGestureTool;
        message msgTestGesture of SysMLEditorWebview::DiagramTestGesture from uiDriver.stepGestureTool to interaction.stepGesture;
        message msgGestureResult of SysMLEditorWebview::DiagramGestureResult from interaction.stepGesture to uiDriver.stepGestureTool;
        message msgScreenshotCall of SysMLEditorMcp::McpToolsCall from agent to bridge.stepBridge;
        message msgScreenshotForward of SysMLEditorMcp::McpToolsCall from bridge.stepBridge to server.stepServe;
        message msgScreenshotTool of ToolCall from server.stepServe to uiDriver.stepScreenshot;
        message msgExportPng of SysMLEditorWebview::DiagramExportPng from uiDriver.stepScreenshot to renderer.stepExportImage;
        message msgPngResult of SysMLEditorWebview::DiagramPngResult from renderer.stepExportImage to uiDriver.stepScreenshot;
        message msgHighlightCall of SysMLEditorMcp::McpToolsCall from agent to bridge.stepBridge;
        message msgHighlightForward of SysMLEditorMcp::McpToolsCall from bridge.stepBridge to server.stepServe;
        message msgHighlightTool of ToolCall from server.stepServe to uiDriver.stepHighlightTool;
        message msgHighlight of SysMLEditorWebview::DiagramHighlight from uiDriver.stepHighlightTool to highlighter.stepHighlight;
        message msgWaitCall of SysMLEditorMcp::McpToolsCall from agent to bridge.stepBridge;
        message msgWaitForward of SysMLEditorMcp::McpToolsCall from bridge.stepBridge to server.stepServe;
        message msgWaitTool of ToolCall from server.stepServe to uiDriver.stepWait;
        message msgUserActs of UserGesture from person to uiDriver.stepWait;
        message msgUserEvent of ToolResult from uiDriver.stepWait to server.stepServe;
        message msgUserEventForward of ToolResult from server.stepServe to bridge.stepBridge;
        message msgUserEventReply of ToolResult from bridge.stepBridge to agent;

        first msgCommandCall then msgCommandForward;
        first msgCommandForward then msgCommandTool;
        first msgCommandTool then msgRunCommand;
        first msgRunCommand then msgGestureCall;
        first msgGestureCall then msgGestureForward;
        first msgGestureForward then msgGestureTool;
        first msgGestureTool then msgTestGesture;
        first msgTestGesture then msgGestureResult;
        first msgGestureResult then msgScreenshotCall;
        first msgScreenshotCall then msgScreenshotForward;
        first msgScreenshotForward then msgScreenshotTool;
        first msgScreenshotTool then msgExportPng;
        first msgExportPng then msgPngResult;
        first msgPngResult then msgHighlightCall;
        first msgHighlightCall then msgHighlightForward;
        first msgHighlightForward then msgHighlightTool;
        first msgHighlightTool then msgHighlight;
        first msgHighlight then msgWaitCall;
        first msgWaitCall then msgWaitForward;
        first msgWaitForward then msgWaitTool;
        first msgWaitTool then msgUserActs;
        first msgUserActs then msgUserEvent;
        first msgUserEvent then msgUserEventForward;
        first msgUserEventForward then msgUserEventReply;
    }
}
