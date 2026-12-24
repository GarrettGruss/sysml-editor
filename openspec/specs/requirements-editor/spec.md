# requirements-editor Specification

## Purpose
The requirements document and verification matrix editor.

## Requirements

### Requirement: Requirements editor views
The extension SHALL provide a requirements editor that shows the requirement definitions and usages of a selected scope (a package or a file) in two views, Matrix and Document, switched with tabs.

#### Scenario: Open for a package
- **WHEN** the user runs "Open Requirements Editor" on package `VehicleRequirements`
- **THEN** the editor shows each requirement in that package and its nested packages

### Requirement: Edit requirement properties
The user SHALL be able to edit a requirement's id (short name), name, and documentation text in the requirements editor; each edit SHALL modify the corresponding SysML text.

#### Scenario: Edit text
- **WHEN** the user changes the text of requirement `<'R1'> massLimit` to "Vehicle mass shall not exceed 2000 kg"
- **THEN** the `doc /* ... */` comment of that requirement in the `.sysml` file contains the new text

### Requirement: Create and delete requirements
The user SHALL be able to add a new requirement usage to the current scope and delete an existing requirement, with changes applied to the SysML text.

#### Scenario: Add requirement
- **WHEN** the user clicks "+ requirement" and enters id `R2` and name `rangeReq`
- **THEN** `requirement <'R2'> rangeReq;` is inserted into the scope package

### Requirement: Satisfy relationships
The user SHALL be able to view, add, and remove `satisfy` relationships between a requirement and model elements from the requirements editor.

#### Scenario: Add satisfy
- **WHEN** the user adds a satisfy relationship from requirement `massLimit` to part `vehicle`
- **THEN** a `satisfy massLimit by vehicle;` declaration is added to the model and the status of the requirement updates

### Requirement: Verify relationships
The user SHALL be able to view, add, and remove verification of a requirement. Because SysML v2 allows `verify` only inside a verification case, adding one SHALL require choosing an existing verification case or creating a new one, and SHALL place the `verify` statement in that case's objective.

#### Scenario: Add verify to an existing case
- **WHEN** the user adds verification of `massLimit` and picks verification case `weighVehicle`
- **THEN** `verify massLimit;` is added inside the objective of `weighVehicle`, and the status of the requirement updates

#### Scenario: No verification case exists
- **WHEN** the user adds verification of `massLimit` and no verification case exists
- **THEN** the user is asked to name a new verification case, which is created containing the `verify` statement

### Requirement: Derivation relationships
The user SHALL be able to view, add, and remove derivation between requirements. Derivation SHALL be written as a `#derivation connection` with `#original` and `#derive` ends, as defined by the standard `RequirementDerivation` library, and the import of that library SHALL be added if it is missing.

#### Scenario: Add derivation
- **WHEN** the user marks `chassisMass` as derived from `massLimit`
- **THEN** the model gains `#derivation connection { end #original ::> massLimit; end #derive ::> chassisMass; }` and an import of `RequirementDerivation` if absent, and the file parses without errors

### Requirement: Navigation and consistency
Selecting a requirement in the editor SHALL be able to reveal it in the tree, text, and diagrams; edits made elsewhere SHALL be reflected in the open requirements editor.

#### Scenario: External edit
- **WHEN** a requirement name is changed in the text editor
- **THEN** the open requirements editor shows the new name

### Requirement: Document view of requirements
The requirements editor SHALL offer a document view, alongside the verification matrix, that renders a package as a structured specification document: title block, generated table of contents, numbered sections and subsections, prose paragraphs, requirement items, and appendices. The document SHALL be a projection of SysML v2 text only; no separate document file SHALL be stored.

#### Scenario: Open document view
- **WHEN** the user switches the requirements editor for package `VehicleSpec` to Document view
- **THEN** the package renders as a document with a table of contents listing its nested packages as numbered sections

### Requirement: Document sections are SysML packages
In the document view, each nested package of the root package SHALL be a section whose heading is the package's name, with nesting depth setting the heading level. The `doc` and `comment` elements owned by a package SHALL be its prose paragraphs in source order, requirement definitions and usages SHALL be requirement items (short-name id, name, documentation text), and other owned elements SHALL appear as a compact model-elements listing.

#### Scenario: Section content
- **WHEN** package `'Performance Requirements'` contains `doc /* Scope of performance. */`, `requirement <'R3'> accel;`, and `part def TestRig;`
- **THEN** its section shows the heading "Performance Requirements", the paragraph, the requirement item R3 accel, and TestRig in a model-elements listing

### Requirement: Document metadata annotations
Document-only information SHALL be expressed with SysML v2 metadata from a library package shipped with the extension: `DocumentRoot` (title, version) on the root package, and `Appendix` on packages that render as appendices after all sections. Without `DocumentRoot`, the title SHALL default to the package name.

#### Scenario: Annotated source renders as document
- **WHEN** the source is `package VehicleSpec { @DocumentRoot { title = "Vehicle SRS"; } package 'Performance Requirements' { requirement <'R3'> accel; } package Glossary { @Appendix; } }`
- **THEN** the document title is "Vehicle SRS", section 1 is "Performance Requirements", and "Appendix A Glossary" follows the sections

#### Scenario: Unannotated package
- **WHEN** a package has no document metadata
- **THEN** it still renders as a document titled with the package name, with nested packages as sections and no appendices

### Requirement: Generated numbering and table of contents
Section numbers (1, 1.1, …), appendix letters (A, B, …), and the table of contents SHALL be computed from package nesting and source order and SHALL NOT be written into the SysML text. Selecting a table of contents entry SHALL scroll to that section.

#### Scenario: Reorder renumbers
- **WHEN** section 3 is moved before section 2
- **THEN** both sections are renumbered and the table of contents updates, and no numbers appear in the `.sysml` text

### Requirement: Document edits produce valid SysML v2
Edits in the document view SHALL be applied as SysML text edits under the model-synchronization rules. Editing a heading SHALL rename the package (using a quoted name when needed), editing a paragraph SHALL edit the `doc` or `comment` body, and adding a section, appendix, paragraph, or requirement SHALL insert the corresponding SysML declaration. Adding document metadata SHALL also insert the library import if it is missing.

#### Scenario: Add section
- **WHEN** the user adds a section "Safety" after section 2
- **THEN** `package Safety;` is inserted after the second section's package and the document shows it as section 3

#### Scenario: Heading with spaces
- **WHEN** the user renames the heading "Safety" to "Functional Safety"
- **THEN** the package declaration becomes `package 'Functional Safety'` and references and diagram files are updated

#### Scenario: Add appendix
- **WHEN** the user adds an appendix "Glossary" to a file that does not import the document metadata library
- **THEN** `package Glossary { @Appendix; }` and the library import are inserted, and the file parses without errors

### Requirement: Comment terminator in paragraphs
SysML v2 comments cannot contain `*/` and define no escape for it. Paragraph text containing `*/` SHALL be stored as `*\/`, a convention of this extension, and SHALL be shown as `*/` in the document view. The stored text SHALL remain valid SysML v2.

#### Scenario: Paragraph with comment terminator
- **WHEN** the user types a paragraph containing `*/`
- **THEN** the resulting SysML text still parses, the `.sysml` file contains `*\/` at that position, and the document view shows `*/`

### Requirement: Section reorder and delete
Reordering sections in the table of contents SHALL move the package declaration in the text, and deleting a section SHALL delete its package after confirmation.

#### Scenario: Move section
- **WHEN** the user drags section 3 above section 2 in the table of contents
- **THEN** the third section's package declaration now precedes the second's in the text

#### Scenario: Delete section
- **WHEN** the user deletes section "Safety" and confirms
- **THEN** its package and contents are removed from the text and the following sections are renumbered

### Requirement: Prose formatting
Paragraph bodies SHALL support a limited Markdown subset (emphasis, inline code, bulleted and numbered lists, links) for rendering in the document view, while being stored as plain SysML comment text.

#### Scenario: List in paragraph
- **WHEN** a `doc` body contains lines beginning with `- `
- **THEN** the document view renders them as a bulleted list

### Requirement: Document layout default
The requirements editor SHALL open a package or requirement definition as a document: the owner as a heading, each requirement as a sub-heading `<id> : <name>`, its text as a paragraph, and its satisfy and verify status as a tint and a trace line. Every part SHALL be editable in place with the same model edits and conflict detection as before. A plain package with no annotations SHALL render this way.

#### Scenario: Open a plain package
- **WHEN** the user opens `MiningFrigateRequirementsDef` with no `DocumentAnnotations`
- **THEN** it shows as a heading with `MFRQ01 : OreExtractionEfficiencyRequirement` and its text below

#### Scenario: Edit in place
- **WHEN** the user edits the paragraph of a requirement
- **THEN** the `doc` of that requirement is rewritten at once

### Requirement: Inline add
Each section SHALL end with an inline "+ requirement" control. The Add Requirement bar SHALL be removed. Requirements SHALL have no inline add handles; adding to a requirement uses its action palette.

#### Scenario: Add at the end
- **WHEN** the user clicks "+ requirement" in a section
- **THEN** inline inputs for id and name open and the requirement is written on confirm

### Requirement: Requirement hierarchy
A requirement that owns requirements SHALL be a heading with its requirements as sub-headings at any depth. Numbers SHALL be computed from nesting and order and never stored. The TOC SHALL include requirement headings.

#### Scenario: Nested numbering
- **WHEN** `MFRQ01` owns two requirements
- **THEN** they are numbered 1.1 and 1.2 and no number appears in the text

### Requirement: Right-click palette with ghost
Right-clicking the background or the space between two items SHALL open a palette at the pointer with Requirement, Child Requirement, and Package. Choosing one SHALL show a ghost following the pointer and open a gap with live shifting at each allowed position, including the nesting level. Disallowed positions SHALL show no gap.

#### Scenario: Package in a requirement
- **WHEN** the user moves a Package ghost over a requirement
- **THEN** no gap opens there

### Requirement: Confirm a placed requirement
A click SHALL confirm the position and open inline inputs for id and name; the SysML SHALL be written once they are confirmed (model edit, saved at once). Escape SHALL cancel at any point and write nothing.

#### Scenario: Child requirement
- **WHEN** the user chooses Child Requirement and clicks the gap below `MFRQ01`
- **THEN** the new requirement is written inside the body of `MFRQ01`

#### Scenario: Escape
- **WHEN** the user presses Escape after the click
- **THEN** nothing is written

### Requirement: Reorder and nest by dragging
Dragging a requirement SHALL use the same ghost and live gaps. Dropping between items SHALL move the declaration with its leading comments (model edit, saved at once, undoable); dropping onto a requirement SHALL nest it, creating `{ }` if needed; dragging out SHALL un-nest. A move that would change what a name resolves to SHALL be refused with a reason. "Move up" and "Move down" SHALL be available from the keyboard and menu.

#### Scenario: Reorder
- **WHEN** the user drops `MFRQ02` above `MFRQ01`
- **THEN** the declaration of `MFRQ02` is moved above in the text with its comments

#### Scenario: Refused move
- **WHEN** a move would change what a name resolves to
- **THEN** it is refused with a reason

### Requirement: Verification matrix
The requirements editor SHALL provide a verification matrix with one row per requirement, hierarchical and numbered, and columns for id and name, satisfied by, verification method, verified by, and status. The matrix SHALL be derived from the model.

#### Scenario: Rows
- **WHEN** a package has nested requirements
- **THEN** rows are numbered and nested like the document

### Requirement: Matrix cells
The method SHALL be read from `VerificationMethod` metadata on the verification case (inspect, analyze, demo, test). Cells SHALL link to their declaration. The matrix SHALL be read-only, except that a row's action palette adds `satisfy`, `verify`, a derivation or a sub-requirement and deletes the requirement, and that a satisfying element or verification case in a cell can be removed.

#### Scenario: Method from metadata
- **WHEN** a verification case has `@VerificationMethod { kind = VerificationMethodKind::test; }` and verifies `MFRQ01`
- **THEN** the row of `MFRQ01` shows method "test" and the case as verified by

#### Scenario: Add satisfy from a row
- **WHEN** the user right-clicks a row, chooses "Satisfied by…" and picks an element
- **THEN** a `satisfy` statement is written at once

### Requirement: Matrix status and coverage
Status SHALL be one of "not satisfied", "partly satisfied", "no verification", or "covered". A child SHALL count its parent's `satisfy` and `verify`, a requirement usage SHALL count the `verify` of its definition unless it redefines or subsets another requirement or adds a constraint, a concern, a nested requirement, an attribute value or text of its own (then it is a different claim), and a requirement definition (with the requirements it owns) SHALL count as satisfied only when every usage of it is satisfied. A coverage summary and filters for the gaps SHALL be shown.

#### Scenario: Inherited satisfy
- **WHEN** a parent requirement is satisfied and its child has no own `satisfy`
- **THEN** the child is not shown as "not satisfied"

#### Scenario: Verification of the definition
- **WHEN** a verification case verifies requirement definition `D`, usage `u1 : D` has no content of its own and usage `u2 : D` has its own `doc`
- **THEN** `u1` is shown as verified by the case, and `u2` as "no verification"

#### Scenario: Filter gaps
- **WHEN** the user filters for "no verification"
- **THEN** only those rows are shown

### Requirement: Matrix export
The matrix SHALL be exportable as CSV and Markdown with the same rows and columns.

#### Scenario: Export CSV
- **WHEN** the user chooses export as CSV
- **THEN** a CSV file with one row per requirement is written to the chosen path

### Requirement: Trace line
Each requirement in the document view SHALL have a trace line that names its satisfying elements and its verification cases, or says that there are none yet. Results SHALL NOT be part of it.

#### Scenario: Read the trace line
- **WHEN** `MFRQ01` is satisfied by a part and verified by a case
- **THEN** the line below its text names both

### Requirement: Requirement constraints, stakeholders and concerns
The requirements editor SHALL create and remove `require constraint`, `assume constraint`, `stakeholder` (picking an existing part usage) and `frame concern` members, shown in compartments. The document view SHALL add all four from the action palette of the requirement.

#### Scenario: Add stakeholder
- **WHEN** the user picks part usage `owner` for a requirement
- **THEN** a `stakeholder` member referencing it is saved

#### Scenario: Invalid reference
- **WHEN** the picked element is not a part usage
- **THEN** it is refused with a message

### Requirement: Matrix row actions
The action palette of a matrix row SHALL offer "Remove from table" and "Sub-requirement", and the matrix SHALL have a hierarchy toggle. Removed rows and the toggle are view state of the editor and SHALL NOT be written to the model or a file.

#### Scenario: Remove from table
- **WHEN** the user removes a row from the table
- **THEN** the requirement remains in the model and can be added back

### Requirement: Configurations table
A configurations table SHALL list configurable attributes and variations, one row per feature path. Choosing the variant of a variation for the usage SHALL write the redefinition to the model at once.

#### Scenario: Rows per path
- **WHEN** a usage has two variations
- **THEN** each feature path has its own row

### Requirement: Requirement action palette
Right-clicking a requirement in the document or matrix view, or pressing the context-menu key or Shift+F10 on it, SHALL open a palette with every action on it: Add, Trace, Show in Diagram, Hide and Show children, Move up and down, Nest and Un-nest, Rename, Reveal in Model view and Delete. Items that do not apply SHALL be disabled.

#### Scenario: Add a child from the palette
- **WHEN** the user right-clicks requirement `MFRQ01` and chooses Add, Child requirement
- **THEN** inline inputs for id and name open and the requirement is written inside `MFRQ01` on confirm

#### Scenario: Add an attribute
- **WHEN** the user chooses Add, Attribute on requirement `massLimit` and enters `limit`
- **THEN** `attribute limit;` is saved inside `massLimit`

#### Scenario: Keyboard
- **WHEN** a requirement has focus and the user presses Shift+F10
- **THEN** the palette opens at that requirement and Escape closes it

### Requirement: Add and Trace menus of the palette
The palette's Add menu SHALL offer child, sibling, assume, require, subject, attribute, stakeholder and framed concern. Its Trace menu SHALL offer satisfied by, verified by and derive from, and one Remove derivation item for each derivation of the requirement.

#### Scenario: Remove a derivation
- **WHEN** the user opens the palette of a requirement that is derived from `R1` and chooses Remove derivation from `R1`
- **THEN** the derivation is removed in one undoable step and both requirements stay

### Requirement: Hide and show children
Hide children and Show children SHALL hide and reveal the nested requirements of a requirement in the view only; nothing SHALL be written to the model or a file.

#### Scenario: Hide children
- **WHEN** the user chooses Hide children on a requirement that owns two requirements
- **THEN** the two are not shown and the `.sysml` text is unchanged

### Requirement: Tree lines and spacing
Nesting in the document view SHALL be shown with tree lines (branch, elbow and continuing vertical lines), 16 px per level, with no expand markers. The number, ID and title SHALL be 6 px apart and the description SHALL be aligned under the ID.

#### Scenario: Nested requirements
- **WHEN** `MFRQ01` owns two requirements
- **THEN** they are drawn one level in, with a branch line to the first and an elbow line to the last

### Requirement: Status tint and legend
The trace status of a requirement SHALL be shown as a light tint over its whole block (title row and text) with a 3 px left border flush to the list's left edge: red when not satisfied, amber when partly satisfied, blue when satisfied without verification, and none when covered. There SHALL be no separate "not satisfied" label. A legend panel SHALL explain the colours and be collapsible.

#### Scenario: Not satisfied
- **WHEN** a requirement has no satisfy relationship
- **THEN** its title row and text have the red tint and left border

#### Scenario: Covered
- **WHEN** a requirement is satisfied and verified
- **THEN** it has no tint and no left border
