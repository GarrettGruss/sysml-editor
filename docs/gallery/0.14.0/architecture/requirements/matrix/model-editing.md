_Exported from package `ReqModelEditing` on 2026-12-23T21:37:16Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | MED | ModelEditingCapability | RustCore; ExtensionHost |  |  | no verification |
| 1.1 | MED-01 | ValidRelationshipKindsOnly | RelationEdits |  |  | no verification |
| 1.1.1 | MED-01.1 | TwoElementsOfferValidKinds | RelationEdits (via MED-01 ValidRelationshipKindsOnly) |  |  | no verification |
| 1.1.2 | MED-01.2 | InvalidPair | RelationEdits (via MED-01 ValidRelationshipKindsOnly) |  |  | no verification |
| 1.2 | MED-02 | RelationshipIsSavedAtOnceAndUndoable | RelationEdits; ModelEditHost |  |  | no verification |
| 1.2.1 | MED-02.1 | CreateAndUndo | RelationEdits (via MED-02 RelationshipIsSavedAtOnceAndUndoable); ModelEditHost (via MED-02 RelationshipIsSavedAtOnceAndUndoable) |  |  | no verification |
| 1.3 | MED-03 | RedefineAnInheritedFeature | RelationEdits |  |  | no verification |
| 1.3.1 | MED-03.1 | RedefineMass | RelationEdits (via MED-03 RedefineAnInheritedFeature) |  |  | no verification |
| 1.3.2 | MED-03.2 | Definition | RelationEdits (via MED-03 RedefineAnInheritedFeature) |  |  | no verification |
| 1.3.3 | MED-03.3 | FeatureThatCannotBeRedefined | RelationEdits (via MED-03 RedefineAnInheritedFeature) |  |  | no verification |
| 1.4 | MED-04 | FindAndReplaceWithPreview | RenameMove; ModelEditHost |  |  | no verification |
| 1.4.1 | MED-04.1 | PreviewListsEdits | RenameMove (via MED-04 FindAndReplaceWithPreview); ModelEditHost (via MED-04 FindAndReplaceWithPreview) |  |  | no verification |
| 1.4.2 | MED-04.2 | DefaultScopeIsNames | RenameMove (via MED-04 FindAndReplaceWithPreview); ModelEditHost (via MED-04 FindAndReplaceWithPreview) |  |  | no verification |
| 1.4.3 | MED-04.3 | DocumentationOnly | RenameMove (via MED-04 FindAndReplaceWithPreview); ModelEditHost (via MED-04 FindAndReplaceWithPreview) |  |  | no verification |
| 1.4.4 | MED-04.4 | UndoAsOneStep | RenameMove (via MED-04 FindAndReplaceWithPreview); ModelEditHost (via MED-04 FindAndReplaceWithPreview) |  |  | no verification |
| 1.4.5 | MED-04.5 | NameClash | RenameMove (via MED-04 FindAndReplaceWithPreview); ModelEditHost (via MED-04 FindAndReplaceWithPreview) |  |  | no verification |
| 1.5 | MED-05 | DuplicateAnElement | RenameMove; ModelService |  |  | no verification |
| 1.5.1 | MED-05.1 | NameClash | RenameMove (via MED-05 DuplicateAnElement); ModelService (via MED-05 DuplicateAnElement) |  |  | no verification |
| 1.5.2 | MED-05.2 | ReferencesKept | RenameMove (via MED-05 DuplicateAnElement); ModelService (via MED-05 DuplicateAnElement) |  |  | no verification |
| 1.5.3 | MED-05.3 | ForbiddenOwner | RenameMove (via MED-05 DuplicateAnElement); ModelService (via MED-05 DuplicateAnElement) |  |  | no verification |
| 1.6 | MED-06 | LabelShorthand | RelationEdits; SharedFormat |  |  | no verification |
| 1.6.1 | MED-06.1 | ValidShorthand | RelationEdits (via MED-06 LabelShorthand); SharedFormat (via MED-06 LabelShorthand) |  |  | no verification |
| 1.7 | MED-07 | VisibilityAndModelBrowser | PropertiesState; ModelService; PropertyEdits |  |  | no verification |
| 1.7.1 | MED-07.1 | SetPrivate | PropertiesState (via MED-07 VisibilityAndModelBrowser); ModelService (via MED-07 VisibilityAndModelBrowser); PropertyEdits (via MED-07 VisibilityAndModelBrowser) |  |  | no verification |
| 1.8 | MED-08 | NestedRedefinition | RelationEdits; ModelService |  |  | no verification |
| 1.8.1 | MED-08.1 | NestedPath | RelationEdits (via MED-08 NestedRedefinition); ModelService (via MED-08 NestedRedefinition) |  |  | no verification |
| 1.9 | MED-09 | EditExpressions | RelationEdits; SidebarViews |  |  | no verification |
| 1.9.1 | MED-09.1 | InvalidExpression | RelationEdits (via MED-09 EditExpressions); SidebarViews (via MED-09 EditExpressions) |  |  | no verification |
| 1.10 | MED-10 | ExportAPackage | RenameMove; TreeActions |  |  | no verification |
| 1.10.1 | MED-10.1 | Export | RenameMove (via MED-10 ExportAPackage); TreeActions (via MED-10 ExportAPackage) |  |  | no verification |
| 1.11 | MED-11 | VariabilityAndRequirementParts | BehaviourEdits; RequirementEdits |  |  | no verification |
| 1.11.1 | MED-11.1 | VariantItem | BehaviourEdits (via MED-11 VariabilityAndRequirementParts); RequirementEdits (via MED-11 VariabilityAndRequirementParts) |  |  | no verification |
