package ReqModelSynchronization {
    private import Arch::*;
    requirement <'MSY'> ModelSynchronizationCapability {
        doc /* Parsing the workspace and keeping the model index and edits in sync with the SysML text. */
        @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'MSY-01'> SysMLTextIsTheSourceOfTruth {
            doc /* All semantic model state SHALL be read from and written to `.sysml` textual files. GUI views (tree, diagrams, requirements editor) SHALL be projections of the parsed model plus diagram view state, and SHALL NOT keep a separate copy of semantic data that can diverge from the text. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "SysML text is the source of truth"; }
            @Status { value = "implemented"; }
            requirement <'MSY-01.1'> ReloadConsistency {
                doc /* WHEN VS Code is restarted THEN all views show exactly what the `.sysml` files declare, and nothing else */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "SysML text is the source of truth: Reload consistency"; }
            }
        }
        requirement <'MSY-02'> FullLanguageCoverage {
            doc /* The extension SHALL parse the complete SysML v2 textual notation of the targeted release, including expressions and behavioral constructs it does not display. A file that is valid SysML v2 SHALL NOT be reported as having syntax errors. User-written `.kerml` files SHALL be loaded and parsed with the KerML grammar. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Full language coverage"; }
            @Status { value = "implemented"; }
            requirement <'MSY-02.1'> OfficialExamplesParse {
                doc /* WHEN the example, training, and validation models of the targeted SysML v2 release are loaded THEN they are loaded without syntax errors */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Full language coverage: Official examples parse"; }
            }
            requirement <'MSY-02.2'> ConstructsThatAreNotDisplayed {
                doc /* WHEN a file contains state machines, calculations, and constraint expressions alongside parts THEN the parts appear in the tree and the file is not marked as having errors */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Full language coverage: Constructs that are not displayed"; }
            }
        }
        requirement <'MSY-03'> StandardLibraryResolution {
            doc /* References to the SysML v2 standard library SHALL resolve, including library packages written in KerML. The library SHALL be read-only. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Standard library resolution"; }
            @Status { value = "implemented"; }
            requirement <'MSY-03.1'> KerMLDefinedType {
                doc /* WHEN a model declares `attribute name : ScalarValues::String;` THEN the type resolves to the library element and is shown as the attribute's type */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Standard library resolution: KerML-defined type"; }
            }
        }
        requirement <'MSY-04'> TextEditsPropagateToViews {
            doc /* Changes to `.sysml` documents (including unsaved editor buffers and external file changes) SHALL be re-parsed and propagated to every open view of the model within one second for files up to 5,000 lines. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Text edits propagate to views"; }
            @Status { value = "implemented"; }
            requirement <'MSY-04.1'> LivePropertyChange {
                doc /* WHEN the user changes `part engine;` to `part engine : Engine;` in the text editor THEN the tree shows the new type on `engine` without the user saving */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Text edits propagate to views: Live property change"; }
            }
        }
        requirement <'MSY-05'> DisplayWithSyntaxErrors {
            doc /* When a `.sysml` file has syntax errors, views SHALL show the last successfully parsed model for that file with an error indicator that links to the error location. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Display with syntax errors"; }
            @Status { value = "implemented"; }
            requirement <'MSY-05.1'> BrokenFile {
                doc /* WHEN the user types an incomplete declaration into a file that parsed a moment ago THEN the tree keeps showing that file's previous contents, marked with an error indicator */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Display with syntax errors: Broken file"; }
            }
        }
        requirement <'MSY-06'> GUIEditsProduceMinimalTextEdits {
            doc /* Every model-changing GUI operation (add, delete, rename, retype, connect, edit documentation, add relationship), whether started by a person or an agent, SHALL be applied as text edits (a VS Code workspace edit, or a write to disk when no editor is open) that change only the text spans needed, preserving the formatting, comments, and ordering of unrelated text. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "GUI edits produce minimal text edits"; }
            @Status { value = "implemented"; }
            requirement <'MSY-06.1'> InsertPreservesFormatting {
                doc /* WHEN a part is added to a part def whose body contains comments and custom indentation THEN the new declaration is inserted with the body's indentation and all existing text is byte-identical outside the inserted span */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "GUI edits produce minimal text edits: Insert preserves formatting"; }
            }
            requirement <'MSY-06.2'> DeleteRemovesWholeDeclaration {
                doc /* WHEN an element with a body and preceding `doc` comment is deleted THEN its full declaration, body, and attached documentation are removed and no dangling syntax remains */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "GUI edits produce minimal text edits: Delete removes whole declaration"; }
            }
        }
        requirement <'MSY-07'> GeneratedTextIsValidSysMLV2 {
            doc /* Text produced by GUI operations SHALL parse without errors under the SysML v2 textual grammar of the targeted release. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Generated text is valid SysML v2"; }
            @Status { value = "implemented"; }
            requirement <'MSY-07.1'> RoundTrip {
                doc /* WHEN an element is added via the diagram and the file is re-parsed THEN the parse produces no new errors and the new element appears at the expected qualified name */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Generated text is valid SysML v2: Round trip"; }
            }
        }
        requirement <'MSY-08'> UndoAndRedoAcrossViews {
            doc /* A GUI model edit SHALL be undoable as a single step, and undoing it SHALL restore both the `.sysml` text and the diagram view state it created (e.g. the placed node). */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Undo and redo across views"; }
            @Status { value = "implemented"; }
            requirement <'MSY-08.1'> UndoAdd {
                doc /* WHEN the user adds a part from the palette and then invokes Undo THEN the declaration is removed from the text and the node is removed from the diagram */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Undo and redo across views: Undo add"; }
            }
        }
        requirement <'MSY-09'> EditsBlockedOnSyntaxErrors {
            doc /* GUI and agent model edits that target a file with syntax errors SHALL be refused with a message directing the user to fix the errors. A file SHALL be treated as having errors only when it is not valid SysML v2. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Edits blocked on syntax errors"; }
            @Status { value = "implemented"; }
            requirement <'MSY-09.1'> EditBlocked {
                doc /* WHEN a file has a syntax error and the user tries to add an element to it from a diagram THEN the operation is refused with a message linking to the error location, and no text is changed */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Edits blocked on syntax errors: Edit blocked"; }
            }
            requirement <'MSY-09.2'> ValidFileWithUndisplayedConstructs {
                doc /* WHEN a valid file contains state machines and calculations and the user adds a part to it from a diagram THEN the edit is applied */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Edits blocked on syntax errors: Valid file with undisplayed constructs"; }
            }
        }
        requirement <'MSY-10'> RenameRefactoring {
            doc /* Renaming an element through the GUI SHALL update its declaration, all textual references to it resolvable within the workspace, and all diagram file references. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Rename refactoring"; }
            @Status { value = "implemented"; }
            requirement <'MSY-10.1'> RenameDefinition {
                doc /* WHEN the user renames `part def Engine` to `Motor` via the diagram THEN `part engine : Engine;` elsewhere becomes `part engine : Motor;`, and diagrams referencing `Engine` are updated */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Rename refactoring: Rename definition"; }
            }
        }
        requirement <'MSY-11'> EditorsAndTextStayInSync {
            doc /* The graphical editors and the SysML text SHALL always describe the same model. Every model-changing edit from a graphical editor, the tree, or an agent SHALL be written to the `.sysml` text and saved to disk immediately, so that no view shows a model element that is absent from the saved text or omits one that is present. Diagram layout and style SHALL NOT be saved by a model edit. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Editors and text stay in sync"; }
            @Status { value = "implemented"; }
            requirement <'MSY-11.1'> DiagramEditIsOnDiskAtOnce {
                doc /* WHEN the user adds a part from the palette THEN the `.sysml` file on disk contains the new part without the user saving, and the `.sysmld` file on disk lists the new node */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Editors and text stay in sync: Diagram edit is on disk at once"; }
            }
            requirement <'MSY-11.2'> PendingLayoutIsNotSavedByAModelEdit {
                doc /* WHEN the user moves a node, does not save the diagram, and then adds a part from the palette THEN the `.sysmld` file on disk lists the new node but still has the moved node's previous position, and the diagram is still marked as having unsaved changes */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Editors and text stay in sync: Pending layout is not saved by a model edit"; }
            }
            requirement <'MSY-11.3'> UndoInTheTextEditor {
                doc /* WHEN the user adds a part from a diagram and then undoes the change in the text editor THEN the node disappears from the diagram and no unresolved placeholder is left for it */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Editors and text stay in sync: Undo in the text editor"; }
            }
            requirement <'MSY-11.4'> ClosingWithoutSaving {
                doc /* WHEN the user edits the model from a diagram and closes VS Code without saving anything THEN on reopening, the text and the diagram both show the edited element, and unsaved layout changes are gone */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Editors and text stay in sync: Closing without saving"; }
            }
        }
        requirement <'MSY-12'> ReferencesInGeneratedText {
            doc /* When an edit refers to another element, such as a type or a connection end, the generated text SHALL resolve to that element. The short name SHALL be used when the element is already visible from the edited location; otherwise an import of the element SHALL be added to the enclosing package and the short name used. If that import would make another name in scope ambiguous, the fully qualified name SHALL be written instead and no import added. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "References in generated text"; }
            @Status { value = "implemented"; }
            requirement <'MSY-12.1'> AlreadyVisible {
                doc /* WHEN the user types `engine` as `Engine` and `Engine` is in the same package THEN the declaration becomes `part engine : Engine;` and no import is added */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "References in generated text: Already visible"; }
            }
            requirement <'MSY-12.2'> ImportAdded {
                doc /* WHEN `Engine` is defined in package `Powertrain`, which the edited package does not import THEN `private import Powertrain::Engine;` is added to the edited package and the declaration becomes `part engine : Engine;` */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "References in generated text: Import added"; }
            }
            requirement <'MSY-12.3'> ImportWouldClash {
                doc /* WHEN the edited package already has a different element named `Engine` in scope THEN the declaration becomes `part engine : Powertrain::Engine;` and no import is added */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "References in generated text: Import would clash"; }
            }
        }
        requirement <'MSY-13'> NamesAreQuotedWhenNeeded {
            doc /* Names in generated text that are not valid basic names, including reserved words and names with spaces, SHALL be written as quoted names. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Names are quoted when needed"; }
            @Status { value = "implemented"; }
            requirement <'MSY-13.1'> NameNeedsQuoting {
                doc /* WHEN the user names a new part `fuel pump` THEN the declaration is `part 'fuel pump';` */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Names are quoted when needed: Name needs quoting"; }
            }
        }
        requirement <'MSY-14'> ScaleBudgets {
            doc /* The editor SHALL stay usable on a generated model of about 10 MB and 150,000 elements, a diagram of 1,000 elements, and a workspace of 2,000 diagrams, with documented budgets checked by tests. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Scale budgets"; }
            @Status { value = "implemented |"; }
            requirement <'MSY-14.1'> LargeModel {
                doc /* WHEN the scale test parses and indexes the generated model THEN the times are within the documented budget */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Scale budgets: Large model"; }
            }
            requirement <'MSY-14.2'> ManyDiagrams {
                doc /* WHEN 2,000 diagram files are listed THEN listing completes without parsing each file */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Scale budgets: Many diagrams"; }
            }
        }
        requirement <'MSY-15'> EditsFlowThroughTheServer {
            doc /* A GUI edit SHALL be planned by the server as text edits, applied by the client as one undoable step and saved at once, after which tree and diagram refresh from the re-parsed text. */
            @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Edits flow through the server"; }
            @Status { value = "implemented"; }
            requirement <'MSY-15.1'> DiagramEdit {
                doc /* WHEN the user adds a part in a diagram THEN one text edit is applied, one undo reverts it and the tree shows the new part */
                @SpecRef { spec = "openspec/specs/model-synchronization/spec.md"; title = "Edits flow through the server: Diagram edit"; }
            }
        }
    }
    satisfy ModelSynchronizationCapability::SysMLTextIsTheSourceOfTruth by ExtensionHostStructure::ModelMirror;
    satisfy ModelSynchronizationCapability::SysMLTextIsTheSourceOfTruth by RustCoreStructure::WorkspaceIndex;
    satisfy ModelSynchronizationCapability::FullLanguageCoverage by RustCoreStructure::Parser;
    satisfy ModelSynchronizationCapability::FullLanguageCoverage by RustCoreStructure::Scope;
    satisfy ModelSynchronizationCapability::FullLanguageCoverage by RustCoreStructure::Lexer;
    satisfy ModelSynchronizationCapability::StandardLibraryResolution by RustCoreStructure::LibrarySnapshot;
    satisfy ModelSynchronizationCapability::StandardLibraryResolution by RustCoreStructure::NameResolution;
    satisfy ModelSynchronizationCapability::TextEditsPropagateToViews by LanguageServerStructure::ServerLoop;
    satisfy ModelSynchronizationCapability::TextEditsPropagateToViews by ExtensionHostStructure::ModelMirror;
    satisfy ModelSynchronizationCapability::DisplayWithSyntaxErrors by ExtensionHostStructure::ModelMirror;
    satisfy ModelSynchronizationCapability::DisplayWithSyntaxErrors by ExtensionHostStructure::ModelTreeView;
    satisfy ModelSynchronizationCapability::GUIEditsProduceMinimalTextEdits by RustCoreEditStructure::PlanCore;
    satisfy ModelSynchronizationCapability::GUIEditsProduceMinimalTextEdits by ExtensionHostStructure::ModelEditHost;
    satisfy ModelSynchronizationCapability::GUIEditsProduceMinimalTextEdits by RustCoreEditStructure::PropertyEdits;
    satisfy ModelSynchronizationCapability::GeneratedTextIsValidSysMLV2 by RustCoreEditStructure::PlanCore;
    satisfy ModelSynchronizationCapability::UndoAndRedoAcrossViews by ExtensionHostStructure::ModelService;
    satisfy ModelSynchronizationCapability::UndoAndRedoAcrossViews by ExtensionHostDiagramStructure::DiagramState;
    satisfy ModelSynchronizationCapability::EditsBlockedOnSyntaxErrors by RustCoreEditStructure::PlanCore;
    satisfy ModelSynchronizationCapability::EditsBlockedOnSyntaxErrors by ExtensionHostStructure::ModelEditHost;
    satisfy ModelSynchronizationCapability::RenameRefactoring by RustCoreEditStructure::RenameMove;
    satisfy ModelSynchronizationCapability::RenameRefactoring by RustCoreEditStructure::DiagramSync;
    satisfy ModelSynchronizationCapability::EditorsAndTextStayInSync by ExtensionHostStructure::ModelEditHost;
    satisfy ModelSynchronizationCapability::EditorsAndTextStayInSync by ExtensionHostStructure::ModelService;
    satisfy ModelSynchronizationCapability::ReferencesInGeneratedText by RustCoreEditStructure::PlanCore;
    satisfy ModelSynchronizationCapability::NamesAreQuotedWhenNeeded by RustCoreStructure::ElementModel;
    satisfy ModelSynchronizationCapability::NamesAreQuotedWhenNeeded by ExtensionHostStructure::ModelReader;
    // Proved by tests outside the model: scale budgets in the Rust and Vitest suites; the code that holds them is the incremental index and culling.
    satisfy ModelSynchronizationCapability::ScaleBudgets by RustCoreStructure::WorkspaceIndex;
    satisfy ModelSynchronizationCapability::ScaleBudgets by DiagramWebviewStructure::Renderer;
    satisfy ModelSynchronizationCapability::EditsFlowThroughTheServer by LanguageServerStructure::PlanService;
    satisfy ModelSynchronizationCapability::EditsFlowThroughTheServer by ExtensionHostStructure::EditRequests;
    satisfy ModelSynchronizationCapability::EditsFlowThroughTheServer by ExtensionHostStructure::ModelEditHost;
    // derived from 10 of 14 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy ModelSynchronizationCapability by RustCoreStructure::RustCore;
    // derived from 9 of 14 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy ModelSynchronizationCapability by ExtensionHostStructure::ExtensionHost;
}
