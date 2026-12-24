_Exported from package `ReqRequirementsEditor` on 2026-12-24T15:31:34Z. A snapshot: regenerate it to refresh._

# ReqRequirementsEditor <!-- qn: ReqRequirementsEditor -->

1 **RQE RequirementsEditorCapability** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability -->

The requirements document and verification matrix editor.

- Satisfied by: ExtensionHost, RequirementsWebview, RustCore

1.1 **RQE-01 RequirementsEditorViews** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementsEditorViews -->

The extension SHALL provide a requirements editor that shows the requirement definitions and usages of a selected scope (a package or a file) in two views, Matrix and Document, switched with tabs.

- Satisfied by: RequirementsHost, RequirementsPage

1.1.1 **RQE-01.1 OpenForAPackage** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementsEditorViews::OpenForAPackage -->

WHEN the user runs "Open Requirements Editor" on package `VehicleRequirements` THEN the editor shows each requirement in that package and its nested packages

1.2 **RQE-02 EditRequirementProperties** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::EditRequirementProperties -->

The user SHALL be able to edit a requirement's id (short name), name, and documentation text in the requirements editor; each edit SHALL modify the corresponding SysML text.

- Satisfied by: RequirementsHost, RequirementsPage

1.2.1 **RQE-02.1 EditText** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::EditRequirementProperties::EditText -->

WHEN the user changes the text of requirement `<'R1'> massLimit` to "Vehicle mass shall not exceed 2000 kg" THEN the `doc /* ... */` comment of that requirement in the `.sysml` file contains the new text

1.3 **RQE-03 CreateAndDeleteRequirements** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::CreateAndDeleteRequirements -->

The user SHALL be able to add a new requirement usage to the current scope and delete an existing requirement, with changes applied to the SysML text.

- Satisfied by: RequirementsHost, ModelService, PlanCore

1.3.1 **RQE-03.1 AddRequirement** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::CreateAndDeleteRequirements::AddRequirement -->

WHEN the user clicks "+ requirement" and enters id `R2` and name `rangeReq` THEN `requirement <'R2'> rangeReq;` is inserted into the scope package

1.4 **RQE-04 SatisfyRelationships** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::SatisfyRelationships -->

The user SHALL be able to view, add, and remove `satisfy` relationships between a requirement and model elements from the requirements editor.

- Satisfied by: RequirementsModel, RelationEdits

1.4.1 **RQE-04.1 AddSatisfy** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::SatisfyRelationships::AddSatisfy -->

WHEN the user adds a satisfy relationship from requirement `massLimit` to part `vehicle` THEN a `satisfy massLimit by vehicle;` declaration is added to the model and the status of the requirement updates

1.5 **RQE-05 VerifyRelationships** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::VerifyRelationships -->

The user SHALL be able to view, add, and remove verification of a requirement. Because SysML v2 allows `verify` only inside a verification case, adding one SHALL require choosing an existing verification case or creating a new one, and SHALL place the `verify` statement in that case's objective.

- Satisfied by: RequirementEdits, RequirementsModel

1.5.1 **RQE-05.1 AddVerifyToAnExistingCase** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::VerifyRelationships::AddVerifyToAnExistingCase -->

WHEN the user adds verification of `massLimit` and picks verification case `weighVehicle` THEN `verify massLimit;` is added inside the objective of `weighVehicle`, and the status of the requirement updates

1.5.2 **RQE-05.2 NoVerificationCaseExists** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::VerifyRelationships::NoVerificationCaseExists -->

WHEN the user adds verification of `massLimit` and no verification case exists THEN the user is asked to name a new verification case, which is created containing the `verify` statement

1.6 **RQE-06 DerivationRelationships** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DerivationRelationships -->

The user SHALL be able to view, add, and remove derivation between requirements. Derivation SHALL be written as a `#derivation connection` with `#original` and `#derive` ends, as defined by the standard `RequirementDerivation` library, and the import of that library SHALL be added if it is missing.

- Satisfied by: RequirementEdits, RequirementsModel

1.6.1 **RQE-06.1 AddDerivation** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DerivationRelationships::AddDerivation -->

WHEN the user marks `chassisMass` as derived from `massLimit` THEN the model gains `#derivation connection { end #original ::> massLimit; end #derive ::> chassisMass; }` and an import of `RequirementDerivation` if absent, and the file parses without errors

1.7 **RQE-07 NavigationAndConsistency** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::NavigationAndConsistency -->

Selecting a requirement in the editor SHALL be able to reveal it in the tree, text, and diagrams; edits made elsewhere SHALL be reflected in the open requirements editor.

- Satisfied by: RequirementsHost, ModelMirror

1.7.1 **RQE-07.1 ExternalEdit** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::NavigationAndConsistency::ExternalEdit -->

WHEN a requirement name is changed in the text editor THEN the open requirements editor shows the new name

1.8 **RQE-08 DocumentViewOfRequirements** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentViewOfRequirements -->

The requirements editor SHALL offer a document view, alongside the verification matrix, that renders a package as a structured specification document: title block, generated table of contents, numbered sections and subsections, prose paragraphs, requirement items, and appendices. The document SHALL be a projection of SysML v2 text only; no separate document file SHALL be stored.

- Satisfied by: RequirementsModel

1.8.1 **RQE-08.1 OpenDocumentView** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentViewOfRequirements::OpenDocumentView -->

WHEN the user switches the requirements editor for package `VehicleSpec` to Document view THEN the package renders as a document with a table of contents listing its nested packages as numbered sections

1.9 **RQE-09 DocumentSectionsAreSysMLPackages** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentSectionsAreSysMLPackages -->

In the document view, each nested package of the root package SHALL be a section whose heading is the package's name, with nesting depth setting the heading level. The `doc` and `comment` elements owned by a package SHALL be its prose paragraphs in source order, requirement definitions and usages SHALL be requirement items (short-name id, name, documentation text), and other owned elements SHALL appear as a compact model-elements listing.

- Satisfied by: RequirementsModel

1.9.1 **RQE-09.1 SectionContent** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentSectionsAreSysMLPackages::SectionContent -->

WHEN package `'Performance Requirements'` contains `doc /* Scope of performance. */`, `requirement <'R3'> accel;`, and `part def TestRig;` THEN its section shows the heading "Performance Requirements", the paragraph, the requirement item R3 accel, and TestRig in a model-elements listing

1.10 **RQE-10 DocumentMetadataAnnotations** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentMetadataAnnotations -->

Document-only information SHALL be expressed with SysML v2 metadata from a library package shipped with the extension: `DocumentRoot` (title, version) on the root package, and `Appendix` on packages that render as appendices after all sections. Without `DocumentRoot`, the title SHALL default to the package name.

- Satisfied by: RequirementsHost, RequirementsModel

1.10.1 **RQE-10.1 AnnotatedSourceRendersAsDocument** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentMetadataAnnotations::AnnotatedSourceRendersAsDocument -->

WHEN the source is `package VehicleSpec { @DocumentRoot { title = "Vehicle SRS"; } package 'Performance Requirements' { requirement <'R3'> accel; } package Glossary { @Appendix; } }` THEN the document title is "Vehicle SRS", section 1 is "Performance Requirements", and "Appendix A Glossary" follows the sections

1.10.2 **RQE-10.2 UnannotatedPackage** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentMetadataAnnotations::UnannotatedPackage -->

WHEN a package has no document metadata THEN it still renders as a document titled with the package name, with nested packages as sections and no appendices

1.11 **RQE-11 GeneratedNumberingAndTableOfContents** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::GeneratedNumberingAndTableOfContents -->

Section numbers (1, 1.1, …), appendix letters (A, B, …), and the table of contents SHALL be computed from package nesting and source order and SHALL NOT be written into the SysML text. Selecting a table of contents entry SHALL scroll to that section.

- Satisfied by: RequirementsModel, RequirementsPage

1.11.1 **RQE-11.1 ReorderRenumbers** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::GeneratedNumberingAndTableOfContents::ReorderRenumbers -->

WHEN section 3 is moved before section 2 THEN both sections are renumbered and the table of contents updates, and no numbers appear in the `.sysml` text

1.12 **RQE-12 DocumentEditsProduceValidSysMLV2** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentEditsProduceValidSysMLV2 -->

Edits in the document view SHALL be applied as SysML text edits under the model-synchronization rules. Editing a heading SHALL rename the package (using a quoted name when needed), editing a paragraph SHALL edit the `doc` or `comment` body, and adding a section, appendix, paragraph, or requirement SHALL insert the corresponding SysML declaration. Adding document metadata SHALL also insert the library import if it is missing.

- Satisfied by: RequirementsHost, RequirementEdits

1.12.1 **RQE-12.1 AddSection** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentEditsProduceValidSysMLV2::AddSection -->

WHEN the user adds a section "Safety" after section 2 THEN `package Safety;` is inserted after the second section's package and the document shows it as section 3

1.12.2 **RQE-12.2 HeadingWithSpaces** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentEditsProduceValidSysMLV2::HeadingWithSpaces -->

WHEN the user renames the heading "Safety" to "Functional Safety" THEN the package declaration becomes `package 'Functional Safety'` and references and diagram files are updated

1.12.3 **RQE-12.3 AddAppendix** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentEditsProduceValidSysMLV2::AddAppendix -->

WHEN the user adds an appendix "Glossary" to a file that does not import the document metadata library THEN `package Glossary { @Appendix; }` and the library import are inserted, and the file parses without errors

1.13 **RQE-13 CommentTerminatorInParagraphs** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::CommentTerminatorInParagraphs -->

SysML v2 comments cannot contain `star-slash` and define no escape for it. Paragraph text containing `star-slash` SHALL be stored as `star-backslash-slash`, a convention of this extension, and SHALL be shown as `star-slash` in the document view. The stored text SHALL remain valid SysML v2.

- Satisfied by: SharedFormat, PlanCore

1.13.1 **RQE-13.1 ParagraphWithCommentTerminator** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::CommentTerminatorInParagraphs::ParagraphWithCommentTerminator -->

WHEN the user types a paragraph containing `star-slash` THEN the resulting SysML text still parses, the `.sysml` file contains `star-backslash-slash` at that position, and the document view shows `star-slash`

1.14 **RQE-14 SectionReorderAndDelete** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::SectionReorderAndDelete -->

Reordering sections in the table of contents SHALL move the package declaration in the text, and deleting a section SHALL delete its package after confirmation.

- Satisfied by: RequirementsHost, RenameMove

1.14.1 **RQE-14.1 MoveSection** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::SectionReorderAndDelete::MoveSection -->

WHEN the user drags section 3 above section 2 in the table of contents THEN the third section's package declaration now precedes the second's in the text

1.14.2 **RQE-14.2 DeleteSection** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::SectionReorderAndDelete::DeleteSection -->

WHEN the user deletes section "Safety" and confirms THEN its package and contents are removed from the text and the following sections are renumbered

1.15 **RQE-15 ProseFormatting** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ProseFormatting -->

Paragraph bodies SHALL support a limited Markdown subset (emphasis, inline code, bulleted and numbered lists, links) for rendering in the document view, while being stored as plain SysML comment text.

- Satisfied by: RequirementsPage

1.15.1 **RQE-15.1 ListInParagraph** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ProseFormatting::ListInParagraph -->

WHEN a `doc` body contains lines beginning with `- ` THEN the document view renders them as a bulleted list

1.16 **RQE-16 DocumentLayoutDefault** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentLayoutDefault -->

The requirements editor SHALL open a package or requirement definition as a document: the owner as a heading, each requirement as a sub-heading `<id> : <name>`, its text as a paragraph, and its satisfy and verify status as a tint and a trace line. Every part SHALL be editable in place with the same model edits and conflict detection as before. A plain package with no annotations SHALL render this way.

- Satisfied by: RequirementsPage, RequirementsHost

1.16.1 **RQE-16.1 OpenAPlainPackage** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentLayoutDefault::OpenAPlainPackage -->

WHEN the user opens `MiningFrigateRequirementsDef` with no `DocumentAnnotations` THEN it shows as a heading with `MFRQ01 : OreExtractionEfficiencyRequirement` and its text below

1.16.2 **RQE-16.2 EditInPlace** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::DocumentLayoutDefault::EditInPlace -->

WHEN the user edits the paragraph of a requirement THEN the `doc` of that requirement is rewritten at once

1.17 **RQE-17 InlineAdd** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::InlineAdd -->

Each section SHALL end with an inline "+ requirement" control. The Add Requirement bar SHALL be removed. Requirements SHALL have no inline add handles; adding to a requirement uses its action palette.

- Satisfied by: RequirementsPage, RequirementsHost

1.17.1 **RQE-17.1 AddAtTheEnd** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::InlineAdd::AddAtTheEnd -->

WHEN the user clicks "+ requirement" in a section THEN inline inputs for id and name open and the requirement is written on confirm

1.18 **RQE-18 RequirementHierarchy** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementHierarchy -->

A requirement that owns requirements SHALL be a heading with its requirements as sub-headings at any depth. Numbers SHALL be computed from nesting and order and never stored. The TOC SHALL include requirement headings.

- Satisfied by: RequirementsModel, RequirementsPage

1.18.1 **RQE-18.1 NestedNumbering** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementHierarchy::NestedNumbering -->

WHEN `MFRQ01` owns two requirements THEN they are numbered 1.1 and 1.2 and no number appears in the text

1.19 **RQE-19 RightClickPaletteWithGhost** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RightClickPaletteWithGhost -->

Right-clicking the background or the space between two items SHALL open a palette at the pointer with Requirement, Child Requirement, and Package. Choosing one SHALL show a ghost following the pointer and open a gap with live shifting at each allowed position, including the nesting level. Disallowed positions SHALL show no gap.

- Satisfied by: RequirementsPage

1.19.1 **RQE-19.1 PackageInARequirement** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RightClickPaletteWithGhost::PackageInARequirement -->

WHEN the user moves a Package ghost over a requirement THEN no gap opens there

1.20 **RQE-20 ConfirmAPlacedRequirement** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ConfirmAPlacedRequirement -->

A click SHALL confirm the position and open inline inputs for id and name; the SysML SHALL be written once they are confirmed (model edit, saved at once). Escape SHALL cancel at any point and write nothing.

- Satisfied by: RequirementsPage, RequirementsHost

1.20.1 **RQE-20.1 ChildRequirement** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ConfirmAPlacedRequirement::ChildRequirement -->

WHEN the user chooses Child Requirement and clicks the gap below `MFRQ01` THEN the new requirement is written inside the body of `MFRQ01`

1.20.2 **RQE-20.2 Escape** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ConfirmAPlacedRequirement::Escape -->

WHEN the user presses Escape after the click THEN nothing is written

1.21 **RQE-21 ReorderAndNestByDragging** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ReorderAndNestByDragging -->

Dragging a requirement SHALL use the same ghost and live gaps. Dropping between items SHALL move the declaration with its leading comments (model edit, saved at once, undoable); dropping onto a requirement SHALL nest it, creating `{ }` if needed; dragging out SHALL un-nest. A move that would change what a name resolves to SHALL be refused with a reason. "Move up" and "Move down" SHALL be available from the keyboard and menu.

- Satisfied by: RequirementsPage, RenameMove

1.21.1 **RQE-21.1 Reorder** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ReorderAndNestByDragging::Reorder -->

WHEN the user drops `MFRQ02` above `MFRQ01` THEN the declaration of `MFRQ02` is moved above in the text with its comments

1.21.2 **RQE-21.2 RefusedMove** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ReorderAndNestByDragging::RefusedMove -->

WHEN a move would change what a name resolves to THEN it is refused with a reason

1.22 **RQE-22 VerificationMatrix** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::VerificationMatrix -->

The requirements editor SHALL provide a verification matrix with one row per requirement, hierarchical and numbered, and columns for id and name, satisfied by, verification method, verified by, and status. The matrix SHALL be derived from the model.

- Satisfied by: RequirementsModel, MatrixTables

1.22.1 **RQE-22.1 Rows** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::VerificationMatrix::Rows -->

WHEN a package has nested requirements THEN rows are numbered and nested like the document

1.23 **RQE-23 MatrixCells** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixCells -->

The method SHALL be read from `VerificationMethod` metadata on the verification case (inspect, analyze, demo, test). Cells SHALL link to their declaration. The matrix SHALL be read-only, except that a row's action palette adds `satisfy`, `verify`, a derivation or a sub-requirement and deletes the requirement, and that a satisfying element or verification case in a cell can be removed.

- Satisfied by: RequirementsModel, MatrixTables

1.23.1 **RQE-23.1 MethodFromMetadata** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixCells::MethodFromMetadata -->

WHEN a verification case has `@VerificationMethod { kind = VerificationMethodKind::test; }` and verifies `MFRQ01` THEN the row of `MFRQ01` shows method "test" and the case as verified by

1.23.2 **RQE-23.2 AddSatisfyFromARow** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixCells::AddSatisfyFromARow -->

WHEN the user right-clicks a row, chooses "Satisfied by…" and picks an element THEN a `satisfy` statement is written at once

1.24 **RQE-24 MatrixStatusAndCoverage** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixStatusAndCoverage -->

Status SHALL be one of "open", "not satisfied", "partly satisfied", "no verification", "no method", or "covered". "No method" SHALL be a satisfied and verified requirement that has a verification case inside it which names no `VerificationMethod`, on itself or on its definition, or of whose verification cases none names one; it SHALL count as a gap. A requirement whose `StatusInfo` says `open`, on itself or on the nearest owner with a status, SHALL be "open" and SHALL count neither as covered nor as a gap; so SHALL a requirement definition without a status, its own or an owner's, of which every usage is open, with what it owns (one with some usages open does not count the open ones, and one without usages is unchanged). The document, the export and the tools SHALL give the same status. A child SHALL count its parent's `satisfy` and `verify`, a requirement usage SHALL count the `verify` of its definition unless it redefines or subsets another requirement or adds a constraint, a concern, a nested requirement, an attribute value or text of its own (then it is a different claim), and a requirement definition (with the requirements it owns) SHALL count as satisfied only when every usage of it is satisfied. A coverage summary and filters for the gaps SHALL be shown.

- Satisfied by: RequirementsModel, MatrixTables, RequirementsTools

1.24.1 **RQE-24.1 InheritedSatisfy** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixStatusAndCoverage::InheritedSatisfy -->

WHEN a parent requirement is satisfied and its child has no own `satisfy` THEN the child is not shown as "not satisfied"

1.24.2 **RQE-24.6 VerificationOfTheDefinition** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixStatusAndCoverage::VerificationOfTheDefinition -->

WHEN a verification case verifies requirement definition `D`, usage `u1 : D` has no content of its own and usage `u2 : D` has its own `doc` THEN `u1` is shown as verified by the case, and `u2` as "no verification"

1.24.3 **RQE-24.2 FilterGaps** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixStatusAndCoverage::FilterGaps -->

WHEN the user filters for "no verification" THEN only those rows are shown

1.24.4 **RQE-24.3 CaseWithoutAMethod** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixStatusAndCoverage::CaseWithoutAMethod -->

WHEN a satisfied requirement has one verification case and it names no method THEN the requirement is shown as "no method" and not as "covered"

1.24.5 **RQE-24.4 OpenRequirement** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixStatusAndCoverage::OpenRequirement -->

WHEN a capability has 12 satisfied requirements and one with the status `open` that nothing satisfies THEN the open one is shown as "open", the capability is not "partly satisfied" because of it, and the summary counts it separately

1.24.6 **RQE-24.5 OneScenarioWithoutAMethod** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixStatusAndCoverage::OneScenarioWithoutAMethod -->

WHEN a satisfied requirement has two verification cases inside it and one of them names no method THEN the requirement is shown as "no method", also when a case in another package names one

1.25 **RQE-25 MatrixExport** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixExport -->

The matrix SHALL be exportable as CSV and Markdown with the same rows and columns.

- Satisfied by: RequirementsHost, RequirementsModel

1.25.1 **RQE-25.1 ExportCSV** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixExport::ExportCSV -->

WHEN the user chooses export as CSV THEN a CSV file with one row per requirement is written to the chosen path

1.26 **RQE-26 TraceLine** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::TraceLine -->

Each requirement in the document view SHALL have a trace line that names its satisfying elements and its verification cases, or says that there are none yet. Results SHALL NOT be part of it.

- Satisfied by: RequirementsModel, RequirementsPage

1.26.1 **RQE-26.1 ReadTheTraceLine** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::TraceLine::ReadTheTraceLine -->

WHEN `MFRQ01` is satisfied by a part and verified by a case THEN the line below its text names both

1.27 **RQE-27 RequirementConstraintsStakeholdersAndConcerns** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementConstraintsStakeholdersAndConcerns -->

The requirements editor SHALL create and remove `require constraint`, `assume constraint`, `stakeholder` (picking an existing part usage) and `frame concern` members, shown in compartments. The document view SHALL add all four from the action palette of the requirement.

- Satisfied by: RequirementEdits, RequirementsPage

1.27.1 **RQE-27.1 AddStakeholder** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementConstraintsStakeholdersAndConcerns::AddStakeholder -->

WHEN the user picks part usage `owner` for a requirement THEN a `stakeholder` member referencing it is saved

1.27.2 **RQE-27.2 InvalidReference** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementConstraintsStakeholdersAndConcerns::InvalidReference -->

WHEN the picked element is not a part usage THEN it is refused with a message

1.28 **RQE-28 MatrixRowActions** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixRowActions -->

The action palette of a matrix row SHALL offer "Remove from table" and "Sub-requirement", and the matrix SHALL have a hierarchy toggle. Removed rows and the toggle are view state of the editor and SHALL NOT be written to the model or a file.

- Satisfied by: MatrixTables, RequirementsPage

1.28.1 **RQE-28.1 RemoveFromTable** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::MatrixRowActions::RemoveFromTable -->

WHEN the user removes a row from the table THEN the requirement remains in the model and can be added back

1.29 **RQE-29 ConfigurationsTable** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ConfigurationsTable -->

A configurations table SHALL list configurable attributes and variations, one row per feature path. Choosing the variant of a variation for the usage SHALL write the redefinition to the model at once.

- Satisfied by: MatrixTables, RequirementsModel, RequirementsHost, BehaviourEdits

1.29.1 **RQE-29.1 RowsPerPath** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ConfigurationsTable::RowsPerPath -->

WHEN a usage has two variations THEN each feature path has its own row

1.30 **RQE-30 RequirementActionPalette** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementActionPalette -->

Right-clicking a requirement in the document or matrix view, or pressing the context-menu key or Shift+F10 on it, SHALL open a palette with every action on it: Add, Trace, Show in Diagram, Hide and Show children, Move up and down, Nest and Un-nest, Rename, Reveal in Model view and Delete. Items that do not apply SHALL be disabled.

- Satisfied by: RequirementsPage, RequirementsHost

1.30.1 **RQE-30.1 AddAChildFromThePalette** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementActionPalette::AddAChildFromThePalette -->

WHEN the user right-clicks requirement `MFRQ01` and chooses Add, Child requirement THEN inline inputs for id and name open and the requirement is written inside `MFRQ01` on confirm

1.30.2 **RQE-30.2 AddAnAttribute** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementActionPalette::AddAnAttribute -->

WHEN the user chooses Add, Attribute on requirement `massLimit` and enters `limit` THEN `attribute limit;` is saved inside `massLimit`

1.30.3 **RQE-30.3 Keyboard** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::RequirementActionPalette::Keyboard -->

WHEN a requirement has focus and the user presses Shift+F10 THEN the palette opens at that requirement and Escape closes it

1.31 **RQE-31 AddAndTraceMenusOfThePalette** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::AddAndTraceMenusOfThePalette -->

The palette's Add menu SHALL offer child, sibling, assume, require, subject, attribute, stakeholder and framed concern. Its Trace menu SHALL offer satisfied by, verified by and derive from, and one Remove derivation item for each derivation of the requirement.

- Satisfied by: RequirementsPage, RequirementEdits

1.31.1 **RQE-31.1 RemoveADerivation** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::AddAndTraceMenusOfThePalette::RemoveADerivation -->

WHEN the user opens the palette of a requirement that is derived from `R1` and chooses Remove derivation from `R1` THEN the derivation is removed in one undoable step and both requirements stay

1.32 **RQE-32 HideAndShowChildren** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::HideAndShowChildren -->

Hide children and Show children SHALL hide and reveal the nested requirements of a requirement in the view only; nothing SHALL be written to the model or a file.

- Satisfied by: RequirementsPage

1.32.1 **RQE-32.1 HideChildren** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::HideAndShowChildren::HideChildren -->

WHEN the user chooses Hide children on a requirement that owns two requirements THEN the two are not shown and the `.sysml` text is unchanged

1.33 **RQE-33 TreeLinesAndSpacing** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::TreeLinesAndSpacing -->

Nesting in the document view SHALL be shown with tree lines (branch, elbow and continuing vertical lines), 16 px per level, with no expand markers. The number, ID and title SHALL be 6 px apart and the description SHALL be aligned under the ID.

- Satisfied by: RequirementsPage

1.33.1 **RQE-33.1 NestedRequirements** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::TreeLinesAndSpacing::NestedRequirements -->

WHEN `MFRQ01` owns two requirements THEN they are drawn one level in, with a branch line to the first and an elbow line to the last

1.34 **RQE-34 StatusTintAndLegend** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::StatusTintAndLegend -->

The trace status of a requirement SHALL be shown as a light tint over its whole block (title row and text) with a 3 px left border flush to the list's left edge: red when not satisfied, amber when partly satisfied, blue when satisfied without verification, and none when covered. There SHALL be no separate "not satisfied" label. A legend panel SHALL explain the colours and be collapsible.

- Satisfied by: RequirementsPage, RequirementsModel

1.34.1 **RQE-34.1 NotSatisfied** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::StatusTintAndLegend::NotSatisfied -->

WHEN a requirement has no satisfy relationship THEN its title row and text have the red tint and left border

1.34.2 **RQE-34.2 Covered** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::StatusTintAndLegend::Covered -->

WHEN a requirement is satisfied and verified THEN it has no tint and no left border

1.35 **RQE-35 ScenariosInTheDocument** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ScenariosInTheDocument -->

The document view and its Markdown export SHALL show each verification case that stands inside a requirement below that requirement, with its number, name, text, method and the test that it names. In the editor its text SHALL be editable. A verification case that stands elsewhere SHALL be named under "Verified by", as before, and one that is shown as a scenario SHALL NOT be named there again.

- Satisfied by: RequirementsModel, RequirementsHost, RequirementsPage, RequirementsTools

1.35.1 **RQE-35.1 ReadAScenario** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ScenariosInTheDocument::ReadAScenario -->

WHEN a requirement owns a verification case with the text "WHEN an unknown option is given THEN the exit code is 2" THEN the page and the exported file show this text below the requirement, with the method and the name of the test

1.35.2 **RQE-35.2 CaseInAnotherPackage** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::ScenariosInTheDocument::CaseInAnotherPackage -->

WHEN a verification case in another package verifies the requirement THEN only its name stands under "Verified by"

1.36 **RQE-36 StatusAndReasonInTheDocument** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::StatusAndReasonInTheDocument -->

The document view and its Markdown export SHALL show, for each requirement that has them, the status of its `StatusInfo`, the text of its `Rationale` and `Issue`, and the values of the attributes that its type declares. A requirement that has none of them SHALL look as before.

- Satisfied by: RequirementsModel, RequirementsHost, RequirementsTools, RequirementsPage

1.36.1 **RQE-36.1 PlannedRequirement** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::StatusAndReasonInTheDocument::PlannedRequirement -->

WHEN a requirement has the status `open` and a rationale THEN its heading says "open" and the reason stands below its text, in the editor and in the exported file

1.36.2 **RQE-36.2 ReasonOfADecision** (requirement) <!-- qn: ReqRequirementsEditor::RequirementsEditorCapability::StatusAndReasonInTheDocument::ReasonOfADecision -->

WHEN the document shows a decision with a rationale THEN the choice and the reason can both be read, and the requirements that follow from it are named
