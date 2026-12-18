/* Context of the SysML Editor: actors, external systems and the external interfaces. Owner: architect (B4 may add connections). */
package SysMLEditorSystemContext {
    private import SysMLEditorData::*;
    private import SysMLEditorComponents::*;
    private import DoDAF::*;

    doc /* The system of interest SysMLEditor, the people and agents that use it and the systems it runs in or talks to. Every external interface is typed by a port definition and an interface definition from SysMLEditorData. */

    /* ---- Actors ---- */

    part def Modeler {
        doc /* A human user who writes SysML text and edits diagrams, requirements and the model tree in VS Code. */
        port ui : UiPort;
    }
    part def AiAgent {
        doc /* An AI agent, such as Claude Code, that reads and edits models through MCP and the sysml command line. */
        port mcp : McpStdioPort;
        port shell : CliPort;
    }
    part def CiPipeline {
        doc /* A continuous integration job (GitHub Actions) that runs the command line checks and the drift check. */
        port shell : CliPort;
        port github : GitHubPort;
    }
    part def Maintainer {
        doc /* The person who merges deploy pull requests, tags a release and reviews acceptance results. */
        port github : GitHubPort;
        port ui : UiPort;
    }

    /* ---- External systems ---- */

    part def VsCode {
        doc /* Visual Studio Code: the host of the extension, the only user interface. It supplies the editor, the Markdown preview, the Problems view and the webview sandbox. */
        port ui : ~UiPort;
        port api : ~VsCodeApiPort;
    }
    part def WorkspaceFiles {
        doc /* The file system and git workspace: .sysml, .kerml, .sysmld, sysml.toml, sysml.lock and .sysml/ids.json files. Git is the only collaboration mechanism. */
        port store : ~FilePort;
    }
    part def GitHubActions {
        doc /* GitHub Actions: runs ci.yml, deploy-branch-only.yml, nightly-compare.yml and release.yml. */
    }
    part def GitHubReleases {
        doc /* GitHub Releases: holds the VSIX, the platform binaries of the sysml command line and the installer. */
    }
    part def GitHubPages {
        doc /* GitHub Pages: serves the acceptance gallery built by release.yml. */
    }
    part def GitHub {
        doc /* GitHub as one external system, with the services the project uses. */
        part actions : GitHubActions;
        part releases : GitHubReleases;
        part pages : GitHubPages;
        port api : ~GitHubPort;
    }

    /* ---- The context ---- */

    part def SysMLEditorContext {
        doc /* The system of interest with its actors and external systems. Context diagram root. */
        part editor : SysMLEditor;
        part modeler : Modeler;
        part agent : AiAgent;
        part ci : CiPipeline;
        part maintainer : Maintainer;
        part vscode : VsCode;
        part workspace : WorkspaceFiles;
        part github : GitHub;

        interface modelerUi : UiLink
            connect modeler.ui to vscode.ui;
        interface extensionApi : VsCodeApiLink
            connect editor.extensionHost.host.vscodeApi to vscode.api;
        interface agentMcp : McpLink
            connect agent.mcp to editor.mcp.bridge.agent;
        interface ciCli : CliLink
            connect ci.shell to editor.cli.invocation;
        interface agentCli : CliLink
            connect agent.shell to editor.cli.invocation;
        interface cliFiles : FileLink
            connect editor.cli.files to workspace.store;
        interface ciGitHub : GitHubLink
            connect ci.github to github.api;
        interface maintainerGitHub : GitHubLink
            connect maintainer.github to github.api;
        interface languageServerFiles : FileLink
            connect editor.languageServer.files to workspace.store;
        interface physicalFiles : FileLink
            connect editor.physicalModeler.files to workspace.store;
        interface physicalExtractorFiles : FileLink
            connect editor.physicalModeler.extractor.files to workspace.store;
        interface physicalAllocationFiles : FileLink
            connect editor.physicalModeler.allocations.files to workspace.store;
        interface diagramHostFiles : FileLink
            connect editor.extensionHost.diagramHost.files to workspace.store;
        interface dodafFiles : FileLink
            connect editor.extensionHost.dodafGenerator.files to workspace.store;
        interface mcpServerFiles : FileLink
            connect editor.mcp.server.files to workspace.store;
        interface mcpBridgeFiles : FileLink
            connect editor.mcp.bridge.files to workspace.store;
        interface modelHostApi : VsCodeApiLink
            connect editor.extensionHost.modelHost.vscodeApi to vscode.api;
        interface diagramHostApi : VsCodeApiLink
            connect editor.extensionHost.diagramHost.vscodeApi to vscode.api;
        interface uiDriverApi : VsCodeApiLink
            connect editor.extensionHost.uiDriver.vscodeApi to vscode.api;
        interface modelTreeApi : VsCodeApiLink
            connect editor.extensionHost.modelTree.vscodeApi to vscode.api;
        interface propertiesViewApi : VsCodeApiLink
            connect editor.extensionHost.propertiesView.vscodeApi to vscode.api;
        interface searchViewApi : VsCodeApiLink
            connect editor.extensionHost.searchView.vscodeApi to vscode.api;
        interface dodafGeneratorApi : VsCodeApiLink
            connect editor.extensionHost.dodafGenerator.vscodeApi to vscode.api;
        interface requirementsHostApi : VsCodeApiLink
            connect editor.requirementsWebview.requirementsHost.vscodeApi to vscode.api;
        interface markdownPluginApi : VsCodeApiLink
            connect editor.markdownPreview.plugin.vscodeApi to vscode.api;
        interface agentChannelsApi : VsCodeApiLink
            connect editor.mcp.channels.vscodeApi to vscode.api;
        interface agentMcpCli : McpLink
            connect agent.mcp to editor.cli.mcpStdio;
        interface pullRequestChecksGitHub : GitHubLink
            connect editor.toolchain.ci.pullRequestChecks.github to github.api;
        interface deployBranchGuardGitHub : GitHubLink
            connect editor.toolchain.ci.deployBranchGuard.github to github.api;
        interface nightlyCompareGitHub : GitHubLink
            connect editor.toolchain.ci.nightlyCompare.github to github.api;
        interface releaseBuildGitHub : GitHubLink
            connect editor.toolchain.release.releaseBuild.github to github.api;
        interface galleryBuilderGitHub : GitHubLink
            connect editor.toolchain.gallery.galleryBuilder.github to github.api;
    }
}
