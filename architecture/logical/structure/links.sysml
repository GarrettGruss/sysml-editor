/* Pair interface definitions of the SysML Editor: one per pair of interacting sibling components. */
package SysMLEditorLinks {
    private import SysMLEditorData::*;

    doc /* One interface definition for each pair of sibling components that interact, at every level of the decomposition and in the context. Each is named for the pair and specialises the link definition of the transport (LspLink, PostMessageLink, McpHttpLink, PhysicalLink, CliLink, EmbedLink, WorkerLink for the runtime protocols, ModelLink and CallLink for in-process access). Its doc names the code behind it and its nested items name what crosses it. The usage of each sits in the part definition that owns both ends; the detail is delegated down by bind. */

    interface def CliToCore :> ModelLink {
        doc /* cli uses core through in-process model access. Code: 39 import and call edges from cli to core (backend -> editPlanner, elementIds, manifestLoader, modelIndex, parser; editCommands -> editPlanner, elementIds, modelChecker; frontEnd -> diagramSerializer, elementIds, modelIndex, parser, workspaceEngine, toolHandlers, editPlanner; inspectCommands -> elementIds, modelChecker, modelIndex; physicalCommands -> parser; projectCommands -> manifestLoader, parser, projectArchive; serverCommands -> editPlanner, elementIds, toolHandlers). For example crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-core/src/apply.rs; crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-core/src/check.rs. */
    }

    interface def CliToLanguageServer :> LspLink {
        doc /* The CLI is a socket client of a live server (sysml/tool and sysml/applyOps), found through the discovery records. Code: 4 import and call edges from cli to languageServer (backend -> serverTransport; serverCommands -> lspRouter, serverTransport). For example crates/sysml-cli/src/discovery.rs -> crates/sysml-ls/src/winpipe.rs; crates/sysml-cli/src/mcp.rs -> crates/sysml-ls/src/lib.rs. */
        item initialize : SysMLEditorLsp::initialize;
        item initialized : SysMLEditorLsp::initialized;
        item 'sysml/tool' : SysMLEditorLsp::'sysml/tool';
        item 'sysml/applyOps' : SysMLEditorLsp::'sysml/applyOps';
    }

    interface def CliToPhysicalModeler :> PhysicalLink {
        doc /* The physical commands of the CLI call the physical runner in process. Code: 8 import and call edges from cli to physicalModeler (frontEnd -> driftChecker, runner; physicalCommands -> allocations, runner; serverCommands -> runner). For example crates/sysml-cli/src/commands.rs -> crates/sysml-physical/src/lib.rs; crates/sysml-cli/src/commands.rs -> crates/sysml-physical/src/check.rs. */
        item 'sysml physical extract' : ToolCall;
        item 'sysml physical allocate' : ToolCall;
        item 'sysml physical check' : ToolCall;
    }

    interface def ToolchainToCli :> CliLink {
        doc /* CI and the parser gates spawn the sysml binary. */
        item 'sysml check' : ToolCall;
        item 'sysml physical extract' : ToolCall;
        item 'sysml physical check' : ToolCall;
        item 'sysml parse' : ToolCall;
    }

    interface def DiagramWebviewToCore :> ModelLink {
        doc /* diagramWebview uses core through in-process model access. Code: 1 import and call edges from diagramWebview to core (renderer -> editPlanner). For example src/webview/diagram/renderer.ts -> src/edit/shorthand-parse.ts. */
    }

    interface def ExtensionHostToCore :> ModelLink {
        doc /* extensionHost uses core through in-process model access. Code: 112 import and call edges from extensionHost to core (diagramHost -> modelIndex, toolHandlers, editPlanner; dodafGenerator -> modelIndex, toolHandlers; host -> modelIndex, toolHandlers, editPlanner; modelHost -> modelIndex, editPlanner, parser, toolHandlers; modelTree -> editPlanner, modelIndex; propertiesView -> modelIndex; uiDriver -> toolHandlers). 32 edges back from core to extensionHost (editPlanner -> diagramHost; toolHandlers -> diagramHost, dodafGenerator, modelHost, modelTree, uiDriver). For example src/agent-ui-driver.ts -> src/agent-tools/ui-driver.ts; src/agent-ui-driver.ts -> src/agent-tools/ui-support.ts. */
    }

    interface def LanguageServerToCore :> ModelLink {
        doc /* languageServer uses core through in-process model access. Code: 26 import and call edges from languageServer to core (lspRouter -> editPlanner, editorAssist, elementIds, manifestLoader, modelIndex, parser, toolHandlers, workspaceEngine; planService -> diagramSerializer, editPlanner, elementIds, workspaceEngine; workspaceHub -> editPlanner, elementIds, toolHandlers). For example crates/sysml-ls/src/lib.rs -> crates/sysml-core/src/lib.rs; crates/sysml-ls/src/lib.rs -> crates/sysml-core/src/apply.rs. */
    }

    interface def MarkdownPreviewToCore :> ModelLink {
        doc /* markdownPreview uses core through in-process model access. Code: 2 import and call edges from markdownPreview to core (plugin -> modelIndex). For example src/markdown/preview.ts -> src/model/index.ts; src/markdown/resolve.ts -> src/model/index.ts. */
    }

    interface def McpToCore :> ModelLink {
        doc /* mcp uses core through in-process model access. Code: 4 import and call edges from mcp to core (channels -> modelIndex, toolHandlers; server -> toolHandlers). 1 edges back from core to mcp (toolHandlers -> skills). For example src/agent-integration.ts -> src/agent-tools/index.ts; src/agent-integration.ts -> src/model/index.ts. */
    }

    interface def PhysicalModelerToCore :> ModelLink {
        doc /* physicalModeler uses core through in-process model access. Code: 24 import and call edges from physicalModeler to core (allocations -> elementIds, modelIndex, parser; driftChecker -> elementIds, modelIndex, parser; extractor -> elementIds, modelIndex, parser; runner -> manifestLoader, parser, elementIds). For example crates/sysml-physical/src/alloc.rs -> crates/sysml-core/src/lib.rs; crates/sysml-physical/src/alloc.rs -> crates/sysml-core/src/parser/mod.rs. */
    }

    interface def RequirementsWebviewToCore :> ModelLink {
        doc /* requirementsWebview uses core through in-process model access. Code: 16 import and call edges from requirementsWebview to core (requirementsHost -> editPlanner, modelIndex). 5 edges back from core to requirementsWebview (editPlanner -> requirementsHost; toolHandlers -> requirementsHost). For example src/requirements/commands.ts -> src/model/index.ts; src/requirements/configurations.ts -> src/edit/variability.ts. */
    }

    interface def ToolchainToCore :> ModelLink {
        doc /* toolchain uses core through in-process model access. Code: 40 import and call edges from toolchain to core (bundler -> parser, toolHandlers; parserGate -> editPlanner, modelIndex, toolHandlers, parser). For example scripts/compare-cores.ts -> src/model/index.ts; scripts/compare-diagnostics.ts -> src/model/index.ts. */
    }

    interface def ExtensionHostToDiagramWebview :> PostMessageLink {
        doc /* The diagram custom editor of the host posts view models and style to the webview and receives gestures and model intents. Code: 2 import and call edges from extensionHost to diagramWebview (diagramHost -> layout). 30 edges back from diagramWebview to extensionHost (interaction -> diagramHost, uiDriver, webviewHighlighter; layout -> diagramHost; renderer -> webviewHighlighter, diagramHost, uiDriver). For example src/diagram/edits.ts -> src/webview/diagram/geometry.ts; src/diagram/edits.ts -> src/webview/diagram/route-edit.ts. */
        item diagramRender : SysMLEditorWebview::DiagramRender;
        item diagramCopyImage : SysMLEditorWebview::DiagramCopyImage;
        item diagramExportPng : SysMLEditorWebview::DiagramExportPng;
        item diagramGetMetrics : SysMLEditorWebview::DiagramGetMetrics;
        item diagramCommand : SysMLEditorWebview::DiagramCommand;
        item diagramResetHover : SysMLEditorWebview::DiagramResetHover;
        item diagramSelect : SysMLEditorWebview::DiagramSelect;
        item diagramTestGesture : SysMLEditorWebview::DiagramTestGesture;
        item diagramHighlight : SysMLEditorWebview::DiagramHighlight;
        item diagramClearHighlights : SysMLEditorWebview::DiagramClearHighlights;
        item diagramTypeSuggestionsResult : SysMLEditorWebview::DiagramTypeSuggestionsResult;
        item diagramNameCheckResult : SysMLEditorWebview::DiagramNameCheckResult;
        item diagramNotice : SysMLEditorWebview::DiagramNotice;
        item diagramEditRejected : SysMLEditorWebview::DiagramEditRejected;
        item diagramEditApplied : SysMLEditorWebview::DiagramEditApplied;
        item diagramReady : SysMLEditorWebview::DiagramReady;
        item diagramRendered : SysMLEditorWebview::DiagramRendered;
        item diagramLayoutChanged : SysMLEditorWebview::DiagramLayoutChanged;
        item diagramCrossings : SysMLEditorWebview::DiagramCrossings;
        item diagramEdit : SysMLEditorWebview::DiagramEdit;
        item diagramSelection : SysMLEditorWebview::DiagramSelection;
        item diagramHover : SysMLEditorWebview::DiagramHover;
        item diagramRelink : SysMLEditorWebview::DiagramRelink;
        item diagramNodeCommand : SysMLEditorWebview::DiagramNodeCommand;
        item diagramModel : SysMLEditorWebview::DiagramModel;
        item diagramNameCheck : SysMLEditorWebview::DiagramNameCheck;
        item diagramTypeSuggestions : SysMLEditorWebview::DiagramTypeSuggestions;
        item diagramDropElements : SysMLEditorWebview::DiagramDropElements;
        item diagramPngResult : SysMLEditorWebview::DiagramPngResult;
        item diagramCopyResult : SysMLEditorWebview::DiagramCopyResult;
        item diagramMetricsResult : SysMLEditorWebview::DiagramMetricsResult;
        item diagramGestureResult : SysMLEditorWebview::DiagramGestureResult;
        item diagramOpenAsText : SysMLEditorWebview::DiagramOpenAsText;
        item diagramError : SysMLEditorWebview::DiagramError;
    }

    interface def MarkdownPreviewToDiagramWebview :> CallLink {
        doc /* markdownPreview uses diagramWebview through in-process calls. Code: 3 import and call edges from markdownPreview to diagramWebview (webview -> layout, renderer). For example src/webview/markdown/preview.ts -> src/webview/diagram/geometry.ts; src/webview/markdown/preview.ts -> src/webview/diagram/layout.ts. */
    }

    interface def ExtensionHostToLanguageServer :> LspLink {
        doc /* The extension host starts the Rust server over stdio (initialize, document sync, requests, reverse requests). */
        item 'initialize' : SysMLEditorLsp::'initialize';
        item 'initialized' : SysMLEditorLsp::'initialized';
        item 'shutdown' : SysMLEditorLsp::'shutdown';
        item 'exit' : SysMLEditorLsp::'exit';
        item 'textDocument/didOpen' : SysMLEditorLsp::'textDocument/didOpen';
        item 'textDocument/didChange' : SysMLEditorLsp::'textDocument/didChange';
        item 'textDocument/didClose' : SysMLEditorLsp::'textDocument/didClose';
        item 'textDocument/didSave' : SysMLEditorLsp::'textDocument/didSave';
        item 'workspace/didChangeWatchedFiles' : SysMLEditorLsp::'workspace/didChangeWatchedFiles';
        item 'textDocument/definition' : SysMLEditorLsp::'textDocument/definition';
        item 'textDocument/references' : SysMLEditorLsp::'textDocument/references';
        item 'textDocument/prepareRename' : SysMLEditorLsp::'textDocument/prepareRename';
        item 'textDocument/rename' : SysMLEditorLsp::'textDocument/rename';
        item 'textDocument/hover' : SysMLEditorLsp::'textDocument/hover';
        item 'textDocument/completion' : SysMLEditorLsp::'textDocument/completion';
        item 'textDocument/documentSymbol' : SysMLEditorLsp::'textDocument/documentSymbol';
        item 'workspace/symbol' : SysMLEditorLsp::'workspace/symbol';
        item 'textDocument/publishDiagnostics' : SysMLEditorLsp::'textDocument/publishDiagnostics';
        item 'client/registerCapability' : SysMLEditorLsp::'client/registerCapability';
        item 'sysml/projects' : SysMLEditorLsp::'sysml/projects';
        item 'sysml/tool' : SysMLEditorLsp::'sysml/tool';
        item 'sysml/applyOps' : SysMLEditorLsp::'sysml/applyOps';
        item 'sysml/trust' : SysMLEditorLsp::'sysml/trust';
        item 'model/documents' : SysMLEditorLsp::'model/documents';
        item 'model/tree' : SysMLEditorLsp::'model/tree';
        item 'model/element' : SysMLEditorLsp::'model/element';
        item 'model/validate' : SysMLEditorLsp::'model/validate';
        item 'model/plan' : SysMLEditorLsp::'model/plan';
        item 'model/preview' : SysMLEditorLsp::'model/preview';
        item 'model/diagram' : SysMLEditorLsp::'model/diagram';
        item 'model/changed' : SysMLEditorLsp::'model/changed';
        item 'sysml/applyPlan' : SysMLEditorLsp::'sysml/applyPlan';
        item 'sysml/uiTool' : SysMLEditorLsp::'sysml/uiTool';
    }

    interface def MarkdownPreviewToExtensionHost :> CallLink {
        doc /* markdownPreview uses extensionHost through in-process calls. Code: 5 import and call edges from markdownPreview to extensionHost (plugin -> diagramHost, modelHost; webview -> diagramHost). 1 edges back from extensionHost to markdownPreview (host -> plugin). For example src/markdown/plugin.ts -> src/diagram/view-model.ts; src/markdown/preview.ts -> src/workspace/workspace-model.ts. */
    }

    interface def ExtensionHostToMcp :> CallLink {
        doc /* extensionHost uses mcp through in-process calls. Code: 4 import and call edges from extensionHost to mcp (diagramHost -> channels; dodafGenerator -> channels; host -> channels). 3 edges back from mcp to extensionHost (channels -> dodafGenerator, host, modelHost). For example src/diagram/agent-service.ts -> src/agent-paths.ts; src/dodaf/commands.ts -> src/agent-integration.ts. */
    }

    interface def RequirementsWebviewToExtensionHost :> ModelLink {
        doc /* requirementsWebview uses extensionHost through in-process model access. Code: 14 import and call edges from requirementsWebview to extensionHost (requirementsHost -> diagramHost, modelHost, modelTree, uiDriver; requirementsView -> webviewHighlighter). 4 edges back from extensionHost to requirementsWebview (host -> requirementsHost; uiDriver -> requirementsHost). For example src/requirements/commands.ts -> src/command-events.ts; src/requirements/commands.ts -> src/diagram/write-file.ts. */
    }

    interface def ToolchainToExtensionHost :> CallLink {
        doc /* toolchain uses extensionHost through in-process calls. Code: 14 import and call edges from toolchain to extensionHost (parserGate -> diagramHost, host, modelHost). For example scripts/compare-cores.ts -> src/client/compare.ts; scripts/compare-cores.ts -> src/diagnostics/problems.ts. */
    }

    interface def LanguageServerToPhysicalModeler :> PhysicalLink {
        doc /* The workspace hub serves the physical agent tools of sysml/tool by calling the physical runner. Code: 1 import and call edges from languageServer to physicalModeler (workspaceHub -> runner). For example crates/sysml-ls/src/hub.rs -> crates/sysml-physical/src/tools.rs. */
        item sysml_physical_extract : ToolCall;
        item sysml_physical_allocate : ToolCall;
        item sysml_physical_check : ToolCall;
    }

    interface def ToolchainToRequirementsWebview :> CallLink {
        doc /* toolchain uses requirementsWebview through in-process calls. Code: 1 import and call edges from toolchain to requirementsWebview (parserGate -> requirementsHost). For example scripts/plan-corpus/requirements.ts -> src/requirements/relations.ts. */
    }

    interface def EditCommandsToBackend :> CallLink {
        doc /* editCommands uses backend through in-process calls. Code: 1 import and call edges from editCommands to backend (editCommands -> headlessModel). For example crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-cli/src/headless.rs. */
    }

    interface def FrontEndToBackend :> CallLink {
        doc /* frontEnd uses backend through in-process calls. Code: 4 import and call edges from frontEnd to backend (argumentParser -> headlessModel, serverDiscovery; verbComposer -> headlessModel, serverDiscovery). 1 edges back from backend to frontEnd (serverDiscovery -> argumentParser). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/discovery.rs; crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/headless.rs. */
    }

    interface def InspectCommandsToBackend :> CallLink {
        doc /* inspectCommands uses backend through in-process calls. Code: 3 import and call edges from inspectCommands to backend (inspectCommands -> headlessModel). For example crates/sysml-cli/src/check_cmd.rs -> crates/sysml-cli/src/headless.rs; crates/sysml-cli/src/index_cmd.rs -> crates/sysml-cli/src/headless.rs. */
    }

    interface def ServerCommandsToBackend :> CallLink {
        doc /* serverCommands uses backend through in-process calls. Code: 2 import and call edges from serverCommands to backend (serverCommands -> serverDiscovery). For example crates/sysml-cli/src/mcp.rs -> crates/sysml-cli/src/discovery.rs; crates/sysml-cli/src/server_cmd.rs -> crates/sysml-cli/src/discovery.rs. */
    }

    interface def EditCommandsToEnvelope :> CallLink {
        doc /* editCommands uses envelope through in-process calls. Code: 1 import and call edges from editCommands to envelope (editCommands -> envelope). For example crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-cli/src/envelope.rs. */
    }

    interface def EditCommandsToFrontEnd :> CallLink {
        doc /* editCommands uses frontEnd through in-process calls. Code: 3 import and call edges from editCommands to frontEnd (editCommands -> argumentParser, commandDispatcher, verbComposer). 1 edges back from frontEnd to editCommands (argumentParser -> editCommands). For example crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-cli/src/args.rs; crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-cli/src/commands.rs. */
    }

    interface def EditCommandsToInspectCommands :> CallLink {
        doc /* editCommands uses inspectCommands through in-process calls. Code: 1 import and call edges from editCommands to inspectCommands (editCommands -> inspectCommands). For example crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-cli/src/check_cmd.rs. */
    }

    interface def EditCommandsToServerCommands :> CallLink {
        doc /* editCommands uses serverCommands through in-process calls. Code: 1 import and call edges from editCommands to serverCommands (editCommands -> serverCommands). For example crates/sysml-cli/src/apply_cmd.rs -> crates/sysml-cli/src/mcp.rs. */
    }

    interface def FrontEndToEnvelope :> CallLink {
        doc /* frontEnd uses envelope through in-process calls. Code: 3 import and call edges from frontEnd to envelope (argumentParser -> envelope; commandDispatcher -> envelope; verbComposer -> envelope). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/envelope.rs; crates/sysml-cli/src/commands.rs -> crates/sysml-cli/src/envelope.rs. */
    }

    interface def InspectCommandsToEnvelope :> CallLink {
        doc /* inspectCommands uses envelope through in-process calls. Code: 3 import and call edges from inspectCommands to envelope (inspectCommands -> envelope). For example crates/sysml-cli/src/check_cmd.rs -> crates/sysml-cli/src/envelope.rs; crates/sysml-cli/src/index_cmd.rs -> crates/sysml-cli/src/envelope.rs. */
    }

    interface def PhysicalCommandsToEnvelope :> CallLink {
        doc /* physicalCommands uses envelope through in-process calls. Code: 1 import and call edges from physicalCommands to envelope (physicalCommands -> envelope). For example crates/sysml-cli/src/physical_cmd.rs -> crates/sysml-cli/src/envelope.rs. */
    }

    interface def ProjectCommandsToEnvelope :> CallLink {
        doc /* projectCommands uses envelope through in-process calls. Code: 1 import and call edges from projectCommands to envelope (projectCommands -> envelope). For example crates/sysml-cli/src/project_cmd.rs -> crates/sysml-cli/src/envelope.rs. */
    }

    interface def ServerCommandsToEnvelope :> CallLink {
        doc /* serverCommands uses envelope through in-process calls. Code: 3 import and call edges from serverCommands to envelope (serverCommands -> envelope). For example crates/sysml-cli/src/mcp.rs -> crates/sysml-cli/src/envelope.rs; crates/sysml-cli/src/server_cmd.rs -> crates/sysml-cli/src/envelope.rs. */
    }

    interface def FrontEndToInspectCommands :> CallLink {
        doc /* frontEnd uses inspectCommands through in-process calls. Code: 3 import and call edges from frontEnd to inspectCommands (argumentParser -> inspectCommands). 3 edges back from inspectCommands to frontEnd (inspectCommands -> commandDispatcher). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/check_cmd.rs; crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/index_cmd.rs. */
    }

    interface def PhysicalCommandsToFrontEnd :> CallLink {
        doc /* physicalCommands uses frontEnd through in-process calls. Code: 2 import and call edges from physicalCommands to frontEnd (physicalCommands -> argumentParser, commandDispatcher). 1 edges back from frontEnd to physicalCommands (argumentParser -> physicalCommands). For example crates/sysml-cli/src/physical_cmd.rs -> crates/sysml-cli/src/args.rs; crates/sysml-cli/src/physical_cmd.rs -> crates/sysml-cli/src/commands.rs. */
    }

    interface def FrontEndToProjectCommands :> CallLink {
        doc /* frontEnd uses projectCommands through in-process calls. Code: 1 import and call edges from frontEnd to projectCommands (argumentParser -> projectCommands). 1 edges back from projectCommands to frontEnd (projectCommands -> commandDispatcher). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/project_cmd.rs. */
    }

    interface def FrontEndToServerCommands :> CallLink {
        doc /* frontEnd uses serverCommands through in-process calls. Code: 4 import and call edges from frontEnd to serverCommands (argumentParser -> serverCommands; verbComposer -> serverCommands). 4 edges back from serverCommands to frontEnd (serverCommands -> argumentParser, commandDispatcher). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/mcp.rs; crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/server_cmd.rs. */
    }

    interface def PhysicalCommandsToInspectCommands :> CallLink {
        doc /* physicalCommands uses inspectCommands through in-process calls. Code: 1 import and call edges from physicalCommands to inspectCommands (physicalCommands -> inspectCommands). For example crates/sysml-cli/src/physical_cmd.rs -> crates/sysml-cli/src/check_cmd.rs. */
    }

    interface def ProjectCommandsToInspectCommands :> CallLink {
        doc /* projectCommands uses inspectCommands through in-process calls. Code: 1 import and call edges from projectCommands to inspectCommands (projectCommands -> inspectCommands). For example crates/sysml-cli/src/project_cmd.rs -> crates/sysml-cli/src/check_cmd.rs. */
    }

    interface def EditPlannerToDiagramSerializer :> ModelLink {
        doc /* editPlanner uses diagramSerializer through in-process model access. Code: 1 import and call edges from editPlanner to diagramSerializer (diagramSyncEditor -> diagramFileCodec). For example crates/sysml-core/src/edit/diagrams.rs -> crates/sysml-core/src/diagram/mod.rs. */
    }

    interface def DiagramSerializerToElementIds :> ModelLink {
        doc /* diagramSerializer uses elementIds through in-process model access. Code: 2 import and call edges from diagramSerializer to elementIds (diagramMigrator -> idReconciler, liveIdTable). For example crates/sysml-core/src/diagram/migrate.rs -> crates/sysml-core/src/ids/mod.rs; crates/sysml-core/src/diagram/migrate.rs -> crates/sysml-core/src/ids/reconcile.rs. */
    }

    interface def DiagramSerializerToModelIndex :> ModelLink {
        doc /* diagramSerializer uses modelIndex through in-process model access. Code: 1 import and call edges from diagramSerializer to modelIndex (diagramMigrator -> elementGraph). For example crates/sysml-core/src/diagram/migrate.rs -> crates/sysml-core/src/model/mod.rs. */
    }

    interface def DiagramSerializerToParser :> ModelLink {
        doc /* diagramSerializer uses parser through in-process model access. Code: 1 import and call edges from diagramSerializer to parser (diagramMigrator -> syntaxTreeParser). 1 edges back from parser to diagramSerializer (sourceFormatter -> diagramFileCodec). For example crates/sysml-core/src/diagram/migrate.rs -> crates/sysml-core/src/parser/mod.rs. */
    }

    interface def DiagramSerializerToWorkspaceEngine :> ModelLink {
        doc /* diagramSerializer uses workspaceEngine through in-process model access. Code: 1 import and call edges from diagramSerializer to workspaceEngine (diagramMigrator -> librarySnapshot). For example crates/sysml-core/src/diagram/migrate.rs -> crates/sysml-core/src/snapshot.rs. */
    }

    interface def EditPlannerToElementIds :> ModelLink {
        doc /* editPlanner uses elementIds through in-process model access. Code: 3 import and call edges from editPlanner to elementIds (operationBatch -> liveIdTable; planEngine -> idReconciler, liveIdTable). For example crates/sysml-core/src/apply.rs -> crates/sysml-core/src/ids/mod.rs; crates/sysml-core/src/edit/mod.rs -> crates/sysml-core/src/ids/mod.rs. */
    }

    interface def ManifestLoaderToEditPlanner :> ModelLink {
        doc /* manifestLoader uses editPlanner through in-process model access. Code: 1 import and call edges from manifestLoader to editPlanner (dependencyResolver -> planEngine). For example crates/sysml-core/src/dependencies.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def ModelCheckerToEditPlanner :> ModelLink {
        doc /* modelChecker uses editPlanner through in-process model access. Code: 1 import and call edges from modelChecker to editPlanner (modelChecker -> planEngine). For example crates/sysml-core/src/check.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def EditPlannerToModelIndex :> ModelLink {
        doc /* editPlanner uses modelIndex through in-process model access. Code: 78 import and call edges from editPlanner to modelIndex (behaviorEditor -> elementGraph, nameResolver; connectionEditor -> elementGraph, nameResolver; deleteImpactAnalyzer -> elementGraph, nameResolver; diagramSyncEditor -> elementGraph; findReplaceEngine -> elementGraph; memberEditor -> elementGraph, nameResolver; packageExporter -> elementGraph; planEngine -> elementGraph; propertyEditor -> elementGraph, nameResolver; refactorEditor -> elementGraph, nameResolver; requirementEditor -> elementGraph, nameResolver; tsEditPlanner -> tsModelIndex; variabilityEditor -> elementGraph, nameResolver). 1 edges back from modelIndex to editPlanner (tsModelIndex -> tsEditPlanner). For example crates/sysml-core/src/edit/mod.rs -> crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/model/names.rs. */
    }

    interface def EditPlannerToParser :> ModelLink {
        doc /* editPlanner uses parser through in-process model access. Code: 14 import and call edges from editPlanner to parser (behaviorEditor -> lexer; memberEditor -> lexer; planEngine -> lexer, syntaxTreeParser; propertyEditor -> lexer; refactorEditor -> lexer; tsEditPlanner -> tsParser). 2 edges back from parser to editPlanner (sourceFormatter -> operationBatch, planEngine). For example crates/sysml-core/src/edit/mod.rs -> crates/sysml-core/src/lexer.rs; crates/sysml-core/src/edit/mod.rs -> crates/sysml-core/src/parser/mod.rs. */
    }

    interface def ToolHandlersToEditPlanner :> ModelLink {
        doc /* toolHandlers uses editPlanner through in-process model access. Code: 26 import and call edges from toolHandlers to editPlanner (diagramToolHandlers -> behaviorEditor, planEngine; dodafToolHandlers -> behaviorEditor, planEngine; editToolHandlers -> planEngine; readToolHandlers -> planEngine, refactorEditor; requirementsToolHandlers -> planEngine; toolDispatcher -> planEngine; tsToolHandlers -> tsEditPlanner). 1 edges back from editPlanner to toolHandlers (operationBatch -> toolDispatcher). For example crates/sysml-core/src/tools/mod.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/tools/behavior_tools.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def EditPlannerToWorkspaceEngine :> ModelLink {
        doc /* editPlanner uses workspaceEngine through in-process model access. Code: 32 import and call edges from editPlanner to workspaceEngine (behaviorEditor -> workspaceIndex; connectionEditor -> workspaceIndex; deleteImpactAnalyzer -> workspaceIndex; findReplaceEngine -> workspaceIndex; memberEditor -> workspaceIndex; packageExporter -> workspaceIndex; planEngine -> workspaceIndex; propertyEditor -> workspaceIndex; refactorEditor -> workspaceIndex; requirementEditor -> workspaceIndex; variabilityEditor -> workspaceIndex). For example crates/sysml-core/src/edit/mod.rs -> crates/sysml-core/src/workspace.rs; crates/sysml-core/src/edit/add_element.rs -> crates/sysml-core/src/workspace.rs. */
    }

    interface def EditorAssistToModelIndex :> ModelLink {
        doc /* editorAssist uses modelIndex through in-process model access. Code: 2 import and call edges from editorAssist to modelIndex (editorAssist -> modelNavigator, nameResolver). For example crates/sysml-core/src/assist.rs -> crates/sysml-core/src/nav.rs; crates/sysml-core/src/assist.rs -> crates/sysml-core/src/resolve.rs. */
    }

    interface def ParserToEditorAssist :> ModelLink {
        doc /* parser uses editorAssist through in-process model access. Code: 1 import and call edges from parser to editorAssist (sourceFormatter -> editorAssist). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/assist.rs. */
    }

    interface def EditorAssistToWorkspaceEngine :> ModelLink {
        doc /* editorAssist uses workspaceEngine through in-process model access. Code: 1 import and call edges from editorAssist to workspaceEngine (editorAssist -> workspaceIndex). 1 edges back from workspaceEngine to editorAssist (incrementalEngine -> editorAssist). For example crates/sysml-core/src/assist.rs -> crates/sysml-core/src/workspace.rs. */
    }

    interface def ModelCheckerToElementIds :> ModelLink {
        doc /* modelChecker uses elementIds through in-process model access. Code: 1 import and call edges from modelChecker to elementIds (modelChecker -> liveIdTable). For example crates/sysml-core/src/check.rs -> crates/sysml-core/src/ids/mod.rs. */
    }

    interface def ElementIdsToModelIndex :> ModelLink {
        doc /* elementIds uses modelIndex through in-process model access. Code: 2 import and call edges from elementIds to modelIndex (idReconciler -> elementGraph; liveIdTable -> elementGraph). 1 edges back from modelIndex to elementIds (modelQueryApi -> liveIdTable). For example crates/sysml-core/src/ids/live.rs -> crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/ids/reconcile.rs -> crates/sysml-core/src/model/mod.rs. */
    }

    interface def ParserToElementIds :> ModelLink {
        doc /* parser uses elementIds through in-process model access. Code: 1 import and call edges from parser to elementIds (sourceFormatter -> liveIdTable). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/ids/mod.rs. */
    }

    interface def ParserToManifestLoader :> ModelLink {
        doc /* parser uses manifestLoader through in-process model access. Code: 5 import and call edges from parser to manifestLoader (sourceFormatter -> dependencyResolver, lockFileManager, manifestParser, projectScope). 4 edges back from manifestLoader to parser (dependencyResolver -> sourceFormatter; lockFileManager -> sourceFormatter; manifestParser -> sourceFormatter; projectScope -> sourceFormatter). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/dependencies.rs; crates/sysml-core/src/lib.rs -> crates/sysml-core/src/lock.rs. */
    }

    interface def ProjectArchiveToManifestLoader :> ModelLink {
        doc /* projectArchive uses manifestLoader through in-process model access. Code: 3 import and call edges from projectArchive to manifestLoader (projectArchive -> lockFileManager, manifestParser, projectScope). For example crates/sysml-core/src/kpar.rs -> crates/sysml-core/src/lock.rs; crates/sysml-core/src/kpar.rs -> crates/sysml-core/src/manifest.rs. */
    }

    interface def ModelCheckerToModelIndex :> ModelLink {
        doc /* modelChecker uses modelIndex through in-process model access. Code: 3 import and call edges from modelChecker to modelIndex (modelChecker -> elementGraph, nameResolver, ruleValidator). For example crates/sysml-core/src/check.rs -> crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/check.rs -> crates/sysml-core/src/resolve.rs. */
    }

    interface def ParserToModelChecker :> ModelLink {
        doc /* parser uses modelChecker through in-process model access. Code: 1 import and call edges from parser to modelChecker (sourceFormatter -> modelChecker). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/check.rs. */
    }

    interface def ModelCheckerToToolHandlers :> ModelLink {
        doc /* modelChecker uses toolHandlers through in-process model access. Code: 1 import and call edges from modelChecker to toolHandlers (modelChecker -> toolDispatcher). For example crates/sysml-core/src/check.rs -> crates/sysml-core/src/tools/mod.rs. */
    }

    interface def ModelCheckerToWorkspaceEngine :> ModelLink {
        doc /* modelChecker uses workspaceEngine through in-process model access. Code: 1 import and call edges from modelChecker to workspaceEngine (modelChecker -> workspaceIndex). For example crates/sysml-core/src/check.rs -> crates/sysml-core/src/workspace.rs. */
    }

    interface def ModelIndexToParser :> ModelLink {
        doc /* modelIndex uses parser through in-process model access. Code: 8 import and call edges from modelIndex to parser (elementGraph -> lexer, syntaxTreeParser; modelNavigator -> syntaxTreeParser; ruleValidator -> syntaxTreeParser; tsModelIndex -> tsParser). 5 edges back from parser to modelIndex (sourceFormatter -> elementGraph, modelNavigator, modelQueryApi, nameResolver, ruleValidator). For example crates/sysml-core/src/model/mod.rs -> crates/sysml-core/src/cst.rs; crates/sysml-core/src/model/mod.rs -> crates/sysml-core/src/syntax_kind.rs. */
    }

    interface def ToolHandlersToModelIndex :> ModelLink {
        doc /* toolHandlers uses modelIndex through in-process model access. Code: 27 import and call edges from toolHandlers to modelIndex (diagramToolHandlers -> nameResolver; dodafToolHandlers -> elementGraph, nameResolver; editToolHandlers -> elementGraph, nameResolver; readToolHandlers -> elementGraph, modelQueryApi, nameResolver; requirementsToolHandlers -> elementGraph, modelQueryApi, nameResolver; toolDispatcher -> elementGraph, nameResolver; tsToolHandlers -> tsModelIndex). For example crates/sysml-core/src/tools/behavior_tools.rs -> crates/sysml-core/src/model/names.rs; crates/sysml-core/src/tools/behavior_tools.rs -> crates/sysml-core/src/resolve.rs. */
    }

    interface def WorkspaceEngineToModelIndex :> ModelLink {
        doc /* workspaceEngine uses modelIndex through in-process model access. Code: 7 import and call edges from workspaceEngine to modelIndex (incrementalEngine -> elementGraph, nameResolver, ruleValidator; librarySnapshot -> elementGraph; parseCache -> elementGraph; workspaceIndex -> elementGraph). 4 edges back from modelIndex to workspaceEngine (modelNavigator -> workspaceIndex; modelQueryApi -> incrementalEngine; nameResolver -> workspaceIndex; ruleValidator -> workspaceIndex). For example crates/sysml-core/src/cache.rs -> crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/engine.rs -> crates/sysml-core/src/resolve.rs. */
    }

    interface def ParserToProjectArchive :> ModelLink {
        doc /* parser uses projectArchive through in-process model access. Code: 1 import and call edges from parser to projectArchive (sourceFormatter -> projectArchive). 1 edges back from projectArchive to parser (projectArchive -> sourceFormatter). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/kpar.rs. */
    }

    interface def ParserToToolHandlers :> ModelLink {
        doc /* parser uses toolHandlers through in-process model access. Code: 1 import and call edges from parser to toolHandlers (sourceFormatter -> toolDispatcher). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/tools/mod.rs. */
    }

    interface def ParserToWorkspaceEngine :> ModelLink {
        doc /* parser uses workspaceEngine through in-process model access. Code: 6 import and call edges from parser to workspaceEngine (sourceFormatter -> incrementalEngine, librarySnapshot, parseCache, workspaceIndex). 3 edges back from workspaceEngine to parser (incrementalEngine -> syntaxTreeParser; parseCache -> syntaxTreeParser). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/cache.rs; crates/sysml-core/src/lib.rs -> crates/sysml-core/src/engine.rs. */
    }

    interface def ProjectArchiveToWorkspaceEngine :> ModelLink {
        doc /* projectArchive uses workspaceEngine through in-process model access. Code: 1 import and call edges from projectArchive to workspaceEngine (projectArchive -> incrementalEngine). For example crates/sysml-core/src/kpar.rs -> crates/sysml-core/src/pipeline.rs. */
    }

    interface def ToolHandlersToWorkspaceEngine :> ModelLink {
        doc /* toolHandlers uses workspaceEngine through in-process model access. Code: 12 import and call edges from toolHandlers to workspaceEngine (diagramToolHandlers -> workspaceIndex; dodafToolHandlers -> workspaceIndex; editToolHandlers -> workspaceIndex; readToolHandlers -> workspaceIndex; requirementsToolHandlers -> workspaceIndex; toolDispatcher -> workspaceIndex). For example crates/sysml-core/src/tools/behavior_tools.rs -> crates/sysml-core/src/workspace.rs; crates/sysml-core/src/tools/diagram_model.rs -> crates/sysml-core/src/workspace.rs. */
    }

    interface def InteractionToLayout :> CallLink {
        doc /* interaction uses layout through in-process calls. Code: 12 import and call edges from interaction to layout (diagramShell -> edgeRouter, selectionLayout, structureLayout; gestureEngine -> edgeRouter, structureLayout). 4 edges back from layout to interaction (edgeRouter -> gestureEngine; selectionLayout -> gestureEngine). For example src/webview/diagram/connect.ts -> src/webview/diagram/geometry.ts; src/webview/diagram/connect.ts -> src/webview/diagram/routing.ts. */
    }

    interface def RendererToInteraction :> CallLink {
        doc /* renderer uses interaction through in-process calls. Code: 13 import and call edges from renderer to interaction (svgNotation -> diagramShell, gestureEngine). 3 edges back from interaction to renderer (diagramShell -> imageExporter, svgNotation). For example src/webview/diagram/renderer.ts -> src/webview/diagram/connect.ts; src/webview/diagram/renderer.ts -> src/webview/diagram/find.ts. */
    }

    interface def RendererToLayout :> CallLink {
        doc /* renderer uses layout through in-process calls. Code: 20 import and call edges from renderer to layout (imageExporter -> structureLayout; svgNotation -> edgeRouter, selectionLayout, sequenceLayout, structureLayout). For example src/webview/diagram/arial-measure.ts -> src/webview/diagram/geometry.ts; src/webview/diagram/cull.ts -> src/webview/diagram/geometry.ts. */
    }

    interface def DodafGeneratorToDiagramHost :> CallLink {
        doc /* dodafGenerator uses diagramHost through in-process calls. Code: 11 import and call edges from dodafGenerator to diagramHost (dodafDocumentWriter -> diagramViewModelBuilder; dodafPlanner -> diagramAuthoring, diagramFileStore, diagramViewModelBuilder). 2 edges back from diagramHost to dodafGenerator (diagramViewModelBuilder -> dodafLibrary, dodafTableBuilder). For example src/dodaf/allocation.ts -> src/diagram/create.ts; src/dodaf/diagram-builds.ts -> src/diagram/create.ts. */
    }

    interface def HostToDiagramHost :> CallLink {
        doc /* host uses diagramHost through in-process calls. Code: 5 import and call edges from host to diagramHost (activation -> diagramAgentService, diagramCommandBinding, diagramCustomEditor, diagramViewModelBuilder). For example src/extension.ts -> src/diagram/agent-service.ts; src/extension.ts -> src/diagram/commands.ts. */
    }

    interface def ModelHostToDiagramHost :> ModelLink {
        doc /* modelHost uses diagramHost through in-process model access. Code: 19 import and call edges from modelHost to diagramHost (diagramLintPublisher -> diagramCustomEditor, diagramFileStore, diagramViewModelBuilder; editApplier -> diagramAuthoring, diagramCommandBinding, diagramCustomEditor, diagramFileStore, diagramViewModelBuilder; modelInteraction -> diagramCustomEditor; modelService -> diagramViewModelBuilder). 9 edges back from diagramHost to modelHost (diagramAuthoring -> modelService; diagramCommandBinding -> workspaceModel; diagramCustomEditor -> editApplier, modelInteraction, modelService, workspaceModel). For example src/diagnostics/diagram-publisher.ts -> src/diagram/crossing-store.ts; src/diagnostics/diagram-publisher.ts -> src/diagram/format.ts. */
    }

    interface def DiagramHostToModelTree :> ModelLink {
        doc /* diagramHost uses modelTree through in-process model access. Code: 4 import and call edges from diagramHost to modelTree (diagramAuthoring -> treeModel; diagramCommandBinding -> treeModel; diagramCustomEditor -> relationshipCreator). 1 edges back from modelTree to diagramHost (treeProvider -> diagramCustomEditor). For example src/diagram/commands.ts -> src/tree/tree-model.ts; src/diagram/create.ts -> src/tree/tree-model.ts. */
    }

    interface def DiagramHostToUiDriver :> CallLink {
        doc /* diagramHost uses uiDriver through in-process calls. Code: 5 import and call edges from diagramHost to uiDriver (diagramCommandBinding -> userActionRecorder; diagramCustomEditor -> gestureReplayer; diagramStyleEditor -> gestureReplayer). 1 edges back from uiDriver to diagramHost (uiCommandRunner -> diagramCustomEditor). For example src/diagram/commands.ts -> src/command-events.ts; src/diagram/diagram-editor.ts -> src/ui-gestures.ts. */
    }

    interface def DodafGeneratorToHost :> CallLink {
        doc /* dodafGenerator uses host through in-process calls. Code: 1 import and call edges from dodafGenerator to host (dodafLibrary -> serverModelClient). 1 edges back from host to dodafGenerator (activation -> dodafCommandFlow). For example src/dodaf/library.ts -> src/client/server-index.ts. */
    }

    interface def DodafGeneratorToModelHost :> ModelLink {
        doc /* dodafGenerator uses modelHost through in-process model access. Code: 2 import and call edges from dodafGenerator to modelHost (dodafPlanner -> diagramLintPublisher). For example src/dodaf/diagram-builds.ts -> src/diagram/lint.ts; src/dodaf/plan.ts -> src/diagram/lint.ts. */
    }

    interface def DodafGeneratorToUiDriver :> CallLink {
        doc /* dodafGenerator uses uiDriver through in-process calls. Code: 1 import and call edges from dodafGenerator to uiDriver (dodafCommandFlow -> userActionRecorder). For example src/dodaf/commands.ts -> src/command-events.ts. */
    }

    interface def HostToModelHost :> ModelLink {
        doc /* host uses modelHost through in-process model access. Code: 8 import and call edges from host to modelHost (activation -> diagramLintPublisher, editApplier, modelInteraction, modelService, problemsPublisher, workspaceModel; compareMode -> problemsPublisher). 3 edges back from modelHost to host (editApplier -> planClient, reverseRequestHandler; modelService -> planClient). For example src/client/compare-glue.ts -> src/diagnostics/problems.ts; src/extension.ts -> src/diagnostics/diagram-publisher.ts. */
    }

    interface def HostToModelTree :> ModelLink {
        doc /* host uses modelTree through in-process model access. Code: 6 import and call edges from host to modelTree (activation -> newEntryFlow, treeModel, treeProvider). For example src/extension.ts -> src/tree/library-commands.ts; src/extension.ts -> src/tree/new-entry.ts. */
    }

    interface def HostToPropertiesView :> CallLink {
        doc /* host uses propertiesView through in-process calls. Code: 1 import and call edges from host to propertiesView (activation -> propertiesPanelHost). For example src/extension.ts -> src/tree/properties-view.ts. */
    }

    interface def HostToSearchView :> CallLink {
        doc /* host uses searchView through in-process calls. Code: 1 import and call edges from host to searchView (activation -> searchBoxHost). For example src/extension.ts -> src/tree/search-view.ts. */
    }

    interface def HostToUiDriver :> CallLink {
        doc /* host uses uiDriver through in-process calls. Code: 3 import and call edges from host to uiDriver (activation -> uiCommandRunner, userActionRecorder; projectSupport -> userActionRecorder). For example src/client/project-commands.ts -> src/command-events.ts; src/extension.ts -> src/agent-ui-driver.ts. */
    }

    interface def ModelHostToModelTree :> ModelLink {
        doc /* modelHost uses modelTree through in-process model access. Code: 7 import and call edges from modelHost to modelTree (editApplier -> treeModel; modelInteraction -> newEntryFlow, relationshipCreator, treeModel; modelService -> treeModel; workspaceModel -> treeModel). 2 edges back from modelTree to modelHost (relationshipCreator -> modelService; treeProvider -> modelService). For example src/model-service/commands.ts -> src/tree/tree-model.ts; src/model-service/interactive.ts -> src/tree/create-relationship.ts. */
    }

    interface def PropertiesViewToModelHost :> ModelLink {
        doc /* propertiesView uses modelHost through in-process model access. Code: 3 import and call edges from propertiesView to modelHost (propertiesPanelHost -> modelInteraction; propertiesWebview -> modelInteraction). For example src/tree/properties-view.ts -> src/model-service/properties.ts; src/webview/properties/main.ts -> src/model-service/properties.ts. */
    }

    interface def ModelHostToUiDriver :> CallLink {
        doc /* modelHost uses uiDriver through in-process calls. Code: 1 import and call edges from modelHost to uiDriver (modelInteraction -> userActionRecorder). For example src/model-service/commands.ts -> src/command-events.ts. */
    }

    interface def PropertiesViewToModelTree :> ModelLink {
        doc /* propertiesView uses modelTree through in-process model access. Code: 1 import and call edges from propertiesView to modelTree (propertiesPanelHost -> treeModel). For example src/tree/properties-view.ts -> src/tree/tree-model.ts. */
    }

    interface def UiDriverToModelTree :> CallLink {
        doc /* uiDriver uses modelTree through in-process calls. Code: 3 import and call edges from uiDriver to modelTree (uiCommandRunner -> newEntryFlow, treeModel, treeProvider). 1 edges back from modelTree to uiDriver (newEntryFlow -> userActionRecorder). For example src/agent-ui-driver.ts -> src/tree/new-entry-flow.ts; src/agent-ui-driver.ts -> src/tree/tree-model.ts. */
    }

    interface def LspRouterToPlanService :> CallLink {
        doc /* lspRouter uses planService through in-process calls. Code: 1 import and call edges from lspRouter to planService (lspRouter -> planService). 1 edges back from planService to lspRouter (planService -> lspRouter). For example crates/sysml-ls/src/lib.rs -> crates/sysml-ls/src/plan.rs. */
    }

    interface def LspRouterToServerTransport :> CallLink {
        doc /* lspRouter uses serverTransport through in-process calls. Code: 2 import and call edges from lspRouter to serverTransport (lspRouter -> socketListener, windowsPipeTransport). For example crates/sysml-ls/src/lib.rs -> crates/sysml-ls/src/socket.rs; crates/sysml-ls/src/lib.rs -> crates/sysml-ls/src/winpipe.rs. */
    }

    interface def LspRouterToWorkspaceHub :> CallLink {
        doc /* lspRouter uses workspaceHub through in-process calls. Code: 1 import and call edges from lspRouter to workspaceHub (lspRouter -> workspaceHub). 1 edges back from workspaceHub to lspRouter (workspaceHub -> lspRouter). For example crates/sysml-ls/src/lib.rs -> crates/sysml-ls/src/hub.rs. */
    }

    interface def WorkspaceHubToServerTransport :> CallLink {
        doc /* workspaceHub uses serverTransport through in-process calls. Code: 1 import and call edges from workspaceHub to serverTransport (workspaceHub -> socketListener). For example crates/sysml-ls/src/hub.rs -> crates/sysml-ls/src/socket.rs. */
    }

    interface def PluginToWebview :> EmbedLink {
        doc /* The plugin writes the view model into the rendered HTML; the preview script reads it. */
        item viewModel : DiagramScene;
        item markdownDiagramPlaceholder : SysMLEditorWebview::MarkdownDiagramPlaceholder;
        item markdownDrawnReport : SysMLEditorWebview::MarkdownDrawnReport;
    }

    interface def BridgeToServer :> McpHttpLink {
        doc /* The stdio bridge relays every tool call over loopback HTTP with a bearer token to the server hosted in the extension host. Code: 2 import and call edges from bridge to server (bridgeProcess -> mcpDiscoveryFile; bridgeRelay -> mcpDiscoveryFile). For example src/mcp/bridge-core.ts -> src/mcp/discovery.ts; src/mcp/bridge-main.ts -> src/mcp/discovery.ts. */
        item sysml_list_files : ToolCall;
        item sysml_get_element_tree : ToolCall;
        item sysml_get_element : ToolCall;
        item sysml_validate : ToolCall;
        item sysml_guide : ToolCall;
        item sysml_delete_impact : ToolCall;
        item sysml_related_elements : ToolCall;
        item sysml_shown_in : ToolCall;
        item sysml_relationship_kinds : ToolCall;
        item sysml_create_element : ToolCall;
        item sysml_delete_element : ToolCall;
        item sysml_rename_element : ToolCall;
        item sysml_set_element_properties : ToolCall;
        item sysml_create_relationship : ToolCall;
        item sysml_set_transition : ToolCall;
        item sysml_repair_element : ToolCall;
        item sysml_redefine_feature : ToolCall;
        item sysml_find_replace : ToolCall;
        item sysml_duplicate_element : ToolCall;
        item sysml_export_package : ToolCall;
        item sysml_state_action : ToolCall;
        item sysml_add_case_member : ToolCall;
        item sysml_create_variation : ToolCall;
        item sysml_set_variant : ToolCall;
        item sysml_set_visibility : ToolCall;
        item sysml_set_expression : ToolCall;
        item sysml_list_diagrams : ToolCall;
        item sysml_read_diagram : ToolCall;
        item sysml_create_diagram : ToolCall;
        item sysml_add_to_diagram : ToolCall;
        item sysml_remove_from_diagram : ToolCall;
        item sysml_layout_diagram : ToolCall;
        item sysml_apply_diagram_aspect : ToolCall;
        item sysml_show_hide_diagram_members : ToolCall;
        item sysml_diagram_view : ToolCall;
        item sysml_requirement_part : ToolCall;
        item sysml_read_requirements_document : ToolCall;
        item sysml_create_requirement : ToolCall;
        item sysml_read_verification_matrix : ToolCall;
        item sysml_dodaf_generate : ToolCall;
        item sysml_physical_extract : ToolCall;
        item sysml_physical_allocate : ToolCall;
        item sysml_physical_check : ToolCall;
        item sysml_get_editor_context : ToolCall;
        item sysml_ui_command : ToolCall;
        item sysml_ui_answer : ToolCall;
        item sysml_ui_state : ToolCall;
        item sysml_ui_diagram : ToolCall;
        item sysml_ui_requirements : ToolCall;
        item sysml_ui_tree : ToolCall;
        item sysml_ui_screenshot : ToolCall;
        item sysml_ui_highlight : ToolCall;
        item sysml_ui_wait_for_user : ToolCall;
    }

    interface def ChannelsToServer :> CallLink {
        doc /* channels uses server through in-process calls. Code: 2 import and call edges from channels to server (agentIntegrationAdapter -> mcpHttpServer, mcpServerController). For example src/agent-integration.ts -> src/mcp/server.ts; src/agent-integration.ts -> src/mcp/server-controller.ts. */
    }

    interface def ServerToSkills :> CallLink {
        doc /* server uses skills through in-process calls. Code: 2 import and call edges from server to skills (mcpHttpServer -> skills). For example src/mcp/server.ts -> src/skills/bundle.generated.ts; src/mcp/server.ts -> src/skills/instructions.ts. */
    }

    interface def DriftCheckerToAllocations :> CallLink {
        doc /* driftChecker uses allocations through in-process calls. Code: 2 import and call edges from driftChecker to allocations (driftChecker -> allocationFileCodec, globMatcher). 1 edges back from allocations to driftChecker (allocationEditor -> driftChecker). For example crates/sysml-physical/src/check.rs -> crates/sysml-physical/src/alloc.rs; crates/sysml-physical/src/check.rs -> crates/sysml-physical/src/glob.rs. */
    }

    interface def ExtractorToAllocations :> CallLink {
        doc /* extractor uses allocations through in-process calls. Code: 1 import and call edges from extractor to allocations (physicalModelBuilder -> globMatcher). For example crates/sysml-physical/src/model.rs -> crates/sysml-physical/src/glob.rs. */
    }

    interface def RunnerToAllocations :> CallLink {
        doc /* runner uses allocations through in-process calls. Code: 4 import and call edges from runner to allocations (physicalToolHandlers -> allocationEditor; physicalVerbRunner -> allocationEditor, allocationFileCodec, globMatcher). 1 edges back from allocations to runner (allocationEditor -> physicalVerbRunner). For example crates/sysml-physical/src/lib.rs -> crates/sysml-physical/src/alloc.rs; crates/sysml-physical/src/lib.rs -> crates/sysml-physical/src/allocate.rs. */
    }

    interface def RunnerToDriftChecker :> CallLink {
        doc /* runner uses driftChecker through in-process calls. Code: 2 import and call edges from runner to driftChecker (physicalVerbRunner -> driftChecker). 1 edges back from driftChecker to runner (driftChecker -> physicalConfigReader). For example crates/sysml-physical/src/lib.rs -> crates/sysml-physical/src/check.rs; crates/sysml-physical/src/run.rs -> crates/sysml-physical/src/check.rs. */
    }

    interface def RunnerToExtractor :> CallLink {
        doc /* runner uses extractor through in-process calls. Code: 7 import and call edges from runner to extractor (physicalVerbRunner -> extractorFramework, physicalIdAssigner, physicalModelBuilder). 1 edges back from extractor to runner (physicalModelBuilder -> physicalConfigReader). For example crates/sysml-physical/src/lib.rs -> crates/sysml-physical/src/extract/mod.rs; crates/sysml-physical/src/lib.rs -> crates/sysml-physical/src/ids.rs. */
    }

    interface def RequirementsHostToRequirementsView :> PostMessageLink {
        doc /* The requirements panel in the host posts the document and receives edits; the webview is the three views. 9 edges back from requirementsView to requirementsHost (configurationsView -> configurationsTable, requirementsEditorPanel; matrixView -> requirementsEditorPanel, verificationMatrixBuilder; requirementsDocumentView -> requirementsDocumentModel, requirementsEditorPanel, verificationMatrixBuilder). For example src/webview/requirements/configurations-view.ts -> src/requirements/configurations-shape.ts; src/webview/requirements/configurations-view.ts -> src/requirements/protocol.ts. */
        item requirementsRender : SysMLEditorWebview::RequirementsRender;
        item requirementsNotice : SysMLEditorWebview::RequirementsNotice;
        item requirementsGetMetrics : SysMLEditorWebview::RequirementsGetMetrics;
        item requirementsExportPng : SysMLEditorWebview::RequirementsExportPng;
        item requirementsTestGesture : SysMLEditorWebview::RequirementsTestGesture;
        item requirementsHighlight : SysMLEditorWebview::RequirementsHighlight;
        item requirementsClearHighlights : SysMLEditorWebview::RequirementsClearHighlights;
        item requirementsSetView : SysMLEditorWebview::RequirementsSetView;
        item requirementsTestWidth : SysMLEditorWebview::RequirementsTestWidth;
        item requirementsConflict : SysMLEditorWebview::RequirementsConflict;
        item requirementsReady : SysMLEditorWebview::RequirementsReady;
        item requirementsSelected : SysMLEditorWebview::RequirementsSelected;
        item requirementsIntent : SysMLEditorWebview::RequirementsIntent;
        item requirementsViewChanged : SysMLEditorWebview::RequirementsViewChanged;
        item requirementsError : SysMLEditorWebview::RequirementsError;
        item requirementsMetricsResult : SysMLEditorWebview::RequirementsMetricsResult;
        item requirementsPngResult : SysMLEditorWebview::RequirementsPngResult;
        item requirementsGestureResult : SysMLEditorWebview::RequirementsGestureResult;
    }

    interface def CiToBundler :> CliLink {
        doc /* The CI workflow runs the bundle and package scripts (npm run build and package). */
    }

    interface def ReleaseToBundler :> CliLink {
        doc /* The release workflow bundles and packages one VSIX per target. */
    }

    interface def CiToParserGate :> CliLink {
        doc /* The pull request workflow runs the parser gates and the nightly workflow runs the core comparison (npm run gate:parser, gate:parser:rust, compare-cores). */
    }

    interface def ReleaseToGallery :> CliLink {
        doc /* The release workflow builds the gallery site and deploys it to GitHub Pages. */
    }

    interface def ArgumentParserToCommandDispatcher :> CallLink {
        doc /* argumentParser uses commandDispatcher through in-process calls. Code: 1 import and call edges from argumentParser to commandDispatcher (argumentParser -> commandDispatcher). 1 edges back from commandDispatcher to argumentParser (commandDispatcher -> argumentParser). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/commands.rs. */
    }

    interface def ArgumentParserToHelpRenderer :> CallLink {
        doc /* argumentParser uses helpRenderer through in-process calls. Code: 1 import and call edges from argumentParser to helpRenderer (argumentParser -> helpRenderer). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/help.rs. */
    }

    interface def ArgumentParserToVerbComposer :> CallLink {
        doc /* argumentParser uses verbComposer through in-process calls. Code: 1 import and call edges from argumentParser to verbComposer (argumentParser -> verbComposer). 1 edges back from verbComposer to argumentParser (verbComposer -> argumentParser). For example crates/sysml-cli/src/main.rs -> crates/sysml-cli/src/verbs.rs. */
    }

    interface def VerbComposerToCommandDispatcher :> CallLink {
        doc /* verbComposer uses commandDispatcher through in-process calls. Code: 1 import and call edges from verbComposer to commandDispatcher (verbComposer -> commandDispatcher). For example crates/sysml-cli/src/verbs.rs -> crates/sysml-cli/src/commands.rs. */
    }

    interface def DiagramFileCodecToDiagramMigrator :> ModelLink {
        doc /* diagramFileCodec uses diagramMigrator through in-process model access. Code: 1 import and call edges from diagramFileCodec to diagramMigrator (diagramFileCodec -> diagramMigrator). 1 edges back from diagramMigrator to diagramFileCodec (diagramMigrator -> diagramFileCodec). For example crates/sysml-core/src/diagram/mod.rs -> crates/sysml-core/src/diagram/migrate.rs. */
    }

    interface def BehaviorEditorToConnectionEditor :> ModelLink {
        doc /* behaviorEditor uses connectionEditor through in-process model access. Code: 2 import and call edges from behaviorEditor to connectionEditor (behaviorEditor -> connectionEditor). For example crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/edit/connect.rs; crates/sysml-core/src/edit/use_case.rs -> crates/sysml-core/src/edit/connect.rs. */
    }

    interface def BehaviorEditorToMemberEditor :> ModelLink {
        doc /* behaviorEditor uses memberEditor through in-process model access. Code: 3 import and call edges from behaviorEditor to memberEditor (behaviorEditor -> memberEditor). For example crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/edit/delete.rs; crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/edit/insert.rs. */
    }

    interface def BehaviorEditorToPlanEngine :> ModelLink {
        doc /* behaviorEditor uses planEngine through in-process model access. Code: 5 import and call edges from behaviorEditor to planEngine (behaviorEditor -> planEngine). 3 edges back from planEngine to behaviorEditor (planEngine -> behaviorEditor). For example crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/edit/text.rs. */
    }

    interface def BehaviorEditorToRefactorEditor :> ModelLink {
        doc /* behaviorEditor uses refactorEditor through in-process model access. Code: 4 import and call edges from behaviorEditor to refactorEditor (behaviorEditor -> refactorEditor). For example crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/edit/refs.rs; crates/sysml-core/src/edit/behavior.rs -> crates/sysml-core/src/edit/refscan.rs. */
    }

    interface def MemberEditorToConnectionEditor :> ModelLink {
        doc /* memberEditor uses connectionEditor through in-process model access. Code: 3 import and call edges from memberEditor to connectionEditor (memberEditor -> connectionEditor). 1 edges back from connectionEditor to memberEditor (connectionEditor -> memberEditor). For example crates/sysml-core/src/edit/add_element.rs -> crates/sysml-core/src/edit/connect.rs; crates/sysml-core/src/edit/add_member.rs -> crates/sysml-core/src/edit/connect.rs. */
    }

    interface def ConnectionEditorToPlanEngine :> ModelLink {
        doc /* connectionEditor uses planEngine through in-process model access. Code: 3 import and call edges from connectionEditor to planEngine (connectionEditor -> planEngine). 2 edges back from planEngine to connectionEditor (planEngine -> connectionEditor). For example crates/sysml-core/src/edit/connect.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/connect.rs -> crates/sysml-core/src/edit/text.rs. */
    }

    interface def ConnectionEditorToPropertyEditor :> ModelLink {
        doc /* connectionEditor uses propertyEditor through in-process model access. Code: 1 import and call edges from connectionEditor to propertyEditor (connectionEditor -> propertyEditor). For example crates/sysml-core/src/edit/connect.rs -> crates/sysml-core/src/edit/comment.rs. */
    }

    interface def ConnectionEditorToRefactorEditor :> ModelLink {
        doc /* connectionEditor uses refactorEditor through in-process model access. Code: 2 import and call edges from connectionEditor to refactorEditor (connectionEditor -> refactorEditor). 1 edges back from refactorEditor to connectionEditor (refactorEditor -> connectionEditor). For example crates/sysml-core/src/edit/connect.rs -> crates/sysml-core/src/edit/refs.rs; crates/sysml-core/src/edit/kinds.rs -> crates/sysml-core/src/edit/specialize.rs. */
    }

    interface def RequirementEditorToConnectionEditor :> ModelLink {
        doc /* requirementEditor uses connectionEditor through in-process model access. Code: 1 import and call edges from requirementEditor to connectionEditor (requirementEditor -> connectionEditor). For example crates/sysml-core/src/edit/requirement_parts.rs -> crates/sysml-core/src/edit/connect.rs. */
    }

    interface def VariabilityEditorToConnectionEditor :> ModelLink {
        doc /* variabilityEditor uses connectionEditor through in-process model access. Code: 1 import and call edges from variabilityEditor to connectionEditor (variabilityEditor -> connectionEditor). For example crates/sysml-core/src/edit/variability.rs -> crates/sysml-core/src/edit/connect.rs. */
    }

    interface def DeleteImpactAnalyzerToPlanEngine :> ModelLink {
        doc /* deleteImpactAnalyzer uses planEngine through in-process model access. Code: 1 import and call edges from deleteImpactAnalyzer to planEngine (deleteImpactAnalyzer -> planEngine). 1 edges back from planEngine to deleteImpactAnalyzer (planEngine -> deleteImpactAnalyzer). For example crates/sysml-core/src/edit/delete_impact.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def DeleteImpactAnalyzerToPropertyEditor :> ModelLink {
        doc /* deleteImpactAnalyzer uses propertyEditor through in-process model access. Code: 1 import and call edges from deleteImpactAnalyzer to propertyEditor (deleteImpactAnalyzer -> propertyEditor). For example crates/sysml-core/src/edit/delete_impact.rs -> crates/sysml-core/src/edit/decl.rs. */
    }

    interface def DeleteImpactAnalyzerToRefactorEditor :> ModelLink {
        doc /* deleteImpactAnalyzer uses refactorEditor through in-process model access. Code: 1 import and call edges from deleteImpactAnalyzer to refactorEditor (deleteImpactAnalyzer -> refactorEditor). For example crates/sysml-core/src/edit/delete_impact.rs -> crates/sysml-core/src/edit/refscan.rs. */
    }

    interface def FindReplaceEngineToDiagramSyncEditor :> ModelLink {
        doc /* findReplaceEngine uses diagramSyncEditor through in-process model access. Code: 1 import and call edges from findReplaceEngine to diagramSyncEditor (findReplaceEngine -> diagramSyncEditor). For example crates/sysml-core/src/edit/find_replace.rs -> crates/sysml-core/src/edit/diagrams.rs. */
    }

    interface def MemberEditorToDiagramSyncEditor :> ModelLink {
        doc /* memberEditor uses diagramSyncEditor through in-process model access. Code: 1 import and call edges from memberEditor to diagramSyncEditor (memberEditor -> diagramSyncEditor). For example crates/sysml-core/src/edit/nest.rs -> crates/sysml-core/src/edit/diagrams.rs. */
    }

    interface def PackageExporterToDiagramSyncEditor :> ModelLink {
        doc /* packageExporter uses diagramSyncEditor through in-process model access. Code: 1 import and call edges from packageExporter to diagramSyncEditor (packageExporter -> diagramSyncEditor). For example crates/sysml-core/src/edit/export_package.rs -> crates/sysml-core/src/edit/diagrams.rs. */
    }

    interface def DiagramSyncEditorToPlanEngine :> ModelLink {
        doc /* diagramSyncEditor uses planEngine through in-process model access. Code: 1 import and call edges from diagramSyncEditor to planEngine (diagramSyncEditor -> planEngine). 1 edges back from planEngine to diagramSyncEditor (planEngine -> diagramSyncEditor). For example crates/sysml-core/src/edit/diagrams.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def DiagramSyncEditorToRefactorEditor :> ModelLink {
        doc /* diagramSyncEditor uses refactorEditor through in-process model access. Code: 1 import and call edges from diagramSyncEditor to refactorEditor (diagramSyncEditor -> refactorEditor). 1 edges back from refactorEditor to diagramSyncEditor (refactorEditor -> diagramSyncEditor). For example crates/sysml-core/src/edit/diagrams.rs -> crates/sysml-core/src/edit/refscan.rs. */
    }

    interface def FindReplaceEngineToPlanEngine :> ModelLink {
        doc /* findReplaceEngine uses planEngine through in-process model access. Code: 2 import and call edges from findReplaceEngine to planEngine (findReplaceEngine -> planEngine). 1 edges back from planEngine to findReplaceEngine (planEngine -> findReplaceEngine). For example crates/sysml-core/src/edit/find_replace.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/find_replace.rs -> crates/sysml-core/src/edit/text.rs. */
    }

    interface def FindReplaceEngineToPropertyEditor :> ModelLink {
        doc /* findReplaceEngine uses propertyEditor through in-process model access. Code: 1 import and call edges from findReplaceEngine to propertyEditor (findReplaceEngine -> propertyEditor). For example crates/sysml-core/src/edit/find_replace.rs -> crates/sysml-core/src/edit/comment.rs. */
    }

    interface def FindReplaceEngineToRefactorEditor :> ModelLink {
        doc /* findReplaceEngine uses refactorEditor through in-process model access. Code: 2 import and call edges from findReplaceEngine to refactorEditor (findReplaceEngine -> refactorEditor). For example crates/sysml-core/src/edit/find_replace.rs -> crates/sysml-core/src/edit/refscan.rs; crates/sysml-core/src/edit/find_replace.rs -> crates/sysml-core/src/edit/rename.rs. */
    }

    interface def PackageExporterToMemberEditor :> ModelLink {
        doc /* packageExporter uses memberEditor through in-process model access. Code: 1 import and call edges from packageExporter to memberEditor (packageExporter -> memberEditor). For example crates/sysml-core/src/edit/export_package.rs -> crates/sysml-core/src/edit/insert.rs. */
    }

    interface def MemberEditorToPlanEngine :> ModelLink {
        doc /* memberEditor uses planEngine through in-process model access. Code: 13 import and call edges from memberEditor to planEngine (memberEditor -> planEngine). 7 edges back from planEngine to memberEditor (planEngine -> memberEditor). For example crates/sysml-core/src/edit/add_element.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/add_element.rs -> crates/sysml-core/src/edit/text.rs. */
    }

    interface def MemberEditorToPropertyEditor :> ModelLink {
        doc /* memberEditor uses propertyEditor through in-process model access. Code: 7 import and call edges from memberEditor to propertyEditor (memberEditor -> propertyEditor). 3 edges back from propertyEditor to memberEditor (propertyEditor -> memberEditor). For example crates/sysml-core/src/edit/add_element.rs -> crates/sysml-core/src/edit/comment.rs; crates/sysml-core/src/edit/add_element.rs -> crates/sysml-core/src/edit/tagging.rs. */
    }

    interface def MemberEditorToRefactorEditor :> ModelLink {
        doc /* memberEditor uses refactorEditor through in-process model access. Code: 8 import and call edges from memberEditor to refactorEditor (memberEditor -> refactorEditor). 2 edges back from refactorEditor to memberEditor (refactorEditor -> memberEditor). For example crates/sysml-core/src/edit/add_element.rs -> crates/sysml-core/src/edit/refs.rs; crates/sysml-core/src/edit/add_member.rs -> crates/sysml-core/src/edit/refs.rs. */
    }

    interface def RequirementEditorToMemberEditor :> ModelLink {
        doc /* requirementEditor uses memberEditor through in-process model access. Code: 3 import and call edges from requirementEditor to memberEditor (requirementEditor -> memberEditor). For example crates/sysml-core/src/edit/requirement_parts.rs -> crates/sysml-core/src/edit/insert.rs; crates/sysml-core/src/edit/requirements.rs -> crates/sysml-core/src/edit/delete.rs. */
    }

    interface def VariabilityEditorToMemberEditor :> ModelLink {
        doc /* variabilityEditor uses memberEditor through in-process model access. Code: 2 import and call edges from variabilityEditor to memberEditor (variabilityEditor -> memberEditor). For example crates/sysml-core/src/edit/variability.rs -> crates/sysml-core/src/edit/delete.rs; crates/sysml-core/src/edit/variability.rs -> crates/sysml-core/src/edit/insert.rs. */
    }

    interface def OperationBatchToPlanEngine :> ModelLink {
        doc /* operationBatch uses planEngine through in-process model access. Code: 1 import and call edges from operationBatch to planEngine (operationBatch -> planEngine). For example crates/sysml-core/src/apply.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def PackageExporterToPlanEngine :> ModelLink {
        doc /* packageExporter uses planEngine through in-process model access. Code: 2 import and call edges from packageExporter to planEngine (packageExporter -> planEngine). 1 edges back from planEngine to packageExporter (planEngine -> packageExporter). For example crates/sysml-core/src/edit/export_package.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/export_package.rs -> crates/sysml-core/src/edit/text.rs. */
    }

    interface def PackageExporterToPropertyEditor :> ModelLink {
        doc /* packageExporter uses propertyEditor through in-process model access. Code: 1 import and call edges from packageExporter to propertyEditor (packageExporter -> propertyEditor). For example crates/sysml-core/src/edit/export_package.rs -> crates/sysml-core/src/edit/decl.rs. */
    }

    interface def PackageExporterToRefactorEditor :> ModelLink {
        doc /* packageExporter uses refactorEditor through in-process model access. Code: 1 import and call edges from packageExporter to refactorEditor (packageExporter -> refactorEditor). For example crates/sysml-core/src/edit/export_package.rs -> crates/sysml-core/src/edit/refscan.rs. */
    }

    interface def PropertyEditorToPlanEngine :> ModelLink {
        doc /* propertyEditor uses planEngine through in-process model access. Code: 12 import and call edges from propertyEditor to planEngine (propertyEditor -> planEngine). 7 edges back from planEngine to propertyEditor (planEngine -> propertyEditor). For example crates/sysml-core/src/edit/comment.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/comment.rs -> crates/sysml-core/src/edit/text.rs. */
    }

    interface def RefactorEditorToPlanEngine :> ModelLink {
        doc /* refactorEditor uses planEngine through in-process model access. Code: 8 import and call edges from refactorEditor to planEngine (refactorEditor -> planEngine). 7 edges back from planEngine to refactorEditor (planEngine -> refactorEditor). For example crates/sysml-core/src/edit/redefine.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/refs.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def RequirementEditorToPlanEngine :> ModelLink {
        doc /* requirementEditor uses planEngine through in-process model access. Code: 3 import and call edges from requirementEditor to planEngine (requirementEditor -> planEngine). 2 edges back from planEngine to requirementEditor (planEngine -> requirementEditor). For example crates/sysml-core/src/edit/requirement_parts.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/requirements.rs -> crates/sysml-core/src/edit/mod.rs. */
    }

    interface def VariabilityEditorToPlanEngine :> ModelLink {
        doc /* variabilityEditor uses planEngine through in-process model access. Code: 2 import and call edges from variabilityEditor to planEngine (variabilityEditor -> planEngine). 1 edges back from planEngine to variabilityEditor (planEngine -> variabilityEditor). For example crates/sysml-core/src/edit/variability.rs -> crates/sysml-core/src/edit/mod.rs; crates/sysml-core/src/edit/variability.rs -> crates/sysml-core/src/edit/text.rs. */
    }

    interface def PropertyEditorToRefactorEditor :> ModelLink {
        doc /* propertyEditor uses refactorEditor through in-process model access. Code: 5 import and call edges from propertyEditor to refactorEditor (propertyEditor -> refactorEditor). 5 edges back from refactorEditor to propertyEditor (refactorEditor -> propertyEditor). For example crates/sysml-core/src/edit/comment.rs -> crates/sysml-core/src/edit/refs.rs; crates/sysml-core/src/edit/props.rs -> crates/sysml-core/src/edit/refscan.rs. */
    }

    interface def RequirementEditorToPropertyEditor :> ModelLink {
        doc /* requirementEditor uses propertyEditor through in-process model access. Code: 3 import and call edges from requirementEditor to propertyEditor (requirementEditor -> propertyEditor). 1 edges back from propertyEditor to requirementEditor (propertyEditor -> requirementEditor). For example crates/sysml-core/src/edit/requirements.rs -> crates/sysml-core/src/edit/comment.rs; crates/sysml-core/src/edit/requirements.rs -> crates/sysml-core/src/edit/decl.rs. */
    }

    interface def RequirementEditorToRefactorEditor :> ModelLink {
        doc /* requirementEditor uses refactorEditor through in-process model access. Code: 3 import and call edges from requirementEditor to refactorEditor (requirementEditor -> refactorEditor). For example crates/sysml-core/src/edit/requirement_parts.rs -> crates/sysml-core/src/edit/refs.rs; crates/sysml-core/src/edit/requirements.rs -> crates/sysml-core/src/edit/refs.rs. */
    }

    interface def VariabilityEditorToRefactorEditor :> ModelLink {
        doc /* variabilityEditor uses refactorEditor through in-process model access. Code: 2 import and call edges from variabilityEditor to refactorEditor (variabilityEditor -> refactorEditor). For example crates/sysml-core/src/edit/variability.rs -> crates/sysml-core/src/edit/redefine.rs; crates/sysml-core/src/edit/variability.rs -> crates/sysml-core/src/edit/refs.rs. */
    }

    interface def IdReconcilerToIdSidecarStore :> ModelLink {
        doc /* idReconciler uses idSidecarStore through in-process model access. Code: 1 import and call edges from idReconciler to idSidecarStore (idReconciler -> idSidecarStore). For example crates/sysml-core/src/ids/reconcile.rs -> crates/sysml-core/src/ids/sidecar.rs. */
    }

    interface def LiveIdTableToIdReconciler :> ModelLink {
        doc /* liveIdTable uses idReconciler through in-process model access. Code: 2 import and call edges from liveIdTable to idReconciler (liveIdTable -> idReconciler). 1 edges back from idReconciler to liveIdTable (idReconciler -> liveIdTable). For example crates/sysml-core/src/ids/mod.rs -> crates/sysml-core/src/ids/reconcile.rs; crates/sysml-core/src/ids/live.rs -> crates/sysml-core/src/ids/reconcile.rs. */
    }

    interface def LiveIdTableToIdSidecarStore :> ModelLink {
        doc /* liveIdTable uses idSidecarStore through in-process model access. Code: 2 import and call edges from liveIdTable to idSidecarStore (liveIdTable -> idSidecarStore). For example crates/sysml-core/src/ids/mod.rs -> crates/sysml-core/src/ids/sidecar.rs; crates/sysml-core/src/ids/live.rs -> crates/sysml-core/src/ids/sidecar.rs. */
    }

    interface def LockFileManagerToDependencyResolver :> ModelLink {
        doc /* lockFileManager uses dependencyResolver through in-process model access. Code: 1 import and call edges from lockFileManager to dependencyResolver (lockFileManager -> dependencyResolver). For example crates/sysml-core/src/lock.rs -> crates/sysml-core/src/resolver.rs. */
    }

    interface def DependencyResolverToManifestParser :> ModelLink {
        doc /* dependencyResolver uses manifestParser through in-process model access. Code: 2 import and call edges from dependencyResolver to manifestParser (dependencyResolver -> manifestParser). For example crates/sysml-core/src/dependencies.rs -> crates/sysml-core/src/manifest.rs; crates/sysml-core/src/resolver.rs -> crates/sysml-core/src/manifest.rs. */
    }

    interface def DependencyResolverToProjectScope :> ModelLink {
        doc /* dependencyResolver uses projectScope through in-process model access. Code: 1 import and call edges from dependencyResolver to projectScope (dependencyResolver -> projectScope). For example crates/sysml-core/src/dependencies.rs -> crates/sysml-core/src/project.rs. */
    }

    interface def LockFileManagerToManifestParser :> ModelLink {
        doc /* lockFileManager uses manifestParser through in-process model access. Code: 1 import and call edges from lockFileManager to manifestParser (lockFileManager -> manifestParser). For example crates/sysml-core/src/lock.rs -> crates/sysml-core/src/manifest.rs. */
    }

    interface def LockFileManagerToProjectScope :> ModelLink {
        doc /* lockFileManager uses projectScope through in-process model access. Code: 1 import and call edges from lockFileManager to projectScope (lockFileManager -> projectScope). For example crates/sysml-core/src/lock.rs -> crates/sysml-core/src/project.rs. */
    }

    interface def ProjectScopeToManifestParser :> ModelLink {
        doc /* projectScope uses manifestParser through in-process model access. Code: 1 import and call edges from projectScope to manifestParser (projectScope -> manifestParser). For example crates/sysml-core/src/project.rs -> crates/sysml-core/src/manifest.rs. */
    }

    interface def ModelNavigatorToElementGraph :> ModelLink {
        doc /* modelNavigator uses elementGraph through in-process model access. Code: 2 import and call edges from modelNavigator to elementGraph (modelNavigator -> elementGraph). For example crates/sysml-core/src/nav.rs -> crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/nav.rs -> crates/sysml-core/src/model/names.rs. */
    }

    interface def ModelQueryApiToElementGraph :> ModelLink {
        doc /* modelQueryApi uses elementGraph through in-process model access. Code: 1 import and call edges from modelQueryApi to elementGraph (modelQueryApi -> elementGraph). For example crates/sysml-core/src/model_api.rs -> crates/sysml-core/src/model/mod.rs. */
    }

    interface def NameResolverToElementGraph :> ModelLink {
        doc /* nameResolver uses elementGraph through in-process model access. Code: 2 import and call edges from nameResolver to elementGraph (nameResolver -> elementGraph). For example crates/sysml-core/src/resolve.rs -> crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/resolve.rs -> crates/sysml-core/src/model/names.rs. */
    }

    interface def RuleValidatorToElementGraph :> ModelLink {
        doc /* ruleValidator uses elementGraph through in-process model access. Code: 2 import and call edges from ruleValidator to elementGraph (ruleValidator -> elementGraph). For example crates/sysml-core/src/validate.rs -> crates/sysml-core/src/model/mod.rs; crates/sysml-core/src/validate.rs -> crates/sysml-core/src/model/names.rs. */
    }

    interface def ModelNavigatorToNameResolver :> ModelLink {
        doc /* modelNavigator uses nameResolver through in-process model access. Code: 1 import and call edges from modelNavigator to nameResolver (modelNavigator -> nameResolver). For example crates/sysml-core/src/nav.rs -> crates/sysml-core/src/resolve.rs. */
    }

    interface def ModelQueryApiToRuleValidator :> ModelLink {
        doc /* modelQueryApi uses ruleValidator through in-process model access. Code: 1 import and call edges from modelQueryApi to ruleValidator (modelQueryApi -> ruleValidator). For example crates/sysml-core/src/model_api.rs -> crates/sysml-core/src/validate.rs. */
    }

    interface def RuleValidatorToNameResolver :> ModelLink {
        doc /* ruleValidator uses nameResolver through in-process model access. Code: 1 import and call edges from ruleValidator to nameResolver (ruleValidator -> nameResolver). For example crates/sysml-core/src/validate.rs -> crates/sysml-core/src/resolve.rs. */
    }

    interface def SourceFormatterToLexer :> ModelLink {
        doc /* sourceFormatter uses lexer through in-process model access. Code: 2 import and call edges from sourceFormatter to lexer (sourceFormatter -> lexer). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/lexer.rs; crates/sysml-core/src/lib.rs -> crates/sysml-core/src/syntax_kind.rs. */
    }

    interface def SyntaxTreeParserToLexer :> ModelLink {
        doc /* syntaxTreeParser uses lexer through in-process model access. Code: 11 import and call edges from syntaxTreeParser to lexer (syntaxTreeParser -> lexer). For example crates/sysml-core/src/cst.rs -> crates/sysml-core/src/lexer.rs; crates/sysml-core/src/cst.rs -> crates/sysml-core/src/syntax_kind.rs. */
    }

    interface def SourceFormatterToSyntaxTreeParser :> ModelLink {
        doc /* sourceFormatter uses syntaxTreeParser through in-process model access. Code: 2 import and call edges from sourceFormatter to syntaxTreeParser (sourceFormatter -> syntaxTreeParser). For example crates/sysml-core/src/lib.rs -> crates/sysml-core/src/cst.rs; crates/sysml-core/src/lib.rs -> crates/sysml-core/src/parser/mod.rs. */
    }

    interface def DodafToolHandlersToDiagramToolHandlers :> ModelLink {
        doc /* dodafToolHandlers uses diagramToolHandlers through in-process model access. Code: 3 import and call edges from dodafToolHandlers to diagramToolHandlers (dodafToolHandlers -> diagramToolHandlers). For example crates/sysml-core/src/tools/dodaf_gen.rs -> crates/sysml-core/src/tools/diagram_model.rs; crates/sysml-core/src/tools/dodaf_gen.rs -> crates/sysml-core/src/tools/diagram_tools.rs. */
    }

    interface def DiagramToolHandlersToToolDispatcher :> ModelLink {
        doc /* diagramToolHandlers uses toolDispatcher through in-process model access. Code: 2 import and call edges from diagramToolHandlers to toolDispatcher (diagramToolHandlers -> toolDispatcher). 2 edges back from toolDispatcher to diagramToolHandlers (toolDispatcher -> diagramToolHandlers). For example crates/sysml-core/src/tools/diagram_model.rs -> crates/sysml-core/src/tools/mod.rs; crates/sysml-core/src/tools/diagram_tools.rs -> crates/sysml-core/src/tools/mod.rs. */
    }

    interface def ToolDispatcherToDodafToolHandlers :> ModelLink {
        doc /* toolDispatcher uses dodafToolHandlers through in-process model access. Code: 4 import and call edges from toolDispatcher to dodafToolHandlers (toolDispatcher -> dodafToolHandlers). 2 edges back from dodafToolHandlers to toolDispatcher (dodafToolHandlers -> toolDispatcher). For example crates/sysml-core/src/tools/mod.rs -> crates/sysml-core/src/tools/dodaf.rs; crates/sysml-core/src/tools/mod.rs -> crates/sysml-core/src/tools/dodaf_checks.rs. */
    }

    interface def RequirementsToolHandlersToEditToolHandlers :> ModelLink {
        doc /* requirementsToolHandlers uses editToolHandlers through in-process model access. Code: 1 import and call edges from requirementsToolHandlers to editToolHandlers (requirementsToolHandlers -> editToolHandlers). For example crates/sysml-core/src/tools/requirements_tools.rs -> crates/sysml-core/src/tools/behavior_tools.rs. */
    }

    interface def EditToolHandlersToToolDispatcher :> ModelLink {
        doc /* editToolHandlers uses toolDispatcher through in-process model access. Code: 6 import and call edges from editToolHandlers to toolDispatcher (editToolHandlers -> toolDispatcher). 3 edges back from toolDispatcher to editToolHandlers (toolDispatcher -> editToolHandlers). For example crates/sysml-core/src/tools/behavior_tools.rs -> crates/sysml-core/src/tools/mod.rs; crates/sysml-core/src/tools/behavior_tools.rs -> crates/sysml-core/src/tools/service.rs. */
    }

    interface def ReadToolHandlersToToolDispatcher :> ModelLink {
        doc /* readToolHandlers uses toolDispatcher through in-process model access. Code: 1 import and call edges from readToolHandlers to toolDispatcher (readToolHandlers -> toolDispatcher). 1 edges back from toolDispatcher to readToolHandlers (toolDispatcher -> readToolHandlers). For example crates/sysml-core/src/tools/read.rs -> crates/sysml-core/src/tools/mod.rs. */
    }

    interface def RequirementsToolHandlersToToolDispatcher :> ModelLink {
        doc /* requirementsToolHandlers uses toolDispatcher through in-process model access. Code: 2 import and call edges from requirementsToolHandlers to toolDispatcher (requirementsToolHandlers -> toolDispatcher). 2 edges back from toolDispatcher to requirementsToolHandlers (toolDispatcher -> requirementsToolHandlers). For example crates/sysml-core/src/tools/requirements_tools.rs -> crates/sysml-core/src/tools/mod.rs; crates/sysml-core/src/tools/requirements_tools.rs -> crates/sysml-core/src/tools/service.rs. */
    }

    interface def ToolDispatcherToToolInputValidator :> ModelLink {
        doc /* toolDispatcher uses toolInputValidator through in-process model access. Code: 1 import and call edges from toolDispatcher to toolInputValidator (toolDispatcher -> toolInputValidator). For example crates/sysml-core/src/tools/mod.rs -> crates/sysml-core/src/tools/schema.rs. */
    }

    interface def IncrementalEngineToParseCache :> ModelLink {
        doc /* incrementalEngine uses parseCache through in-process model access. Code: 2 import and call edges from incrementalEngine to parseCache (incrementalEngine -> parseCache). For example crates/sysml-core/src/engine.rs -> crates/sysml-core/src/cache.rs; crates/sysml-core/src/pipeline.rs -> crates/sysml-core/src/cache.rs. */
    }

    interface def IncrementalEngineToWorkspaceIndex :> ModelLink {
        doc /* incrementalEngine uses workspaceIndex through in-process model access. Code: 1 import and call edges from incrementalEngine to workspaceIndex (incrementalEngine -> workspaceIndex). For example crates/sysml-core/src/engine.rs -> crates/sysml-core/src/workspace.rs. */
    }

    interface def ParseCacheToLibrarySnapshot :> ModelLink {
        doc /* parseCache uses librarySnapshot through in-process model access. Code: 1 import and call edges from parseCache to librarySnapshot (parseCache -> librarySnapshot). For example crates/sysml-core/src/cache.rs -> crates/sysml-core/src/snapshot_codec.rs. */
    }

    interface def LibrarySnapshotToWorkspaceIndex :> ModelLink {
        doc /* librarySnapshot uses workspaceIndex through in-process model access. Code: 1 import and call edges from librarySnapshot to workspaceIndex (librarySnapshot -> workspaceIndex). 1 edges back from workspaceIndex to librarySnapshot (workspaceIndex -> librarySnapshot). For example crates/sysml-core/src/snapshot.rs -> crates/sysml-core/src/workspace.rs. */
    }

    interface def EdgeRouterToStructureLayout :> CallLink {
        doc /* edgeRouter uses structureLayout through in-process calls. Code: 4 import and call edges from edgeRouter to structureLayout (edgeRouter -> structureLayout). 1 edges back from structureLayout to edgeRouter (structureLayout -> edgeRouter). For example src/webview/diagram/crossings.ts -> src/webview/diagram/geometry.ts; src/webview/diagram/labels.ts -> src/webview/diagram/geometry.ts. */
    }

    interface def SelectionLayoutToStructureLayout :> CallLink {
        doc /* selectionLayout uses structureLayout through in-process calls. Code: 2 import and call edges from selectionLayout to structureLayout (selectionLayout -> structureLayout). For example src/webview/diagram/selection-layout.ts -> src/webview/diagram/geometry.ts; src/webview/diagram/selection-layout.ts -> src/webview/diagram/layout.ts. */
    }

    interface def SequenceLayoutToStructureLayout :> CallLink {
        doc /* sequenceLayout uses structureLayout through in-process calls. Code: 2 import and call edges from sequenceLayout to structureLayout (sequenceLayout -> structureLayout). 1 edges back from structureLayout to sequenceLayout (structureLayout -> sequenceLayout). For example src/webview/diagram/sequence-layout.ts -> src/webview/diagram/geometry.ts; src/webview/diagram/sequence-layout.ts -> src/webview/diagram/layout.ts. */
    }

    interface def DiagramAgentServiceToDiagramAuthoring :> CallLink {
        doc /* diagramAgentService uses diagramAuthoring through in-process calls. Code: 2 import and call edges from diagramAgentService to diagramAuthoring (diagramAgentService -> diagramAuthoring). For example src/diagram/agent-service.ts -> src/diagram/edits.ts; src/diagram/agent-service.ts -> src/diagram/new-diagram.ts. */
    }

    interface def DiagramAgentServiceToDiagramCommandBinding :> CallLink {
        doc /* diagramAgentService uses diagramCommandBinding through in-process calls. Code: 1 import and call edges from diagramAgentService to diagramCommandBinding (diagramAgentService -> diagramCommandBinding). For example src/diagram/agent-service.ts -> src/diagram/commands.ts. */
    }

    interface def DiagramAgentServiceToDiagramCustomEditor :> CallLink {
        doc /* diagramAgentService uses diagramCustomEditor through in-process calls. Code: 2 import and call edges from diagramAgentService to diagramCustomEditor (diagramAgentService -> diagramCustomEditor). 1 edges back from diagramCustomEditor to diagramAgentService (diagramCustomEditor -> diagramAgentService). For example src/diagram/agent-service.ts -> src/diagram/crossing-store.ts; src/diagram/agent-service.ts -> src/diagram/diagram-editor.ts. */
    }

    interface def DiagramAgentServiceToDiagramFileStore :> CallLink {
        doc /* diagramAgentService uses diagramFileStore through in-process calls. Code: 3 import and call edges from diagramAgentService to diagramFileStore (diagramAgentService -> diagramFileStore). For example src/diagram/agent-service.ts -> src/diagram/format.ts; src/diagram/agent-service.ts -> src/diagram/write-uri.ts. */
    }

    interface def DiagramAgentServiceToDiagramStyleEditor :> CallLink {
        doc /* diagramAgentService uses diagramStyleEditor through in-process calls. Code: 1 import and call edges from diagramAgentService to diagramStyleEditor (diagramAgentService -> diagramStyleEditor). For example src/diagram/agent-service.ts -> src/diagram/visibility.ts. */
    }

    interface def DiagramAgentServiceToDiagramViewModelBuilder :> ModelLink {
        doc /* diagramAgentService uses diagramViewModelBuilder through in-process model access. Code: 3 import and call edges from diagramAgentService to diagramViewModelBuilder (diagramAgentService -> diagramViewModelBuilder). For example src/diagram/agent-service.ts -> src/diagram/resolve.ts; src/diagram/describe.ts -> src/diagram/resolve.ts. */
    }

    interface def DiagramCommandBindingToDiagramAuthoring :> CallLink {
        doc /* diagramCommandBinding uses diagramAuthoring through in-process calls. Code: 2 import and call edges from diagramCommandBinding to diagramAuthoring (diagramCommandBinding -> diagramAuthoring). For example src/diagram/commands.ts -> src/diagram/create.ts; src/diagram/commands.ts -> src/diagram/new-diagram.ts. */
    }

    interface def DiagramCustomEditorToDiagramAuthoring :> CallLink {
        doc /* diagramCustomEditor uses diagramAuthoring through in-process calls. Code: 7 import and call edges from diagramCustomEditor to diagramAuthoring (diagramCustomEditor -> diagramAuthoring). 2 edges back from diagramAuthoring to diagramCustomEditor (diagramAuthoring -> diagramCustomEditor). For example src/diagram/diagram-editor.ts -> src/diagram/authoring.ts; src/diagram/diagram-editor.ts -> src/diagram/clipboard.ts. */
    }

    interface def DiagramAuthoringToDiagramFileStore :> CallLink {
        doc /* diagramAuthoring uses diagramFileStore through in-process calls. Code: 5 import and call edges from diagramAuthoring to diagramFileStore (diagramAuthoring -> diagramFileStore). For example src/diagram/clipboard.ts -> src/diagram/format.ts; src/diagram/create.ts -> src/diagram/format.ts. */
    }

    interface def DiagramStyleEditorToDiagramAuthoring :> CallLink {
        doc /* diagramStyleEditor uses diagramAuthoring through in-process calls. Code: 1 import and call edges from diagramStyleEditor to diagramAuthoring (diagramStyleEditor -> diagramAuthoring). For example src/diagram/visibility.ts -> src/diagram/create.ts. */
    }

    interface def DiagramAuthoringToDiagramViewModelBuilder :> ModelLink {
        doc /* diagramAuthoring uses diagramViewModelBuilder through in-process model access. Code: 7 import and call edges from diagramAuthoring to diagramViewModelBuilder (diagramAuthoring -> diagramViewModelBuilder). 3 edges back from diagramViewModelBuilder to diagramAuthoring (diagramViewModelBuilder -> diagramAuthoring). For example src/diagram/clipboard.ts -> src/diagram/related.ts; src/diagram/clipboard.ts -> src/diagram/resolve.ts. */
    }

    interface def DiagramCommandBindingToDiagramCustomEditor :> CallLink {
        doc /* diagramCommandBinding uses diagramCustomEditor through in-process calls. Code: 2 import and call edges from diagramCommandBinding to diagramCustomEditor (diagramCommandBinding -> diagramCustomEditor). For example src/diagram/commands.ts -> src/diagram/diagram-editor.ts; src/diagram/commands.ts -> src/diagram/protocol.ts. */
    }

    interface def DiagramCommandBindingToDiagramFileStore :> CallLink {
        doc /* diagramCommandBinding uses diagramFileStore through in-process calls. Code: 2 import and call edges from diagramCommandBinding to diagramFileStore (diagramCommandBinding -> diagramFileStore). For example src/diagram/commands.ts -> src/diagram/format.ts; src/diagram/commands.ts -> src/diagram/read-settled.ts. */
    }

    interface def DiagramCommandBindingToDiagramIndex :> ModelLink {
        doc /* diagramCommandBinding uses diagramIndex through in-process model access. Code: 2 import and call edges from diagramCommandBinding to diagramIndex (diagramCommandBinding -> diagramIndex). For example src/diagram/commands.ts -> src/diagram/diagram-index.ts; src/diagram/commands.ts -> src/diagram/shown-in.ts. */
    }

    interface def DiagramCommandBindingToDiagramViewModelBuilder :> ModelLink {
        doc /* diagramCommandBinding uses diagramViewModelBuilder through in-process model access. Code: 1 import and call edges from diagramCommandBinding to diagramViewModelBuilder (diagramCommandBinding -> diagramViewModelBuilder). For example src/diagram/commands.ts -> src/diagram/resolve.ts. */
    }

    interface def DiagramCustomEditorToDiagramFileStore :> CallLink {
        doc /* diagramCustomEditor uses diagramFileStore through in-process calls. Code: 5 import and call edges from diagramCustomEditor to diagramFileStore (diagramCustomEditor -> diagramFileStore). For example src/diagram/diagram-editor.ts -> src/diagram/format.ts; src/diagram/diagram-editor.ts -> src/diagram/read-settled.ts. */
    }

    interface def DiagramCustomEditorToDiagramStyleEditor :> CallLink {
        doc /* diagramCustomEditor uses diagramStyleEditor through in-process calls. Code: 5 import and call edges from diagramCustomEditor to diagramStyleEditor (diagramCustomEditor -> diagramStyleEditor). For example src/diagram/diagram-editor.ts -> src/diagram/style.ts; src/diagram/diagram-editor.ts -> src/diagram/style-commands.ts. */
    }

    interface def DiagramCustomEditorToDiagramViewModelBuilder :> ModelLink {
        doc /* diagramCustomEditor uses diagramViewModelBuilder through in-process model access. Code: 7 import and call edges from diagramCustomEditor to diagramViewModelBuilder (diagramCustomEditor -> diagramViewModelBuilder). For example src/diagram/diagram-editor.ts -> src/diagram/reconcile.ts; src/diagram/diagram-editor.ts -> src/diagram/related.ts. */
    }

    interface def DiagramIndexToDiagramFileStore :> CallLink {
        doc /* diagramIndex uses diagramFileStore through in-process calls. Code: 2 import and call edges from diagramIndex to diagramFileStore (diagramIndex -> diagramFileStore). For example src/diagram/diagram-index.ts -> src/diagram/format.ts; src/diagram/shown-in.ts -> src/diagram/format.ts. */
    }

    interface def DiagramStyleEditorToDiagramFileStore :> CallLink {
        doc /* diagramStyleEditor uses diagramFileStore through in-process calls. Code: 4 import and call edges from diagramStyleEditor to diagramFileStore (diagramStyleEditor -> diagramFileStore). For example src/diagram/style.ts -> src/diagram/format.ts; src/diagram/style-commands.ts -> src/diagram/format.ts. */
    }

    interface def DiagramViewModelBuilderToDiagramFileStore :> CallLink {
        doc /* diagramViewModelBuilder uses diagramFileStore through in-process calls. Code: 4 import and call edges from diagramViewModelBuilder to diagramFileStore (diagramViewModelBuilder -> diagramFileStore). For example src/diagram/reconcile.ts -> src/diagram/format.ts; src/diagram/related.ts -> src/diagram/format.ts. */
    }

    interface def DiagramIndexToDiagramViewModelBuilder :> ModelLink {
        doc /* diagramIndex uses diagramViewModelBuilder through in-process model access. Code: 2 import and call edges from diagramIndex to diagramViewModelBuilder (diagramIndex -> diagramViewModelBuilder). For example src/diagram/diagram-index.ts -> src/diagram/resolve.ts; src/diagram/shown-in.ts -> src/diagram/resolve.ts. */
    }

    interface def DiagramStyleEditorToDiagramViewModelBuilder :> ModelLink {
        doc /* diagramStyleEditor uses diagramViewModelBuilder through in-process model access. Code: 5 import and call edges from diagramStyleEditor to diagramViewModelBuilder (diagramStyleEditor -> diagramViewModelBuilder). 1 edges back from diagramViewModelBuilder to diagramStyleEditor (diagramViewModelBuilder -> diagramStyleEditor). For example src/diagram/visibility.ts -> src/diagram/relations.ts; src/diagram/visibility.ts -> src/diagram/resolve.ts. */
    }

    interface def DodafCommandFlowToDodafDocumentWriter :> CallLink {
        doc /* dodafCommandFlow uses dodafDocumentWriter through in-process calls. Code: 1 import and call edges from dodafCommandFlow to dodafDocumentWriter (dodafCommandFlow -> dodafDocumentWriter). For example src/dodaf/command-flow.ts -> src/dodaf/generate.ts. */
    }

    interface def DodafCommandFlowToDodafLibrary :> CallLink {
        doc /* dodafCommandFlow uses dodafLibrary through in-process calls. Code: 1 import and call edges from dodafCommandFlow to dodafLibrary (dodafCommandFlow -> dodafLibrary). For example src/dodaf/commands.ts -> src/dodaf/library.ts. */
    }

    interface def DodafDocumentWriterToDodafLibrary :> CallLink {
        doc /* dodafDocumentWriter uses dodafLibrary through in-process calls. Code: 1 import and call edges from dodafDocumentWriter to dodafLibrary (dodafDocumentWriter -> dodafLibrary). For example src/dodaf/generate.ts -> src/dodaf/library.ts. */
    }

    interface def DodafDocumentWriterToDodafPlanner :> ModelLink {
        doc /* dodafDocumentWriter uses dodafPlanner through in-process model access. Code: 7 import and call edges from dodafDocumentWriter to dodafPlanner (dodafDocumentWriter -> dodafPlanner). For example src/dodaf/document.ts -> src/dodaf/mapping.ts; src/dodaf/generate.ts -> src/dodaf/allocation.ts. */
    }

    interface def DodafDocumentWriterToDodafTableBuilder :> ModelLink {
        doc /* dodafDocumentWriter uses dodafTableBuilder through in-process model access. Code: 4 import and call edges from dodafDocumentWriter to dodafTableBuilder (dodafDocumentWriter -> dodafTableBuilder). For example src/dodaf/document.ts -> src/dodaf/render.ts; src/dodaf/generate.ts -> src/dodaf/render.ts. */
    }

    interface def DodafPlannerToDodafLibrary :> CallLink {
        doc /* dodafPlanner uses dodafLibrary through in-process calls. Code: 4 import and call edges from dodafPlanner to dodafLibrary (dodafPlanner -> dodafLibrary). For example src/dodaf/allocation.ts -> src/dodaf/library.ts; src/dodaf/diagram-builds.ts -> src/dodaf/library.ts. */
    }

    interface def DodafTableBuilderToDodafLibrary :> CallLink {
        doc /* dodafTableBuilder uses dodafLibrary through in-process calls. Code: 3 import and call edges from dodafTableBuilder to dodafLibrary (dodafTableBuilder -> dodafLibrary). For example src/dodaf/tables/catalog.ts -> src/dodaf/library.ts; src/dodaf/tables/common.ts -> src/dodaf/library.ts. */
    }

    interface def DodafPlannerToDodafTableBuilder :> ModelLink {
        doc /* dodafPlanner uses dodafTableBuilder through in-process model access. Code: 3 import and call edges from dodafPlanner to dodafTableBuilder (dodafPlanner -> dodafTableBuilder). 2 edges back from dodafTableBuilder to dodafPlanner (dodafTableBuilder -> dodafPlanner). For example src/dodaf/checks.ts -> src/dodaf/render.ts; src/dodaf/checks.ts -> src/dodaf/tables/common.ts. */
    }

    interface def ActivationToCompareMode :> CallLink {
        doc /* activation uses compareMode through in-process calls. Code: 1 import and call edges from activation to compareMode (activation -> compareMode). For example src/extension.ts -> src/client/compare-glue.ts. */
    }

    interface def ActivationToPlanClient :> CallLink {
        doc /* activation uses planClient through in-process calls. Code: 1 import and call edges from activation to planClient (activation -> planClient). For example src/extension.ts -> src/client/plan-requests.ts. */
    }

    interface def ActivationToProjectSupport :> CallLink {
        doc /* activation uses projectSupport through in-process calls. Code: 2 import and call edges from activation to projectSupport (activation -> projectSupport). For example src/extension.ts -> src/client/project-commands.ts; src/extension.ts -> src/client/project-options.ts. */
    }

    interface def ActivationToReverseRequestHandler :> CallLink {
        doc /* activation uses reverseRequestHandler through in-process calls. Code: 1 import and call edges from activation to reverseRequestHandler (activation -> reverseRequestHandler). For example src/extension.ts -> src/client/reverse-requests.ts. */
    }

    interface def ActivationToServerModelClient :> ModelLink {
        doc /* activation uses serverModelClient through in-process model access. Code: 3 import and call edges from activation to serverModelClient (activation -> serverModelClient). For example src/extension.ts -> src/client/model-requests.ts; src/extension.ts -> src/client/model-tree.ts. */
    }

    interface def ActivationToServerSupervisor :> CallLink {
        doc /* activation uses serverSupervisor through in-process calls. Code: 1 import and call edges from activation to serverSupervisor (activation -> serverSupervisor). For example src/extension.ts -> src/client/index.ts. */
    }

    interface def ActivationToToolRouter :> CallLink {
        doc /* activation uses toolRouter through in-process calls. Code: 1 import and call edges from activation to toolRouter (activation -> toolRouter). For example src/extension.ts -> src/client/tool-routing.ts. */
    }

    interface def CompareModeToServerModelClient :> CallLink {
        doc /* compareMode uses serverModelClient through in-process calls. Code: 1 import and call edges from compareMode to serverModelClient (compareMode -> serverModelClient). For example src/client/compare-runner.ts -> src/client/model-requests.ts. */
    }

    interface def CompareModeToServerSupervisor :> CallLink {
        doc /* compareMode uses serverSupervisor through in-process calls. Code: 1 import and call edges from compareMode to serverSupervisor (compareMode -> serverSupervisor). For example src/client/compare-glue.ts -> src/client/index.ts. */
    }

    interface def ServerSupervisorToCoreSelector :> CallLink {
        doc /* serverSupervisor uses coreSelector through in-process calls. Code: 1 import and call edges from serverSupervisor to coreSelector (serverSupervisor -> coreSelector). For example src/client/index.ts -> src/client/core-setting.ts. */
    }

    interface def ProjectSupportToServerSupervisor :> CallLink {
        doc /* projectSupport uses serverSupervisor through in-process calls. Code: 1 import and call edges from projectSupport to serverSupervisor (projectSupport -> serverSupervisor). 1 edges back from serverSupervisor to projectSupport (serverSupervisor -> projectSupport). For example src/client/project-commands.ts -> src/client/index.ts. */
    }

    interface def ServerSupervisorToReverseRequestHandler :> CallLink {
        doc /* serverSupervisor uses reverseRequestHandler through in-process calls. Code: 1 import and call edges from serverSupervisor to reverseRequestHandler (serverSupervisor -> reverseRequestHandler). For example src/client/index.ts -> src/client/reverse-requests.ts. */
    }

    interface def ToolRouterToReverseRequestHandler :> CallLink {
        doc /* toolRouter uses reverseRequestHandler through in-process calls. Code: 1 import and call edges from toolRouter to reverseRequestHandler (toolRouter -> reverseRequestHandler). For example src/client/tool-routing.ts -> src/client/reverse-requests.ts. */
    }

    interface def ServerSupervisorToServerModelClient :> ModelLink {
        doc /* serverSupervisor uses serverModelClient through in-process model access. Code: 1 import and call edges from serverSupervisor to serverModelClient (serverSupervisor -> serverModelClient). For example src/client/index.ts -> src/client/model-requests.ts. */
    }

    interface def ModelInteractionToEditApplier :> CallLink {
        doc /* modelInteraction uses editApplier through in-process calls. Code: 1 import and call edges from modelInteraction to editApplier (modelInteraction -> editApplier). For example src/model-service/interactive.ts -> src/model-service/diagram-changes.ts. */
    }

    interface def ModelServiceToEditApplier :> ModelLink {
        doc /* modelService uses editApplier through in-process model access. Code: 4 import and call edges from modelService to editApplier (modelService -> editApplier). 1 edges back from editApplier to modelService (editApplier -> modelService). For example src/model-service/index.ts -> src/model-service/diagram-changes.ts; src/model-service/index.ts -> src/model-service/undo.ts. */
    }

    interface def EditApplierToWorkspaceModel :> CallLink {
        doc /* editApplier uses workspaceModel through in-process calls. Code: 1 import and call edges from editApplier to workspaceModel (editApplier -> workspaceModel). For example src/model-service/vscode-host.ts -> src/workspace/workspace-model.ts. */
    }

    interface def ModelInteractionToModelService :> ModelLink {
        doc /* modelInteraction uses modelService through in-process model access. Code: 5 import and call edges from modelInteraction to modelService (modelInteraction -> modelService). For example src/model-service/commands.ts -> src/model-service/delete-file.ts; src/model-service/interactive.ts -> src/model-service/browser.ts. */
    }

    interface def ModelInteractionToWorkspaceModel :> CallLink {
        doc /* modelInteraction uses workspaceModel through in-process calls. Code: 1 import and call edges from modelInteraction to workspaceModel (modelInteraction -> workspaceModel). For example src/model-service/commands.ts -> src/workspace/workspace-model.ts. */
    }

    interface def WorkspaceModelToParseWorker :> WorkerLink {
        doc /* postMessage between the extension host and its parse worker thread (worker_threads). 1 edges back from parseWorker to workspaceModel (parseWorker -> workspaceModel). For example src/parse-worker.ts -> src/workspace/parse-worker-protocol.ts. */
    }

    interface def NewEntryFlowToTreeModel :> ModelLink {
        doc /* newEntryFlow uses treeModel through in-process model access. Code: 4 import and call edges from newEntryFlow to treeModel (newEntryFlow -> treeModel). For example src/tree/library-commands.ts -> src/tree/filters.ts; src/tree/library-commands.ts -> src/tree/tree-model.ts. */
    }

    interface def NewEntryFlowToTreeProvider :> CallLink {
        doc /* newEntryFlow uses treeProvider through in-process calls. Code: 1 import and call edges from newEntryFlow to treeProvider (newEntryFlow -> treeProvider). 1 edges back from treeProvider to newEntryFlow (treeProvider -> newEntryFlow). For example src/tree/new-entry-flow.ts -> src/tree/tree-provider.ts. */
    }

    interface def TreeProviderToTreeModel :> ModelLink {
        doc /* treeProvider uses treeModel through in-process model access. Code: 5 import and call edges from treeProvider to treeModel (treeProvider -> treeModel). For example src/tree/drop.ts -> src/tree/filters.ts; src/tree/drop.ts -> src/tree/tree-model.ts. */
    }

    interface def PropertiesPanelHostToPropertiesWebview :> PostMessageLink {
        doc /* The properties view host and its webview. */
        item propertiesState : SysMLEditorWebview::PropertiesState;
        item propertiesReady : SysMLEditorWebview::PropertiesReady;
        item propertiesSetProperties : SysMLEditorWebview::PropertiesSetProperties;
        item propertiesNavigate : SysMLEditorWebview::PropertiesNavigate;
        item propertiesRedefine : SysMLEditorWebview::PropertiesRedefine;
    }

    interface def SearchBoxHostToSearchWebview :> PostMessageLink {
        doc /* The search view host and its webview. */
        item searchSet : SysMLEditorWebview::SearchSet;
        item searchReady : SysMLEditorWebview::SearchReady;
        item searchQuery : SysMLEditorWebview::SearchQuery;
    }

    interface def UiCommandRunnerToUserActionRecorder :> CallLink {
        doc /* uiCommandRunner uses userActionRecorder through in-process calls. Code: 1 import and call edges from uiCommandRunner to userActionRecorder (uiCommandRunner -> userActionRecorder). For example src/agent-ui-driver.ts -> src/command-events.ts. */
    }

    interface def DiagramLinkResolverToLinkDecorator :> CallLink {
        doc /* diagramLinkResolver uses linkDecorator through in-process calls. Code: 1 import and call edges from diagramLinkResolver to linkDecorator (diagramLinkResolver -> linkDecorator). For example src/markdown/resolve.ts -> src/markdown/plugin.ts. */
    }

    interface def PreviewHostToDiagramLinkResolver :> ModelLink {
        doc /* previewHost uses diagramLinkResolver through in-process model access. Code: 1 import and call edges from previewHost to diagramLinkResolver (previewHost -> diagramLinkResolver). For example src/markdown/preview.ts -> src/markdown/resolve.ts. */
    }

    interface def PreviewHostToLinkDecorator :> CallLink {
        doc /* previewHost uses linkDecorator through in-process calls. Code: 1 import and call edges from previewHost to linkDecorator (previewHost -> linkDecorator). For example src/markdown/preview.ts -> src/markdown/plugin.ts. */
    }

    interface def BridgeProcessToBridgeRelay :> CallLink {
        doc /* bridgeProcess uses bridgeRelay through in-process calls. Code: 1 import and call edges from bridgeProcess to bridgeRelay (bridgeProcess -> bridgeRelay). For example src/mcp/bridge-main.ts -> src/mcp/bridge-core.ts. */
    }

    interface def AgentIntegrationAdapterToChannelPlanner :> CallLink {
        doc /* agentIntegrationAdapter uses channelPlanner through in-process calls. Code: 2 import and call edges from agentIntegrationAdapter to channelPlanner (agentIntegrationAdapter -> channelPlanner). For example src/agent-integration.ts -> src/agent-channels.ts; src/agent-integration.ts -> src/agent-paths.ts. */
    }

    interface def McpHttpServerToMcpDiscoveryFile :> CallLink {
        doc /* mcpHttpServer uses mcpDiscoveryFile through in-process calls. Code: 1 import and call edges from mcpHttpServer to mcpDiscoveryFile (mcpHttpServer -> mcpDiscoveryFile). For example src/mcp/server.ts -> src/mcp/discovery.ts. */
    }

    interface def McpServerControllerToMcpHttpServer :> CallLink {
        doc /* mcpServerController uses mcpHttpServer through in-process calls. Code: 1 import and call edges from mcpServerController to mcpHttpServer (mcpServerController -> mcpHttpServer). For example src/mcp/server-controller.ts -> src/mcp/server.ts. */
    }

    interface def AllocationEditorToAllocationFileCodec :> CallLink {
        doc /* allocationEditor uses allocationFileCodec through in-process calls. Code: 1 import and call edges from allocationEditor to allocationFileCodec (allocationEditor -> allocationFileCodec). For example crates/sysml-physical/src/allocate.rs -> crates/sysml-physical/src/alloc.rs. */
    }

    interface def PhysicalModelBuilderToExtractorFramework :> CallLink {
        doc /* physicalModelBuilder uses extractorFramework through in-process calls. Code: 1 import and call edges from physicalModelBuilder to extractorFramework (physicalModelBuilder -> extractorFramework). For example crates/sysml-physical/src/model.rs -> crates/sysml-physical/src/extract/mod.rs. */
    }

    interface def ExtractorFrameworkToPythonExtractor :> CallLink {
        doc /* extractorFramework uses pythonExtractor through in-process calls. Code: 1 import and call edges from extractorFramework to pythonExtractor (extractorFramework -> pythonExtractor). 1 edges back from pythonExtractor to extractorFramework (pythonExtractor -> extractorFramework). For example crates/sysml-physical/src/extract/mod.rs -> crates/sysml-physical/src/extract/python.rs. */
    }

    interface def ExtractorFrameworkToRustExtractor :> CallLink {
        doc /* extractorFramework uses rustExtractor through in-process calls. Code: 1 import and call edges from extractorFramework to rustExtractor (extractorFramework -> rustExtractor). 1 edges back from rustExtractor to extractorFramework (rustExtractor -> extractorFramework). For example crates/sysml-physical/src/extract/mod.rs -> crates/sysml-physical/src/extract/rust.rs. */
    }

    interface def ExtractorFrameworkToTypeScriptExtractor :> CallLink {
        doc /* extractorFramework uses typeScriptExtractor through in-process calls. Code: 1 import and call edges from extractorFramework to typeScriptExtractor (extractorFramework -> typeScriptExtractor). 1 edges back from typeScriptExtractor to extractorFramework (typeScriptExtractor -> extractorFramework). For example crates/sysml-physical/src/extract/mod.rs -> crates/sysml-physical/src/extract/typescript.rs. */
    }

    interface def PhysicalIdAssignerToPhysicalModelBuilder :> CallLink {
        doc /* physicalIdAssigner uses physicalModelBuilder through in-process calls. Code: 1 import and call edges from physicalIdAssigner to physicalModelBuilder (physicalIdAssigner -> physicalModelBuilder). For example crates/sysml-physical/src/ids.rs -> crates/sysml-physical/src/model.rs. */
    }

    interface def PhysicalVerbRunnerToPhysicalConfigReader :> CallLink {
        doc /* physicalVerbRunner uses physicalConfigReader through in-process calls. Code: 2 import and call edges from physicalVerbRunner to physicalConfigReader (physicalVerbRunner -> physicalConfigReader). For example crates/sysml-physical/src/lib.rs -> crates/sysml-physical/src/config.rs; crates/sysml-physical/src/run.rs -> crates/sysml-physical/src/config.rs. */
    }

    interface def PhysicalToolHandlersToPhysicalVerbRunner :> CallLink {
        doc /* physicalToolHandlers uses physicalVerbRunner through in-process calls. Code: 1 import and call edges from physicalToolHandlers to physicalVerbRunner (physicalToolHandlers -> physicalVerbRunner). 1 edges back from physicalVerbRunner to physicalToolHandlers (physicalVerbRunner -> physicalToolHandlers). For example crates/sysml-physical/src/tools.rs -> crates/sysml-physical/src/run.rs. */
    }

    interface def RequirementsCommandSetToConfigurationsTable :> ModelLink {
        doc /* requirementsCommandSet uses configurationsTable through in-process model access. Code: 1 import and call edges from requirementsCommandSet to configurationsTable (requirementsCommandSet -> configurationsTable). For example src/requirements/commands.ts -> src/requirements/configurations.ts. */
    }

    interface def RequirementsEditorPanelToConfigurationsTable :> ModelLink {
        doc /* requirementsEditorPanel uses configurationsTable through in-process model access. Code: 2 import and call edges from requirementsEditorPanel to configurationsTable (requirementsEditorPanel -> configurationsTable). For example src/requirements/protocol.ts -> src/requirements/configurations-shape.ts; src/requirements/view-model.ts -> src/requirements/configurations.ts. */
    }

    interface def RequirementsCommandSetToRequirementsEditorPanel :> CallLink {
        doc /* requirementsCommandSet uses requirementsEditorPanel through in-process calls. Code: 2 import and call edges from requirementsCommandSet to requirementsEditorPanel (requirementsCommandSet -> requirementsEditorPanel). For example src/requirements/commands.ts -> src/requirements/editor.ts; src/requirements/commands.ts -> src/requirements/protocol.ts. */
    }

    interface def RequirementsEditorPanelToRequirementsDocumentModel :> ModelLink {
        doc /* requirementsEditorPanel uses requirementsDocumentModel through in-process model access. Code: 6 import and call edges from requirementsEditorPanel to requirementsDocumentModel (requirementsEditorPanel -> requirementsDocumentModel). 1 edges back from requirementsDocumentModel to requirementsEditorPanel (requirementsDocumentModel -> requirementsEditorPanel). For example src/requirements/controller.ts -> src/requirements/relations.ts; src/requirements/editor.ts -> src/requirements/relations.ts. */
    }

    interface def VerificationMatrixBuilderToRequirementsDocumentModel :> ModelLink {
        doc /* verificationMatrixBuilder uses requirementsDocumentModel through in-process model access. Code: 4 import and call edges from verificationMatrixBuilder to requirementsDocumentModel (verificationMatrixBuilder -> requirementsDocumentModel). For example src/requirements/matrix.ts -> src/requirements/document-model.ts; src/requirements/matrix.ts -> src/requirements/queries.ts. */
    }

    interface def RequirementsEditorPanelToVerificationMatrixBuilder :> ModelLink {
        doc /* requirementsEditorPanel uses verificationMatrixBuilder through in-process model access. Code: 3 import and call edges from requirementsEditorPanel to verificationMatrixBuilder (requirementsEditorPanel -> verificationMatrixBuilder). For example src/requirements/editor.ts -> src/requirements/matrix.ts; src/requirements/protocol.ts -> src/requirements/matrix-shape.ts. */
    }

    interface def RequirementsDocumentViewToConfigurationsView :> CallLink {
        doc /* requirementsDocumentView uses configurationsView through in-process calls. Code: 1 import and call edges from requirementsDocumentView to configurationsView (requirementsDocumentView -> configurationsView). For example src/webview/requirements/main.ts -> src/webview/requirements/configurations-view.ts. */
    }

    interface def RequirementsDocumentViewToMatrixView :> CallLink {
        doc /* requirementsDocumentView uses matrixView through in-process calls. Code: 1 import and call edges from requirementsDocumentView to matrixView (requirementsDocumentView -> matrixView). For example src/webview/requirements/main.ts -> src/webview/requirements/matrix-view.ts. */
    }

    interface def GalleryAdderToGalleryBuilder :> CallLink {
        doc /* galleryAdder uses galleryBuilder through in-process calls. Code: 1 import and call edges from galleryAdder to galleryBuilder (galleryAdder -> galleryBuilder). For example scripts/gallery-add.ts -> scripts/gallery-lib.ts. */
    }

    interface def RustParserGateToTsParserGate :> CallLink {
        doc /* rustParserGate uses tsParserGate through in-process calls. Code: 1 import and call edges from rustParserGate to tsParserGate (rustParserGate -> tsParserGate). For example scripts/parser-gate-rust.ts -> scripts/reference-dump.ts. */
    }

    /* ---- Context: the system, its actors and external systems ---- */

    interface def ModelerToVsCode :> UiLink {
        doc /* The modeler works in VS Code: clicks, keys, drags and text input in the editors and views. */
        item gesture : UserGesture;
    }

    interface def SysMLEditorToVsCode :> VsCodeApiLink {
        doc /* The extension host process and the components that use the VS Code extension API (commands, workspace edits, webviews, diagnostics, file watchers, MCP provider). */
        item apiCall : VsCodeApiCall;
    }

    interface def AiAgentToSysMLEditor :> McpLink {
        doc /* An agent reaches the model over MCP on stdio: the bridge process of the extension (src/mcp/bridge-main.ts) or sysml mcp of the CLI. */
        item sysml_list_files : ToolCall;
        item sysml_get_element_tree : ToolCall;
        item sysml_get_element : ToolCall;
        item sysml_validate : ToolCall;
        item sysml_guide : ToolCall;
        item sysml_delete_impact : ToolCall;
        item sysml_related_elements : ToolCall;
        item sysml_shown_in : ToolCall;
        item sysml_relationship_kinds : ToolCall;
        item sysml_create_element : ToolCall;
        item sysml_delete_element : ToolCall;
        item sysml_rename_element : ToolCall;
        item sysml_set_element_properties : ToolCall;
        item sysml_create_relationship : ToolCall;
        item sysml_set_transition : ToolCall;
        item sysml_repair_element : ToolCall;
        item sysml_redefine_feature : ToolCall;
        item sysml_find_replace : ToolCall;
        item sysml_duplicate_element : ToolCall;
        item sysml_export_package : ToolCall;
        item sysml_state_action : ToolCall;
        item sysml_add_case_member : ToolCall;
        item sysml_create_variation : ToolCall;
        item sysml_set_variant : ToolCall;
        item sysml_set_visibility : ToolCall;
        item sysml_set_expression : ToolCall;
        item sysml_list_diagrams : ToolCall;
        item sysml_read_diagram : ToolCall;
        item sysml_create_diagram : ToolCall;
        item sysml_add_to_diagram : ToolCall;
        item sysml_remove_from_diagram : ToolCall;
        item sysml_layout_diagram : ToolCall;
        item sysml_apply_diagram_aspect : ToolCall;
        item sysml_show_hide_diagram_members : ToolCall;
        item sysml_diagram_view : ToolCall;
        item sysml_requirement_part : ToolCall;
        item sysml_read_requirements_document : ToolCall;
        item sysml_create_requirement : ToolCall;
        item sysml_read_verification_matrix : ToolCall;
        item sysml_dodaf_generate : ToolCall;
        item sysml_physical_extract : ToolCall;
        item sysml_physical_allocate : ToolCall;
        item sysml_physical_check : ToolCall;
        item sysml_get_editor_context : ToolCall;
        item sysml_ui_command : ToolCall;
        item sysml_ui_answer : ToolCall;
        item sysml_ui_state : ToolCall;
        item sysml_ui_diagram : ToolCall;
        item sysml_ui_requirements : ToolCall;
        item sysml_ui_tree : ToolCall;
        item sysml_ui_screenshot : ToolCall;
        item sysml_ui_highlight : ToolCall;
        item sysml_ui_wait_for_user : ToolCall;
    }

    interface def AiAgentToSysMLEditorCli :> CliLink {
        doc /* The same agent can run the sysml command line from a shell. This is a second protocol between the same two parts as AiAgentToSysMLEditor. */
        item 'sysml parse' : ToolCall;
        item 'sysml validate' : ToolCall;
        item 'sysml check' : ToolCall;
        item 'sysml format' : ToolCall;
        item 'sysml index' : ToolCall;
        item 'sysml query' : ToolCall;
        item 'sysml apply' : ToolCall;
        item 'sysml create' : ToolCall;
        item 'sysml rename' : ToolCall;
        item 'sysml delete' : ToolCall;
        item 'sysml set' : ToolCall;
        item 'sysml relate' : ToolCall;
        item 'sysml diagram' : ToolCall;
        item 'sysml diagram migrate' : ToolCall;
        item 'sysml tool' : ToolCall;
        item 'sysml init' : ToolCall;
        item 'sysml add' : ToolCall;
        item 'sysml remove' : ToolCall;
        item 'sysml lock' : ToolCall;
        item 'sysml sync' : ToolCall;
        item 'sysml tree' : ToolCall;
        item 'sysml export' : ToolCall;
        item 'sysml import' : ToolCall;
        item 'sysml project' : ToolCall;
        item 'sysml project check' : ToolCall;
        item 'sysml physical' : ToolCall;
        item 'sysml physical extract' : ToolCall;
        item 'sysml physical allocate' : ToolCall;
        item 'sysml physical check' : ToolCall;
        item 'sysml server' : ToolCall;
        item 'sysml server status' : ToolCall;
        item 'sysml skills' : ToolCall;
        item 'sysml mcp' : ToolCall;
        item 'sysml mcp install' : ToolCall;
        item 'sysml mcp status' : ToolCall;
    }

    interface def CiPipelineToSysMLEditor :> CliLink {
        doc /* A CI job runs the sysml command line (check --strict, physical extract, physical check). */
        item 'sysml check' : ToolCall;
        item 'sysml physical extract' : ToolCall;
        item 'sysml physical check' : ToolCall;
        item 'sysml parse' : ToolCall;
    }

    interface def SysMLEditorToWorkspaceFiles :> FileLink {
        doc /* Every part that reads or writes project files on disk; git is the only collaboration mechanism. */
        item sysmlSourceFile : SysMLEditorFormats::SysmlSourceFile;
        item sysmldDiagramFile : SysMLEditorFormats::SysmldDiagramFile;
        item sysmlTomlFile : SysMLEditorFormats::SysmlTomlFile;
        item sysmlLockFile : SysMLEditorFormats::SysmlLockFile;
        item idsJsonFile : SysMLEditorFormats::IdsJsonFile;
        item kparArchive : SysMLEditorFormats::KparArchive;
        item allocationRecord : SysMLEditorFormats::AllocationRecord;
    }

    interface def SysMLEditorToGitHub :> GitHubLink {
        doc /* The workflows of the toolchain run on GitHub Actions, publish releases and deploy the gallery to Pages. */
        item request : GitHubRequest;
    }

    interface def CiPipelineToGitHub :> GitHubLink {
        doc /* The CI job runs as a GitHub Actions workflow. */
        item request : GitHubRequest;
    }

    interface def MaintainerToGitHub :> GitHubLink {
        doc /* The maintainer merges deploy pull requests and tags releases. */
        item request : GitHubRequest;
    }
}
