# ModelSynchronization <!-- qn: SysMLEditorRequirements::ModelSynchronization -->

1 **SYNC modelSynchronizationCapability** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability -->

Parsing the workspace and keeping the model index and edits in sync with the SysML text.

1.1 **SYNC-01 sysMLTextIsTheSourceOfTruth** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::sysMLTextIsTheSourceOfTruth -->

All semantic model state SHALL be read from and written to `.sysml` textual files. GUI views (tree, diagrams, requirements editor) SHALL be projections of the parsed model plus diagram view state, and SHALL NOT keep a separate copy of semantic data that can diverge from the text.

- Satisfied by: workspaceIndex, planEngine

1.1.1 **SYNC-01.1 reloadConsistency** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::sysMLTextIsTheSourceOfTruth::reloadConsistency -->

WHEN VS Code is restarted THEN all views show exactly what the `.sysml` files declare, and nothing else

1.2 **SYNC-02 fullLanguageCoverage** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::fullLanguageCoverage -->

The extension SHALL parse the complete SysML v2 textual notation of the targeted release, including expressions and behavioral constructs it does not display. A file that is valid SysML v2 SHALL NOT be reported as having syntax errors. User-written KerML files are not loaded.

- Satisfied by: syntaxTreeParser, lexer

1.2.1 **SYNC-02.1 officialExamplesParse** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::fullLanguageCoverage::officialExamplesParse -->

WHEN the example, training, and validation models of the targeted SysML v2 release are loaded THEN they are loaded without syntax errors

1.2.2 **SYNC-02.2 constructsThatAreNotDisplayed** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::fullLanguageCoverage::constructsThatAreNotDisplayed -->

WHEN a file contains state machines, calculations, and constraint expressions alongside parts THEN the parts appear in the tree and the file is not marked as having errors

1.3 **SYNC-03 standardLibraryResolution** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::standardLibraryResolution -->

References to the SysML v2 standard library SHALL resolve, including library packages written in KerML. The library SHALL be read-only.

- Satisfied by: librarySnapshot, nameResolver, planEngine

1.3.1 **SYNC-03.1 kerMLDefinedType** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::standardLibraryResolution::kerMLDefinedType -->

WHEN a model declares `attribute name : ScalarValues::String;` THEN the type resolves to the library element and is shown as the attribute's type

1.4 **SYNC-04 textEditsPropagateToViews** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::textEditsPropagateToViews -->

Changes to `.sysml` documents (including unsaved editor buffers and external file changes) SHALL be re-parsed and propagated to every open view of the model within one second for files up to 5,000 lines.

- Satisfied by: incrementalEngine, lspRouter, serverModelClient

1.4.1 **SYNC-04.1 livePropertyChange** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::textEditsPropagateToViews::livePropertyChange -->

WHEN the user changes `part engine;` to `part engine : Engine;` in the text editor THEN the tree shows the new type on `engine` without the user saving

1.5 **SYNC-05 displayWithSyntaxErrors** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::displayWithSyntaxErrors -->

When a `.sysml` file has syntax errors, views SHALL show the last successfully parsed model for that file with an error indicator that links to the error location.

- Satisfied by: serverModelClient, treeModel, treeProvider

1.5.1 **SYNC-05.1 brokenFile** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::displayWithSyntaxErrors::brokenFile -->

WHEN the user types an incomplete declaration into a file that parsed a moment ago THEN the tree keeps showing that file's previous contents, marked with an error indicator

1.6 **SYNC-06 guiEditsProduceMinimalTextEdits** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::guiEditsProduceMinimalTextEdits -->

Every model-changing GUI operation (add, delete, rename, retype, connect, edit documentation, add relationship), whether started by a person or an agent, SHALL be applied as a VS Code workspace edit that changes only the text spans needed, preserving the formatting, comments, and ordering of unrelated text.

- Satisfied by: planEngine, editApplier

1.6.1 **SYNC-06.1 insertPreservesFormatting** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::guiEditsProduceMinimalTextEdits::insertPreservesFormatting -->

WHEN a part is added to a part def whose body contains comments and custom indentation THEN the new declaration is inserted with the body's indentation and all existing text is byte-identical outside the inserted span

1.6.2 **SYNC-06.2 deleteRemovesWholeDeclaration** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::guiEditsProduceMinimalTextEdits::deleteRemovesWholeDeclaration -->

WHEN an element with a body and preceding `doc` comment is deleted THEN its full declaration, body, and attached documentation are removed and no dangling syntax remains

1.7 **SYNC-07 generatedTextIsValidSysMLV2** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::generatedTextIsValidSysMLV2 -->

Text produced by GUI operations SHALL parse without errors under the SysML v2 textual grammar of the targeted release.

- Satisfied by: planEngine

1.7.1 **SYNC-07.1 roundTrip** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::generatedTextIsValidSysMLV2::roundTrip -->

WHEN an element is added via the diagram and the file is re-parsed THEN the parse produces no new errors and the new element appears at the expected qualified name

1.8 **SYNC-08 undoAndRedoAcrossViews** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::undoAndRedoAcrossViews -->

A GUI model edit SHALL be undoable as a single step, and undoing it SHALL restore both the `.sysml` text and the diagram view state it created (e.g. the placed node).

- Satisfied by: editApplier, modelService

1.8.1 **SYNC-08.1 undoAdd** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::undoAndRedoAcrossViews::undoAdd -->

WHEN the user adds a part from the palette and then invokes Undo THEN the declaration is removed from the text and the node is removed from the diagram

1.9 **SYNC-09 editsBlockedOnSyntaxErrors** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editsBlockedOnSyntaxErrors -->

GUI and agent model edits that target a file with syntax errors SHALL be refused with a message directing the user to fix the errors. A file SHALL be treated as having errors only when it is not valid SysML v2.

- Satisfied by: planEngine, editApplier

1.9.1 **SYNC-09.1 editBlocked** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editsBlockedOnSyntaxErrors::editBlocked -->

WHEN a file has a syntax error and the user tries to add an element to it from a diagram THEN the operation is refused with a message linking to the error location, and no text is changed

1.9.2 **SYNC-09.2 validFileWithUndisplayedConstructs** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editsBlockedOnSyntaxErrors::validFileWithUndisplayedConstructs -->

WHEN a valid file contains state machines and calculations and the user adds a part to it from a diagram THEN the edit is applied

1.10 **SYNC-10 renameRefactoring** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::renameRefactoring -->

Renaming an element through the GUI SHALL update its declaration, all textual references to it resolvable within the workspace, and all diagram file references.

- Satisfied by: refactorEditor, diagramSyncEditor

1.10.1 **SYNC-10.1 renameDefinition** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::renameRefactoring::renameDefinition -->

WHEN the user renames `part def Engine` to `Motor` via the diagram THEN `part engine : Engine;` elsewhere becomes `part engine : Motor;`, and diagrams referencing `Engine` are updated

1.11 **SYNC-11 editorsAndTextStayInSync** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editorsAndTextStayInSync -->

The graphical editors and the SysML text SHALL always describe the same model. Every model-changing edit from a graphical editor, the tree, or an agent SHALL be written to the `.sysml` text and saved to disk immediately, so that no view shows a model element that is absent from the saved text or omits one that is present. Diagram layout and style SHALL NOT be saved by a model edit.

- Satisfied by: planService, planEngine, editApplier

1.11.1 **SYNC-11.1 diagramEditIsOnDiskAtOnce** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editorsAndTextStayInSync::diagramEditIsOnDiskAtOnce -->

WHEN the user adds a part from the palette THEN the `.sysml` file on disk contains the new part without the user saving, and the `.sysmld` file on disk lists the new node

1.11.2 **SYNC-11.2 pendingLayoutIsNotSavedByAModel** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editorsAndTextStayInSync::pendingLayoutIsNotSavedByAModel -->

WHEN the user moves a node, does not save the diagram, and then adds a part from the palette THEN the `.sysmld` file on disk lists the new node but still has the moved node's previous position, and the diagram is still marked as having unsaved changes

1.11.3 **SYNC-11.3 undoInTheTextEditor** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editorsAndTextStayInSync::undoInTheTextEditor -->

WHEN the user adds a part from a diagram and then undoes the change in the text editor THEN the node disappears from the diagram and no unresolved placeholder is left for it

1.11.4 **SYNC-11.4 closingWithoutSaving** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editorsAndTextStayInSync::closingWithoutSaving -->

WHEN the user edits the model from a diagram and closes VS Code without saving anything THEN on reopening, the text and the diagram both show the edited element, and unsaved layout changes are gone

1.12 **SYNC-12 referencesInGeneratedText** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::referencesInGeneratedText -->

When an edit refers to another element, such as a type or a connection end, the generated text SHALL resolve to that element. The short name SHALL be used when the element is already visible from the edited location; otherwise an import of the element SHALL be added to the enclosing package and the short name used. If that import would make another name in scope ambiguous, the fully qualified name SHALL be written instead and no import added.

- Satisfied by: refactorEditor

1.12.1 **SYNC-12.1 alreadyVisible** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::referencesInGeneratedText::alreadyVisible -->

WHEN the user types `engine` as `Engine` and `Engine` is in the same package THEN the declaration becomes `part engine : Engine;` and no import is added

1.12.2 **SYNC-12.2 importAdded** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::referencesInGeneratedText::importAdded -->

WHEN `Engine` is defined in package `Powertrain`, which the edited package does not import THEN `private import Powertrain::Engine;` is added to the edited package and the declaration becomes `part engine : Engine;`

1.12.3 **SYNC-12.3 importWouldClash** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::referencesInGeneratedText::importWouldClash -->

WHEN the edited package already has a different element named `Engine` in scope THEN the declaration becomes `part engine : Powertrain::Engine;` and no import is added

1.13 **SYNC-13 namesAreQuotedWhenNeeded** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::namesAreQuotedWhenNeeded -->

Names in generated text that are not valid basic names, including reserved words and names with spaces, SHALL be written as quoted names.

- Satisfied by: elementGraph, refactorEditor

1.13.1 **SYNC-13.1 nameNeedsQuoting** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::namesAreQuotedWhenNeeded::nameNeedsQuoting -->

WHEN the user names a new part `fuel pump` THEN the declaration is `part 'fuel pump';`

1.14 **SYNC-14 scaleBudgets** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::scaleBudgets -->

The editor SHALL stay usable on a generated model of about 10 MB and 150,000 elements, a diagram of 1,000 elements, and a workspace of 2,000 diagrams, with documented budgets checked by tests.

- Satisfied by: incrementalEngine, workspaceIndex, diagramIndex

1.14.1 **SYNC-14.1 largeModel** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::scaleBudgets::largeModel -->

WHEN the scale test parses and indexes the generated model THEN the times are within the documented budget

1.14.2 **SYNC-14.2 manyDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::scaleBudgets::manyDiagrams -->

WHEN 2,000 diagram files are listed THEN listing completes without parsing each file

1.15 **SYNC-15 coreSelectionAndParity** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::coreSelectionAndParity -->

The `sysml.core` setting SHALL choose the `typescript`, `rust` or `compare` core, and in `compare` the extension SHALL use the TypeScript result and log every difference in diagnostics, tree, planned edits and tool output.

- Satisfied by: coreSelector, compareMode, nightlyCompare

1.15.1 **SYNC-15.1 compare** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::coreSelectionAndParity::compare -->

WHEN `sysml.core` is `compare` and the cores disagree on a diagnostic THEN the TypeScript result is shown and the difference is logged

1.15.2 **SYNC-15.2 rollback** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::coreSelectionAndParity::rollback -->

WHEN the user sets `sysml.core` to `typescript` after the default moved to `rust` THEN the extension uses the TypeScript core without reinstalling

1.16 **SYNC-16 editsFlowThroughTheServer** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editsFlowThroughTheServer -->

A GUI edit SHALL be planned by the server as text edits, applied by the client as one undoable step and saved at once, after which tree and diagram refresh from the re-parsed text.

- Satisfied by: planClient, planService, editApplier

1.16.1 **SYNC-16.1 diagramEdit** (requirement) <!-- qn: SysMLEditorRequirements::ModelSynchronization::modelSynchronizationCapability::editsFlowThroughTheServer::diagramEdit -->

WHEN the user adds a part in a diagram THEN one text edit is applied, one undo reverts it and the tree shows the new part

Satisfaction: the components whose code implements each requirement (one comment per requirement names the code).

crates/sysml-core/src/workspace.rs WorkspaceIndex builds the model only from the parsed files; crates/sysml-core/src/edit/mod.rs plans every change as text edits, so no view keeps a separate copy

crates/sysml-core/src/parser/grammar and cst.rs accept the full SysML v2 grammar (gate:parser:rust); lexer.rs tokenizes it

crates/sysml-core/src/snapshot.rs LibrarySnapshot holds the standard library; resolve.rs resolves references into it; edit/mod.rs refuses edits to library content

crates/sysml-core/src/engine.rs re-parses incrementally; crates/sysml-ls/src/lib.rs sends model/changed; src/client/server-index.ts applies it to every view

src/client/server-index.ts keeps the last good model of a file with syntax errors; src/tree/tree-model.ts isErrorNode and firstErrorPosition and tree-provider.ts buildItem show the error indicator and link

crates/sysml-core/src/edit/mod.rs and edit/text.rs splice only the needed spans; src/model-service/vscode-host.ts applies them as one workspace edit

crates/sysml-core/src/edit/mod.rs re-parses every changed document and refuses a plan that leaves more syntax errors than before

src/model-service/undo.ts makeRecord, planUndo and planRedo and vscode-host.ts undo the text and diagram edits as one step; src/model-service/diagram-changes.ts restores the view state

crates/sysml-core/src/edit/mod.rs refuses a plan on a file with syntax errors; src/model-service/vscode-host.ts showFailure shows the message

crates/sysml-core/src/edit/rename.rs and refs.rs rename the declaration and its references; edit/diagrams.rs updates the diagram file references

Cross-cutting rule carried by the edit path: crates/sysml-ls/src/plan.rs plans, crates/sysml-core/src/edit/mod.rs builds the text edits, src/model-service/vscode-host.ts applies and saves them at once

crates/sysml-core/src/edit/refs.rs writes a reference by short name or adds an import and checks it resolves to the same element

crates/sysml-core/src/model/names.rs quote_name quotes reserved words and names with spaces; edit/refs.rs uses it

crates/sysml-core/benches/pipeline.rs and tests/incremental.rs check the 150,000-element budget (engine.rs, workspace.rs); src/diagram/open-budget.test.ts and src/diagram/diagram-index.ts cover the 1,000-element diagram and 2,000 diagrams. Main implementers only; diagramCustomEditor not linked: its code holds no scale budget, diagram-index.ts is the implementer

src/client/core-setting.ts parseCore and serverCandidates; src/client/compare.ts and compare-runner.ts log the differences; .github/workflows/nightly-compare.yml runs the comparison nightly (all removed by #514 in v0.13.0)

src/client/plan-requests.ts ServerPlanner asks the server; crates/sysml-ls/src/plan.rs computes the plan; src/model-service/vscode-host.ts applies it as one undoable step and saves

