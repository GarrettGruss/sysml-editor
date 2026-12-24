package ReqRequirementsEditor {
    private import Arch::*;
    requirement <'RQE'> RequirementsEditorCapability {
        doc /* The requirements document and verification matrix editor. */
        @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'RQE-01'> RequirementsEditorViews {
            doc /* The extension SHALL provide a requirements editor that shows the requirement definitions and usages of a selected scope (a package or a file) in two views, Matrix and Document, switched with tabs. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirements editor views"; }
            @Status { value = "implemented"; }
            requirement <'RQE-01.1'> OpenForAPackage {
                doc /* WHEN the user runs "Open Requirements Editor" on package `VehicleRequirements` THEN the editor shows each requirement in that package and its nested packages */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirements editor views: Open for a package"; }
            }
        }
        requirement <'RQE-02'> EditRequirementProperties {
            doc /* The user SHALL be able to edit a requirement's id (short name), name, and documentation text in the requirements editor; each edit SHALL modify the corresponding SysML text. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Edit requirement properties"; }
            @Status { value = "implemented"; }
            requirement <'RQE-02.1'> EditText {
                // A comment cannot hold a star followed by a slash, so where the source text has them here a backslash stands between them.
                doc /* WHEN the user changes the text of requirement `<'R1'> massLimit` to "Vehicle mass shall not exceed 2000 kg" THEN the `doc /* ... *\/` comment of that requirement in the `.sysml` file contains the new text */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Edit requirement properties: Edit text"; }
            }
        }
        requirement <'RQE-03'> CreateAndDeleteRequirements {
            doc /* The user SHALL be able to add a new requirement usage to the current scope and delete an existing requirement, with changes applied to the SysML text. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Create and delete requirements"; }
            @Status { value = "implemented"; }
            requirement <'RQE-03.1'> AddRequirement {
                doc /* WHEN the user clicks "+ requirement" and enters id `R2` and name `rangeReq` THEN `requirement <'R2'> rangeReq;` is inserted into the scope package */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Create and delete requirements: Add requirement"; }
            }
        }
        requirement <'RQE-04'> SatisfyRelationships {
            doc /* The user SHALL be able to view, add, and remove `satisfy` relationships between a requirement and model elements from the requirements editor. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Satisfy relationships"; }
            @Status { value = "implemented"; }
            requirement <'RQE-04.1'> AddSatisfy {
                doc /* WHEN the user adds a satisfy relationship from requirement `massLimit` to part `vehicle` THEN a `satisfy massLimit by vehicle;` declaration is added to the model and the status of the requirement updates */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Satisfy relationships: Add satisfy"; }
            }
        }
        requirement <'RQE-05'> VerifyRelationships {
            doc /* The user SHALL be able to view, add, and remove verification of a requirement. Because SysML v2 allows `verify` only inside a verification case, adding one SHALL require choosing an existing verification case or creating a new one, and SHALL place the `verify` statement in that case's objective. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Verify relationships"; }
            @Status { value = "implemented"; }
            requirement <'RQE-05.1'> AddVerifyToAnExistingCase {
                doc /* WHEN the user adds verification of `massLimit` and picks verification case `weighVehicle` THEN `verify massLimit;` is added inside the objective of `weighVehicle`, and the status of the requirement updates */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Verify relationships: Add verify to an existing case"; }
            }
            requirement <'RQE-05.2'> NoVerificationCaseExists {
                doc /* WHEN the user adds verification of `massLimit` and no verification case exists THEN the user is asked to name a new verification case, which is created containing the `verify` statement */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Verify relationships: No verification case exists"; }
            }
        }
        requirement <'RQE-06'> DerivationRelationships {
            doc /* The user SHALL be able to view, add, and remove derivation between requirements. Derivation SHALL be written as a `#derivation connection` with `#original` and `#derive` ends, as defined by the standard `RequirementDerivation` library, and the import of that library SHALL be added if it is missing. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Derivation relationships"; }
            @Status { value = "implemented"; }
            requirement <'RQE-06.1'> AddDerivation {
                doc /* WHEN the user marks `chassisMass` as derived from `massLimit` THEN the model gains `#derivation connection { end #original ::> massLimit; end #derive ::> chassisMass; }` and an import of `RequirementDerivation` if absent, and the file parses without errors */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Derivation relationships: Add derivation"; }
            }
        }
        requirement <'RQE-07'> NavigationAndConsistency {
            doc /* Selecting a requirement in the editor SHALL be able to reveal it in the tree, text, and diagrams; edits made elsewhere SHALL be reflected in the open requirements editor. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Navigation and consistency"; }
            @Status { value = "implemented"; }
            requirement <'RQE-07.1'> ExternalEdit {
                doc /* WHEN a requirement name is changed in the text editor THEN the open requirements editor shows the new name */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Navigation and consistency: External edit"; }
            }
        }
        requirement <'RQE-08'> DocumentViewOfRequirements {
            doc /* The requirements editor SHALL offer a document view, alongside the verification matrix, that renders a package as a structured specification document: title block, generated table of contents, numbered sections and subsections, prose paragraphs, requirement items, and appendices. The document SHALL be a projection of SysML v2 text only; no separate document file SHALL be stored. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document view of requirements"; }
            @Status { value = "implemented"; }
            requirement <'RQE-08.1'> OpenDocumentView {
                doc /* WHEN the user switches the requirements editor for package `VehicleSpec` to Document view THEN the package renders as a document with a table of contents listing its nested packages as numbered sections */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document view of requirements: Open document view"; }
            }
        }
        requirement <'RQE-09'> DocumentSectionsAreSysMLPackages {
            doc /* In the document view, each nested package of the root package SHALL be a section whose heading is the package's name, with nesting depth setting the heading level. The `doc` and `comment` elements owned by a package SHALL be its prose paragraphs in source order, requirement definitions and usages SHALL be requirement items (short-name id, name, documentation text), and other owned elements SHALL appear as a compact model-elements listing. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document sections are SysML packages"; }
            @Status { value = "implemented"; }
            requirement <'RQE-09.1'> SectionContent {
                // A comment cannot hold a star followed by a slash, so where the source text has them here a backslash stands between them.
                doc /* WHEN package `'Performance Requirements'` contains `doc /* Scope of performance. *\/`, `requirement <'R3'> accel;`, and `part def TestRig;` THEN its section shows the heading "Performance Requirements", the paragraph, the requirement item R3 accel, and TestRig in a model-elements listing */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document sections are SysML packages: Section content"; }
            }
        }
        requirement <'RQE-10'> DocumentMetadataAnnotations {
            doc /* Document-only information SHALL be expressed with SysML v2 metadata from a library package shipped with the extension: `DocumentRoot` (title, version) on the root package, and `Appendix` on packages that render as appendices after all sections. Without `DocumentRoot`, the title SHALL default to the package name. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document metadata annotations"; }
            @Status { value = "implemented"; }
            requirement <'RQE-10.1'> AnnotatedSourceRendersAsDocument {
                doc /* WHEN the source is `package VehicleSpec { @DocumentRoot { title = "Vehicle SRS"; } package 'Performance Requirements' { requirement <'R3'> accel; } package Glossary { @Appendix; } }` THEN the document title is "Vehicle SRS", section 1 is "Performance Requirements", and "Appendix A Glossary" follows the sections */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document metadata annotations: Annotated source renders as document"; }
            }
            requirement <'RQE-10.2'> UnannotatedPackage {
                doc /* WHEN a package has no document metadata THEN it still renders as a document titled with the package name, with nested packages as sections and no appendices */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document metadata annotations: Unannotated package"; }
            }
        }
        requirement <'RQE-11'> GeneratedNumberingAndTableOfContents {
            doc /* Section numbers (1, 1.1, …), appendix letters (A, B, …), and the table of contents SHALL be computed from package nesting and source order and SHALL NOT be written into the SysML text. Selecting a table of contents entry SHALL scroll to that section. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Generated numbering and table of contents"; }
            @Status { value = "implemented"; }
            requirement <'RQE-11.1'> ReorderRenumbers {
                doc /* WHEN section 3 is moved before section 2 THEN both sections are renumbered and the table of contents updates, and no numbers appear in the `.sysml` text */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Generated numbering and table of contents: Reorder renumbers"; }
            }
        }
        requirement <'RQE-12'> DocumentEditsProduceValidSysMLV2 {
            doc /* Edits in the document view SHALL be applied as SysML text edits under the model-synchronization rules. Editing a heading SHALL rename the package (using a quoted name when needed), editing a paragraph SHALL edit the `doc` or `comment` body, and adding a section, appendix, paragraph, or requirement SHALL insert the corresponding SysML declaration. Adding document metadata SHALL also insert the library import if it is missing. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document edits produce valid SysML v2"; }
            @Status { value = "implemented"; }
            requirement <'RQE-12.1'> AddSection {
                doc /* WHEN the user adds a section "Safety" after section 2 THEN `package Safety;` is inserted after the second section's package and the document shows it as section 3 */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document edits produce valid SysML v2: Add section"; }
            }
            requirement <'RQE-12.2'> HeadingWithSpaces {
                doc /* WHEN the user renames the heading "Safety" to "Functional Safety" THEN the package declaration becomes `package 'Functional Safety'` and references and diagram files are updated */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document edits produce valid SysML v2: Heading with spaces"; }
            }
            requirement <'RQE-12.3'> AddAppendix {
                doc /* WHEN the user adds an appendix "Glossary" to a file that does not import the document metadata library THEN `package Glossary { @Appendix; }` and the library import are inserted, and the file parses without errors */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document edits produce valid SysML v2: Add appendix"; }
            }
        }
        requirement <'RQE-13'> CommentTerminatorInParagraphs {
            // A comment cannot hold a star followed by a slash; in this text 'star-slash' names that pair and 'star-backslash-slash' names the pair with a backslash between.
            doc /* SysML v2 comments cannot contain `star-slash` and define no escape for it. Paragraph text containing `star-slash` SHALL be stored as `star-backslash-slash`, a convention of this extension, and SHALL be shown as `star-slash` in the document view. The stored text SHALL remain valid SysML v2. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Comment terminator in paragraphs"; }
            @Status { value = "implemented"; }
            requirement <'RQE-13.1'> ParagraphWithCommentTerminator {
                // A comment cannot hold a star followed by a slash; in this text 'star-slash' names that pair and 'star-backslash-slash' names the pair with a backslash between.
                doc /* WHEN the user types a paragraph containing `star-slash` THEN the resulting SysML text still parses, the `.sysml` file contains `star-backslash-slash` at that position, and the document view shows `star-slash` */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Comment terminator in paragraphs: Paragraph with comment terminator"; }
            }
        }
        requirement <'RQE-14'> SectionReorderAndDelete {
            doc /* Reordering sections in the table of contents SHALL move the package declaration in the text, and deleting a section SHALL delete its package after confirmation. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Section reorder and delete"; }
            @Status { value = "implemented"; }
            requirement <'RQE-14.1'> MoveSection {
                doc /* WHEN the user drags section 3 above section 2 in the table of contents THEN the third section's package declaration now precedes the second's in the text */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Section reorder and delete: Move section"; }
            }
            requirement <'RQE-14.2'> DeleteSection {
                doc /* WHEN the user deletes section "Safety" and confirms THEN its package and contents are removed from the text and the following sections are renumbered */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Section reorder and delete: Delete section"; }
            }
        }
        requirement <'RQE-15'> ProseFormatting {
            doc /* Paragraph bodies SHALL support a limited Markdown subset (emphasis, inline code, bulleted and numbered lists, links) for rendering in the document view, while being stored as plain SysML comment text. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Prose formatting"; }
            @Status { value = "implemented"; }
            requirement <'RQE-15.1'> ListInParagraph {
                doc /* WHEN a `doc` body contains lines beginning with `- ` THEN the document view renders them as a bulleted list */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Prose formatting: List in paragraph"; }
            }
        }
        requirement <'RQE-16'> DocumentLayoutDefault {
            doc /* The requirements editor SHALL open a package or requirement definition as a document: the owner as a heading, each requirement as a sub-heading `<id> : <name>`, its text as a paragraph, and its satisfy and verify status as a tint and a trace line. Every part SHALL be editable in place with the same model edits and conflict detection as before. A plain package with no annotations SHALL render this way. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document layout default"; }
            @Status { value = "implemented"; }
            requirement <'RQE-16.1'> OpenAPlainPackage {
                doc /* WHEN the user opens `MiningFrigateRequirementsDef` with no `DocumentAnnotations` THEN it shows as a heading with `MFRQ01 : OreExtractionEfficiencyRequirement` and its text below */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document layout default: Open a plain package"; }
            }
            requirement <'RQE-16.2'> EditInPlace {
                doc /* WHEN the user edits the paragraph of a requirement THEN the `doc` of that requirement is rewritten at once */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Document layout default: Edit in place"; }
            }
        }
        requirement <'RQE-17'> InlineAdd {
            doc /* Each section SHALL end with an inline "+ requirement" control. The Add Requirement bar SHALL be removed. Requirements SHALL have no inline add handles; adding to a requirement uses its action palette. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Inline add"; }
            @Status { value = "implemented"; }
            requirement <'RQE-17.1'> AddAtTheEnd {
                doc /* WHEN the user clicks "+ requirement" in a section THEN inline inputs for id and name open and the requirement is written on confirm */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Inline add: Add at the end"; }
            }
        }
        requirement <'RQE-18'> RequirementHierarchy {
            doc /* A requirement that owns requirements SHALL be a heading with its requirements as sub-headings at any depth. Numbers SHALL be computed from nesting and order and never stored. The TOC SHALL include requirement headings. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement hierarchy"; }
            @Status { value = "implemented"; }
            requirement <'RQE-18.1'> NestedNumbering {
                doc /* WHEN `MFRQ01` owns two requirements THEN they are numbered 1.1 and 1.2 and no number appears in the text */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement hierarchy: Nested numbering"; }
            }
        }
        requirement <'RQE-19'> RightClickPaletteWithGhost {
            doc /* Right-clicking the background or the space between two items SHALL open a palette at the pointer with Requirement, Child Requirement, and Package. Choosing one SHALL show a ghost following the pointer and open a gap with live shifting at each allowed position, including the nesting level. Disallowed positions SHALL show no gap. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Right-click palette with ghost"; }
            @Status { value = "implemented"; }
            requirement <'RQE-19.1'> PackageInARequirement {
                doc /* WHEN the user moves a Package ghost over a requirement THEN no gap opens there */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Right-click palette with ghost: Package in a requirement"; }
            }
        }
        requirement <'RQE-20'> ConfirmAPlacedRequirement {
            doc /* A click SHALL confirm the position and open inline inputs for id and name; the SysML SHALL be written once they are confirmed (model edit, saved at once). Escape SHALL cancel at any point and write nothing. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Confirm a placed requirement"; }
            @Status { value = "implemented"; }
            requirement <'RQE-20.1'> ChildRequirement {
                doc /* WHEN the user chooses Child Requirement and clicks the gap below `MFRQ01` THEN the new requirement is written inside the body of `MFRQ01` */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Confirm a placed requirement: Child requirement"; }
            }
            requirement <'RQE-20.2'> Escape {
                doc /* WHEN the user presses Escape after the click THEN nothing is written */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Confirm a placed requirement: Escape"; }
            }
        }
        requirement <'RQE-21'> ReorderAndNestByDragging {
            doc /* Dragging a requirement SHALL use the same ghost and live gaps. Dropping between items SHALL move the declaration with its leading comments (model edit, saved at once, undoable); dropping onto a requirement SHALL nest it, creating `{ }` if needed; dragging out SHALL un-nest. A move that would change what a name resolves to SHALL be refused with a reason. "Move up" and "Move down" SHALL be available from the keyboard and menu. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Reorder and nest by dragging"; }
            @Status { value = "implemented"; }
            requirement <'RQE-21.1'> Reorder {
                doc /* WHEN the user drops `MFRQ02` above `MFRQ01` THEN the declaration of `MFRQ02` is moved above in the text with its comments */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Reorder and nest by dragging: Reorder"; }
            }
            requirement <'RQE-21.2'> RefusedMove {
                doc /* WHEN a move would change what a name resolves to THEN it is refused with a reason */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Reorder and nest by dragging: Refused move"; }
            }
        }
        requirement <'RQE-22'> VerificationMatrix {
            doc /* The requirements editor SHALL provide a verification matrix with one row per requirement, hierarchical and numbered, and columns for id and name, satisfied by, verification method, verified by, and status. The matrix SHALL be derived from the model. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Verification matrix"; }
            @Status { value = "implemented"; }
            requirement <'RQE-22.1'> Rows {
                doc /* WHEN a package has nested requirements THEN rows are numbered and nested like the document */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Verification matrix: Rows"; }
            }
        }
        requirement <'RQE-23'> MatrixCells {
            doc /* The method SHALL be read from `VerificationMethod` metadata on the verification case (inspect, analyze, demo, test). Cells SHALL link to their declaration. The matrix SHALL be read-only, except that a row's action palette adds `satisfy`, `verify`, a derivation or a sub-requirement and deletes the requirement, and that a satisfying element or verification case in a cell can be removed. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Matrix cells"; }
            @Status { value = "implemented"; }
            requirement <'RQE-23.1'> MethodFromMetadata {
                doc /* WHEN a verification case has `@VerificationMethod { kind = VerificationMethodKind::test; }` and verifies `MFRQ01` THEN the row of `MFRQ01` shows method "test" and the case as verified by */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Matrix cells: Method from metadata"; }
            }
            requirement <'RQE-23.2'> AddSatisfyFromARow {
                doc /* WHEN the user right-clicks a row, chooses "Satisfied by…" and picks an element THEN a `satisfy` statement is written at once */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Matrix cells: Add satisfy from a row"; }
            }
        }
        requirement <'RQE-24'> MatrixStatusAndCoverage {
            doc /* Status SHALL be one of "open", "not satisfied", "partly satisfied", "no verification", "no method", or "covered". "No method" SHALL be a satisfied and verified requirement that has a verification case inside it which names no `VerificationMethod`, on itself or on its definition, or of whose verification cases none names one; it SHALL count as a gap. A requirement whose `StatusInfo` says `open`, on itself or on the nearest owner with a status, SHALL be "open" and SHALL count neither as covered nor as a gap; so SHALL a requirement definition without a status, its own or an owner's, of which every usage is open, with what it owns (one with some usages open does not count the open ones, and one without usages is unchanged). The document, the export and the tools SHALL give the same status. A child SHALL count its parent's `satisfy` and `verify`, a requirement usage SHALL count the `verify` of its definition unless it redefines or subsets another requirement or adds a constraint, a concern, a nested requirement, an attribute value or text of its own (then it is a different claim), and a requirement definition (with the requirements it owns) SHALL count as satisfied only when every usage of it is satisfied. A coverage summary and filters for the gaps SHALL be shown. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Matrix status and coverage"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'RQE-24.1'> InheritedSatisfy {
                doc /* WHEN a parent requirement is satisfied and its child has no own `satisfy` THEN the child is not shown as "not satisfied" */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Matrix status and coverage: Inherited satisfy"; }
            }
            requirement <'RQE-24.6'> VerificationOfTheDefinition {
                doc /* WHEN a verification case verifies requirement definition `D`, usage `u1 : D` has no content of its own and usage `u2 : D` has its own `doc` THEN `u1` is shown as verified by the case, and `u2` as "no verification" */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Matrix status and coverage: Verification of the definition"; }
            }
            requirement <'RQE-24.2'> FilterGaps {
                doc /* WHEN the user filters for "no verification" THEN only those rows are shown */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Matrix status and coverage: Filter gaps"; }
            }
            requirement <'RQE-24.3'> CaseWithoutAMethod {
                doc /* WHEN a satisfied requirement has one verification case and it names no method THEN the requirement is shown as "no method" and not as "covered" */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Matrix status and coverage: Case without a method"; }
            }
            requirement <'RQE-24.4'> OpenRequirement {
                doc /* WHEN a capability has 12 satisfied requirements and one with the status `open` that nothing satisfies THEN the open one is shown as "open", the capability is not "partly satisfied" because of it, and the summary counts it separately */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Matrix status and coverage: Open requirement"; }
            }
            requirement <'RQE-24.5'> OneScenarioWithoutAMethod {
                doc /* WHEN a satisfied requirement has two verification cases inside it and one of them names no method THEN the requirement is shown as "no method", also when a case in another package names one */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Matrix status and coverage: One scenario without a method"; }
            }
        }
        requirement <'RQE-25'> MatrixExport {
            doc /* The matrix SHALL be exportable as CSV and Markdown with the same rows and columns. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Matrix export"; }
            @Status { value = "implemented"; }
            requirement <'RQE-25.1'> ExportCSV {
                doc /* WHEN the user chooses export as CSV THEN a CSV file with one row per requirement is written to the chosen path */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Matrix export: Export CSV"; }
            }
        }
        requirement <'RQE-26'> TraceLine {
            doc /* Each requirement in the document view SHALL have a trace line that names its satisfying elements and its verification cases, or says that there are none yet. Results SHALL NOT be part of it. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Trace line"; }
            @Status { value = "implemented"; }
            requirement <'RQE-26.1'> ReadTheTraceLine {
                doc /* WHEN `MFRQ01` is satisfied by a part and verified by a case THEN the line below its text names both */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Trace line: Read the trace line"; }
            }
        }
        requirement <'RQE-27'> RequirementConstraintsStakeholdersAndConcerns {
            doc /* The requirements editor SHALL create and remove `require constraint`, `assume constraint`, `stakeholder` (picking an existing part usage) and `frame concern` members, shown in compartments. The document view SHALL add all four from the action palette of the requirement. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement constraints, stakeholders and concerns"; }
            @Status { value = "implemented"; }
            requirement <'RQE-27.1'> AddStakeholder {
                doc /* WHEN the user picks part usage `owner` for a requirement THEN a `stakeholder` member referencing it is saved */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement constraints, stakeholders and concerns: Add stakeholder"; }
            }
            requirement <'RQE-27.2'> InvalidReference {
                doc /* WHEN the picked element is not a part usage THEN it is refused with a message */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement constraints, stakeholders and concerns: Invalid reference"; }
            }
        }
        requirement <'RQE-28'> MatrixRowActions {
            doc /* The action palette of a matrix row SHALL offer "Remove from table" and "Sub-requirement", and the matrix SHALL have a hierarchy toggle. Removed rows and the toggle are view state of the editor and SHALL NOT be written to the model or a file. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Matrix row actions"; }
            @Status { value = "implemented"; }
            requirement <'RQE-28.1'> RemoveFromTable {
                doc /* WHEN the user removes a row from the table THEN the requirement remains in the model and can be added back */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Matrix row actions: Remove from table"; }
            }
        }
        requirement <'RQE-29'> ConfigurationsTable {
            doc /* A configurations table SHALL list configurable attributes and variations, one row per feature path. Choosing the variant of a variation for the usage SHALL write the redefinition to the model at once. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Configurations table"; }
            @Status { value = "implemented"; }
            requirement <'RQE-29.1'> RowsPerPath {
                doc /* WHEN a usage has two variations THEN each feature path has its own row */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Configurations table: Rows per path"; }
            }
        }
        requirement <'RQE-30'> RequirementActionPalette {
            doc /* Right-clicking a requirement in the document or matrix view, or pressing the context-menu key or Shift+F10 on it, SHALL open a palette with every action on it: Add, Trace, Show in Diagram, Hide and Show children, Move up and down, Nest and Un-nest, Rename, Reveal in Model view and Delete. Items that do not apply SHALL be disabled. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement action palette"; }
            @Status { value = "implemented"; }
            requirement <'RQE-30.1'> AddAChildFromThePalette {
                doc /* WHEN the user right-clicks requirement `MFRQ01` and chooses Add, Child requirement THEN inline inputs for id and name open and the requirement is written inside `MFRQ01` on confirm */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement action palette: Add a child from the palette"; }
            }
            requirement <'RQE-30.2'> AddAnAttribute {
                doc /* WHEN the user chooses Add, Attribute on requirement `massLimit` and enters `limit` THEN `attribute limit;` is saved inside `massLimit` */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement action palette: Add an attribute"; }
            }
            requirement <'RQE-30.3'> Keyboard {
                doc /* WHEN a requirement has focus and the user presses Shift+F10 THEN the palette opens at that requirement and Escape closes it */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Requirement action palette: Keyboard"; }
            }
        }
        requirement <'RQE-31'> AddAndTraceMenusOfThePalette {
            doc /* The palette's Add menu SHALL offer child, sibling, assume, require, subject, attribute, stakeholder and framed concern. Its Trace menu SHALL offer satisfied by, verified by and derive from, and one Remove derivation item for each derivation of the requirement. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Add and Trace menus of the palette"; }
            @Status { value = "implemented"; }
            requirement <'RQE-31.1'> RemoveADerivation {
                doc /* WHEN the user opens the palette of a requirement that is derived from `R1` and chooses Remove derivation from `R1` THEN the derivation is removed in one undoable step and both requirements stay */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Add and Trace menus of the palette: Remove a derivation"; }
            }
        }
        requirement <'RQE-32'> HideAndShowChildren {
            doc /* Hide children and Show children SHALL hide and reveal the nested requirements of a requirement in the view only; nothing SHALL be written to the model or a file. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Hide and show children"; }
            @Status { value = "implemented"; }
            requirement <'RQE-32.1'> HideChildren {
                doc /* WHEN the user chooses Hide children on a requirement that owns two requirements THEN the two are not shown and the `.sysml` text is unchanged */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Hide and show children: Hide children"; }
            }
        }
        requirement <'RQE-33'> TreeLinesAndSpacing {
            doc /* Nesting in the document view SHALL be shown with tree lines (branch, elbow and continuing vertical lines), 16 px per level, with no expand markers. The number, ID and title SHALL be 6 px apart and the description SHALL be aligned under the ID. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Tree lines and spacing"; }
            @Status { value = "implemented"; }
            requirement <'RQE-33.1'> NestedRequirements {
                doc /* WHEN `MFRQ01` owns two requirements THEN they are drawn one level in, with a branch line to the first and an elbow line to the last */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Tree lines and spacing: Nested requirements"; }
            }
        }
        requirement <'RQE-34'> StatusTintAndLegend {
            doc /* The trace status of a requirement SHALL be shown as a light tint over its whole block (title row and text) with a 3 px left border flush to the list's left edge: red when not satisfied, amber when partly satisfied, blue when satisfied without verification, and none when covered. There SHALL be no separate "not satisfied" label. A legend panel SHALL explain the colours and be collapsible. */
            @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Status tint and legend"; }
            @Status { value = "implemented"; }
            requirement <'RQE-34.1'> NotSatisfied {
                doc /* WHEN a requirement has no satisfy relationship THEN its title row and text have the red tint and left border */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Status tint and legend: Not satisfied"; }
            }
            requirement <'RQE-34.2'> Covered {
                doc /* WHEN a requirement is satisfied and verified THEN it has no tint and no left border */
                @SpecRef { spec = "openspec/specs/requirements-editor/spec.md"; title = "Status tint and legend: Covered"; }
            }
        }
        requirement <'RQE-35'> ScenariosInTheDocument {
            doc /* The document view and its Markdown export SHALL show each verification case that stands inside a requirement below that requirement, with its number, name, text, method and the test that it names. In the editor its text SHALL be editable. A verification case that stands elsewhere SHALL be named under "Verified by", as before, and one that is shown as a scenario SHALL NOT be named there again. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Scenarios in the document"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'RQE-35.1'> ReadAScenario {
                doc /* WHEN a requirement owns a verification case with the text "WHEN an unknown option is given THEN the exit code is 2" THEN the page and the exported file show this text below the requirement, with the method and the name of the test */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Scenarios in the document: Read a scenario"; }
            }
            requirement <'RQE-35.2'> CaseInAnotherPackage {
                doc /* WHEN a verification case in another package verifies the requirement THEN only its name stands under "Verified by" */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Scenarios in the document: Case in another package"; }
            }
        }
        requirement <'RQE-36'> StatusAndReasonInTheDocument {
            doc /* The document view and its Markdown export SHALL show, for each requirement that has them, the status of its `StatusInfo`, the text of its `Rationale` and `Issue`, and the values of the attributes that its type declares. A requirement that has none of them SHALL look as before. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Status and reason in the document"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'RQE-36.1'> PlannedRequirement {
                doc /* WHEN a requirement has the status `open` and a rationale THEN its heading says "open" and the reason stands below its text, in the editor and in the exported file */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Status and reason in the document: Planned requirement"; }
            }
            requirement <'RQE-36.2'> ReasonOfADecision {
                doc /* WHEN the document shows a decision with a rationale THEN the choice and the reason can both be read, and the requirements that follow from it are named */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/requirements-editor/spec.md"; title = "Status and reason in the document: Reason of a decision"; }
            }
        }
    }
    satisfy RequirementsEditorCapability::RequirementsEditorViews by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::RequirementsEditorViews by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::EditRequirementProperties by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::EditRequirementProperties by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::CreateAndDeleteRequirements by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::CreateAndDeleteRequirements by ExtensionHostStructure::ModelService;
    satisfy RequirementsEditorCapability::CreateAndDeleteRequirements by RustCoreEditStructure::PlanCore;
    satisfy RequirementsEditorCapability::SatisfyRelationships by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::SatisfyRelationships by RustCoreEditStructure::RelationEdits;
    satisfy RequirementsEditorCapability::VerifyRelationships by RustCoreEditStructure::RequirementEdits;
    satisfy RequirementsEditorCapability::VerifyRelationships by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::DerivationRelationships by RustCoreEditStructure::RequirementEdits;
    satisfy RequirementsEditorCapability::DerivationRelationships by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::NavigationAndConsistency by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::NavigationAndConsistency by ExtensionHostStructure::ModelMirror;
    satisfy RequirementsEditorCapability::DocumentViewOfRequirements by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::DocumentSectionsAreSysMLPackages by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::DocumentMetadataAnnotations by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::DocumentMetadataAnnotations by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::GeneratedNumberingAndTableOfContents by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::GeneratedNumberingAndTableOfContents by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::DocumentEditsProduceValidSysMLV2 by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::DocumentEditsProduceValidSysMLV2 by RustCoreEditStructure::RequirementEdits;
    satisfy RequirementsEditorCapability::CommentTerminatorInParagraphs by ExtensionHostStructure::SharedFormat;
    satisfy RequirementsEditorCapability::CommentTerminatorInParagraphs by RustCoreEditStructure::PlanCore;
    satisfy RequirementsEditorCapability::SectionReorderAndDelete by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::SectionReorderAndDelete by RustCoreEditStructure::RenameMove;
    satisfy RequirementsEditorCapability::ProseFormatting by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::DocumentLayoutDefault by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::DocumentLayoutDefault by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::InlineAdd by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::InlineAdd by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::RequirementHierarchy by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::RequirementHierarchy by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::RightClickPaletteWithGhost by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::ConfirmAPlacedRequirement by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::ConfirmAPlacedRequirement by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::ReorderAndNestByDragging by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::ReorderAndNestByDragging by RustCoreEditStructure::RenameMove;
    satisfy RequirementsEditorCapability::VerificationMatrix by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::VerificationMatrix by RequirementsWebviewStructure::MatrixTables;
    satisfy RequirementsEditorCapability::MatrixCells by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::MatrixCells by RequirementsWebviewStructure::MatrixTables;
    satisfy RequirementsEditorCapability::MatrixStatusAndCoverage by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::MatrixStatusAndCoverage by RequirementsWebviewStructure::MatrixTables;
    satisfy RequirementsEditorCapability::MatrixStatusAndCoverage by RustCoreEditStructure::RequirementsTools;
    satisfy RequirementsEditorCapability::MatrixExport by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::MatrixExport by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::TraceLine by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::TraceLine by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::RequirementConstraintsStakeholdersAndConcerns by RustCoreEditStructure::RequirementEdits;
    satisfy RequirementsEditorCapability::RequirementConstraintsStakeholdersAndConcerns by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::MatrixRowActions by RequirementsWebviewStructure::MatrixTables;
    satisfy RequirementsEditorCapability::MatrixRowActions by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::ConfigurationsTable by RequirementsWebviewStructure::MatrixTables;
    satisfy RequirementsEditorCapability::ConfigurationsTable by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::ConfigurationsTable by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::ConfigurationsTable by RustCoreEditStructure::BehaviourEdits;
    satisfy RequirementsEditorCapability::RequirementActionPalette by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::RequirementActionPalette by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::AddAndTraceMenusOfThePalette by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::AddAndTraceMenusOfThePalette by RustCoreEditStructure::RequirementEdits;
    satisfy RequirementsEditorCapability::HideAndShowChildren by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::TreeLinesAndSpacing by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::StatusTintAndLegend by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::StatusTintAndLegend by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::ScenariosInTheDocument by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::ScenariosInTheDocument by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::ScenariosInTheDocument by RequirementsWebviewStructure::RequirementsPage;
    satisfy RequirementsEditorCapability::ScenariosInTheDocument by RustCoreEditStructure::RequirementsTools;
    satisfy RequirementsEditorCapability::StatusAndReasonInTheDocument by ExtensionHostStructure::RequirementsModel;
    satisfy RequirementsEditorCapability::StatusAndReasonInTheDocument by ExtensionHostStructure::RequirementsHost;
    satisfy RequirementsEditorCapability::StatusAndReasonInTheDocument by RustCoreEditStructure::RequirementsTools;
    satisfy RequirementsEditorCapability::StatusAndReasonInTheDocument by RequirementsWebviewStructure::RequirementsPage;
    // derived from 28 of 36 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy RequirementsEditorCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 24 of 36 requirements (leaves of RequirementsWebview satisfy them); not a judgement of its own
    satisfy RequirementsEditorCapability by RequirementsWebviewStructure::RequirementsWebview;
    // derived from 14 of 36 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy RequirementsEditorCapability by RustCoreStructure::RustCore;
}
