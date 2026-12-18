/* Context of the SysML Editor: actors, external systems and the external interfaces. */
package SysMLEditorSystemContext {
    private import SysMLEditorData::*;
    private import SysMLEditorComponents::*;
    private import DoDAF::*;
    private import SysMLEditorLinks::*;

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
        part aiAgent : AiAgent;
        part ci : CiPipeline;
        part maintainer : Maintainer;
        part vscode : VsCode;
        part workspace : WorkspaceFiles;
        part github : GitHub;

        interface modelerToVsCode : ModelerToVsCode
            connect modeler.ui to vscode.ui;
        interface sysMLEditorToVsCode : SysMLEditorToVsCode
            connect editor.vscodeApi to vscode.api;
        interface aiAgentToSysMLEditor : AiAgentToSysMLEditor
            connect aiAgent.mcp to editor.mcpStdio;
        interface aiAgentToSysMLEditorCli : AiAgentToSysMLEditorCli
            connect aiAgent.shell to editor.cliInvocation;
        interface ciPipelineToSysMLEditor : CiPipelineToSysMLEditor
            connect ci.shell to editor.cliInvocation;
        interface sysMLEditorToWorkspaceFiles : SysMLEditorToWorkspaceFiles
            connect editor.files to workspace.store;
        interface sysMLEditorToGitHub : SysMLEditorToGitHub
            connect editor.github to github.api;
        interface ciPipelineToGitHub : CiPipelineToGitHub
            connect ci.github to github.api;
        interface maintainerToGitHub : MaintainerToGitHub
            connect maintainer.github to github.api;
    }
}
