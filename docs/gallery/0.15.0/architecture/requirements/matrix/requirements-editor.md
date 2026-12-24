_Exported from package `ReqRequirementsEditor` on 2026-12-24T15:31:49Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | RQE | RequirementsEditorCapability | ExtensionHost; RequirementsWebview; RustCore |  |  | no verification |
| 1.1 | RQE-01 | RequirementsEditorViews | RequirementsHost; RequirementsPage |  |  | no verification |
| 1.1.1 | RQE-01.1 | OpenForAPackage | RequirementsHost (via RQE-01 RequirementsEditorViews); RequirementsPage (via RQE-01 RequirementsEditorViews) |  |  | no verification |
| 1.2 | RQE-02 | EditRequirementProperties | RequirementsHost; RequirementsPage |  |  | no verification |
| 1.2.1 | RQE-02.1 | EditText | RequirementsHost (via RQE-02 EditRequirementProperties); RequirementsPage (via RQE-02 EditRequirementProperties) |  |  | no verification |
| 1.3 | RQE-03 | CreateAndDeleteRequirements | RequirementsHost; ModelService; PlanCore |  |  | no verification |
| 1.3.1 | RQE-03.1 | AddRequirement | RequirementsHost (via RQE-03 CreateAndDeleteRequirements); ModelService (via RQE-03 CreateAndDeleteRequirements); PlanCore (via RQE-03 CreateAndDeleteRequirements) |  |  | no verification |
| 1.4 | RQE-04 | SatisfyRelationships | RequirementsModel; RelationEdits |  |  | no verification |
| 1.4.1 | RQE-04.1 | AddSatisfy | RequirementsModel (via RQE-04 SatisfyRelationships); RelationEdits (via RQE-04 SatisfyRelationships) |  |  | no verification |
| 1.5 | RQE-05 | VerifyRelationships | RequirementEdits; RequirementsModel |  |  | no verification |
| 1.5.1 | RQE-05.1 | AddVerifyToAnExistingCase | RequirementEdits (via RQE-05 VerifyRelationships); RequirementsModel (via RQE-05 VerifyRelationships) |  |  | no verification |
| 1.5.2 | RQE-05.2 | NoVerificationCaseExists | RequirementEdits (via RQE-05 VerifyRelationships); RequirementsModel (via RQE-05 VerifyRelationships) |  |  | no verification |
| 1.6 | RQE-06 | DerivationRelationships | RequirementEdits; RequirementsModel |  |  | no verification |
| 1.6.1 | RQE-06.1 | AddDerivation | RequirementEdits (via RQE-06 DerivationRelationships); RequirementsModel (via RQE-06 DerivationRelationships) |  |  | no verification |
| 1.7 | RQE-07 | NavigationAndConsistency | RequirementsHost; ModelMirror |  |  | no verification |
| 1.7.1 | RQE-07.1 | ExternalEdit | RequirementsHost (via RQE-07 NavigationAndConsistency); ModelMirror (via RQE-07 NavigationAndConsistency) |  |  | no verification |
| 1.8 | RQE-08 | DocumentViewOfRequirements | RequirementsModel |  |  | no verification |
| 1.8.1 | RQE-08.1 | OpenDocumentView | RequirementsModel (via RQE-08 DocumentViewOfRequirements) |  |  | no verification |
| 1.9 | RQE-09 | DocumentSectionsAreSysMLPackages | RequirementsModel |  |  | no verification |
| 1.9.1 | RQE-09.1 | SectionContent | RequirementsModel (via RQE-09 DocumentSectionsAreSysMLPackages) |  |  | no verification |
| 1.10 | RQE-10 | DocumentMetadataAnnotations | RequirementsHost; RequirementsModel |  |  | no verification |
| 1.10.1 | RQE-10.1 | AnnotatedSourceRendersAsDocument | RequirementsHost (via RQE-10 DocumentMetadataAnnotations); RequirementsModel (via RQE-10 DocumentMetadataAnnotations) |  |  | no verification |
| 1.10.2 | RQE-10.2 | UnannotatedPackage | RequirementsHost (via RQE-10 DocumentMetadataAnnotations); RequirementsModel (via RQE-10 DocumentMetadataAnnotations) |  |  | no verification |
| 1.11 | RQE-11 | GeneratedNumberingAndTableOfContents | RequirementsModel; RequirementsPage |  |  | no verification |
| 1.11.1 | RQE-11.1 | ReorderRenumbers | RequirementsModel (via RQE-11 GeneratedNumberingAndTableOfContents); RequirementsPage (via RQE-11 GeneratedNumberingAndTableOfContents) |  |  | no verification |
| 1.12 | RQE-12 | DocumentEditsProduceValidSysMLV2 | RequirementsHost; RequirementEdits |  |  | no verification |
| 1.12.1 | RQE-12.1 | AddSection | RequirementsHost (via RQE-12 DocumentEditsProduceValidSysMLV2); RequirementEdits (via RQE-12 DocumentEditsProduceValidSysMLV2) |  |  | no verification |
| 1.12.2 | RQE-12.2 | HeadingWithSpaces | RequirementsHost (via RQE-12 DocumentEditsProduceValidSysMLV2); RequirementEdits (via RQE-12 DocumentEditsProduceValidSysMLV2) |  |  | no verification |
| 1.12.3 | RQE-12.3 | AddAppendix | RequirementsHost (via RQE-12 DocumentEditsProduceValidSysMLV2); RequirementEdits (via RQE-12 DocumentEditsProduceValidSysMLV2) |  |  | no verification |
| 1.13 | RQE-13 | CommentTerminatorInParagraphs | SharedFormat; PlanCore |  |  | no verification |
| 1.13.1 | RQE-13.1 | ParagraphWithCommentTerminator | SharedFormat (via RQE-13 CommentTerminatorInParagraphs); PlanCore (via RQE-13 CommentTerminatorInParagraphs) |  |  | no verification |
| 1.14 | RQE-14 | SectionReorderAndDelete | RequirementsHost; RenameMove |  |  | no verification |
| 1.14.1 | RQE-14.1 | MoveSection | RequirementsHost (via RQE-14 SectionReorderAndDelete); RenameMove (via RQE-14 SectionReorderAndDelete) |  |  | no verification |
| 1.14.2 | RQE-14.2 | DeleteSection | RequirementsHost (via RQE-14 SectionReorderAndDelete); RenameMove (via RQE-14 SectionReorderAndDelete) |  |  | no verification |
| 1.15 | RQE-15 | ProseFormatting | RequirementsPage |  |  | no verification |
| 1.15.1 | RQE-15.1 | ListInParagraph | RequirementsPage (via RQE-15 ProseFormatting) |  |  | no verification |
| 1.16 | RQE-16 | DocumentLayoutDefault | RequirementsPage; RequirementsHost |  |  | no verification |
| 1.16.1 | RQE-16.1 | OpenAPlainPackage | RequirementsPage (via RQE-16 DocumentLayoutDefault); RequirementsHost (via RQE-16 DocumentLayoutDefault) |  |  | no verification |
| 1.16.2 | RQE-16.2 | EditInPlace | RequirementsPage (via RQE-16 DocumentLayoutDefault); RequirementsHost (via RQE-16 DocumentLayoutDefault) |  |  | no verification |
| 1.17 | RQE-17 | InlineAdd | RequirementsPage; RequirementsHost |  |  | no verification |
| 1.17.1 | RQE-17.1 | AddAtTheEnd | RequirementsPage (via RQE-17 InlineAdd); RequirementsHost (via RQE-17 InlineAdd) |  |  | no verification |
| 1.18 | RQE-18 | RequirementHierarchy | RequirementsModel; RequirementsPage |  |  | no verification |
| 1.18.1 | RQE-18.1 | NestedNumbering | RequirementsModel (via RQE-18 RequirementHierarchy); RequirementsPage (via RQE-18 RequirementHierarchy) |  |  | no verification |
| 1.19 | RQE-19 | RightClickPaletteWithGhost | RequirementsPage |  |  | no verification |
| 1.19.1 | RQE-19.1 | PackageInARequirement | RequirementsPage (via RQE-19 RightClickPaletteWithGhost) |  |  | no verification |
| 1.20 | RQE-20 | ConfirmAPlacedRequirement | RequirementsPage; RequirementsHost |  |  | no verification |
| 1.20.1 | RQE-20.1 | ChildRequirement | RequirementsPage (via RQE-20 ConfirmAPlacedRequirement); RequirementsHost (via RQE-20 ConfirmAPlacedRequirement) |  |  | no verification |
| 1.20.2 | RQE-20.2 | Escape | RequirementsPage (via RQE-20 ConfirmAPlacedRequirement); RequirementsHost (via RQE-20 ConfirmAPlacedRequirement) |  |  | no verification |
| 1.21 | RQE-21 | ReorderAndNestByDragging | RequirementsPage; RenameMove |  |  | no verification |
| 1.21.1 | RQE-21.1 | Reorder | RequirementsPage (via RQE-21 ReorderAndNestByDragging); RenameMove (via RQE-21 ReorderAndNestByDragging) |  |  | no verification |
| 1.21.2 | RQE-21.2 | RefusedMove | RequirementsPage (via RQE-21 ReorderAndNestByDragging); RenameMove (via RQE-21 ReorderAndNestByDragging) |  |  | no verification |
| 1.22 | RQE-22 | VerificationMatrix | RequirementsModel; MatrixTables |  |  | no verification |
| 1.22.1 | RQE-22.1 | Rows | RequirementsModel (via RQE-22 VerificationMatrix); MatrixTables (via RQE-22 VerificationMatrix) |  |  | no verification |
| 1.23 | RQE-23 | MatrixCells | RequirementsModel; MatrixTables |  |  | no verification |
| 1.23.1 | RQE-23.1 | MethodFromMetadata | RequirementsModel (via RQE-23 MatrixCells); MatrixTables (via RQE-23 MatrixCells) |  |  | no verification |
| 1.23.2 | RQE-23.2 | AddSatisfyFromARow | RequirementsModel (via RQE-23 MatrixCells); MatrixTables (via RQE-23 MatrixCells) |  |  | no verification |
| 1.24 | RQE-24 | MatrixStatusAndCoverage | RequirementsModel; MatrixTables; RequirementsTools |  |  | no verification |
| 1.24.1 | RQE-24.1 | InheritedSatisfy | RequirementsModel (via RQE-24 MatrixStatusAndCoverage); MatrixTables (via RQE-24 MatrixStatusAndCoverage); RequirementsTools (via RQE-24 MatrixStatusAndCoverage) |  |  | no verification |
| 1.24.2 | RQE-24.6 | VerificationOfTheDefinition | RequirementsModel (via RQE-24 MatrixStatusAndCoverage); MatrixTables (via RQE-24 MatrixStatusAndCoverage); RequirementsTools (via RQE-24 MatrixStatusAndCoverage) |  |  | no verification |
| 1.24.3 | RQE-24.2 | FilterGaps | RequirementsModel (via RQE-24 MatrixStatusAndCoverage); MatrixTables (via RQE-24 MatrixStatusAndCoverage); RequirementsTools (via RQE-24 MatrixStatusAndCoverage) |  |  | no verification |
| 1.24.4 | RQE-24.3 | CaseWithoutAMethod | RequirementsModel (via RQE-24 MatrixStatusAndCoverage); MatrixTables (via RQE-24 MatrixStatusAndCoverage); RequirementsTools (via RQE-24 MatrixStatusAndCoverage) |  |  | no verification |
| 1.24.5 | RQE-24.4 | OpenRequirement | RequirementsModel (via RQE-24 MatrixStatusAndCoverage); MatrixTables (via RQE-24 MatrixStatusAndCoverage); RequirementsTools (via RQE-24 MatrixStatusAndCoverage) |  |  | no verification |
| 1.24.6 | RQE-24.5 | OneScenarioWithoutAMethod | RequirementsModel (via RQE-24 MatrixStatusAndCoverage); MatrixTables (via RQE-24 MatrixStatusAndCoverage); RequirementsTools (via RQE-24 MatrixStatusAndCoverage) |  |  | no verification |
| 1.25 | RQE-25 | MatrixExport | RequirementsHost; RequirementsModel |  |  | no verification |
| 1.25.1 | RQE-25.1 | ExportCSV | RequirementsHost (via RQE-25 MatrixExport); RequirementsModel (via RQE-25 MatrixExport) |  |  | no verification |
| 1.26 | RQE-26 | TraceLine | RequirementsModel; RequirementsPage |  |  | no verification |
| 1.26.1 | RQE-26.1 | ReadTheTraceLine | RequirementsModel (via RQE-26 TraceLine); RequirementsPage (via RQE-26 TraceLine) |  |  | no verification |
| 1.27 | RQE-27 | RequirementConstraintsStakeholdersAndConcerns | RequirementEdits; RequirementsPage |  |  | no verification |
| 1.27.1 | RQE-27.1 | AddStakeholder | RequirementEdits (via RQE-27 RequirementConstraintsStakeholdersAndConcerns); RequirementsPage (via RQE-27 RequirementConstraintsStakeholdersAndConcerns) |  |  | no verification |
| 1.27.2 | RQE-27.2 | InvalidReference | RequirementEdits (via RQE-27 RequirementConstraintsStakeholdersAndConcerns); RequirementsPage (via RQE-27 RequirementConstraintsStakeholdersAndConcerns) |  |  | no verification |
| 1.28 | RQE-28 | MatrixRowActions | MatrixTables; RequirementsPage |  |  | no verification |
| 1.28.1 | RQE-28.1 | RemoveFromTable | MatrixTables (via RQE-28 MatrixRowActions); RequirementsPage (via RQE-28 MatrixRowActions) |  |  | no verification |
| 1.29 | RQE-29 | ConfigurationsTable | MatrixTables; RequirementsModel; RequirementsHost; BehaviourEdits |  |  | no verification |
| 1.29.1 | RQE-29.1 | RowsPerPath | MatrixTables (via RQE-29 ConfigurationsTable); RequirementsModel (via RQE-29 ConfigurationsTable); RequirementsHost (via RQE-29 ConfigurationsTable); BehaviourEdits (via RQE-29 ConfigurationsTable) |  |  | no verification |
| 1.30 | RQE-30 | RequirementActionPalette | RequirementsPage; RequirementsHost |  |  | no verification |
| 1.30.1 | RQE-30.1 | AddAChildFromThePalette | RequirementsPage (via RQE-30 RequirementActionPalette); RequirementsHost (via RQE-30 RequirementActionPalette) |  |  | no verification |
| 1.30.2 | RQE-30.2 | AddAnAttribute | RequirementsPage (via RQE-30 RequirementActionPalette); RequirementsHost (via RQE-30 RequirementActionPalette) |  |  | no verification |
| 1.30.3 | RQE-30.3 | Keyboard | RequirementsPage (via RQE-30 RequirementActionPalette); RequirementsHost (via RQE-30 RequirementActionPalette) |  |  | no verification |
| 1.31 | RQE-31 | AddAndTraceMenusOfThePalette | RequirementsPage; RequirementEdits |  |  | no verification |
| 1.31.1 | RQE-31.1 | RemoveADerivation | RequirementsPage (via RQE-31 AddAndTraceMenusOfThePalette); RequirementEdits (via RQE-31 AddAndTraceMenusOfThePalette) |  |  | no verification |
| 1.32 | RQE-32 | HideAndShowChildren | RequirementsPage |  |  | no verification |
| 1.32.1 | RQE-32.1 | HideChildren | RequirementsPage (via RQE-32 HideAndShowChildren) |  |  | no verification |
| 1.33 | RQE-33 | TreeLinesAndSpacing | RequirementsPage |  |  | no verification |
| 1.33.1 | RQE-33.1 | NestedRequirements | RequirementsPage (via RQE-33 TreeLinesAndSpacing) |  |  | no verification |
| 1.34 | RQE-34 | StatusTintAndLegend | RequirementsPage; RequirementsModel |  |  | no verification |
| 1.34.1 | RQE-34.1 | NotSatisfied | RequirementsPage (via RQE-34 StatusTintAndLegend); RequirementsModel (via RQE-34 StatusTintAndLegend) |  |  | no verification |
| 1.34.2 | RQE-34.2 | Covered | RequirementsPage (via RQE-34 StatusTintAndLegend); RequirementsModel (via RQE-34 StatusTintAndLegend) |  |  | no verification |
| 1.35 | RQE-35 | ScenariosInTheDocument | RequirementsModel; RequirementsHost; RequirementsPage; RequirementsTools |  |  | no verification |
| 1.35.1 | RQE-35.1 | ReadAScenario | RequirementsModel (via RQE-35 ScenariosInTheDocument); RequirementsHost (via RQE-35 ScenariosInTheDocument); RequirementsPage (via RQE-35 ScenariosInTheDocument); RequirementsTools (via RQE-35 ScenariosInTheDocument) |  |  | no verification |
| 1.35.2 | RQE-35.2 | CaseInAnotherPackage | RequirementsModel (via RQE-35 ScenariosInTheDocument); RequirementsHost (via RQE-35 ScenariosInTheDocument); RequirementsPage (via RQE-35 ScenariosInTheDocument); RequirementsTools (via RQE-35 ScenariosInTheDocument) |  |  | no verification |
| 1.36 | RQE-36 | StatusAndReasonInTheDocument | RequirementsModel; RequirementsHost; RequirementsTools; RequirementsPage |  |  | no verification |
| 1.36.1 | RQE-36.1 | PlannedRequirement | RequirementsModel (via RQE-36 StatusAndReasonInTheDocument); RequirementsHost (via RQE-36 StatusAndReasonInTheDocument); RequirementsTools (via RQE-36 StatusAndReasonInTheDocument); RequirementsPage (via RQE-36 StatusAndReasonInTheDocument) |  |  | no verification |
| 1.36.2 | RQE-36.2 | ReasonOfADecision | RequirementsModel (via RQE-36 StatusAndReasonInTheDocument); RequirementsHost (via RQE-36 StatusAndReasonInTheDocument); RequirementsTools (via RQE-36 StatusAndReasonInTheDocument); RequirementsPage (via RQE-36 StatusAndReasonInTheDocument) |  |  | no verification |
