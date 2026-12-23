_Exported from package `ReqModelSynchronization` on 2026-12-23T21:37:26Z. A snapshot: regenerate it to refresh._

# ReqModelSynchronization <!-- qn: ReqModelSynchronization -->

1 **MSY ModelSynchronizationCapability** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability -->

Parsing the workspace and keeping the model index and edits in sync with the SysML text.

- Satisfied by: RustCore, ExtensionHost

1.1 **MSY-01 SysMLTextIsTheSourceOfTruth** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::SysMLTextIsTheSourceOfTruth -->

All semantic model state SHALL be read from and written to `.sysml` textual files. GUI views (tree, diagrams, requirements editor) SHALL be projections of the parsed model plus diagram view state, and SHALL NOT keep a separate copy of semantic data that can diverge from the text.

- Satisfied by: ModelMirror, WorkspaceIndex

1.1.1 **MSY-01.1 ReloadConsistency** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::SysMLTextIsTheSourceOfTruth::ReloadConsistency -->

WHEN VS Code is restarted THEN all views show exactly what the `.sysml` files declare, and nothing else

1.2 **MSY-02 FullLanguageCoverage** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::FullLanguageCoverage -->

The extension SHALL parse the complete SysML v2 textual notation of the targeted release, including expressions and behavioral constructs it does not display. A file that is valid SysML v2 SHALL NOT be reported as having syntax errors. User-written `.kerml` files SHALL be loaded and parsed with the KerML grammar.

- Satisfied by: Parser, Scope, Lexer

1.2.1 **MSY-02.1 OfficialExamplesParse** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::FullLanguageCoverage::OfficialExamplesParse -->

WHEN the example, training, and validation models of the targeted SysML v2 release are loaded THEN they are loaded without syntax errors

1.2.2 **MSY-02.2 ConstructsThatAreNotDisplayed** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::FullLanguageCoverage::ConstructsThatAreNotDisplayed -->

WHEN a file contains state machines, calculations, and constraint expressions alongside parts THEN the parts appear in the tree and the file is not marked as having errors

1.3 **MSY-03 StandardLibraryResolution** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::StandardLibraryResolution -->

References to the SysML v2 standard library SHALL resolve, including library packages written in KerML. The library SHALL be read-only.

- Satisfied by: LibrarySnapshot, NameResolution

1.3.1 **MSY-03.1 KerMLDefinedType** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::StandardLibraryResolution::KerMLDefinedType -->

WHEN a model declares `attribute name : ScalarValues::String;` THEN the type resolves to the library element and is shown as the attribute's type

1.4 **MSY-04 TextEditsPropagateToViews** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::TextEditsPropagateToViews -->

Changes to `.sysml` documents (including unsaved editor buffers and external file changes) SHALL be re-parsed and propagated to every open view of the model within one second for files up to 5,000 lines.

- Satisfied by: ServerLoop, ModelMirror

1.4.1 **MSY-04.1 LivePropertyChange** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::TextEditsPropagateToViews::LivePropertyChange -->

WHEN the user changes `part engine;` to `part engine : Engine;` in the text editor THEN the tree shows the new type on `engine` without the user saving

1.5 **MSY-05 DisplayWithSyntaxErrors** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::DisplayWithSyntaxErrors -->

When a `.sysml` file has syntax errors, views SHALL show the last successfully parsed model for that file with an error indicator that links to the error location.

- Satisfied by: ModelMirror, ModelTreeView

1.5.1 **MSY-05.1 BrokenFile** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::DisplayWithSyntaxErrors::BrokenFile -->

WHEN the user types an incomplete declaration into a file that parsed a moment ago THEN the tree keeps showing that file's previous contents, marked with an error indicator

1.6 **MSY-06 GUIEditsProduceMinimalTextEdits** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::GUIEditsProduceMinimalTextEdits -->

Every model-changing GUI operation (add, delete, rename, retype, connect, edit documentation, add relationship), whether started by a person or an agent, SHALL be applied as text edits (a VS Code workspace edit, or a write to disk when no editor is open) that change only the text spans needed, preserving the formatting, comments, and ordering of unrelated text.

- Satisfied by: PlanCore, ModelEditHost, PropertyEdits

1.6.1 **MSY-06.1 InsertPreservesFormatting** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::GUIEditsProduceMinimalTextEdits::InsertPreservesFormatting -->

WHEN a part is added to a part def whose body contains comments and custom indentation THEN the new declaration is inserted with the body's indentation and all existing text is byte-identical outside the inserted span

1.6.2 **MSY-06.2 DeleteRemovesWholeDeclaration** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::GUIEditsProduceMinimalTextEdits::DeleteRemovesWholeDeclaration -->

WHEN an element with a body and preceding `doc` comment is deleted THEN its full declaration, body, and attached documentation are removed and no dangling syntax remains

1.7 **MSY-07 GeneratedTextIsValidSysMLV2** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::GeneratedTextIsValidSysMLV2 -->

Text produced by GUI operations SHALL parse without errors under the SysML v2 textual grammar of the targeted release.

- Satisfied by: PlanCore

1.7.1 **MSY-07.1 RoundTrip** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::GeneratedTextIsValidSysMLV2::RoundTrip -->

WHEN an element is added via the diagram and the file is re-parsed THEN the parse produces no new errors and the new element appears at the expected qualified name

1.8 **MSY-08 UndoAndRedoAcrossViews** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::UndoAndRedoAcrossViews -->

A GUI model edit SHALL be undoable as a single step, and undoing it SHALL restore both the `.sysml` text and the diagram view state it created (e.g. the placed node).

- Satisfied by: ModelService, DiagramState

1.8.1 **MSY-08.1 UndoAdd** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::UndoAndRedoAcrossViews::UndoAdd -->

WHEN the user adds a part from the palette and then invokes Undo THEN the declaration is removed from the text and the node is removed from the diagram

1.9 **MSY-09 EditsBlockedOnSyntaxErrors** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditsBlockedOnSyntaxErrors -->

GUI and agent model edits that target a file with syntax errors SHALL be refused with a message directing the user to fix the errors. A file SHALL be treated as having errors only when it is not valid SysML v2.

- Satisfied by: PlanCore, ModelEditHost

1.9.1 **MSY-09.1 EditBlocked** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditsBlockedOnSyntaxErrors::EditBlocked -->

WHEN a file has a syntax error and the user tries to add an element to it from a diagram THEN the operation is refused with a message linking to the error location, and no text is changed

1.9.2 **MSY-09.2 ValidFileWithUndisplayedConstructs** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditsBlockedOnSyntaxErrors::ValidFileWithUndisplayedConstructs -->

WHEN a valid file contains state machines and calculations and the user adds a part to it from a diagram THEN the edit is applied

1.10 **MSY-10 RenameRefactoring** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::RenameRefactoring -->

Renaming an element through the GUI SHALL update its declaration, all textual references to it resolvable within the workspace, and all diagram file references.

- Satisfied by: RenameMove, DiagramSync

1.10.1 **MSY-10.1 RenameDefinition** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::RenameRefactoring::RenameDefinition -->

WHEN the user renames `part def Engine` to `Motor` via the diagram THEN `part engine : Engine;` elsewhere becomes `part engine : Motor;`, and diagrams referencing `Engine` are updated

1.11 **MSY-11 EditorsAndTextStayInSync** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditorsAndTextStayInSync -->

The graphical editors and the SysML text SHALL always describe the same model. Every model-changing edit from a graphical editor, the tree, or an agent SHALL be written to the `.sysml` text and saved to disk immediately, so that no view shows a model element that is absent from the saved text or omits one that is present. Diagram layout and style SHALL NOT be saved by a model edit.

- Satisfied by: ModelEditHost, ModelService

1.11.1 **MSY-11.1 DiagramEditIsOnDiskAtOnce** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditorsAndTextStayInSync::DiagramEditIsOnDiskAtOnce -->

WHEN the user adds a part from the palette THEN the `.sysml` file on disk contains the new part without the user saving, and the `.sysmld` file on disk lists the new node

1.11.2 **MSY-11.2 PendingLayoutIsNotSavedByAModelEdit** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditorsAndTextStayInSync::PendingLayoutIsNotSavedByAModelEdit -->

WHEN the user moves a node, does not save the diagram, and then adds a part from the palette THEN the `.sysmld` file on disk lists the new node but still has the moved node's previous position, and the diagram is still marked as having unsaved changes

1.11.3 **MSY-11.3 UndoInTheTextEditor** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditorsAndTextStayInSync::UndoInTheTextEditor -->

WHEN the user adds a part from a diagram and then undoes the change in the text editor THEN the node disappears from the diagram and no unresolved placeholder is left for it

1.11.4 **MSY-11.4 ClosingWithoutSaving** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditorsAndTextStayInSync::ClosingWithoutSaving -->

WHEN the user edits the model from a diagram and closes VS Code without saving anything THEN on reopening, the text and the diagram both show the edited element, and unsaved layout changes are gone

1.12 **MSY-12 ReferencesInGeneratedText** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::ReferencesInGeneratedText -->

When an edit refers to another element, such as a type or a connection end, the generated text SHALL resolve to that element. The short name SHALL be used when the element is already visible from the edited location; otherwise an import of the element SHALL be added to the enclosing package and the short name used. If that import would make another name in scope ambiguous, the fully qualified name SHALL be written instead and no import added.

- Satisfied by: PlanCore

1.12.1 **MSY-12.1 AlreadyVisible** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::ReferencesInGeneratedText::AlreadyVisible -->

WHEN the user types `engine` as `Engine` and `Engine` is in the same package THEN the declaration becomes `part engine : Engine;` and no import is added

1.12.2 **MSY-12.2 ImportAdded** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::ReferencesInGeneratedText::ImportAdded -->

WHEN `Engine` is defined in package `Powertrain`, which the edited package does not import THEN `private import Powertrain::Engine;` is added to the edited package and the declaration becomes `part engine : Engine;`

1.12.3 **MSY-12.3 ImportWouldClash** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::ReferencesInGeneratedText::ImportWouldClash -->

WHEN the edited package already has a different element named `Engine` in scope THEN the declaration becomes `part engine : Powertrain::Engine;` and no import is added

1.13 **MSY-13 NamesAreQuotedWhenNeeded** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::NamesAreQuotedWhenNeeded -->

Names in generated text that are not valid basic names, including reserved words and names with spaces, SHALL be written as quoted names.

- Satisfied by: ElementModel, ModelReader

1.13.1 **MSY-13.1 NameNeedsQuoting** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::NamesAreQuotedWhenNeeded::NameNeedsQuoting -->

WHEN the user names a new part `fuel pump` THEN the declaration is `part 'fuel pump';`

1.14 **MSY-14 ScaleBudgets** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::ScaleBudgets -->

The editor SHALL stay usable on a generated model of about 10 MB and 150,000 elements, a diagram of 1,000 elements, and a workspace of 2,000 diagrams, with documented budgets checked by tests.

- Satisfied by: WorkspaceIndex, Renderer

1.14.1 **MSY-14.1 LargeModel** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::ScaleBudgets::LargeModel -->

WHEN the scale test parses and indexes the generated model THEN the times are within the documented budget

1.14.2 **MSY-14.2 ManyDiagrams** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::ScaleBudgets::ManyDiagrams -->

WHEN 2,000 diagram files are listed THEN listing completes without parsing each file

1.15 **MSY-15 EditsFlowThroughTheServer** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditsFlowThroughTheServer -->

A GUI edit SHALL be planned by the server as text edits, applied by the client as one undoable step and saved at once, after which tree and diagram refresh from the re-parsed text.

- Satisfied by: PlanService, EditRequests, ModelEditHost

1.15.1 **MSY-15.1 DiagramEdit** (requirement) <!-- qn: ReqModelSynchronization::ModelSynchronizationCapability::EditsFlowThroughTheServer::DiagramEdit -->

WHEN the user adds a part in a diagram THEN one text edit is applied, one undo reverts it and the tree shows the new part
