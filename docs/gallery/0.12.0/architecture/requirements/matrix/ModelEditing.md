| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | EDIT | modelEditingCapability | connectionEditor (via children); relationshipCreator (via children); editApplier (via children); refactorEditor (via children); findReplaceEngine (via children); modelInteraction (via children); memberEditor (via children); propertyEditor (via children); modelService (via children); packageExporter (via children); newEntryFlow (via children); variabilityEditor (via children); requirementEditor (via children) [11 of 11 child requirements] |  |  | no verification |  |
| 1.1 | EDIT-01 | validRelationshipKindsOnly | connectionEditor; relationshipCreator |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | EDIT-01.1 | twoElementsOfferValidKinds | connectionEditor (via EDIT-01 validRelationshipKindsOnly); relationshipCreator (via EDIT-01 validRelationshipKindsOnly) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | EDIT-01.2 | invalidPair | connectionEditor (via EDIT-01 validRelationshipKindsOnly); relationshipCreator (via EDIT-01 validRelationshipKindsOnly) |  |  | no verification | SpecStatus::implemented |
| 1.2 | EDIT-02 | relationshipIsSavedAtOnceAndUndoable | connectionEditor; editApplier |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | EDIT-02.1 | createAndUndo | connectionEditor (via EDIT-02 relationshipIsSavedAtOnceAndUndoable); editApplier (via EDIT-02 relationshipIsSavedAtOnceAndUndoable) |  |  | no verification | SpecStatus::implemented |
| 1.3 | EDIT-03 | redefineAnInheritedFeature | refactorEditor |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | EDIT-03.1 | redefineMass | refactorEditor (via EDIT-03 redefineAnInheritedFeature) |  |  | no verification | SpecStatus::implemented |
| 1.3.2 | EDIT-03.2 | definition | refactorEditor (via EDIT-03 redefineAnInheritedFeature) |  |  | no verification | SpecStatus::implemented |
| 1.3.3 | EDIT-03.3 | featureThatCannotBeRedefined | refactorEditor (via EDIT-03 redefineAnInheritedFeature) |  |  | no verification | SpecStatus::implemented |
| 1.4 | EDIT-04 | findAndReplaceWithPreview | findReplaceEngine; modelInteraction |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | EDIT-04.1 | previewListsEdits | findReplaceEngine (via EDIT-04 findAndReplaceWithPreview); modelInteraction (via EDIT-04 findAndReplaceWithPreview) |  |  | no verification | SpecStatus::implemented |
| 1.4.2 | EDIT-04.2 | defaultScopeIsNames | findReplaceEngine (via EDIT-04 findAndReplaceWithPreview); modelInteraction (via EDIT-04 findAndReplaceWithPreview) |  |  | no verification | SpecStatus::implemented |
| 1.4.3 | EDIT-04.3 | documentationOnly | findReplaceEngine (via EDIT-04 findAndReplaceWithPreview); modelInteraction (via EDIT-04 findAndReplaceWithPreview) |  |  | no verification | SpecStatus::implemented |
| 1.4.4 | EDIT-04.4 | undoAsOneStep | findReplaceEngine (via EDIT-04 findAndReplaceWithPreview); modelInteraction (via EDIT-04 findAndReplaceWithPreview) |  |  | no verification | SpecStatus::implemented |
| 1.4.5 | EDIT-04.5 | nameClash | findReplaceEngine (via EDIT-04 findAndReplaceWithPreview); modelInteraction (via EDIT-04 findAndReplaceWithPreview) |  |  | no verification | SpecStatus::implemented |
| 1.5 | EDIT-05 | duplicateAnElement | memberEditor; modelInteraction |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | EDIT-05.1 | nameClash | memberEditor (via EDIT-05 duplicateAnElement); modelInteraction (via EDIT-05 duplicateAnElement) |  |  | no verification | SpecStatus::implemented |
| 1.5.2 | EDIT-05.2 | referencesKept | memberEditor (via EDIT-05 duplicateAnElement); modelInteraction (via EDIT-05 duplicateAnElement) |  |  | no verification | SpecStatus::implemented |
| 1.5.3 | EDIT-05.3 | forbiddenOwner | memberEditor (via EDIT-05 duplicateAnElement); modelInteraction (via EDIT-05 duplicateAnElement) |  |  | no verification | SpecStatus::implemented |
| 1.6 | EDIT-06 | labelShorthand | propertyEditor |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | EDIT-06.1 | validShorthand | propertyEditor (via EDIT-06 labelShorthand) |  |  | no verification | SpecStatus::implemented |
| 1.7 | EDIT-07 | visibilityAndModelBrowser | propertyEditor; modelService; modelInteraction |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | EDIT-07.1 | setPrivate | propertyEditor (via EDIT-07 visibilityAndModelBrowser); modelService (via EDIT-07 visibilityAndModelBrowser); modelInteraction (via EDIT-07 visibilityAndModelBrowser) |  |  | no verification | SpecStatus::implemented |
| 1.8 | EDIT-08 | nestedRedefinition | refactorEditor |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | EDIT-08.1 | nestedPath | refactorEditor (via EDIT-08 nestedRedefinition) |  |  | no verification | SpecStatus::implemented |
| 1.9 | EDIT-09 | editExpressions | propertyEditor; modelInteraction |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | EDIT-09.1 | invalidExpression | propertyEditor (via EDIT-09 editExpressions); modelInteraction (via EDIT-09 editExpressions) |  |  | no verification | SpecStatus::implemented |
| 1.10 | EDIT-10 | exportAPackage | packageExporter; modelInteraction; newEntryFlow |  |  | no verification | SpecStatus::implemented |
| 1.10.1 | EDIT-10.1 | export | packageExporter (via EDIT-10 exportAPackage); modelInteraction (via EDIT-10 exportAPackage); newEntryFlow (via EDIT-10 exportAPackage) |  |  | no verification | SpecStatus::implemented |
| 1.11 | EDIT-11 | variabilityAndRequirementParts | variabilityEditor; requirementEditor |  |  | no verification | SpecStatus::implemented |
| 1.11.1 | EDIT-11.1 | variantCase | variabilityEditor (via EDIT-11 variabilityAndRequirementParts); requirementEditor (via EDIT-11 variabilityAndRequirementParts) |  |  | no verification | SpecStatus::implemented |

