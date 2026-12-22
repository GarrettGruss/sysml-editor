# RequirementsEditor <!-- qn: SysMLEditorRequirements::RequirementsEditor -->

1 **REQ requirementsEditorCapability** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability -->

The requirements document and verification matrix editor.

1.1 **REQ-01 requirementsTable** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementsTable -->

The extension SHALL provide a requirements editor that lists requirement definitions and usages within a selected scope (package or file) as a table with columns for short name / id, name, documentation text, owner, and counts of satisfy and verify relationships.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView

1.1.1 **REQ-01.1 openTableForAPackage** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementsTable::openTableForAPackage -->

WHEN the user runs "Open Requirements Editor" on package `VehicleRequirements` THEN a table shows each requirement in that package and its nested packages

1.2 **REQ-02 editRequirementProperties** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::editRequirementProperties -->

The user SHALL be able to edit a requirement's id (short name), name, and documentation text in the requirements editor; each edit SHALL modify the corresponding SysML text.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView, propertyEditor

1.2.1 **REQ-02.1 editText** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::editRequirementProperties::editText -->

WHEN the user changes the text of requirement `<'R1'> massLimit` to "Vehicle mass shall not exceed 2000 kg" THEN the `doc /* ... */` comment of that requirement in the `.sysml` file contains the new text

1.3 **REQ-03 createAndDeleteRequirements** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::createAndDeleteRequirements -->

The user SHALL be able to add a new requirement (definition or usage) to the current scope and delete an existing one, with changes applied to the SysML text.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView, memberEditor

1.3.1 **REQ-03.1 addRequirement** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::createAndDeleteRequirements::addRequirement -->

WHEN the user clicks "Add Requirement" and enters id `R2` and name `rangeReq` THEN `requirement <'R2'> rangeReq;` is inserted into the scope package

1.4 **REQ-04 satisfyRelationships** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::satisfyRelationships -->

The user SHALL be able to view, add, and remove `satisfy` relationships between a requirement and model elements from the requirements editor.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView, connectionEditor, requirementEditor

1.4.1 **REQ-04.1 addSatisfy** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::satisfyRelationships::addSatisfy -->

WHEN the user adds a satisfy relationship from requirement `massLimit` to part `vehicle` THEN a `satisfy massLimit by vehicle;` declaration is added to the model and the satisfy count updates

1.5 **REQ-05 verifyRelationships** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::verifyRelationships -->

The user SHALL be able to view, add, and remove verification of a requirement. Because SysML v2 allows `verify` only inside a verification case, adding one SHALL require choosing an existing verification case or creating a new one, and SHALL place the `verify` statement in that case's objective.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView, requirementEditor

1.5.1 **REQ-05.1 addVerifyToAnExistingCase** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::verifyRelationships::addVerifyToAnExistingCase -->

WHEN the user adds verification of `massLimit` and picks verification case `weighVehicle` THEN `verify massLimit;` is added inside the objective of `weighVehicle`, and the verify count updates

1.5.2 **REQ-05.2 noVerificationCaseExists** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::verifyRelationships::noVerificationCaseExists -->

WHEN the user adds verification of `massLimit` and no verification case exists THEN the user is asked to name a new verification case, which is created containing the `verify` statement

1.6 **REQ-06 derivationRelationships** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::derivationRelationships -->

The user SHALL be able to view, add, and remove derivation between requirements. Derivation SHALL be written as a `#derivation connection` with `#original` and `#derive` ends, as defined by the standard `RequirementDerivation` library, and the import of that library SHALL be added if it is missing.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView, requirementEditor

1.6.1 **REQ-06.1 addDerivation** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::derivationRelationships::addDerivation -->

WHEN the user marks `chassisMass` as derived from `massLimit` THEN the model gains `#derivation connection { end #original ::> massLimit; end #derive ::> chassisMass; }` and an import of `RequirementDerivation` if absent, and the file parses without errors

1.7 **REQ-07 navigationAndConsistency** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::navigationAndConsistency -->

Selecting a requirement in the editor SHALL be able to reveal it in the tree, text, and diagrams; edits made elsewhere SHALL be reflected in the open requirements editor.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView

1.7.1 **REQ-07.1 externalEdit** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::navigationAndConsistency::externalEdit -->

WHEN a requirement name is changed in the text editor THEN the open requirements table shows the new name

1.8 **REQ-08 documentViewOfRequirements** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentViewOfRequirements -->

The requirements editor SHALL offer a document view, alongside the table view, that renders a package as a structured specification document: title block, generated table of contents, numbered sections and subsections, prose paragraphs, requirement items, and appendices. The document SHALL be a projection of SysML v2 text only; no separate document file SHALL be stored.

- Satisfied by: requirementsDocumentModel, requirementsDocumentView

1.8.1 **REQ-08.1 openDocumentView** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentViewOfRequirements::openDocumentView -->

WHEN the user switches the requirements editor for package `VehicleSpec` to Document view THEN the package renders as a document with a table of contents listing its nested packages as numbered sections

1.9 **REQ-09 documentSectionsAreSysMLPackages** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentSectionsAreSysMLPackages -->

In the document view, each nested package of the root package SHALL be a section whose heading is the package's name, with nesting depth setting the heading level. The `doc` and `comment` elements owned by a package SHALL be its prose paragraphs in source order, requirement definitions and usages SHALL be requirement items (short-name id, name, documentation text), and other owned elements SHALL appear as a compact model-elements listing.

- Satisfied by: requirementsDocumentModel, requirementsEditorPanel

1.9.1 **REQ-09.1 sectionContent** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentSectionsAreSysMLPackages::sectionContent -->

WHEN package `'Performance Requirements'` contains `doc /* Scope of performance. */`, `requirement <'R3'> accel;`, and `part def TestRig;` THEN its section shows the heading "Performance Requirements", the paragraph, the requirement item R3 accel, and TestRig in a model-elements listing

1.10 **REQ-10 documentMetadataAnnotations** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentMetadataAnnotations -->

Document-only information SHALL be expressed with SysML v2 metadata from a library package shipped with the extension: `DocumentRoot` (title, version) on the root package, and `Appendix` on packages that render as appendices after all sections. Without `DocumentRoot`, the title SHALL default to the package name.

- Satisfied by: requirementsCommandSet, requirementsDocumentModel, requirementEditor, librarySnapshot

1.10.1 **REQ-10.1 annotatedSourceRendersAsDocument** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentMetadataAnnotations::annotatedSourceRendersAsDocument -->

WHEN the source is `package VehicleSpec { @DocumentRoot { title = "Vehicle SRS"; } package 'Performance Requirements' { requirement <'R3'> accel; } package Glossary { @Appendix; } }` THEN the document title is "Vehicle SRS", section 1 is "Performance Requirements", and "Appendix A Glossary" follows the sections

1.10.2 **REQ-10.2 unannotatedPackage** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentMetadataAnnotations::unannotatedPackage -->

WHEN a package has no document metadata THEN it still renders as a document titled with the package name, with nested packages as sections and no appendices

1.11 **REQ-11 generatedNumberingAndTableOfContents** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::generatedNumberingAndTableOfContents -->

Section numbers (1, 1.1, …), appendix letters (A, B, …), and the table of contents SHALL be computed from package nesting and source order and SHALL NOT be written into the SysML text. Selecting a table of contents entry SHALL scroll to that section.

- Satisfied by: requirementsDocumentModel, requirementsDocumentView

1.11.1 **REQ-11.1 reorderRenumbers** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::generatedNumberingAndTableOfContents::reorderRenumbers -->

WHEN section 3 is moved before section 2 THEN both sections are renumbered and the table of contents updates, and no numbers appear in the `.sysml` text

1.12 **REQ-12 documentEditsProduceValidSysMLV2** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentEditsProduceValidSysMLV2 -->

Edits in the document view SHALL be applied as SysML text edits under the model-synchronization rules. Editing a heading SHALL rename the package (using a quoted name when needed), editing a paragraph SHALL edit the `doc` or `comment` body, and adding a section, appendix, paragraph, or requirement SHALL insert the corresponding SysML declaration. Adding document metadata SHALL also insert the library import if it is missing.

- Satisfied by: requirementsEditorPanel, requirementEditor, refactorEditor, propertyEditor

1.12.1 **REQ-12.1 addSection** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentEditsProduceValidSysMLV2::addSection -->

WHEN the user adds a section "Safety" after section 2 THEN `package Safety;` is inserted after the second section's package and the document shows it as section 3

1.12.2 **REQ-12.2 headingWithSpaces** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentEditsProduceValidSysMLV2::headingWithSpaces -->

WHEN the user renames the heading "Safety" to "Functional Safety" THEN the package declaration becomes `package 'Functional Safety'` and references and diagram files are updated

1.12.3 **REQ-12.3 addAppendix** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentEditsProduceValidSysMLV2::addAppendix -->

WHEN the user adds an appendix "Glossary" to a file that does not import the document metadata library THEN `package Glossary { @Appendix; }` and the library import are inserted, and the file parses without errors

1.13 **REQ-13 commentTerminatorInParagraphs** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::commentTerminatorInParagraphs -->

SysML v2 comments cannot contain `*/` and define no escape for it. Paragraph text containing `*/` SHALL be stored as `*/`, a convention of this extension, and SHALL be shown as `*/` in the document view. The stored text SHALL remain valid SysML v2.

- Satisfied by: propertyEditor, requirementsDocumentModel, requirementsToolHandlers

1.13.1 **REQ-13.1 paragraphWithCommentTerminator** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::commentTerminatorInParagraphs::paragraphWithCommentTerminator -->

WHEN the user types a paragraph containing `*/` THEN the resulting SysML text still parses, the `.sysml` file contains `*/` at that position, and the document view shows `*/`

1.14 **REQ-14 sectionReorderAndDelete** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::sectionReorderAndDelete -->

Reordering sections in the table of contents SHALL move the package declaration in the text, and deleting a section SHALL delete its package after confirmation.

- Satisfied by: requirementsEditorPanel, memberEditor

1.14.1 **REQ-14.1 moveSection** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::sectionReorderAndDelete::moveSection -->

WHEN the user drags section 3 above section 2 in the table of contents THEN the third section's package declaration now precedes the second's in the text

1.14.2 **REQ-14.2 deleteSection** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::sectionReorderAndDelete::deleteSection -->

WHEN the user deletes section "Safety" and confirms THEN its package and contents are removed from the text and the following sections are renumbered

1.15 **REQ-15 proseFormatting** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::proseFormatting -->

Paragraph bodies SHALL support a limited Markdown subset (emphasis, inline code, bulleted and numbered lists, links) for rendering in the document view, while being stored as plain SysML comment text.

- Satisfied by: requirementsDocumentModel, requirementsDocumentView

1.15.1 **REQ-15.1 listInParagraph** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::proseFormatting::listInParagraph -->

WHEN a `doc` body contains lines beginning with `- ` THEN the document view renders them as a bulleted list

1.16 **REQ-16 documentLayoutDefault** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentLayoutDefault -->

The requirements editor SHALL open a package or requirement definition as a document: the owner as a heading, each requirement as a sub-heading `<id> : <name>`, its text as a paragraph, and satisfy and verify status as inline badges. Every part SHALL be editable in place with the same model edits and conflict detection as before. A plain package with no annotations SHALL render this way.

- Satisfied by: requirementsEditorPanel, requirementsDocumentModel, requirementsDocumentView

1.16.1 **REQ-16.1 openAPlainPackage** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentLayoutDefault::openAPlainPackage -->

WHEN the user opens `MiningFrigateRequirementsDef` with no `DocumentAnnotations` THEN it shows as a heading with `MFRQ01 : OreExtractionEfficiencyRequirement` and its text below

1.16.2 **REQ-16.2 editInPlace** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::documentLayoutDefault::editInPlace -->

WHEN the user edits the paragraph of a requirement THEN the `doc` of that requirement is rewritten at once

1.17 **REQ-17 inlineAdd** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::inlineAdd -->

Each section SHALL end with an inline "+ requirement" control. The Add Requirement bar SHALL be removed. Requirements SHALL have no inline add handles; adding to a requirement uses its action palette.

- Satisfied by: requirementsDocumentView

1.17.1 **REQ-17.1 addAtTheEnd** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::inlineAdd::addAtTheEnd -->

WHEN the user clicks "+ requirement" in a section THEN inline inputs for id and name open and the requirement is written on confirm

1.18 **REQ-18 requirementHierarchy** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementHierarchy -->

A requirement that owns requirements SHALL be a heading with its requirements as sub-headings at any depth. Numbers SHALL be computed from nesting and order and never stored. Hide children and Show children SHALL collapse and expand a requirement's subtree, and the TOC SHALL include requirement headings.

- Satisfied by: requirementsDocumentModel, requirementsDocumentView

1.18.1 **REQ-18.1 nestedNumbering** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementHierarchy::nestedNumbering -->

WHEN `MFRQ01` owns two requirements THEN they are numbered 1.1 and 1.2 and no number appears in the text

1.18.2 **REQ-18.2 collapse** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementHierarchy::collapse -->

WHEN the user hides the children of a requirement THEN its sub-headings are hidden

1.19 **REQ-19 rightClickPaletteWithGhost** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::rightClickPaletteWithGhost -->

Right-clicking the background or the space between two items SHALL open a palette at the pointer with Requirement, Child Requirement, and Package. Choosing one SHALL show a ghost following the pointer and open a gap with live shifting at each allowed position, including the nesting level. Disallowed positions SHALL show no gap.

- Satisfied by: requirementsDocumentView, requirementsDocumentModel

1.19.1 **REQ-19.1 packageInARequirement** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::rightClickPaletteWithGhost::packageInARequirement -->

WHEN the user moves a Package ghost over a requirement THEN no gap opens there

1.20 **REQ-20 confirmAPlacedRequirement** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::confirmAPlacedRequirement -->

A click SHALL confirm the position and open inline inputs for id and name; the SysML SHALL be written once they are confirmed (model edit, saved at once). Escape SHALL cancel at any point and write nothing.

- Satisfied by: requirementsDocumentView, requirementsEditorPanel

1.20.1 **REQ-20.1 childRequirement** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::confirmAPlacedRequirement::childRequirement -->

WHEN the user chooses Child Requirement and clicks the gap below `MFRQ01` THEN the new requirement is written inside the body of `MFRQ01`

1.20.2 **REQ-20.2 escape** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::confirmAPlacedRequirement::escape -->

WHEN the user presses Escape after the click THEN nothing is written

1.21 **REQ-21 reorderAndNestByDragging** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::reorderAndNestByDragging -->

Dragging a requirement SHALL use the same ghost and live gaps. Dropping between items SHALL move the declaration with its leading comments (model edit, saved at once, undoable); dropping onto a requirement SHALL nest it, creating `{ }` if needed; dragging out SHALL un-nest. A move that would change what a name resolves to SHALL be refused with a reason. "Move up" and "Move down" SHALL be available from the keyboard and menu.

- Satisfied by: requirementsDocumentView, requirementsEditorPanel, memberEditor

1.21.1 **REQ-21.1 reorder** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::reorderAndNestByDragging::reorder -->

WHEN the user drops `MFRQ02` above `MFRQ01` THEN the declaration of `MFRQ02` is moved above in the text with its comments

1.21.2 **REQ-21.2 refusedMove** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::reorderAndNestByDragging::refusedMove -->

WHEN a move would change what a name resolves to THEN it is refused with a reason

1.22 **REQ-22 verificationMatrix** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::verificationMatrix -->

The requirements editor SHALL provide a verification matrix, replacing the table, with one row per requirement, hierarchical and numbered, and columns for id and name, satisfied by, verification method, verified by, and status. The matrix SHALL be derived from the model.

- Satisfied by: verificationMatrixBuilder, matrixView, requirementsToolHandlers

1.22.1 **REQ-22.1 rows** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::verificationMatrix::rows -->

WHEN a package has nested requirements THEN rows are numbered and nested like the document

1.23 **REQ-23 matrixCells** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixCells -->

The method SHALL be read from `VerificationMethod` metadata on the verification case (inspect, analyze, demo, test). Cells SHALL link to their declaration. The matrix SHALL be read-only, except that cells offer the document view's add and remove actions for `satisfy` and `verify`.

- Satisfied by: verificationMatrixBuilder, matrixView

1.23.1 **REQ-23.1 methodFromMetadata** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixCells::methodFromMetadata -->

WHEN a verification case has `@VerificationMethod { kind = VerificationMethodKind::test; }` and verifies `MFRQ01` THEN the row of `MFRQ01` shows method "test" and the case as verified by

1.23.2 **REQ-23.2 addSatisfyFromACell** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixCells::addSatisfyFromACell -->

WHEN the user adds a satisfying element in the Satisfied by cell THEN a `satisfy` statement is written at once

1.24 **REQ-24 matrixStatusAndCoverage** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixStatusAndCoverage -->

Status SHALL be one of "not satisfied", "partly satisfied", "no verification", or "covered". A child SHALL count its parent's `satisfy` and `verify`, and a requirement definition (with the requirements it owns) SHALL count as satisfied only when every usage of it is satisfied. A coverage summary and filters for the gaps SHALL be shown.

- Satisfied by: verificationMatrixBuilder, matrixView

1.24.1 **REQ-24.1 inheritedSatisfy** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixStatusAndCoverage::inheritedSatisfy -->

WHEN a parent requirement is satisfied and its child has no own `satisfy` THEN the child is not shown as "not satisfied"

1.24.2 **REQ-24.2 filterGaps** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixStatusAndCoverage::filterGaps -->

WHEN the user filters for "no verification" THEN only those rows are shown

1.25 **REQ-25 matrixExport** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixExport -->

The matrix SHALL be exportable as CSV and Markdown with the same rows and columns.

- Satisfied by: verificationMatrixBuilder, matrixView, requirementsToolHandlers

1.25.1 **REQ-25.1 exportCSV** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::matrixExport::exportCSV -->

WHEN the user chooses export as CSV THEN a CSV file with one row per requirement is written to the chosen path

1.26 **REQ-26 traceLine** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::traceLine -->

For a selected requirement the editor SHALL show a trace line from the requirement to its satisfying elements and its verification cases. Results SHALL NOT be part of it.

- Satisfied by: verificationMatrixBuilder, requirementsDocumentView

1.26.1 **REQ-26.1 selectARequirement** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::traceLine::selectARequirement -->

WHEN the user selects `MFRQ01` THEN its satisfying elements and verification cases are shown

1.27 **REQ-27 noOverlapInTheOldTableLayout** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::noOverlapInTheOldTableLayout -->

Until the table is removed, its ID and Name inputs SHALL NOT truncate, the Owner SHALL NOT overrun the Satisfy column, and badges SHALL NOT wrap mid-word.

- Satisfied by: requirementsDocumentView

1.27.1 **REQ-27.1 normalWidth** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::noOverlapInTheOldTableLayout::normalWidth -->

WHEN the table is shown at normal width THEN no text overlaps another column

1.28 **REQ-28 requirementConstraintsStakeholdersAndConcerns** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementConstraintsStakeholdersAndConcerns -->

The requirements editor SHALL create and remove `require constraint`, `assume constraint`, `stakeholder` (picking an existing part usage) and `frame concern` members, shown in compartments. The document view SHALL add require and assume constraints from the action palette; stakeholders and framed concerns are added from the diagram palette and the agent tool.

- Satisfied by: requirementsEditorPanel, requirementsDocumentView, requirementEditor

1.28.1 **REQ-28.1 addStakeholder** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementConstraintsStakeholdersAndConcerns::addStakeholder -->

WHEN the user picks part usage `owner` for a requirement THEN a `stakeholder` member referencing it is saved

1.28.2 **REQ-28.2 invalidReference** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementConstraintsStakeholdersAndConcerns::invalidReference -->

WHEN the picked element is not a part usage THEN it is refused with a message

1.29 **REQ-29 tableRowActions** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::tableRowActions -->

The requirements table SHALL offer "Remove from table" (the element stays; state is in memory until saved), "Add sub-requirement" and a hierarchy toggle.

- Satisfied by: requirementsDocumentView, requirementsEditorPanel

1.29.1 **REQ-29.1 removeFromTable** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::tableRowActions::removeFromTable -->

WHEN the user removes a row from the table THEN the requirement remains in the model and can be added back

1.30 **REQ-30 configurationsTable** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::configurationsTable -->

A configurations table SHALL list configurable attributes and variations, one row per feature path, with layout kept in memory until saved.

- Satisfied by: configurationsTable, configurationsView, variabilityEditor

1.30.1 **REQ-30.1 rowsPerPath** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::configurationsTable::rowsPerPath -->

WHEN a usage has two variations THEN each feature path has its own row

1.31 **REQ-31 requirementActionPalette** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementActionPalette -->

Right-clicking a requirement in the document view, or pressing the context-menu key or Shift+F10 on it, SHALL open a palette of its actions: Add (child, sibling, assume, require, subject, attribute), Trace (satisfied by, verified by, derive from), Hide and Show children, Move up and down, Rename, Reveal in Model view and Delete. The document view SHALL have no inline add handles and no per-requirement action buttons. Items that do not apply SHALL be disabled.

- Satisfied by: requirementsDocumentView, requirementsEditorPanel

1.31.1 **REQ-31.1 addAChildFromThePalette** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementActionPalette::addAChildFromThePalette -->

WHEN the user right-clicks requirement `MFRQ01` and chooses Add, Child requirement THEN inline inputs for id and name open and the requirement is written inside `MFRQ01` on confirm

1.31.2 **REQ-31.2 addAnAttribute** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementActionPalette::addAnAttribute -->

WHEN the user chooses Add, Attribute on requirement `massLimit` and enters `limit` THEN `attribute limit;` is saved inside `massLimit`

1.31.3 **REQ-31.3 keyboard** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::requirementActionPalette::keyboard -->

WHEN a requirement has focus and the user presses Shift+F10 THEN the palette opens at that requirement and Escape closes it

1.32 **REQ-32 hideAndShowChildren** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::hideAndShowChildren -->

Hide children and Show children SHALL hide and reveal the nested requirements of a requirement in the view only; nothing SHALL be written to the model or a file.

- Satisfied by: requirementsDocumentView

1.32.1 **REQ-32.1 hideChildren** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::hideAndShowChildren::hideChildren -->

WHEN the user chooses Hide children on a requirement that owns two requirements THEN the two are not shown and the `.sysml` text is unchanged

1.33 **REQ-33 treeLinesAndSpacing** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::treeLinesAndSpacing -->

Nesting in the document view SHALL be shown with tree lines (branch, elbow and continuing vertical lines), 16 px per level, with no expand markers. The number, ID and title SHALL be 6 px apart and the description SHALL be aligned under the ID.

- Satisfied by: requirementsDocumentView

1.33.1 **REQ-33.1 nestedRequirements** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::treeLinesAndSpacing::nestedRequirements -->

WHEN `MFRQ01` owns two requirements THEN they are drawn one level in, with a branch line to the first and an elbow line to the last

1.34 **REQ-34 statusTintAndLegend** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::statusTintAndLegend -->

The trace status of a requirement SHALL be shown as a light tint over its whole block (title row and text) with a 3 px left border flush to the list's left edge: red when not satisfied, amber when partly satisfied, blue when satisfied without verification, and none when covered. There SHALL be no separate "not satisfied" label. A legend panel SHALL explain the colours and be collapsible.

- Satisfied by: requirementsDocumentView, requirementsEditorPanel

1.34.1 **REQ-34.1 notSatisfied** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::statusTintAndLegend::notSatisfied -->

WHEN a requirement has no satisfy relationship THEN its title row and text have the red tint and left border

1.34.2 **REQ-34.2 covered** (requirement) <!-- qn: SysMLEditorRequirements::RequirementsEditor::requirementsEditorCapability::statusTintAndLegend::covered -->

WHEN a requirement is satisfied and verified THEN it has no tint and no left border

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

REQ-01: src/requirements/view-model.ts (buildState, requirement rows with satisfy and verify counts) and src/webview/requirements/main.ts (tableView)

REQ-02: src/requirements/controller.ts (handle setCell, with conflict check) edits the cell through the model service and src/webview/requirements/main.ts (field) edits in place; crates/sysml-core/src/edit/props.rs sets the short name, name and documentation

REQ-03: src/requirements/controller.ts (handle addRequirement, deleteRequirement), src/webview/requirements/main.ts (namingForm, palette); crates/sysml-core/src/edit/add_element.rs and delete.rs write the declaration

REQ-04: src/requirements/controller.ts (handle addSatisfy, removeSatisfy) and main.ts (relList); crates/sysml-core/src/edit/connect.rs (plan_satisfy) adds the statement and requirements.rs (plan_remove_satisfy) removes it

REQ-05: src/requirements/controller.ts (handle addVerify with pickVerification) and main.ts; crates/sysml-core/src/edit/requirements.rs (plan_verify puts the verify statement in the objective of an existing or new verification case, plan_remove_verify)

REQ-06: src/requirements/controller.ts (handle addDerivedFrom, addDerives, removeDerivation), src/requirements/relations.ts (derivationOf); crates/sysml-core/src/edit/requirements.rs (plan_derivation writes the #derivation connection and the RequirementDerivation import, plan_remove_derivation)

REQ-07: src/requirements/controller.ts (handle navigate) reveals the requirement and src/requirements/editor.ts re-renders the open editor on model changes

REQ-08: src/requirements/document-model.ts (buildDocumentModel) projects the package as sections, paragraphs and items from the SysML text only; src/webview/requirements/main.ts (documentView, tocView, sectionView) renders it

REQ-09: src/requirements/document-model.ts (buildDocumentModel: nested packages to sections, doc and comment to paragraphs, requirements to items, other elements to the listing) and src/requirements/view-model.ts (documentVM)

REQ-10: src/requirements/DocumentAnnotations.sysml (DocumentRoot, Appendix) is shipped by src/requirements/commands.ts (copyDocumentAnnotations) and bundled into the library snapshot by crates/sysml-core/build.rs; src/requirements/document-model.ts (annotationsOf, isAppendix) reads it; crates/sysml-core/src/edit/requirements.rs (ANNOTATIONS_IMPORT) inserts the import

REQ-11: src/requirements/document-model.ts (numbered, letter, buildDocumentModel) computes numbers, appendix letters and the table of contents; src/webview/requirements/main.ts (tocView) scrolls to the entry

REQ-12: src/requirements/controller.ts (handle setHeading, setParagraph, addSection, addParagraph, addRequirement) sends each edit through the model service; crates/sysml-core/src/edit/requirements.rs (plan_add_section, plan_add_paragraph, import insertion), rename.rs and comment.rs write the text

REQ-13: crates/sysml-core/src/edit/comment.rs (escape_terminator, unescape_terminator) stores the paragraph text; src/requirements/document-model.ts and controller.ts (unescapeTerminator) show it as the terminator; requirements_model.rs (document_markdown) unescapes it for the tool

REQ-14: src/requirements/controller.ts (handle moveSection, deleteSection with confirmation) calls the model service; crates/sysml-core/src/edit/move_member.rs (plan_move_member) and delete.rs write the text

REQ-15: src/requirements/markdown.ts (limited Markdown subset parser) and src/webview/requirements/main.ts (renderMarkdown, renderInline)

REQ-16: src/requirements/editor.ts (open, default view document), src/requirements/document-model.ts and src/webview/requirements/main.ts (itemView, badges, field) render and edit it in place

REQ-17: src/webview/requirements/main.ts (sectionView ends with the inline "+ requirement" control, startNaming); the add bar is not rendered

REQ-18: src/requirements/document-model.ts (buildDocumentModel nests requirements at any depth with computed numbers and includes them in the table of contents) and src/webview/requirements/main.ts (itemView, collapseButton, tocView)

REQ-19: src/webview/requirements/main.ts (showPalette, moveGhost, pick, allowedGaps) and src/requirements/gaps.ts (gapsOf, allowedForNew) compute the allowed gaps and nesting

REQ-20: src/webview/requirements/main.ts (namingForm, applyAuth, Escape handling) and src/requirements/controller.ts (handle addRequirement writes once confirmed)

REQ-21: src/webview/requirements/main.ts (pointerUpdate, pick) with src/requirements/gaps.ts (allowedForMove); src/requirements/controller.ts (handle moveRequirement, refuses moves outside the open document); crates/sysml-core/src/edit/move_member.rs (plan_move_member refuses a move that changes what a name resolves to)

REQ-22: src/requirements/matrix.ts (buildMatrix) derives the rows, numbered and nested, and src/webview/requirements/matrix-view.ts draws them; crates/sysml-core/src/tools/requirements_model.rs (matrix_text) builds the same matrix for the agent tool

REQ-23: src/requirements/matrix.ts (verificationMethodsOf reads VerificationMethod metadata, buildMatrix links cells) and src/webview/requirements/matrix-view.ts (cells with add and remove actions)

REQ-24: src/requirements/matrix.ts (buildMatrix status rules, summarize) and src/requirements/matrix-shape.ts (filterRows, usagesText); src/webview/requirements/matrix-view.ts shows the coverage summary and gap filters

REQ-25: src/requirements/matrix.ts (matrixToCsv, matrixToMarkdown) with the export button of src/webview/requirements/matrix-view.ts; matrix_text in crates/sysml-core/src/tools/requirements_model.rs formats the same rows for the tool

REQ-26: src/requirements/matrix.ts (traceLine) and the trace row of src/webview/requirements/main.ts (itemView)

REQ-27: src/webview/requirements/requirements.css (table input widths, owner overflow, badge wrapping) and tableView in main.ts

REQ-28: src/requirements/controller.ts (handle addRequirementPart, removeRequirementPart) and src/webview/requirements/main.ts (partsView, action palette); crates/sysml-core/src/edit/requirement_parts.rs creates and removes the require and assume constraints, stakeholders and frame concerns

REQ-29: src/webview/requirements/main.ts (tableView row actions, hierarchy toggle) and src/requirements/controller.ts (handle addRequirement for the sub-requirement)

REQ-30: src/requirements/configurations.ts (buildConfigurations) lists one row per feature path and src/webview/requirements/configurations-view.ts draws it; src/requirements/controller.ts (handle setVariant) and crates/sysml-core/src/edit/variability.rs write the choice

REQ-31: src/webview/requirements/doc-menu.ts (action palette items, disabled when not applicable) and main.ts (openItemMenu, doItemAction, context-menu key and Shift+F10); src/requirements/controller.ts runs each action

REQ-32: src/webview/requirements/main.ts (collapseButton, countHidden, collapsed state kept in the view only)

REQ-33: src/webview/requirements/main.ts (itemView tree-line gutters) and src/webview/requirements/requirements.css (16 px levels, 6 px gaps)

REQ-34: src/webview/requirements/main.ts (legendView, status classes on req-block) and requirements.css (tint and 3 px border); status comes from src/requirements/view-model.ts

