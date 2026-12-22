package ContextInterfaces {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces at the border of the SysML Editor: with the people and programs that use it and with the systems it depends on. They are realised at run time by people, programs and services, not by code dependencies inside the system. */
    item def UserAction {
        doc /* What a person does in the editor: a command, a gesture, typed text or an answer to a prompt. */
    }
    item def ScreenUpdate {
        doc /* What the person sees back: views, diagrams, tables, diagnostics, messages. */
    }
    item def ReleaseRequest {
        doc /* A maintainer decision about a version: merge a deploy pull request, tag a version, run a workflow. */
    }
    item def ReleaseNotice {
        doc /* The result of a release step, shown to the maintainer. */
    }
    item def ExtensionApiCall {
        doc /* A call of the extension to the VS Code API: register a command, open a webview, apply a workspace edit, read a setting. */
    }
    item def EditorEvent {
        doc /* An event of VS Code for the extension: activation, a command run, a document change, a setting change. */
    }
    item def PreviewContribution {
        doc /* The markdown-it plugin and preview scripts that the extension contributes to the Markdown preview. */
    }
    item def MarkdownDocument {
        doc /* A Markdown document being previewed. */
    }
    item def FileWrite {
        doc /* Text or bytes written to a file of the workspace. */
    }
    item def FileContent {
        doc /* The content and change events of workspace files. */
    }
    item def WorkflowRun {
        doc /* A run of a GitHub workflow: its jobs, results and artifacts. */
    }
    item def PublishedRelease {
        doc /* A release with its assets, and the published gallery. */
    }

    port def ModelerWorkbenchPort {
        doc /* The calling end of the interface ModelerWorkbench: what the caller sends and what it receives. */
        out item userAction : UserAction;
        in item screenUpdate : ScreenUpdate;
    }
    interface def ModelerWorkbench {
        doc /* The modeler uses the commands, views, custom editors and prompts that the extension adds to VS Code. */
        @Protocol;
        end caller : ModelerWorkbenchPort;
        end provider : ~ModelerWorkbenchPort;
        flow of UserAction from caller.userAction to provider.userAction;
        flow of ScreenUpdate from provider.screenUpdate to caller.screenUpdate;
    }

    port def GalleryBrowsingPort {
        doc /* The calling end of the interface GalleryBrowsing: what the caller sends and what it receives. */
        out item userAction : UserAction;
        in item screenUpdate : ScreenUpdate;
    }
    interface def GalleryBrowsing {
        doc /* The modeler opens the published gallery in a web browser and follows diagrams by drill-down. */
        @Protocol;
        end caller : GalleryBrowsingPort;
        end provider : ~GalleryBrowsingPort;
        flow of UserAction from caller.userAction to provider.userAction;
        flow of ScreenUpdate from provider.screenUpdate to caller.screenUpdate;
    }

    port def AgentToolChannelPort {
        doc /* The calling end of the interface AgentToolChannel: what the caller sends and what it receives. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def AgentToolChannel {
        doc /* The agent calls the model tools over MCP, on stdio through the bridge or over HTTP, and reads their results. */
        @Protocol;
        end caller : AgentToolChannelPort;
        end provider : ~AgentToolChannelPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def CommandLineInterfacePort {
        doc /* The calling end of the interface CommandLineInterface: what the caller sends and what it receives. */
        out item commandArguments : CommandArguments;
        in item envelope : Envelope;
    }
    interface def CommandLineInterface {
        doc /* A program or agent runs sysml commands and reads the text or JSON envelope and the exit code. */
        @Protocol;
        end caller : CommandLineInterfacePort;
        end provider : ~CommandLineInterfacePort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of Envelope from provider.envelope to caller.envelope;
    }

    port def ReleaseControlsPort {
        doc /* The calling end of the interface ReleaseControls: what the caller sends and what it receives. */
        out item releaseRequest : ReleaseRequest;
        in item releaseNotice : ReleaseNotice;
    }
    interface def ReleaseControls {
        doc /* The maintainer merges the deploy pull request, tags a version and watches the release. */
        @Protocol;
        end caller : ReleaseControlsPort;
        end provider : ~ReleaseControlsPort;
        flow of ReleaseRequest from caller.releaseRequest to provider.releaseRequest;
        flow of ReleaseNotice from provider.releaseNotice to caller.releaseNotice;
    }

    port def VsCodeExtensionApiPort {
        doc /* The calling end of the interface VsCodeExtensionApi: what the caller sends and what it receives. */
        out item extensionApiCall : ExtensionApiCall;
        in item editorEvent : EditorEvent;
    }
    interface def VsCodeExtensionApi {
        doc /* The extension uses the VS Code API: commands, views, custom editors, webviews, workspace edits, settings, language model tools and MCP registration. */
        @Protocol;
        end caller : VsCodeExtensionApiPort;
        end provider : ~VsCodeExtensionApiPort;
        flow of ExtensionApiCall from caller.extensionApiCall to provider.extensionApiCall;
        flow of EditorEvent from provider.editorEvent to caller.editorEvent;
    }

    port def MarkdownPreviewApiPort {
        doc /* The calling end of the interface MarkdownPreviewApi: what the caller sends and what it receives. */
        out item previewContribution : PreviewContribution;
        in item markdownDocument : MarkdownDocument;
    }
    interface def MarkdownPreviewApi {
        doc /* The extension contributes a plugin and scripts to the Markdown preview of VS Code. */
        @Protocol;
        end caller : MarkdownPreviewApiPort;
        end provider : ~MarkdownPreviewApiPort;
        flow of PreviewContribution from caller.previewContribution to provider.previewContribution;
        flow of MarkdownDocument from provider.markdownDocument to caller.markdownDocument;
    }

    port def WorkspaceFileAccessPort {
        doc /* The calling end of the interface WorkspaceFileAccess: what the caller sends and what it receives. */
        out item fileWrite : FileWrite;
        in item fileContent : FileContent;
    }
    interface def WorkspaceFileAccess {
        doc /* The system reads and writes the .sysml, .kerml, .sysmld, sysml.toml, sysml.lock and ID files of the workspace and watches them for changes. */
        @Protocol;
        end caller : WorkspaceFileAccessPort;
        end provider : ~WorkspaceFileAccessPort;
        flow of FileWrite from caller.fileWrite to provider.fileWrite;
        flow of FileContent from provider.fileContent to caller.fileContent;
    }

    port def GitHubServicesPort {
        doc /* The calling end of the interface GitHubServices: what the caller sends and what it receives. */
        out item workflowRun : WorkflowRun;
        in item publishedRelease : PublishedRelease;
    }
    interface def GitHubServices {
        doc /* The release and the gallery run on GitHub: Actions run workflows, Releases hold assets and Pages hosts the gallery. */
        @Protocol;
        end caller : GitHubServicesPort;
        end provider : ~GitHubServicesPort;
        flow of WorkflowRun from caller.workflowRun to provider.workflowRun;
        flow of PublishedRelease from provider.publishedRelease to caller.publishedRelease;
    }

    port def ActionsHostingPort {
        doc /* The calling end of the interface ActionsHosting: what the caller sends and what it receives. */
        out item workflowRun : WorkflowRun;
        in item publishedRelease : PublishedRelease;
    }
    interface def ActionsHosting {
        doc /* The pipeline runs as a GitHub Actions workflow on every pull request and push. */
        @Protocol;
        end caller : ActionsHostingPort;
        end provider : ~ActionsHostingPort;
        flow of WorkflowRun from caller.workflowRun to provider.workflowRun;
        flow of PublishedRelease from provider.publishedRelease to caller.publishedRelease;
    }

    port def ReleaseTriggerPort {
        doc /* The calling end of the interface ReleaseTrigger: what the caller sends and what it receives. */
        out item releaseRequest : ReleaseRequest;
        in item workflowRun : WorkflowRun;
    }
    interface def ReleaseTrigger {
        doc /* The maintainer merges and tags on GitHub, which starts the release workflow. */
        @Protocol;
        end caller : ReleaseTriggerPort;
        end provider : ~ReleaseTriggerPort;
        flow of ReleaseRequest from caller.releaseRequest to provider.releaseRequest;
        flow of WorkflowRun from provider.workflowRun to caller.workflowRun;
    }

    port def WorkbenchUsePort {
        doc /* The calling end of the interface WorkbenchUse: what the caller sends and what it receives. */
        out item userAction : UserAction;
        in item screenUpdate : ScreenUpdate;
    }
    interface def WorkbenchUse {
        doc /* The modeler works in the VS Code window that hosts the editor. */
        @Protocol;
        end caller : WorkbenchUsePort;
        end provider : ~WorkbenchUsePort;
        flow of UserAction from caller.userAction to provider.userAction;
        flow of ScreenUpdate from provider.screenUpdate to caller.screenUpdate;
    }
}

package Context {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import SystemStructure::*;
    doc /* The SysML Editor in its surroundings: the people and programs that use it and the systems it depends on. Everything inside the system is in SystemStructure. */

    #OperationalPerformer part def Modeler {
        doc /* A person who writes and checks SysML models in VS Code: text, diagrams, requirements and the model tree. */
        port modelerWorkbench : ModelerWorkbenchPort;
        port galleryBrowsing : GalleryBrowsingPort;
        port workbenchUse : WorkbenchUsePort;
    }

    #OperationalPerformer part def AiAgent {
        doc /* An AI agent such as Claude Code that reads and changes models through the MCP tools or the command line and follows the installed skills. */
        port agentToolChannel : AgentToolChannelPort;
        port agentCommandLine : CommandLineInterfacePort;
    }

    #OperationalPerformer part def CiPipeline {
        doc /* An automated pipeline that checks a model repository with the command line and acts on exit codes. */
        port ciCommandLine : CommandLineInterfacePort;
        port actionsHosting : ActionsHostingPort;
    }

    #OperationalPerformer part def Maintainer {
        doc /* The person who merges deploy pull requests, tags versions and watches releases. */
        port releaseControls : ReleaseControlsPort;
        port releaseTrigger : ReleaseTriggerPort;
    }

    #System part def VsCode {
        doc /* The editor that hosts the extension. It is outside the system: it supplies the window, the text editor, webviews and the workspace API. */
        port vsCodeExtensionApi : ~VsCodeExtensionApiPort;
        port markdownPreviewApi : ~MarkdownPreviewApiPort;
        port workbenchUse : ~WorkbenchUsePort;
    }

    #System part def WorkspaceFiles {
        doc /* The file system and git workspace that hold the model files, diagram files, project manifests and ID files. */
        port fileAccessExtensionHost : ~WorkspaceFileAccessPort;
        port fileAccessLanguageServer : ~WorkspaceFileAccessPort;
        port fileAccessCli : ~WorkspaceFileAccessPort;
    }

    #System part def GitHub {
        doc /* GitHub Actions, Releases and Pages: where the code is built and tested, versions are published and the gallery is hosted. */
        port githubBuildRelease : ~GitHubServicesPort;
        port githubWebViewer : ~GitHubServicesPort;
        port actionsHosting : ~ActionsHostingPort;
        port releaseTrigger : ~ReleaseTriggerPort;
    }

    part def EditorContext {
        doc /* The context of the SysML Editor: the system of interest, its actors, the external systems and the interfaces between them. */
        part editor : SysMLEditor;
        part modeler : Modeler;
        part aiAgent : AiAgent;
        part ciPipeline : CiPipeline;
        part maintainer : Maintainer;
        part vsCode : VsCode;
        part workspaceFiles : WorkspaceFiles;
        part gitHub : GitHub;
        interface modelerWorkbench : ModelerWorkbench connect modeler.modelerWorkbench to editor.modelerWorkbench;
        interface galleryBrowsing : GalleryBrowsing connect modeler.galleryBrowsing to editor.galleryBrowsing;
        interface agentToolChannel : AgentToolChannel connect aiAgent.agentToolChannel to editor.agentToolChannel;
        interface agentCommandLine : CommandLineInterface connect aiAgent.agentCommandLine to editor.agentCommandLine;
        interface ciCommandLine : CommandLineInterface connect ciPipeline.ciCommandLine to editor.ciCommandLine;
        interface releaseControls : ReleaseControls connect maintainer.releaseControls to editor.releaseControls;
        interface vsCodeExtensionApi : VsCodeExtensionApi connect editor.vsCodeExtensionApi to vsCode.vsCodeExtensionApi;
        interface markdownPreviewApi : MarkdownPreviewApi connect editor.markdownPreviewApi to vsCode.markdownPreviewApi;
        interface fileAccessExtensionHost : WorkspaceFileAccess connect editor.fileAccessExtensionHost to workspaceFiles.fileAccessExtensionHost;
        interface fileAccessLanguageServer : WorkspaceFileAccess connect editor.fileAccessLanguageServer to workspaceFiles.fileAccessLanguageServer;
        interface fileAccessCli : WorkspaceFileAccess connect editor.fileAccessCli to workspaceFiles.fileAccessCli;
        interface githubBuildRelease : GitHubServices connect editor.githubBuildRelease to gitHub.githubBuildRelease;
        interface githubWebViewer : GitHubServices connect editor.githubWebViewer to gitHub.githubWebViewer;
        interface actionsHosting : ActionsHosting connect ciPipeline.actionsHosting to gitHub.actionsHosting;
        interface releaseTrigger : ReleaseTrigger connect maintainer.releaseTrigger to gitHub.releaseTrigger;
        interface workbenchUse : WorkbenchUse connect modeler.workbenchUse to vsCode.workbenchUse;
    }

    part editorContext : EditorContext;
}
