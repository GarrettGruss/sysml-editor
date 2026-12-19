# ModelEditing <!-- qn: SysMLEditorRequirements::ModelEditing -->

1 **EDIT modelEditingCapability** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability -->

Productivity editing operations on the model, such as redefining features and find and replace.

1.1 **EDIT-01 validRelationshipKindsOnly** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::validRelationshipKindsOnly -->

The edit layer SHALL return, for a source and target element, only the relationship kinds that are valid for the pair, and a reason for each refused kind. Invalid pairs SHALL be rejected with a message naming the kinds, the elements and the reason. The module SHALL NOT import `vscode`.

- Satisfied by: connectionEditor, relationshipCreator

1.1.1 **EDIT-01.1 twoElementsOfferValidKinds** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::validRelationshipKindsOnly::twoElementsOfferValidKinds -->

WHEN a requirement and a part are the selected pair THEN satisfy is offered, and kinds that need other element types are not

1.1.2 **EDIT-01.2 invalidPair** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::validRelationshipKindsOnly::invalidPair -->

WHEN a relationship is requested for an invalid source and target THEN it is refused with a message and the text is unchanged

1.2 **EDIT-02 relationshipIsSavedAtOnceAndUndoable** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::relationshipIsSavedAtOnceAndUndoable -->

Creating a relationship SHALL write it to the SysML text, save the file at once, and be undone as one step that restores the text. Diagram layout SHALL stay in memory until the diagram is saved.

- Satisfied by: connectionEditor, editApplier

1.2.1 **EDIT-02.1 createAndUndo** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::relationshipIsSavedAtOnceAndUndoable::createAndUndo -->

WHEN a relationship is created and then undone THEN the text equals its state before the creation

1.3 **EDIT-03 redefineAnInheritedFeature** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::redefineAnInheritedFeature -->

For a usage and a feature it inherits, the planner SHALL insert a redefinition (`:>>`) into the usage's body and SHALL NOT modify the inherited feature or its file. The result SHALL parse and the redefinition SHALL resolve to the inherited feature. The edit is saved at once.

- Satisfied by: refactorEditor

1.3.1 **EDIT-03.1 redefineMass** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::redefineAnInheritedFeature::redefineMass -->

WHEN usage `v : Vehicle` inherits `attribute mass` and the user redefines it THEN `v` gains `attribute :>> mass;`, the text of `Vehicle` is unchanged, and the file parses

1.3.2 **EDIT-03.2 definition** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::redefineAnInheritedFeature::definition -->

WHEN the owner is a definition rather than a usage THEN no redefine action is offered

1.3.3 **EDIT-03.3 featureThatCannotBeRedefined** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::redefineAnInheritedFeature::featureThatCannotBeRedefined -->

WHEN the feature is already redefined, is a library member or cannot be redefined THEN no redefine action is offered and a direct request is refused with a reason

1.4 **EDIT-04 findAndReplaceWithPreview** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::findAndReplaceWithPreview -->

Find and replace over names and documentation SHALL first list every planned edit. Name replacement SHALL reuse the rename planner and update references. Documentation replacement SHALL edit only documentation text. All edits SHALL be applied as one edit, saved at once and undone in one step. A replace that would create a name clash SHALL be refused.

- Satisfied by: findReplaceEngine, modelInteraction

1.4.1 **EDIT-04.1 previewListsEdits** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::findAndReplaceWithPreview::previewListsEdits -->

WHEN the user searches `Engine` and replaces it with `Motor` THEN every matching name and reference is listed before anything is changed

1.4.2 **EDIT-04.2 defaultScopeIsNames** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::findAndReplaceWithPreview::defaultScopeIsNames -->

WHEN no scope is given THEN only names and their references are replaced and documentation is unchanged

1.4.3 **EDIT-04.3 documentationOnly** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::findAndReplaceWithPreview::documentationOnly -->

WHEN the user opts in to the documentation scope THEN names, keywords and comment delimiters are unchanged

1.4.4 **EDIT-04.4 undoAsOneStep** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::findAndReplaceWithPreview::undoAsOneStep -->

WHEN a replace changed several files and is undone once THEN all files return to their earlier text

1.4.5 **EDIT-04.5 nameClash** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::findAndReplaceWithPreview::nameClash -->

WHEN a replacement would give two siblings the same name THEN the replace is refused, nothing is changed, and the clashes are listed

1.5 **EDIT-05 duplicateAnElement** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::duplicateAnElement -->

The editor SHALL duplicate an element into a chosen owner with a unique name, copying owned members and keeping its own outgoing references (type, redefinitions, targets) but not connections to outside elements, and SHALL refuse a duplicate that breaks a rule. Duplicating SHALL NOT copy connections to elements outside the copy.

- Satisfied by: memberEditor, modelInteraction

1.5.1 **EDIT-05.1 nameClash** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::duplicateAnElement::nameClash -->

WHEN duplicating into an owner where the copy name exists THEN a unique name is chosen

1.5.2 **EDIT-05.2 referencesKept** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::duplicateAnElement::referencesKept -->

WHEN a part typed `Engine` is duplicated THEN the copy is typed `Engine` and a connection to an outside element is not copied

1.5.3 **EDIT-05.3 forbiddenOwner** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::duplicateAnElement::forbiddenOwner -->

WHEN the chosen owner cannot hold the element THEN the duplicate is refused and nothing changes

1.6 **EDIT-06 labelShorthand** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::labelShorthand -->

A label SHALL accept shorthand for name, short name, type, multiplicity, subsetting and redefinition, and report the invalid part without applying anything.

- Satisfied by: propertyEditor

1.6.1 **EDIT-06.1 validShorthand** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::labelShorthand::validShorthand -->

WHEN the user enters `mass :> m : Real [0..*]` THEN subsetting, type and multiplicity are written at once

1.7 **EDIT-07 visibilityAndModelBrowser** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::visibilityAndModelBrowser -->

Properties SHALL edit visibility as public, private or protected, and a model browser SHALL pick referenced elements.

- Satisfied by: propertyEditor, modelService, modelInteraction

1.7.1 **EDIT-07.1 setPrivate** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::visibilityAndModelBrowser::setPrivate -->

WHEN the user sets visibility to private THEN the `private` keyword is written at once

1.8 **EDIT-08 nestedRedefinition** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::nestedRedefinition -->

Redefinition SHALL accept a nested path such as `engine.power` from a usage or diagram node, without changing the definition.

- Satisfied by: refactorEditor

1.8.1 **EDIT-08.1 nestedPath** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::nestedRedefinition::nestedPath -->

WHEN the user redefines `engine.power` in a usage THEN `:>> engine.power` is inserted in the usage only

1.9 **EDIT-09 editExpressions** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::editExpressions -->

The editor SHALL create and edit expressions, apply them with Ctrl+Enter or Update, and refuse invalid text with a message.

- Satisfied by: propertyEditor, modelInteraction

1.9.1 **EDIT-09.1 invalidExpression** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::editExpressions::invalidExpression -->

WHEN the text does not parse THEN it is reported and not saved

1.10 **EDIT-10 exportAPackage** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::exportAPackage -->

The editor SHALL move or copy a package to its own file with references valid, and create a file from a template.

- Satisfied by: packageExporter, modelInteraction, newEntryFlow

1.10.1 **EDIT-10.1 export** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::exportAPackage::export -->

WHEN a package is exported to a new file THEN references to it still resolve

1.11 **EDIT-11 variabilityAndRequirementParts** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::variabilityAndRequirementParts -->

The editor SHALL create `variation` and `variant` members, `require constraint` and `assume constraint`, `stakeholder` and `frame concern` members, each saved at once.

- Satisfied by: variabilityEditor, requirementEditor

1.11.1 **EDIT-11.1 variantCase** (requirement) <!-- qn: SysMLEditorRequirements::ModelEditing::modelEditingCapability::variabilityAndRequirementParts::variantCase -->

WHEN the user adds a variant to a variation THEN a `variant` member is saved

Satisfaction: the components whose code implements each requirement (one comment per requirement names the code).

crates/sysml-core/src/edit/kinds.rs lists the valid relationship kinds with a reason per refused kind and connect.rs rejects invalid pairs; src/tree/create-relationship.ts serverKinds and chooseKind offer only the valid kinds

crates/sysml-core/src/edit/connect.rs plans the relationship text; src/model-service/vscode-host.ts and undo.ts save at once and undo as one step

crates/sysml-core/src/edit/redefine.rs inserts the redefinition into the usage body and leaves the inherited feature alone

crates/sysml-core/src/edit/find_replace.rs plans the preview and edits (name replacement reuses edit/rename.rs); src/model-service/commands.ts sysml.findReplace shows the preview

crates/sysml-core/src/edit/duplicate.rs copies owned members with unique names; src/model-service/commands.ts sysml.tree.duplicate asks for the owner

crates/sysml-core/src/edit/shorthand.rs parses name, short name, type, multiplicity, subsetting and redefinition shorthand and reports the invalid part

crates/sysml-core/src/edit/props.rs sets visibility; src/model-service/browser.ts browseModel is the model browser; src/model-service/properties.ts buildProperties offers it in the Properties view

crates/sysml-core/src/edit/redefine.rs resolves a nested path such as engine.power and writes the nested redefinition in the usage

crates/sysml-core/src/edit/expression.rs creates and edits expressions and refuses invalid text; src/model-service/commands.ts sysml.tree.editExpression applies them

crates/sysml-core/src/edit/export_package.rs moves or copies a package to its own file; src/model-service/commands.ts sysml.tree.exportPackage and newFromTemplate; src/tree/templates.ts creates a file from a template

crates/sysml-core/src/edit/variability.rs creates variation and variant members; edit/requirement_parts.rs creates require and assume constraints, stakeholders and frame concerns

