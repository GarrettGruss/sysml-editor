/* Review-only view derived from allocations.sysml: logical components and the code areas they are allocated to.
 * Not part of architecture/. Each area groups the folder globs and modules named in its doc. */
package AllocationView {
    private import SysMLEditorComponents::*;

    part 'crates/sysml-physical' { doc /* Code area. Allocated paths: crates/sysml-physical/src/**. */ }
    part 'crates/sysml-ls' { doc /* Code area. Allocated paths: crates/sysml-ls/src/**. */ }
    part 'crates/sysml-core/src/parser' { doc /* Code area. Allocated paths: crates/sysml-core/src/cst.rs, crates/sysml-core/src/lexer.rs, crates/sysml-core/src/parser/**, crates/sysml-core/src/syntax_kind.rs. */ }
    part 'crates/sysml-core/src/manifest' { doc /* Code area. Allocated paths: crates/sysml-core/src/dependencies.rs, crates/sysml-core/src/kpar.rs, crates/sysml-core/src/lock.rs, crates/sysml-core/src/manifest.rs, crates/sysml-core/src/project.rs, crates/sysml-core/src/resolver.rs. */ }
    part 'crates/sysml-core/src/model' { doc /* Code area. Allocated paths: crates/sysml-core/src/assist.rs, crates/sysml-core/src/cache.rs, crates/sysml-core/src/check.rs, crates/sysml-core/src/engine.rs, crates/sysml-core/src/ids/**, crates/sysml-core/src/model/**, crates/sysml-core/src/model_api.rs, crates/sysml-core/src/nav.rs, crates/sysml-core/src/pipeline.rs, crates/sysml-core/src/resolve.rs, crates/sysml-core/src/snapshot*.rs, crates/sysml-core/src/validate.rs, crates/sysml-core/src/workspace.rs. */ }
    part 'crates/sysml-core/src/tools' { doc /* Code area. Allocated paths: crates/sysml-core/src/apply.rs, crates/sysml-core/src/tools/*_model.rs, crates/sysml-core/src/tools/*_tool*.rs, crates/sysml-core/src/tools/mod.rs, crates/sysml-core/src/tools/read.rs, crates/sysml-core/src/tools/schema.rs, crates/sysml-core/src/tools/service.rs, crates/sysml-core/src/tools/write.rs. */ }
    part 'crates/sysml-core/src/tools/dodaf' { doc /* Code area. Allocated paths: crates/sysml-core/src/tools/dodaf*.rs. */ }
    part 'crates/sysml-core/src/diagram' { doc /* Code area. Allocated paths: crates/sysml-core/src/diagram/**. */ }
    part 'crates/sysml-cli' { doc /* Code area. Allocated paths: crates/sysml-cli/src/**, crates/sysml-cli/src/mcp.rs. */ }
    part 'crates/sysml-core/src/lib.rs' { doc /* Code area. Allocated paths: crates/sysml-core/src/lib.rs. */ }
    part 'crates/sysml-core/src/edit' { doc /* Code area. Allocated paths: crates/sysml-core/src/edit/**. */ }
    part 'src/requirements' { doc /* Code area. Allocated paths: src/requirements/**. */ }
    part 'src/webview/requirements' { doc /* Code area. Allocated paths: src/webview/requirements/**. */ }
    part 'src/model' { doc /* Code area. Allocated paths: src/model/**, src/model/antlr-*.ts, src/model/keywords.ts. */ }
    part 'src/parser' { doc /* Code area. Allocated paths: src/parser/**. */ }
    part 'src/diagram' { doc /* Code area. Allocated paths: src/diagram/*.ts, src/diagram/format.ts, src/diagram/gesture-drop.ts, src/diagram/write-file.ts, src/diagram/write-uri.ts. */ }
    part 'src/edit' { doc /* Code area. Allocated paths: src/edit/**, src/edit/related.ts. */ }
    part 'src/webview/diagram' { doc /* Code area. Allocated paths: src/webview/diagram/**. */ }
    part 'src/agent-tools' { doc /* Code area. Allocated paths: src/agent-tools/**, src/agent-tools/editor-surfaces.ts, src/agent-tools/ui-*.ts. */ }
    part 'src/dodaf' { doc /* Code area. Allocated paths: src/dodaf/**. */ }
    part 'src/tree' { doc /* Code area. Allocated paths: src/tree/**. */ }
    part 'src/webview/properties+search+shared' { doc /* Code area. Allocated paths: src/webview/properties/**, src/webview/search/**, src/webview/shared/**. */ }
    part 'src/model-service+workspace+diagnostics' { doc /* Code area. Allocated paths: src/diagnostics/**, src/model-service/**, src/workspace/**. */ }
    part 'src/parse-worker.ts' { doc /* Code area. Allocated paths: src/parse-worker.ts. */ }
    part 'src/mcp' { doc /* Code area. Allocated paths: src/mcp/bridge-*.ts, src/mcp/discovery.ts, src/mcp/server*.ts. */ }
    part 'src/mcp-bridge.ts' { doc /* Code area. Allocated paths: src/mcp-bridge.ts. */ }
    part 'src/agent-paths+channels+integration' { doc /* Code area. Allocated paths: src/agent-channels.ts, src/agent-integration.ts, src/agent-paths.ts. */ }
    part 'src/client' { doc /* Code area. Allocated paths: src/client/**. */ }
    part 'src/extension.ts' { doc /* Code area. Allocated paths: src/extension.ts. */ }
    part 'src/markdown' { doc /* Code area. Allocated paths: src/markdown/**. */ }
    part 'src/webview/markdown' { doc /* Code area. Allocated paths: src/webview/markdown/**. */ }
    part 'src/ui-gestures+command-events+agent-ui-driver' { doc /* Code area. Allocated paths: src/agent-ui-driver.ts, src/command-events.ts, src/ui-gestures.ts. */ }

    allocate SysMLEditorComponents::PhysicalModeler to 'crates/sysml-physical';
    allocate SysMLEditorComponents::LanguageServer to 'crates/sysml-ls';
    allocate SysMLEditorComponents::Parser to 'crates/sysml-core/src/parser';
    allocate SysMLEditorComponents::ManifestLoader to 'crates/sysml-core/src/manifest';
    allocate SysMLEditorComponents::ModelIndex to 'crates/sysml-core/src/model';
    allocate SysMLEditorComponents::ToolHandlers to 'crates/sysml-core/src/tools';
    allocate SysMLEditorComponents::DodafGenerator to 'crates/sysml-core/src/tools/dodaf';
    allocate SysMLEditorComponents::DiagramSerializer to 'crates/sysml-core/src/diagram';
    allocate SysMLEditorComponents::McpBridge to 'crates/sysml-cli';
    allocate SysMLEditorComponents::SysmlCore to 'crates/sysml-core/src/lib.rs';
    allocate SysMLEditorComponents::Cli to 'crates/sysml-cli';
    allocate SysMLEditorComponents::EditPlanner to 'crates/sysml-core/src/edit';
    allocate SysMLEditorComponents::RequirementsEditor to 'src/requirements';
    allocate SysMLEditorComponents::RequirementsEditor to 'src/webview/requirements';
    allocate SysMLEditorComponents::Parser to 'src/model';
    allocate SysMLEditorComponents::Parser to 'src/parser';
    allocate SysMLEditorComponents::DiagramHost to 'src/diagram';
    allocate SysMLEditorComponents::ModelIndex to 'src/edit';
    allocate SysMLEditorComponents::ModelIndex to 'src/model';
    allocate SysMLEditorComponents::DiagramEditor to 'src/webview/diagram';
    allocate SysMLEditorComponents::ToolHandlers to 'src/agent-tools';
    allocate SysMLEditorComponents::DodafGenerator to 'src/dodaf';
    allocate SysMLEditorComponents::ModelTree to 'src/tree';
    allocate SysMLEditorComponents::ModelTree to 'src/webview/properties+search+shared';
    allocate SysMLEditorComponents::DiagramSerializer to 'src/diagram';
    allocate SysMLEditorComponents::ModelHost to 'src/model-service+workspace+diagnostics';
    allocate SysMLEditorComponents::ModelHost to 'src/parse-worker.ts';
    allocate SysMLEditorComponents::McpBridge to 'src/mcp';
    allocate SysMLEditorComponents::McpBridge to 'src/mcp-bridge.ts';
    allocate SysMLEditorComponents::McpServer to 'src/agent-paths+channels+integration';
    allocate SysMLEditorComponents::McpServer to 'src/mcp';
    allocate SysMLEditorComponents::ExtensionHost to 'src/client';
    allocate SysMLEditorComponents::ExtensionHost to 'src/extension.ts';
    allocate SysMLEditorComponents::MarkdownPreview to 'src/markdown';
    allocate SysMLEditorComponents::MarkdownPreview to 'src/webview/markdown';
    allocate SysMLEditorComponents::EditPlanner to 'src/edit';
    allocate SysMLEditorComponents::UiDriver to 'src/agent-tools';
    allocate SysMLEditorComponents::UiDriver to 'src/diagram';
    allocate SysMLEditorComponents::UiDriver to 'src/ui-gestures+command-events+agent-ui-driver';
}
