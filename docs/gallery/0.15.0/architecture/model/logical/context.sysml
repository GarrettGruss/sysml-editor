package ContextInterfaces {
    private import Arch::*;
    private import InterfacesL1::*;
    doc /* The interfaces at the border of the SysML Editor: with the people and programs that use it and with the systems it depends on. They are realised at run time by people, programs and services, not by code dependencies inside the system. In each interface the caller is the end that starts the exchange. */
    item def UserAction {
        doc /* What a person does in the editor: a command, a gesture, typed text or an answer to a prompt. */
    }
    item def ScreenUpdate {
        doc /* What the person sees back: views, diagrams, tables, problem markers and messages. */
    }
    item def ReleaseRequest {
        doc /* A decision of the maintainer on GitHub: merge the deploy pull request into main, push a version tag, or start the release workflow by hand as a dry run. */
    }
    item def WorkflowRun {
        doc /* A run of one of this repository's GitHub workflows, started by a pull request, a push or a tag, with its jobs and results. */
    }
    item def PublishedRelease {
        doc /* One released version with its files: the sysml program for each platform, the extension package, the install script and the list of checksums. */
    }
    item def GallerySite {
        doc /* The built pages of the gallery, handed to GitHub Pages to publish. */
    }
    item def AssetRequest {
        doc /* A request for the files of one version for one platform: the version, the operating system and the processor. */
    }
    item def InstallRequest {
        doc /* The command that installs a release, with optional settings: which version, and whether to leave out the extension. */
    }
    item def InstallSummary {
        doc /* What the installation reports: the version installed, whether the extension was installed, and the next steps to take by hand. */
    }
    item def ExtensionInstallCall {
        doc /* The command that VS Code runs to add an extension package to the editor (code --install-extension). */
    }
    item def ExtensionInstallResult {
        doc /* Whether VS Code accepted the extension package. */
    }
    item def ExtensionApiCall {
        doc /* A call of the extension to the VS Code API: register a command, open a webview, apply a workspace edit or read a setting. */
    }
    item def EditorEvent {
        doc /* An event of VS Code for the extension: activation, a command that was run, a change of a document or of a setting. */
    }
    item def PreviewContribution {
        doc /* The markdown-it plugin and the preview script that the extension adds to the Markdown preview of VS Code. */
    }
    item def MarkdownDocument {
        doc /* A Markdown document that is shown in the preview. */
    }
    item def FileWrite {
        doc /* Text or bytes written to a file of the workspace. */
    }
    item def FileContent {
        doc /* The content of workspace files and the events that tell a file changed. */
    }
    item def SiteRequest {
        doc /* A request of the viewer page in a browser for one of the files of the published gallery. */
    }
    item def SiteFile {
        doc /* One file of the published gallery: the page, its script and style sheet, a data file or an image. */
    }
    item def AcceptanceRun {
        doc /* The folder of one acceptance run (its model, diagrams and document) with its report, a version name and a case name. */
    }
    item def GalleryAddReport {
        doc /* The answer of the gallery script: the folder it wrote, or why it refused the run (for example a document without SVG images). */
    }

    port def ModelerWorkbenchPort {
        doc /* The modeler's end: the modeler starts by acting in the window and sees the result. */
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

    port def WorkbenchUsePort {
        doc /* The modeler's end: the modeler starts by acting in the window and sees the result. */
        out item userAction : UserAction;
        in item screenUpdate : ScreenUpdate;
    }
    interface def WorkbenchUse {
        doc /* The modeler works in the VS Code window that holds the editor: its text editor, panels, settings and terminal. */
        @Protocol;
        end caller : WorkbenchUsePort;
        end provider : ~WorkbenchUsePort;
        flow of UserAction from caller.userAction to provider.userAction;
        flow of ScreenUpdate from provider.screenUpdate to caller.screenUpdate;
    }

    port def GalleryBrowsingPort {
        doc /* The modeler's end: the modeler starts by choosing a case, a diagram or an element and sees what the viewer draws. */
        out item userAction : UserAction;
        in item screenUpdate : ScreenUpdate;
    }
    interface def GalleryBrowsing {
        doc /* The modeler opens the gallery in a web browser, reads the report of an acceptance run and follows its diagrams down level by level. The gallery is the set of published results of the acceptance runs, which test the editor by building a model with it. */
        @Protocol;
        end caller : GalleryBrowsingPort;
        end provider : ~GalleryBrowsingPort;
        flow of UserAction from caller.userAction to provider.userAction;
        flow of ScreenUpdate from provider.screenUpdate to caller.screenUpdate;
    }

    port def AgentToolBridgePort {
        doc /* The agent's end: the agent starts the bridge and sends each tool call and reads the result. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def AgentToolBridge {
        doc /* An agent starts a bridge, a small program that speaks MCP (the protocol agents use for tools) on its standard input and output. Which bridge: the Rust one (sysml mcp, registered with sysml mcp install) works with or without VS Code, because it uses the live server when there is one and the files when there is not; the Node one (dist/mcp-bridge.js, set up by hand in the agent's configuration) only forwards to the server that a VS Code window hosts and stops with a message when no window is open on the workspace. The Node bridge passes the messages on to the MCP server that the extension hosts, over HTTP; the Rust bridge (the command sysml mcp) sends the tool calls to the live language server on its socket or runs them on the files. */
        @Protocol;
        end caller : AgentToolBridgePort;
        end provider : ~AgentToolBridgePort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def AgentToolHttpPort {
        doc /* The agent's end: the client sends each tool call and reads the result. */
        out item toolCall : ToolCall;
        in item toolResult : ToolResult;
    }
    interface def AgentToolHttp {
        doc /* An agent client connects to the MCP server that the extension hosts, over HTTP on the loopback address with a token that is new in each session, and calls the model tools. VS Code's own agent features do this after the extension has registered the server (AgentToolRegistration). */
        @Protocol;
        end caller : AgentToolHttpPort;
        end provider : ~AgentToolHttpPort;
        flow of ToolCall from caller.toolCall to provider.toolCall;
        flow of ToolResult from provider.toolResult to caller.toolResult;
    }

    port def AgentToolRegistrationPort {
        doc /* The extension's end: it registers the tools and the server, and receives the tool calls that VS Code's agent makes and returns the results. */
        out item extensionApiCall : ExtensionApiCall;
        in item toolCall : ToolCall;
        out item toolResult : ToolResult;
    }
    interface def AgentToolRegistration {
        doc /* The extension registers the model tools and the MCP server of the editor with the agent features of VS Code; VS Code's agent then calls the registered tools in the extension and connects to the MCP server. */
        @Protocol;
        end caller : AgentToolRegistrationPort;
        end provider : ~AgentToolRegistrationPort;
        flow of ExtensionApiCall from caller.extensionApiCall to provider.extensionApiCall;
        flow of ToolCall from provider.toolCall to caller.toolCall;
        flow of ToolResult from caller.toolResult to provider.toolResult;
    }

    port def CommandLineInterfacePort {
        doc /* The caller's end: it starts each command with its arguments and reads the envelope. */
        out item commandArguments : CommandArguments;
        in item envelope : Envelope;
    }
    interface def CommandLineInterface {
        doc /* A person at a terminal, a person's script, an agent or a pipeline runs sysml commands and reads the text or JSON answer and the exit code. */
        @Protocol;
        end caller : CommandLineInterfacePort;
        end provider : ~CommandLineInterfacePort;
        flow of CommandArguments from caller.commandArguments to provider.commandArguments;
        flow of Envelope from provider.envelope to caller.envelope;
    }

    port def ReleaseInstallationPort {
        doc /* The installing side's end: it starts the install script and reads the summary it prints. */
        out item installRequest : InstallRequest;
        in item installSummary : InstallSummary;
    }
    interface def ReleaseInstallation {
        doc /* A person, or a pipeline of a user, installs a released version on a computer by running the install script of that release. */
        @Protocol;
        end caller : ReleaseInstallationPort;
        end provider : ~ReleaseInstallationPort;
        flow of InstallRequest from caller.installRequest to provider.installRequest;
        flow of InstallSummary from provider.installSummary to caller.installSummary;
    }

    port def ReleaseDownloadPort {
        doc /* The install script's end: it asks for the files of a version and a platform and receives them. */
        out item assetRequest : AssetRequest;
        in item publishedRelease : PublishedRelease;
    }
    interface def ReleaseDownload {
        doc /* The install script downloads the files of one version from GitHub Releases and checks them against the published checksums. */
        @Protocol;
        end caller : ReleaseDownloadPort;
        end provider : ~ReleaseDownloadPort;
        flow of AssetRequest from caller.assetRequest to provider.assetRequest;
        flow of PublishedRelease from provider.publishedRelease to caller.publishedRelease;
    }

    port def ExtensionInstallationPort {
        doc /* The install script's end: it runs the VS Code command and reads whether it worked. */
        out item extensionInstallCall : ExtensionInstallCall;
        in item extensionInstallResult : ExtensionInstallResult;
    }
    interface def ExtensionInstallation {
        doc /* The install script asks VS Code to add the extension package of the release. */
        @Protocol;
        end caller : ExtensionInstallationPort;
        end provider : ~ExtensionInstallationPort;
        flow of ExtensionInstallCall from caller.extensionInstallCall to provider.extensionInstallCall;
        flow of ExtensionInstallResult from provider.extensionInstallResult to caller.extensionInstallResult;
    }

    port def VsCodeExtensionApiPort {
        doc /* The extension's end: it calls the API and receives the events VS Code raises. */
        out item extensionApiCall : ExtensionApiCall;
        in item editorEvent : EditorEvent;
    }
    interface def VsCodeExtensionApi {
        doc /* The extension uses the VS Code API: commands, views, custom editors, webviews, workspace edits, settings, language model tools and the registration of the MCP server. */
        @Protocol;
        end caller : VsCodeExtensionApiPort;
        end provider : ~VsCodeExtensionApiPort;
        flow of ExtensionApiCall from caller.extensionApiCall to provider.extensionApiCall;
        flow of EditorEvent from provider.editorEvent to caller.editorEvent;
    }

    port def MarkdownPreviewApiPort {
        doc /* The extension's end: it contributes the plugin and receives the Markdown documents to preview. */
        out item previewContribution : PreviewContribution;
        in item markdownDocument : MarkdownDocument;
    }
    interface def MarkdownPreviewApi {
        doc /* The extension adds a plugin and a script to the Markdown preview of VS Code, which hands it each document it shows. */
        @Protocol;
        end caller : MarkdownPreviewApiPort;
        end provider : ~MarkdownPreviewApiPort;
        flow of PreviewContribution from caller.previewContribution to provider.previewContribution;
        flow of MarkdownDocument from provider.markdownDocument to caller.markdownDocument;
    }

    port def WorkspaceFileAccessPort {
        doc /* The subsystem's end: it starts each read or write and receives the content and the change events. */
        out item fileWrite : FileWrite;
        in item fileContent : FileContent;
    }
    interface def WorkspaceFileAccess {
        doc /* A subsystem reads files of the user's workspace (.sysml, .kerml, .sysmld, sysml.toml, sysml.lock, ID and discovery files) and writes them or watches them for changes. Each subsystem that touches the files has its own use of this interface, so that the model says who can write the user's files. */
        @Protocol;
        end caller : WorkspaceFileAccessPort;
        end provider : ~WorkspaceFileAccessPort;
        flow of FileWrite from caller.fileWrite to provider.fileWrite;
        flow of FileContent from provider.fileContent to caller.fileContent;
    }

    port def WorkspaceFileReadingPort {
        doc /* The subsystem's end: it starts each read and receives the content. */
        in item fileContent : FileContent;
    }
    interface def WorkspaceFileReading {
        doc /* A subsystem only reads files of the user's workspace and never writes them. */
        @Protocol;
        end caller : WorkspaceFileReadingPort;
        end provider : ~WorkspaceFileReadingPort;
        flow of FileContent from provider.fileContent to caller.fileContent;
    }

    port def WorkflowHostingPort {
        doc /* GitHub's end: it starts each run, and receives the release and the gallery site that the workflow builds. */
        out item workflowRun : WorkflowRun;
        in item publishedRelease : PublishedRelease;
        in item gallerySite : GallerySite;
    }
    interface def WorkflowHosting {
        doc /* GitHub starts this repository's workflows when a pull request, a push or a tag arrives and runs them; the workflows publish the release files and the gallery site back to GitHub. */
        @Protocol;
        end caller : WorkflowHostingPort;
        end provider : ~WorkflowHostingPort;
        flow of WorkflowRun from caller.workflowRun to provider.workflowRun;
        flow of PublishedRelease from provider.publishedRelease to caller.publishedRelease;
        flow of GallerySite from provider.gallerySite to caller.gallerySite;
    }

    port def PagesHostingPort {
        doc /* The viewer page's end: it starts each fetch with a request for a file and receives the file. */
        out item siteRequest : SiteRequest;
        in item siteFile : SiteFile;
    }
    interface def PagesHosting {
        doc /* GitHub Pages serves the published gallery; the viewer page, running in a browser, fetches its data and images from there. */
        @Protocol;
        end caller : PagesHostingPort;
        end provider : ~PagesHostingPort;
        flow of SiteRequest from caller.siteRequest to provider.siteRequest;
        flow of SiteFile from provider.siteFile to caller.siteFile;
    }

    port def ReleaseTriggerPort {
        doc /* The maintainer's end: the maintainer starts by making the decision on GitHub and sees the workflow run. */
        out item releaseRequest : ReleaseRequest;
        in item workflowRun : WorkflowRun;
    }
    interface def ReleaseTrigger {
        doc /* The maintainer merges the deploy pull request and pushes a version tag on GitHub, which starts the release workflow. This happens on GitHub; the editor itself is not involved. */
        @Protocol;
        end caller : ReleaseTriggerPort;
        end provider : ~ReleaseTriggerPort;
        flow of ReleaseRequest from caller.releaseRequest to provider.releaseRequest;
        flow of WorkflowRun from provider.workflowRun to caller.workflowRun;
    }

    port def GalleryAddingPort {
        doc /* The maintainer's end: the maintainer starts the script with the run and its report and reads the answer. */
        out item acceptanceRun : AcceptanceRun;
        in item galleryAddReport : GalleryAddReport;
    }
    interface def GalleryAdding {
        doc /* The maintainer, or an agent working for the maintainer, copies a finished acceptance run into the repository's gallery folder with the gallery-add script. */
        @Protocol;
        end caller : GalleryAddingPort;
        end provider : ~GalleryAddingPort;
        flow of AcceptanceRun from caller.acceptanceRun to provider.acceptanceRun;
        flow of GalleryAddReport from provider.galleryAddReport to caller.galleryAddReport;
    }
}

package Context {
    private import Arch::*;
    private import DoDAF::*;
    private import InterfacesL1::*;
    private import ContextInterfaces::*;
    private import SystemStructure::*;
    doc /* The SysML Editor in its surroundings: the people and programs that use it and the systems it depends on. The system of interest is one part, SysMLEditor; its subsystems are in SystemStructure. */

    #OperationalPerformer part def Modeler {
        doc /* A person who writes and checks SysML models in VS Code, as text, diagrams and requirements. The modeler works with the model tree, too, and may run the sysml command at a terminal. The same person reads the gallery in a browser. */
        port modelerWorkbench : ModelerWorkbenchPort;
        port workbenchUse : WorkbenchUsePort;
        port modelerCommandLine : CommandLineInterfacePort;
        port galleryBrowsing : GalleryBrowsingPort;
    }

    #OperationalPerformer part def AiAgent {
        doc /* An AI agent such as Claude Code that reads and changes models with the editor's tools or the command line. The tools are offered over MCP; the agent follows the skills (instruction files for agents) that come with the editor. */
        port agentToolBridge : AgentToolBridgePort;
        port agentToolHttp : AgentToolHttpPort;
        port agentCommandLine : CommandLineInterfacePort;
    }

    #OperationalPerformer part def CiPipeline {
        doc /* A user's own automated job that checks the user's models with the sysml command line. It runs on GitHub Actions or another service, installs a release first and acts on the exit code of the command. It is not one of this repository's workflows; those are inside the system, in BuildRelease. */
        port ciReleaseInstallation : ReleaseInstallationPort;
        port ciCommandLine : CommandLineInterfacePort;
    }

    #OperationalPerformer part def ReleaseInstaller {
        doc /* A person who puts a released version on a computer by running its install script. They do it before using the editor for the first time or to update it. */
        port releaseInstallation : ReleaseInstallationPort;
    }

    #OperationalPerformer part def Maintainer {
        doc /* The person who owns the repository, decides what is released and adds acceptance results to the gallery. The maintainer merges the deploy pull request (from the branch deploy/v<version> into main, which only a human merges) and pushes the version tag. */
        port releaseTrigger : ReleaseTriggerPort;
        port galleryAdding : GalleryAddingPort;
    }

    #System part def VsCode {
        doc /* The editor that hosts the extension; it is not part of the product. It supplies the window, the text editor, the web views, the Markdown preview and the workspace API, and installs extension packages. */
        port workbenchUse : ~WorkbenchUsePort;
        port vsCodeExtensionApi : ~VsCodeExtensionApiPort;
        port markdownPreviewApi : ~MarkdownPreviewApiPort;
        port agentToolRegistration : ~AgentToolRegistrationPort;
        port extensionInstallation : ~ExtensionInstallationPort;
    }

    #System part def WorkspaceFiles {
        doc /* The user's folder with the model files, the diagrams and the project files, usually a git repository. The project files are the manifests, the lock file, the ID files and the server discovery records. Seven subsystems touch them and each has its own port that says what it does; the Markdown preview only reads. In an open editor the extension host applies text edits through VS Code, so that undo works; every other subsystem writes to disk directly. The build and release tooling writes only files of this project's own repository (dist, docs/gallery), not the user's workspace. */
        port fileAccessExtensionHost : ~WorkspaceFileAccessPort {
            doc /* The extension host applies text edits to open documents through VS Code's workspace edits; writes files that are not open (changes that a plan makes to other model files, new files, diagram files with an atomic write, exports of requirements as Markdown or CSV, diagram images, the DoDAF library and generated documents); creates folders; and deletes files and folders (to the trash). It reads files for its views. */
        }
        port fileAccessLanguageServer : ~WorkspaceFileAccessPort {
            doc /* The language server reads and watches the files of every open project. When no editor is attached to it (an agent tool over its local socket), it applies a plan to disk itself: it changes model files and diagram files and creates new ones (a file it has just created is taken back if a later write of the same plan fails); it then reloads them, which updates the ID file. It removes its own discovery record when it stops. */
        }
        port fileAccessCli : ~WorkspaceFileAccessPort {
            doc /* The command line reads files. It rewrites model and diagram files in place for edits, formatting and migration (also creating and deleting files), writes the diagram list, the files that init, add, remove, lock, sync, export and import create (sysml.toml, starter files, the .kpar package, the requirements document), the discovery record of a running server with its .gitignore (and removes the records of servers that are gone), and installs the agent skills into the skills folder of the user or the project. */
        }
        port fileAccessRustCore : ~WorkspaceFileAccessPort {
            doc /* The core library reads source files. It writes the lock file sysml.lock, the ID file .sysml/ids.json (atomically), .sysml/.gitignore for the backups, and migrated diagram files with their backups; it keeps a parse cache in the per-user cache folder, outside the workspace. */
        }
        port fileAccessSysmlPhysical : ~WorkspaceFileAccessPort {
            doc /* The physical tool reads the source code and writes the physical model, the allocation records and the ID file. */
        }
        port fileAccessMcpServer : ~WorkspaceFileAccessPort {
            doc /* The command sysml mcp, when no server is live, applies the plan of a tool to the model and diagram files itself and updates the ID file, and it writes the agent's MCP configuration (.mcp.json) when it registers the server. The MCP server hosted by the extension writes its discovery record in the user's home folder (~/.sysml-editor/servers), not in the workspace. */
        }
        port fileReadingMarkdownPreview : ~WorkspaceFileReadingPort {
            doc /* The Markdown preview reads diagram files and never writes. */
        }
    }

    #System part def GitHub {
        doc /* GitHub as this project uses it: it runs the workflows, holds the releases and serves the gallery. Actions run the repository's workflows, Releases hold the published versions, Pages serves the gallery, and pull requests and tags are where the maintainer decides. */
        port workflowHosting : WorkflowHostingPort;
        port releaseDownload : ~ReleaseDownloadPort;
        port pagesHosting : ~PagesHostingPort;
        port releaseTrigger : ~ReleaseTriggerPort;
    }

    part def EditorContext {
        doc /* The context of the SysML Editor: the system of interest, its actors, the external systems and the interfaces between them. */
        part editor : SysMLEditor;
        part modeler : Modeler;
        part aiAgent : AiAgent;
        part ciPipeline : CiPipeline;
        part releaseInstaller : ReleaseInstaller;
        part maintainer : Maintainer;
        part vsCode : VsCode;
        part workspaceFiles : WorkspaceFiles;
        part gitHub : GitHub;
        interface modelerWorkbench : ModelerWorkbench connect modeler.modelerWorkbench to editor.modelerWorkbench;
        interface workbenchUse : WorkbenchUse connect modeler.workbenchUse to vsCode.workbenchUse;
        interface galleryBrowsing : GalleryBrowsing connect modeler.galleryBrowsing to editor.galleryBrowsing;
        interface modelerCommandLine : CommandLineInterface connect modeler.modelerCommandLine to editor.modelerCommandLine;
        interface agentToolBridge : AgentToolBridge connect aiAgent.agentToolBridge to editor.agentToolBridge;
        interface agentToolHttp : AgentToolHttp connect aiAgent.agentToolHttp to editor.agentToolHttp;
        interface agentToolRegistration : AgentToolRegistration connect editor.agentToolRegistration to vsCode.agentToolRegistration;
        interface agentCommandLine : CommandLineInterface connect aiAgent.agentCommandLine to editor.agentCommandLine;
        interface ciCommandLine : CommandLineInterface connect ciPipeline.ciCommandLine to editor.ciCommandLine;
        interface releaseInstallation : ReleaseInstallation connect releaseInstaller.releaseInstallation to editor.releaseInstallation;
        interface ciReleaseInstallation : ReleaseInstallation connect ciPipeline.ciReleaseInstallation to editor.releaseInstallation;
        interface galleryAdding : GalleryAdding connect maintainer.galleryAdding to editor.galleryAdding;
        interface releaseTrigger : ReleaseTrigger connect maintainer.releaseTrigger to gitHub.releaseTrigger;
        interface vsCodeExtensionApi : VsCodeExtensionApi connect editor.vsCodeExtensionApi to vsCode.vsCodeExtensionApi;
        interface markdownPreviewApi : MarkdownPreviewApi connect editor.markdownPreviewApi to vsCode.markdownPreviewApi;
        interface extensionInstallation : ExtensionInstallation connect editor.extensionInstallation to vsCode.extensionInstallation;
        interface fileAccessExtensionHost : WorkspaceFileAccess connect editor.fileAccessExtensionHost to workspaceFiles.fileAccessExtensionHost;
        interface fileAccessLanguageServer : WorkspaceFileAccess connect editor.fileAccessLanguageServer to workspaceFiles.fileAccessLanguageServer;
        interface fileAccessCli : WorkspaceFileAccess connect editor.fileAccessCli to workspaceFiles.fileAccessCli;
        interface fileAccessRustCore : WorkspaceFileAccess connect editor.fileAccessRustCore to workspaceFiles.fileAccessRustCore;
        interface fileAccessSysmlPhysical : WorkspaceFileAccess connect editor.fileAccessSysmlPhysical to workspaceFiles.fileAccessSysmlPhysical;
        interface fileAccessMcpServer : WorkspaceFileAccess connect editor.fileAccessMcpServer to workspaceFiles.fileAccessMcpServer;
        interface fileReadingMarkdownPreview : WorkspaceFileReading connect editor.fileReadingMarkdownPreview to workspaceFiles.fileReadingMarkdownPreview;
        interface workflowHosting : WorkflowHosting connect gitHub.workflowHosting to editor.workflowHosting;
        interface releaseDownload : ReleaseDownload connect editor.releaseDownload to gitHub.releaseDownload;
        interface pagesHosting : PagesHosting connect editor.pagesHosting to gitHub.pagesHosting;
    }

    part editorContext : EditorContext;
}
