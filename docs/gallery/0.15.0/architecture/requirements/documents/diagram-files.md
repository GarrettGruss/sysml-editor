_Exported from package `ReqDiagramFiles` on 2026-12-24T15:23:30Z. A snapshot: regenerate it to refresh._

# ReqDiagramFiles <!-- qn: ReqDiagramFiles -->

1 **DFI DiagramFilesCapability** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability -->

The .sysmld diagram file format and how diagram files are stored, loaded, and saved.

- Satisfied by: ExtensionHost, RustCore, DiagramWebview

1.1 **DFI-01 SeparateDiagramFile** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::SeparateDiagramFile -->

Diagram state SHALL be stored in dedicated diagram files with the `.sysmld` extension, separate from `.sysml` files. A diagram file SHALL contain only presentation state: diagram kind, the set of shown elements and relationships, positions, sizes, edge routing, collapsed/expanded state, and style overrides. It SHALL NOT contain SysML semantic content (names, types, multiplicities, documentation, relationships) except as references.

- Satisfied by: SharedFormat, DiagramFile

1.1.1 **DFI-01.1 MovingANode** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::SeparateDiagramFile::MovingANode -->

WHEN the user moves a node on a diagram and saves THEN only the `.sysmld` file changes; no `.sysml` file changes

1.1.2 **DFI-01.2 DeletingTheDiagram** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::SeparateDiagramFile::DeletingTheDiagram -->

WHEN the user deletes a `.sysmld` file THEN no SysML model content is lost

1.2 **DFI-02 HumanReadableDiffFriendlyFormat** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::HumanReadableDiffFriendlyFormat -->

Diagram files SHALL be UTF-8 JSON with a declared format `version`, deterministic key ordering, and stable element ordering, so that unchanged diagrams produce no diff on save.

- Satisfied by: SharedFormat, DiagramFile

1.2.1 **DFI-02.1 SaveWithoutChanges** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::HumanReadableDiffFriendlyFormat::SaveWithoutChanges -->

WHEN a diagram is opened and saved without modification THEN the file bytes are unchanged

1.3 **DFI-03 LinkingToModelElements** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::LinkingToModelElements -->

Each diagram file SHALL declare its linked context (`root` and `sources`), and each node and edge SHALL reference its SysML element by qualified name, or by a structural locator (owner, kind, ends and, among identical statements, a position) when the element has no name.

- Satisfied by: SharedFormat, DiagramState

1.3.1 **DFI-03.1 ReferenceByQualifiedName** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::LinkingToModelElements::ReferenceByQualifiedName -->

WHEN a diagram shows `part engine` owned by `Vehicle` THEN the node stores the reference `VehicleModel::Vehicle::engine`

1.3.2 **DFI-03.2 SurvivesRename** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::LinkingToModelElements::SurvivesRename -->

WHEN `engine` is renamed with a rename command or tool THEN the stored reference is updated and the node still resolves

1.3.3 **DFI-03.3 UnnamedConnection** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::LinkingToModelElements::UnnamedConnection -->

WHEN a diagram shows a `connect` statement THEN the edge stores a locator with the owner, the kind and the ends of the connection and still resolves after unrelated statements are added

1.4 **DFI-04 FormatVersion** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::FormatVersion -->

The editor, the Markdown preview and the web viewer SHALL read format version 1 only, and the editor SHALL write version 1. A version 2 file (stable IDs, written by `sysml diagram migrate --allow-version-2`) SHALL be refused with a message that names `sysml diagram migrate --to 1`.

- Satisfied by: SharedFormat, DiagramFile

1.4.1 **DFI-04.1 Version2File** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::FormatVersion::Version2File -->

WHEN the user opens a version 2 diagram THEN it is not drawn, and the message says how to turn it back into version 1

1.4.2 **DFI-04.2 MigrationWithoutTheFlag** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::FormatVersion::MigrationWithoutTheFlag -->

WHEN `sysml diagram migrate vehicle.sysmld` runs without `--allow-version-2` THEN nothing is written and the exit status is 2

1.5 **DFI-05 UnresolvedReferences** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::UnresolvedReferences -->

When a diagram reference cannot be resolved to a model element (e.g. the element was deleted or renamed by an external text edit), the diagram SHALL keep the stored view state, render the item as an "unresolved" placeholder, and offer to remove it or re-link it to an existing element. Unresolved items SHALL NOT be silently dropped from the file.

- Satisfied by: DiagramState, DiagramViewModel

1.5.1 **DFI-05.1 ExternalDeletion** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::UnresolvedReferences::ExternalDeletion -->

WHEN a part referenced by a diagram is deleted by hand in the text editor THEN the diagram shows that node as unresolved, with actions "Remove from diagram" and "Re-link…"

1.5.2 **DFI-05.2 RenameTypedInTheTextEditor** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::UnresolvedReferences::RenameTypedInTheTextEditor -->

WHEN the user hand-edits `part engine : Engine` to `part motor : Engine` and no other element under that owner changes THEN the diagram treats it as a rename, keeps the node at its position, and updates its stored reference

1.6 **DFI-06 AgentAuthorableDiagramFiles** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::AgentAuthorableDiagramFiles -->

The diagram file format SHALL be published as a JSON Schema. Node position and size fields SHALL be optional; when a diagram is opened or read and any node lacks a position, those nodes SHALL be placed by automatic layout without moving positioned nodes.

- Satisfied by: SharedFormat, AutoLayout

1.6.1 **DFI-06.1 DiagramWithoutCoordinates** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::AgentAuthorableDiagramFiles::DiagramWithoutCoordinates -->

WHEN a `.sysmld` file listing nodes with references but no positions is opened THEN the editor displays the nodes laid out automatically, and saving writes their computed positions

1.7 **DFI-07 DiagramCreation** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::DiagramCreation -->

The user SHALL be able to create a new diagram from a selected model element (via tree or command palette), choosing a diagram kind; the new diagram is pre-populated with the element and its direct owned members.

- Satisfied by: DiagramState, DiagramCommands

1.7.1 **DFI-07.1 NewDiagramFromTree** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::DiagramCreation::NewDiagramFromTree -->

WHEN the user picks "New Diagram…" on part def `Vehicle` and chooses "General View" THEN a new unsaved diagram opens showing `Vehicle` and its direct members

1.8 **DFI-08 ReferenceMaintenanceOnRenameAndMove** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::ReferenceMaintenanceOnRenameAndMove -->

When an element is renamed or moved through the extension (tree, diagram, or rename command), all diagram files referencing it SHALL be updated to the new qualified name.

- Satisfied by: DiagramSync, RenameMove

1.8.1 **DFI-08.1 RenameFromTree** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::ReferenceMaintenanceOnRenameAndMove::RenameFromTree -->

WHEN the user renames `Engine` to `Motor` via the tree THEN every `.sysmld` file referencing `...::Engine` (or its owned members) is updated, and the diagrams still show the element at the same position

1.9 **DFI-09 NewDiagramStaysUnsaved** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::NewDiagramStaysUnsaved -->

"New Diagram…" SHALL open the diagram unsaved, with the intended path shown in the tab, and SHALL NOT write the `.sysmld` file. With no edits beyond the generated layout, closing SHALL give no prompt and leave no file. Model edits from the diagram SHALL still be written to the `.sysml` text at once and mark the diagram dirty. Saving SHALL write the file at the intended path, or ask for a path if one exists there.

- Satisfied by: DiagramCommands, DiagramFileIo

1.9.1 **DFI-09.1 CloseWithoutEdits** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::NewDiagramStaysUnsaved::CloseWithoutEdits -->

WHEN the user creates a diagram and closes it without edits THEN there is no prompt and no `.sysmld` file

1.9.2 **DFI-09.2 ModelEditInUnsavedDiagram** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::NewDiagramStaysUnsaved::ModelEditInUnsavedDiagram -->

WHEN the user adds a state from the palette of an unsaved diagram THEN the state is written to the `.sysml` file at once and the diagram stays unsaved (and is dirty)

1.9.3 **DFI-09.3 EditedThenClosed** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::NewDiagramStaysUnsaved::EditedThenClosed -->

WHEN the user moves or styles something in the unsaved diagram and closes it THEN the usual save prompt appears

1.9.4 **DFI-09.4 Save** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::NewDiagramStaysUnsaved::Save -->

WHEN the user presses Ctrl+S THEN the file is written at the intended path

1.10 **DFI-10 AgentDiagramsAreWrittenAtOnce** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::AgentDiagramsAreWrittenAtOnce -->

The agent tool `sysml_create_diagram` SHALL write the `.sysmld` file at once.

- Satisfied by: DiagramTools

1.10.1 **DFI-10.1 AgentCreatesADiagram** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::AgentDiagramsAreWrittenAtOnce::AgentCreatesADiagram -->

WHEN an agent calls `sysml_create_diagram` THEN the file exists on disk when the call returns

1.11 **DFI-11 StyleDataForLegendCompartmentsAndAspects** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StyleDataForLegendCompartmentsAndAspects -->

The diagram file SHALL store the legend toggle, per-node hidden compartments, and named aspects as optional style keys. Files without them SHALL load unchanged; unknown keys SHALL be kept on save. These keys change only on diagram save.

- Satisfied by: SharedFormat, DiagramFile

1.11.1 **DFI-11.1 RoundTrip** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StyleDataForLegendCompartmentsAndAspects::RoundTrip -->

WHEN the user hides a compartment, saves, and reopens THEN the compartment is still hidden

1.11.2 **DFI-11.2 OldFile** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StyleDataForLegendCompartmentsAndAspects::OldFile -->

WHEN a diagram saved before this change is opened THEN it loads with all compartments shown and no legend

1.12 **DFI-12 SaveAndCopyDiagramAsImage** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::SaveAndCopyDiagramAsImage -->

Commands SHALL save the open diagram as PNG or SVG to a path the user picks, and copy it to the clipboard as PNG. The image shows the whole diagram in the chosen theme (light, or the editor theme), including the legend, and is independent of zoom. A write failure SHALL show an error.

- Satisfied by: DiagramCommands, Renderer

1.12.1 **DFI-12.1 SaveSVG** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::SaveAndCopyDiagramAsImage::SaveSVG -->

WHEN the user runs Save Diagram as Image and picks `ship.svg` THEN `ship.svg` is a valid SVG of the whole diagram

1.12.2 **DFI-12.2 Copy** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::SaveAndCopyDiagramAsImage::Copy -->

WHEN the user runs Copy Diagram as Image THEN the clipboard holds a PNG of the diagram

1.13 **DFI-13 StoredViewState** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StoredViewState -->

A diagram file SHALL store hide, fade, pin, expose, frame, banner and node style, written only when the user saves.

- Satisfied by: DiagramState, SharedFormat

1.13.1 **DFI-13.1 RoundTrip** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StoredViewState::RoundTrip -->

WHEN a diagram with a pinned node is saved and reopened THEN the node is pinned

1.14 **DFI-14 StoredLineEndSnapPoint** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StoredLineEndSnapPoint -->

A diagram file SHALL store, for a line end the user moved, the side and index of its snap point as layout, written only when the user saves the diagram. A file without it SHALL route automatically.

- Satisfied by: EdgeRouting, SharedFormat

1.14.1 **DFI-14.1 RoundTrip** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StoredLineEndSnapPoint::RoundTrip -->

WHEN the user moves a line end to another snap point, saves, and reopens THEN the line end is on the same snap point

1.14.2 **DFI-14.2 ModelEditDoesNotSave** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::StoredLineEndSnapPoint::ModelEditDoesNotSave -->

WHEN a model edit follows an unsaved snap point change THEN the diagram file is not written

1.15 **DFI-15 HopsAndViewOptionsAreNotStored** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::HopsAndViewOptionsAreNotStored -->

Line hops SHALL NOT be written to the diagram file or the model.

- Satisfied by: Renderer

1.15.1 **DFI-15.1 SaveWithHops** (requirement) <!-- qn: ReqDiagramFiles::DiagramFilesCapability::HopsAndViewOptionsAreNotStored::SaveWithHops -->

WHEN a diagram with crossings is saved THEN the file holds no hop data
