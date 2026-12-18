/* Structure of the RequirementsEditor: level 3 subcomponents, ports and their code. */
package StructureRequirementsWebview {
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Level 3 part defs of RequirementsEditor and their ports. Each is nested as a part usage in its level 2 part def in structure/system.sysml. The Code line of each names the source files it covers: every source file is covered by exactly one leaf component. */

    /* ---- RequirementsHost ---- */
    #System part def RequirementsEditorPanel {
        doc /* The requirements editor panel: opens the webview of a package or file, guards each intent for shape, and sends every change through the model service; the webview protocol and view model builder.
            Code: src/requirements/{editor,controller,intent-guard,protocol,view-model,layout}.ts. */
        perform action panel : HostRequirementsEditor;
        port fromRequirementsCommandSet : ~CallPort;
        port panel : WebviewPort;
        port toConfigurationsTable : ModelPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : ModelPort;
        port toRequirementsDocumentModel : ModelPort;
        port toVerificationMatrixBuilder : ModelPort;
        port vscodeApi : VsCodeApiPort;
    }
    #System part def RequirementsDocumentModel {
        doc /* The document view of a package as a projection of the model: requirements within a scope with their satisfy, verify and derivation relations, the gaps where a requirement can land, numbering and Markdown for agents.
            Code: src/requirements/{document-model,document-markdown,markdown,gaps,queries,relations}.ts. */
        perform action document : BuildRequirementsDocument;
        perform action exportMarkdown : ExportRequirementsMarkdown;
        port fromRequirementsEditorPanel : ~ModelPort;
        port fromToolchain : ~CallPort;
        port fromVerificationMatrixBuilder : ~ModelPort;
        port toTypeScriptCore : ModelPort;
    }
    #System part def VerificationMatrixBuilder {
        doc /* The verification matrix: one row per requirement, nested and numbered, with attribute columns and filters, derived from the model.
            Code: src/requirements/{matrix,matrix-attributes,matrix-shape}.ts. */
        perform action matrix : BuildVerificationMatrix;
        port fromRequirementsEditorPanel : ~ModelPort;
        port toTypeScriptCore : ModelPort;
        port toRequirementsDocumentModel : ModelPort;
    }
    #System part def ConfigurationsTable {
        doc /* The configurations table: one row per feature path of a root usage or definition, with variation points and their variants.
            Code: src/requirements/{configurations,configurations-shape}.ts. */
        perform action configurations : BuildConfigurationsTable;
        port fromRequirementsCommandSet : ~ModelPort;
        port fromRequirementsEditorPanel : ~ModelPort;
        port toTypeScriptCore : ModelPort;
    }
    #System part def RequirementsCommandSet {
        doc /* Registers the requirements commands and ships the document annotations library.
            Code: src/requirements/commands.ts; src/requirements/DocumentAnnotations.sysml. */
        perform action commands : RegisterRequirementsCommands;
        perform action copyAnnotations : CopyDocumentAnnotations;
        perform action openRequirementsEditor : SysMLEditorVsCode::'sysml.openRequirementsEditor';
        perform action openConfigurationsTable : SysMLEditorVsCode::'sysml.openConfigurationsTable';
        perform action copyDocumentAnnotations : SysMLEditorVsCode::'sysml.copyDocumentAnnotations';
        port toConfigurationsTable : ModelPort;
        port toTypeScriptCore : ModelPort;
        port toExtensionHost : ModelPort;
        port toRequirementsEditorPanel : CallPort;
    }

    /* ---- RequirementsView ---- */
    #System part def RequirementsDocumentView {
        doc /* The Table and Document view of the requirements webview: the action palette, tree-line gutters, status classes and inline editing.
            Code: src/webview/requirements/{main,doc-menu}.ts; src/webview/requirements/requirements.css. */
        perform action edit : EditRequirements;
        port host : ~WebviewPort;
        port toConfigurationsView : CallPort;
        port toExtensionHost : ModelPort;
        port toMatrixView : CallPort;
    }
    #System part def MatrixView {
        doc /* The verification matrix of the webview: rows, cells that link to declarations, summary, filters and export.
            Code: src/webview/requirements/matrix-view.ts. */
        perform action showMatrix : ShowVerificationMatrix;
        port fromRequirementsDocumentView : ~CallPort;
        port host : ~WebviewPort;
    }
    #System part def ConfigurationsView {
        doc /* The configurations table of the webview: one row per feature path, a choice list per variation point.
            Code: src/webview/requirements/configurations-view.ts. */
        perform action showConfigurations : ShowConfigurationsTable;
        port fromRequirementsDocumentView : ~CallPort;
        port host : ~WebviewPort;
    }

}
