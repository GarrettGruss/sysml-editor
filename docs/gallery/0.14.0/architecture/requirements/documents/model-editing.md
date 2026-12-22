_Exported from package `ReqModelEditing` on 2026-12-22T23:40:52Z. A snapshot: regenerate it to refresh._

# ReqModelEditing <!-- qn: ReqModelEditing -->

1 **MED ModelEditingCapability** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability -->

Productivity editing operations on the model, such as redefining features and find and replace.

- Satisfied by: RustCore, ExtensionHost

1.1 **MED-01 ValidRelationshipKindsOnly** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::ValidRelationshipKindsOnly -->

The edit layer SHALL return, for a source and target element, only the relationship kinds that are valid for the pair, and a reason for each refused kind. Invalid pairs SHALL be rejected with a message naming the kinds, the elements and the reason. The module SHALL NOT import `vscode`.

- Satisfied by: RelationEdits

1.1.1 **MED-01.1 TwoElementsOfferValidKinds** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::ValidRelationshipKindsOnly::TwoElementsOfferValidKinds -->

WHEN a requirement and a part are the selected pair THEN satisfy is offered, and kinds that need other element types are not

1.1.2 **MED-01.2 InvalidPair** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::ValidRelationshipKindsOnly::InvalidPair -->

WHEN a relationship is requested for an invalid source and target THEN it is refused with a message and the text is unchanged

1.2 **MED-02 RelationshipIsSavedAtOnceAndUndoable** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::RelationshipIsSavedAtOnceAndUndoable -->

Creating a relationship SHALL write it to the SysML text, save the file at once, and be undone as one step that restores the text. Diagram layout SHALL stay in memory until the diagram is saved.

- Satisfied by: RelationEdits, ModelEditHost

1.2.1 **MED-02.1 CreateAndUndo** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::RelationshipIsSavedAtOnceAndUndoable::CreateAndUndo -->

WHEN a relationship is created and then undone THEN the text equals its state before the creation

1.3 **MED-03 RedefineAnInheritedFeature** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::RedefineAnInheritedFeature -->

For a usage and a feature it inherits, the planner SHALL insert a redefinition (`:>>`) into the usage's body and SHALL NOT modify the inherited feature or its file. The result SHALL parse and the redefinition SHALL resolve to the inherited feature. The edit is saved at once.

- Satisfied by: RelationEdits

1.3.1 **MED-03.1 RedefineMass** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::RedefineAnInheritedFeature::RedefineMass -->

WHEN usage `v : Vehicle` inherits `attribute mass` and the user redefines it THEN `v` gains `attribute :>> mass;`, the text of `Vehicle` is unchanged, and the file parses

1.3.2 **MED-03.2 Definition** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::RedefineAnInheritedFeature::Definition -->

WHEN the owner is a definition rather than a usage THEN no redefine action is offered

1.3.3 **MED-03.3 FeatureThatCannotBeRedefined** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::RedefineAnInheritedFeature::FeatureThatCannotBeRedefined -->

WHEN the feature is already redefined, is a library member or cannot be redefined THEN no redefine action is offered and a direct request is refused with a reason

1.4 **MED-04 FindAndReplaceWithPreview** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::FindAndReplaceWithPreview -->

Find and replace over names and documentation SHALL first list every planned edit. Name replacement SHALL reuse the rename planner and update references. Documentation replacement SHALL edit only documentation text. All edits SHALL be applied as one edit, saved at once and undone in one step. A replace that would create a name clash SHALL be refused.

- Satisfied by: RenameMove, ModelEditHost

1.4.1 **MED-04.1 PreviewListsEdits** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::FindAndReplaceWithPreview::PreviewListsEdits -->

WHEN the user searches `Engine` and replaces it with `Motor` THEN every matching name and reference is listed before anything is changed

1.4.2 **MED-04.2 DefaultScopeIsNames** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::FindAndReplaceWithPreview::DefaultScopeIsNames -->

WHEN no scope is given THEN only names and their references are replaced and documentation is unchanged

1.4.3 **MED-04.3 DocumentationOnly** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::FindAndReplaceWithPreview::DocumentationOnly -->

WHEN the user opts in to the documentation scope THEN names, keywords and comment delimiters are unchanged

1.4.4 **MED-04.4 UndoAsOneStep** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::FindAndReplaceWithPreview::UndoAsOneStep -->

WHEN a replace changed several files and is undone once THEN all files return to their earlier text

1.4.5 **MED-04.5 NameClash** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::FindAndReplaceWithPreview::NameClash -->

WHEN a replacement would give two siblings the same name THEN the replace is refused, nothing is changed, and the clashes are listed

1.5 **MED-05 DuplicateAnElement** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::DuplicateAnElement -->

The editor SHALL duplicate an element into a chosen owner with a unique name, copying owned members and keeping its own outgoing references (type, redefinitions, targets) but not connections to outside elements, and SHALL refuse a duplicate that breaks a rule. Duplicating SHALL NOT copy connections to elements outside the copy.

- Satisfied by: RenameMove, ModelService

1.5.1 **MED-05.1 NameClash** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::DuplicateAnElement::NameClash -->

WHEN duplicating into an owner where the copy name exists THEN a unique name is chosen

1.5.2 **MED-05.2 ReferencesKept** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::DuplicateAnElement::ReferencesKept -->

WHEN a part typed `Engine` is duplicated THEN the copy is typed `Engine` and a connection to an outside element is not copied

1.5.3 **MED-05.3 ForbiddenOwner** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::DuplicateAnElement::ForbiddenOwner -->

WHEN the chosen owner cannot hold the element THEN the duplicate is refused and nothing changes

1.6 **MED-06 LabelShorthand** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::LabelShorthand -->

A label SHALL accept shorthand for name, short name, type, multiplicity, subsetting and redefinition, and report the invalid part without applying anything.

- Satisfied by: RelationEdits, SharedFormat

1.6.1 **MED-06.1 ValidShorthand** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::LabelShorthand::ValidShorthand -->

WHEN the user enters `mass :> m : Real [0..*]` THEN subsetting, type and multiplicity are written at once

1.7 **MED-07 VisibilityAndModelBrowser** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::VisibilityAndModelBrowser -->

Properties SHALL edit visibility as public, private or protected, and a model browser SHALL pick referenced elements.

- Satisfied by: PropertiesState, ModelService, PropertyEdits

1.7.1 **MED-07.1 SetPrivate** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::VisibilityAndModelBrowser::SetPrivate -->

WHEN the user sets visibility to private THEN the `private` keyword is written at once

1.8 **MED-08 NestedRedefinition** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::NestedRedefinition -->

Redefinition SHALL accept a nested path such as `engine.power` from a usage or diagram node, without changing the definition.

- Satisfied by: RelationEdits, ModelService

1.8.1 **MED-08.1 NestedPath** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::NestedRedefinition::NestedPath -->

WHEN the user redefines `engine.power` in a usage THEN `:>> engine.power` is inserted in the usage only

1.9 **MED-09 EditExpressions** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::EditExpressions -->

The editor SHALL create and edit expressions, apply them with Ctrl+Enter or Update, and refuse invalid text with a message.

- Satisfied by: RelationEdits, SidebarViews

1.9.1 **MED-09.1 InvalidExpression** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::EditExpressions::InvalidExpression -->

WHEN the text does not parse THEN it is reported and not saved

1.10 **MED-10 ExportAPackage** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::ExportAPackage -->

The editor SHALL move or copy a package to its own file with references valid, and create a file from a template.

- Satisfied by: RenameMove, TreeActions

1.10.1 **MED-10.1 Export** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::ExportAPackage::Export -->

WHEN a package is exported to a new file THEN references to it still resolve

1.11 **MED-11 VariabilityAndRequirementParts** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::VariabilityAndRequirementParts -->

The editor SHALL create `variation` and `variant` members, `require constraint` and `assume constraint`, `stakeholder` and `frame concern` members, each saved at once.

- Satisfied by: BehaviourEdits, RequirementEdits

1.11.1 **MED-11.1 VariantItem** (requirement) <!-- qn: ReqModelEditing::ModelEditingCapability::VariabilityAndRequirementParts::VariantItem -->

WHEN the user adds a variant to a variation THEN a `variant` member is saved
