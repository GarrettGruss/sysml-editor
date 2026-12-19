/* Tags that mark commands, tools, settings, contributions, protocol methods, messages, formats and user flows. */
package SysMLEditorMetadata {
    private import ScalarValues::*;

    doc /* Small metadata definitions that mark an element as a CLI command, an agent tool, a VS Code command and so on. Use them as annotations: @CliCommand { usage = "sysml check [FILES]"; }. All fields are strings or enums. */

    enum def ToolCategory {
        doc /* Category of an MCP agent tool, as grouped in the tool handlers. */
        read; edit; diagram; requirements; dodaf; physical; editor;
    }
    enum def LspDirection {
        doc /* Who sends an LSP message. */
        clientToServer; serverToClient;
    }
    enum def LspKind {
        doc /* Request (has a response) or notification (has none). */
        request; notification;
    }
    enum def WebviewDirection {
        doc /* Who sends a postMessage message. */
        hostToView; viewToHost;
    }
    enum def ContributionKind {
        doc /* Kind of a package.json contribution other than commands and settings. */
        sidebarView; viewContainer; customEditor; menuGroup; keybinding; walkthrough; languageModelTool; mcpProvider;
    }

    metadata def CliCommand {
        doc /* A command or subcommand of the sysml command line. Tag the action def named by the full command, such as 'sysml check'. */
        attribute usage : String;
    }
    metadata def AgentTool {
        doc /* An MCP agent tool from schemas/mcp-tools.schema.json. The action def is named by the tool name. */
        attribute toolName : String;
        attribute category : ToolCategory;
    }
    metadata def VsCodeCommand {
        doc /* A command contributed in package.json. The action def is named by the command id. */
        attribute commandId : String;
        attribute title : String;
    }
    metadata def Setting {
        doc /* A setting contributed in package.json. valueType is the JSON type (boolean, string, number, array, enum). */
        attribute key : String;
        attribute valueType : String;
        attribute defaultValue : String;
    }
    metadata def Contribution {
        doc /* A view, view container, custom editor, menu group, keybinding, walkthrough, language model tool or MCP provider contributed in package.json. */
        attribute kind : ContributionKind;
        attribute id : String;
    }
    metadata def LspMethod {
        doc /* An LSP method, standard or custom sysml/*. The item def holds the payload. */
        attribute method : String;
        attribute direction : LspDirection;
        attribute kind : LspKind;
    }
    metadata def WebviewMessageType {
        doc /* One postMessage message type between the extension host and a webview. The item def holds the payload. */
        attribute messageType : String;
        attribute webview : String;
        attribute direction : WebviewDirection;
    }
    metadata def FileFormat {
        doc /* A file format the system reads or writes. extension is the file name or extension, such as .sysmld or sysml.toml. */
        attribute extension : String;
    }
    metadata def UserFlow {
        doc /* Marks the part def that holds the action flow of one user flow. */
        attribute title : String;
    }
    metadata def OpenSpecSource {
        doc /* The source of a requirement in OpenSpec: the spec file, the exact title of the "### Requirement:" and, for a requirement that comes from a change not yet archived, the change and how its delta spec has it (ADDED or MODIFIED). */
        attribute spec : String;
        attribute title : String;
        attribute change : String;
        attribute delta : String;
    }
}
