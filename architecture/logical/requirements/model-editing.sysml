package ReqModelEditing {
    private import Arch::*;
    requirement <'MED'> ModelEditingCapability {
        doc /* Productivity editing operations on the model, such as redefining features and find and replace. */
        @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'MED-01'> ValidRelationshipKindsOnly {
            doc /* The edit layer SHALL return, for a source and target element, only the relationship kinds that are valid for the pair, and a reason for each refused kind. Invalid pairs SHALL be rejected with a message naming the kinds, the elements and the reason. The module SHALL NOT import `vscode`. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Valid relationship kinds only"; }
            @Status { value = "implemented"; }
            requirement <'MED-01.1'> TwoElementsOfferValidKinds {
                doc /* WHEN a requirement and a part are the selected pair THEN satisfy is offered, and kinds that need other element types are not */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Valid relationship kinds only: Two elements offer valid kinds"; }
            }
            requirement <'MED-01.2'> InvalidPair {
                doc /* WHEN a relationship is requested for an invalid source and target THEN it is refused with a message and the text is unchanged */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Valid relationship kinds only: Invalid pair"; }
            }
        }
        requirement <'MED-02'> RelationshipIsSavedAtOnceAndUndoable {
            doc /* Creating a relationship SHALL write it to the SysML text, save the file at once, and be undone as one step that restores the text. Diagram layout SHALL stay in memory until the diagram is saved. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Relationship is saved at once and undoable"; }
            @Status { value = "implemented"; }
            requirement <'MED-02.1'> CreateAndUndo {
                doc /* WHEN a relationship is created and then undone THEN the text equals its state before the creation */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Relationship is saved at once and undoable: Create and undo"; }
            }
        }
        requirement <'MED-03'> RedefineAnInheritedFeature {
            doc /* For a usage and a feature it inherits, the planner SHALL insert a redefinition (`:>>`) into the usage's body and SHALL NOT modify the inherited feature or its file. The result SHALL parse and the redefinition SHALL resolve to the inherited feature. The edit is saved at once. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Redefine an inherited feature"; }
            @Status { value = "implemented"; }
            requirement <'MED-03.1'> RedefineMass {
                doc /* WHEN usage `v : Vehicle` inherits `attribute mass` and the user redefines it THEN `v` gains `attribute :>> mass;`, the text of `Vehicle` is unchanged, and the file parses */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Redefine an inherited feature: Redefine mass"; }
            }
            requirement <'MED-03.2'> Definition {
                doc /* WHEN the owner is a definition rather than a usage THEN no redefine action is offered */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Redefine an inherited feature: Definition"; }
            }
            requirement <'MED-03.3'> FeatureThatCannotBeRedefined {
                doc /* WHEN the feature is already redefined, is a library member or cannot be redefined THEN no redefine action is offered and a direct request is refused with a reason */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Redefine an inherited feature: Feature that cannot be redefined"; }
            }
        }
        requirement <'MED-04'> FindAndReplaceWithPreview {
            doc /* Find and replace over names and documentation SHALL first list every planned edit. Name replacement SHALL reuse the rename planner and update references. Documentation replacement SHALL edit only documentation text. All edits SHALL be applied as one edit, saved at once and undone in one step. A replace that would create a name clash SHALL be refused. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Find and replace with preview"; }
            @Status { value = "implemented"; }
            requirement <'MED-04.1'> PreviewListsEdits {
                doc /* WHEN the user searches `Engine` and replaces it with `Motor` THEN every matching name and reference is listed before anything is changed */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Find and replace with preview: Preview lists edits"; }
            }
            requirement <'MED-04.2'> DefaultScopeIsNames {
                doc /* WHEN no scope is given THEN only names and their references are replaced and documentation is unchanged */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Find and replace with preview: Default scope is names"; }
            }
            requirement <'MED-04.3'> DocumentationOnly {
                doc /* WHEN the user opts in to the documentation scope THEN names, keywords and comment delimiters are unchanged */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Find and replace with preview: Documentation only"; }
            }
            requirement <'MED-04.4'> UndoAsOneStep {
                doc /* WHEN a replace changed several files and is undone once THEN all files return to their earlier text */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Find and replace with preview: Undo as one step"; }
            }
            requirement <'MED-04.5'> NameClash {
                doc /* WHEN a replacement would give two siblings the same name THEN the replace is refused, nothing is changed, and the clashes are listed */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Find and replace with preview: Name clash"; }
            }
        }
        requirement <'MED-05'> DuplicateAnElement {
            doc /* The editor SHALL duplicate an element into a chosen owner with a unique name, copying owned members and keeping its own outgoing references (type, redefinitions, targets) but not connections to outside elements, and SHALL refuse a duplicate that breaks a rule. Duplicating SHALL NOT copy connections to elements outside the copy. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Duplicate an element"; }
            @Status { value = "implemented"; }
            requirement <'MED-05.1'> NameClash {
                doc /* WHEN duplicating into an owner where the copy name exists THEN a unique name is chosen */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Duplicate an element: Name clash"; }
            }
            requirement <'MED-05.2'> ReferencesKept {
                doc /* WHEN a part typed `Engine` is duplicated THEN the copy is typed `Engine` and a connection to an outside element is not copied */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Duplicate an element: References kept"; }
            }
            requirement <'MED-05.3'> ForbiddenOwner {
                doc /* WHEN the chosen owner cannot hold the element THEN the duplicate is refused and nothing changes */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Duplicate an element: Forbidden owner"; }
            }
        }
        requirement <'MED-06'> LabelShorthand {
            doc /* A label SHALL accept shorthand for name, short name, type, multiplicity, subsetting and redefinition, and report the invalid part without applying anything. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Label shorthand"; }
            @Status { value = "implemented"; }
            requirement <'MED-06.1'> ValidShorthand {
                doc /* WHEN the user enters `mass :> m : Real [0..*]` THEN subsetting, type and multiplicity are written at once */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Label shorthand: Valid shorthand"; }
            }
        }
        requirement <'MED-07'> VisibilityAndModelBrowser {
            doc /* Properties SHALL edit visibility as public, private or protected, and a model browser SHALL pick referenced elements. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Visibility and model browser"; }
            @Status { value = "implemented"; }
            requirement <'MED-07.1'> SetPrivate {
                doc /* WHEN the user sets visibility to private THEN the `private` keyword is written at once */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Visibility and model browser: Set private"; }
            }
        }
        requirement <'MED-08'> NestedRedefinition {
            doc /* Redefinition SHALL accept a nested path such as `engine.power` from a usage or diagram node, without changing the definition. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Nested redefinition"; }
            @Status { value = "implemented"; }
            requirement <'MED-08.1'> NestedPath {
                doc /* WHEN the user redefines `engine.power` in a usage THEN `:>> engine.power` is inserted in the usage only */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Nested redefinition: Nested path"; }
            }
        }
        requirement <'MED-09'> EditExpressions {
            doc /* The editor SHALL create and edit expressions, apply them with Ctrl+Enter or Update, and refuse invalid text with a message. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Edit expressions"; }
            @Status { value = "implemented"; }
            requirement <'MED-09.1'> InvalidExpression {
                doc /* WHEN the text does not parse THEN it is reported and not saved */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Edit expressions: Invalid expression"; }
            }
        }
        requirement <'MED-10'> ExportAPackage {
            doc /* The editor SHALL move or copy a package to its own file with references valid, and create a file from a template. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Export a package"; }
            @Status { value = "implemented"; }
            requirement <'MED-10.1'> Export {
                doc /* WHEN a package is exported to a new file THEN references to it still resolve */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Export a package: Export"; }
            }
        }
        requirement <'MED-11'> VariabilityAndRequirementParts {
            doc /* The editor SHALL create `variation` and `variant` members, `require constraint` and `assume constraint`, `stakeholder` and `frame concern` members, each saved at once. */
            @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Variability and requirement parts"; }
            @Status { value = "implemented"; }
            requirement <'MED-11.1'> VariantItem {
                doc /* WHEN the user adds a variant to a variation THEN a `variant` member is saved */
                @SpecRef { spec = "openspec/specs/model-editing/spec.md"; title = "Variability and requirement parts: Variant"; }
            }
        }
    }
    satisfy ModelEditingCapability::ValidRelationshipKindsOnly by RustCoreEditStructure::RelationEdits;
    satisfy ModelEditingCapability::RelationshipIsSavedAtOnceAndUndoable by RustCoreEditStructure::RelationEdits;
    satisfy ModelEditingCapability::RelationshipIsSavedAtOnceAndUndoable by ExtensionHostStructure::ModelEditHost;
    satisfy ModelEditingCapability::RedefineAnInheritedFeature by RustCoreEditStructure::RelationEdits;
    satisfy ModelEditingCapability::FindAndReplaceWithPreview by RustCoreEditStructure::RenameMove;
    satisfy ModelEditingCapability::FindAndReplaceWithPreview by ExtensionHostStructure::ModelEditHost;
    satisfy ModelEditingCapability::DuplicateAnElement by RustCoreEditStructure::RenameMove;
    satisfy ModelEditingCapability::DuplicateAnElement by ExtensionHostStructure::ModelService;
    satisfy ModelEditingCapability::LabelShorthand by RustCoreEditStructure::RelationEdits;
    satisfy ModelEditingCapability::LabelShorthand by ExtensionHostStructure::SharedFormat;
    satisfy ModelEditingCapability::VisibilityAndModelBrowser by ExtensionHostStructure::PropertiesState;
    satisfy ModelEditingCapability::VisibilityAndModelBrowser by ExtensionHostStructure::ModelService;
    satisfy ModelEditingCapability::VisibilityAndModelBrowser by RustCoreEditStructure::PropertyEdits;
    satisfy ModelEditingCapability::NestedRedefinition by RustCoreEditStructure::RelationEdits;
    satisfy ModelEditingCapability::NestedRedefinition by ExtensionHostStructure::ModelService;
    satisfy ModelEditingCapability::EditExpressions by RustCoreEditStructure::RelationEdits;
    satisfy ModelEditingCapability::EditExpressions by ExtensionHostStructure::SidebarViews;
    satisfy ModelEditingCapability::ExportAPackage by RustCoreEditStructure::RenameMove;
    satisfy ModelEditingCapability::ExportAPackage by ExtensionHostStructure::TreeActions;
    satisfy ModelEditingCapability::VariabilityAndRequirementParts by RustCoreEditStructure::BehaviourEdits;
    satisfy ModelEditingCapability::VariabilityAndRequirementParts by RustCoreEditStructure::RequirementEdits;
    // derived from 11 of 11 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy ModelEditingCapability by RustCoreStructure::RustCore;
    // derived from 8 of 11 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy ModelEditingCapability by ExtensionHostStructure::ExtensionHost;
}
