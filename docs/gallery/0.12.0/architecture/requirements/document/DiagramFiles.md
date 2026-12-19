# DiagramFiles <!-- qn: SysMLEditorRequirements::DiagramFiles -->

1 **DGF diagramFilesCapability** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability -->

The .sysmld diagram file format and how diagram files are stored, loaded, and saved.

1.1 **DGF-01 separateDiagramFile** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::separateDiagramFile -->

Diagram state SHALL be stored in dedicated diagram files with the `.sysmld` extension, separate from `.sysml` files. A diagram file SHALL contain only presentation state: diagram kind, the set of shown elements and relationships, positions, sizes, edge routing, collapsed/expanded state, and style overrides. It SHALL NOT contain SysML semantic content (names, types, multiplicities, documentation, relationships) except as references.

- Satisfied by: diagramFileCodec, diagramFileStore

1.1.1 **DGF-01.1 movingANode** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::separateDiagramFile::movingANode -->

WHEN the user moves a node on a diagram and saves THEN only the `.sysmld` file changes; no `.sysml` file changes

1.1.2 **DGF-01.2 deletingTheDiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::separateDiagramFile::deletingTheDiagram -->

WHEN the user deletes a `.sysmld` file THEN no SysML model content is lost

1.2 **DGF-02 humanReadableDiffFriendlyFormat** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::humanReadableDiffFriendlyFormat -->

Diagram files SHALL be UTF-8 JSON with a declared format `version`, deterministic key ordering, and stable element ordering, so that unchanged diagrams produce no diff on save.

- Satisfied by: diagramFileCodec, diagramFileStore

1.2.1 **DGF-02.1 saveWithoutChanges** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::humanReadableDiffFriendlyFormat::saveWithoutChanges -->

WHEN a diagram is opened and saved without modification THEN the file bytes are unchanged

1.3 **DGF-03 linkingToModelElements** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::linkingToModelElements -->

Each diagram file SHALL declare its linked context, and each node and edge SHALL reference its SysML element by stable ID with a qualified-name hint. Version 1 files that use qualified names or structural locators SHALL still open and SHALL be converted when the user saves the diagram.

- Satisfied by: diagramFileCodec, diagramMigrator, diagramFileStore, diagramViewModelBuilder

1.3.1 **DGF-03.1 referenceByQualifiedName** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::linkingToModelElements::referenceByQualifiedName -->

WHEN a diagram shows `part engine` owned by `Vehicle` THEN the node stores the element's stable ID and the hint `VehicleModel::Vehicle::engine`

1.3.2 **DGF-03.2 survivesRename** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::linkingToModelElements::survivesRename -->

WHEN `engine` is renamed in the text THEN the node still resolves and the hint is updated on the next save

1.3.3 **DGF-03.3 migratingVersion1** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::linkingToModelElements::migratingVersion1 -->

WHEN a version 1 diagram is opened and then saved THEN a `.sysmld.v1.bak` copy is written and the file holds version 2 with IDs

1.3.4 **DGF-03.4 unnamedConnection** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::linkingToModelElements::unnamedConnection -->

WHEN a diagram shows a `connect` statement THEN the edge stores the connection's stable ID and still resolves after unrelated statements are added

1.4 **DGF-04 unresolvedReferences** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::unresolvedReferences -->

When a diagram reference cannot be resolved to a model element (e.g. the element was deleted or renamed by an external text edit), the diagram SHALL keep the stored view state, render the item as an "unresolved" placeholder, and offer to remove it or re-link it to an existing element. Unresolved items SHALL NOT be silently dropped from the file.

- Satisfied by: diagramViewModelBuilder, diagramAuthoring, svgNotation

1.4.1 **DGF-04.1 externalDeletion** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::unresolvedReferences::externalDeletion -->

WHEN a part referenced by a diagram is deleted by hand in the text editor THEN the diagram shows that node as unresolved, with actions "Remove from diagram" and "Re-link…"

1.4.2 **DGF-04.2 renameTypedInTheTextEditor** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::unresolvedReferences::renameTypedInTheTextEditor -->

WHEN the user hand-edits `part engine : Engine` to `part motor : Engine` and no other element under that owner changes THEN the diagram treats it as a rename, keeps the node at its position, and updates its stored reference

1.5 **DGF-05 agentAuthorableDiagramFiles** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::agentAuthorableDiagramFiles -->

The diagram file format SHALL be published as a JSON Schema. Node position and size fields SHALL be optional; when a diagram is opened or read and any node lacks a position, those nodes SHALL be placed by automatic layout without moving positioned nodes.

- Satisfied by: diagramFileCodec, structureLayout

1.5.1 **DGF-05.1 diagramWithoutCoordinates** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::agentAuthorableDiagramFiles::diagramWithoutCoordinates -->

WHEN a `.sysmld` file listing nodes with references but no positions is opened THEN the editor displays the nodes laid out automatically, and saving writes their computed positions

1.6 **DGF-06 diagramCreation** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::diagramCreation -->

The user SHALL be able to create a new diagram file from a selected model element (via tree or command palette), choosing a diagram kind; the new diagram is pre-populated with the element and its direct owned members.

- Satisfied by: diagramAuthoring, diagramCommandBinding, diagramToolHandlers

1.6.1 **DGF-06.1 newDiagramFromTree** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::diagramCreation::newDiagramFromTree -->

WHEN the user picks "New Diagram…" on part def `Vehicle` and chooses "General View" THEN a new `.sysmld` file is created and opened showing `Vehicle` and its direct members

1.7 **DGF-07 referenceMaintenanceOnRenameAndMove** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::referenceMaintenanceOnRenameAndMove -->

When an element is renamed or moved through the extension (tree, diagram, or rename command), all diagram files referencing it SHALL be updated to the new qualified name.

- Satisfied by: diagramSyncEditor, refactorEditor, diagramCustomEditor

1.7.1 **DGF-07.1 renameFromTree** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::referenceMaintenanceOnRenameAndMove::renameFromTree -->

WHEN the user renames `Engine` to `Motor` via the tree THEN every `.sysmld` file referencing `...::Engine` (or its owned members) is updated, and the diagrams still show the element at the same position

1.8 **DGF-08 newDiagramStaysUnsaved** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::newDiagramStaysUnsaved -->

"New Diagram…" SHALL open the diagram unsaved, with the intended path shown in the tab, and SHALL NOT write the `.sysmld` file. With no edits beyond the generated layout, closing SHALL give no prompt and leave no file. Model edits from the diagram SHALL still be written to the `.sysml` text at once and mark the diagram dirty. Saving SHALL write the file at the intended path, or ask for a path if one exists there.

- Satisfied by: diagramCommandBinding, diagramAuthoring, diagramCustomEditor

1.8.1 **DGF-08.1 closeWithoutEdits** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::newDiagramStaysUnsaved::closeWithoutEdits -->

WHEN the user creates a diagram and closes it without edits THEN there is no prompt and no `.sysmld` file

1.8.2 **DGF-08.2 modelEditInUnsavedDiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::newDiagramStaysUnsaved::modelEditInUnsavedDiagram -->

WHEN the user adds a state from the palette of an unsaved diagram THEN the state is written to the `.sysml` file at once and the diagram stays unsaved (and is dirty)

1.8.3 **DGF-08.3 editedThenClosed** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::newDiagramStaysUnsaved::editedThenClosed -->

WHEN the user moves or styles something in the unsaved diagram and closes it THEN the usual save prompt appears

1.8.4 **DGF-08.4 save** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::newDiagramStaysUnsaved::save -->

WHEN the user presses Ctrl+S THEN the file is written at the intended path

1.9 **DGF-09 agentDiagramsAreWrittenAtOnce** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::agentDiagramsAreWrittenAtOnce -->

The agent tool `sysml_create_diagram` SHALL write the `.sysmld` file at once.

- Satisfied by: diagramToolHandlers, diagramAgentService

1.9.1 **DGF-09.1 agentCreatesADiagram** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::agentDiagramsAreWrittenAtOnce::agentCreatesADiagram -->

WHEN an agent calls `sysml_create_diagram` THEN the file exists on disk when the call returns

1.10 **DGF-10 styleDataForLegendCompartmentsAndAspects** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::styleDataForLegendCompartmentsAndAspects -->

The diagram file SHALL store the legend toggle, per-node hidden compartments, and named aspects as optional style keys. Files without them SHALL load unchanged; unknown keys SHALL be kept on save. These keys change only on diagram save.

- Satisfied by: diagramStyleEditor, diagramFileCodec, diagramFileStore

1.10.1 **DGF-10.1 roundTrip** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::styleDataForLegendCompartmentsAndAspects::roundTrip -->

WHEN the user hides a compartment, saves, and reopens THEN the compartment is still hidden

1.10.2 **DGF-10.2 oldFile** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::styleDataForLegendCompartmentsAndAspects::oldFile -->

WHEN a diagram saved before this change is opened THEN it loads with all compartments shown and no legend

1.11 **DGF-11 saveAndCopyDiagramAsImage** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::saveAndCopyDiagramAsImage -->

Commands SHALL save the open diagram as PNG or SVG to a path the user picks, and copy it to the clipboard as PNG. The image shows the whole diagram in the chosen theme (light, or the editor theme), including the legend, and is independent of zoom. A write failure SHALL show an error.

- Satisfied by: diagramCommandBinding, diagramCustomEditor, imageExporter, svgNotation

1.11.1 **DGF-11.1 saveSVG** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::saveAndCopyDiagramAsImage::saveSVG -->

WHEN the user runs Save as Image and picks `ship.svg` THEN `ship.svg` is a valid SVG of the whole diagram

1.11.2 **DGF-11.2 copy** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::saveAndCopyDiagramAsImage::copy -->

WHEN the user runs Copy as Image THEN the clipboard holds a PNG of the diagram

1.12 **DGF-12 storedViewState** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::storedViewState -->

A diagram file SHALL store hide, fade, pin, expose, frame, banner and node style, written only when the user saves.

- Satisfied by: diagramStyleEditor, diagramFileCodec

1.12.1 **DGF-12.1 roundTrip** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::storedViewState::roundTrip -->

WHEN a diagram with a pinned node is saved and reopened THEN the node is pinned

1.13 **DGF-13 storedLineEndSnapPoint** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::storedLineEndSnapPoint -->

A diagram file SHALL store, for a line end the user moved, the side and index of its snap point as layout, written only when the user saves the diagram. A file without it SHALL route automatically.

- Satisfied by: diagramAuthoring, edgeRouter, gestureEngine

1.13.1 **DGF-13.1 roundTrip** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::storedLineEndSnapPoint::roundTrip -->

WHEN the user moves a line end to another snap point, saves, and reopens THEN the line end is on the same snap point

1.13.2 **DGF-13.2 modelEditDoesNotSave** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::storedLineEndSnapPoint::modelEditDoesNotSave -->

WHEN a model edit follows an unsaved snap point change THEN the diagram file is not written

1.14 **DGF-14 hopsAndViewOptionsAreNotStored** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::hopsAndViewOptionsAreNotStored -->

Line hops SHALL NOT be written to the diagram file or the model.

- Satisfied by: edgeRouter, svgNotation

1.14.1 **DGF-14.1 saveWithHops** (requirement) <!-- qn: SysMLEditorRequirements::DiagramFiles::diagramFilesCapability::hopsAndViewOptionsAreNotStored::saveWithHops -->

WHEN a diagram with crossings is saved THEN the file holds no hop data

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

DGF-01: crates/sysml-core/src/diagram/mod.rs (Diagram, read, write) and src/diagram/format.ts (parseDiagram, serializeDiagram) hold only presentation state in the .sysmld JSON

DGF-02: diagram/mod.rs write and src/diagram/format.ts serializeDiagram write the version, sorted keys and stable order; src/diagram/write-file.ts writeFileAtomic

DGF-03: diagram/mod.rs read (ids with qualified-name hints), diagram/migrate.rs converts version 1 files, src/diagram/format.ts parseDiagram, src/diagram/resolve.ts resolves references by id

DGF-04: src/diagram/resolve.ts and reconcile.ts (relink, removeItem) keep the stored state, src/diagram/new-diagram.ts relinkCandidates offers re-linking, src/webview/diagram/svg.ts draws the unresolved placeholder

DGF-05: optional x and y of a node in diagram/mod.rs (schemas/sysmld-v2.schema.json), src/webview/diagram/layout.ts layoutDiagram places nodes without a position and keeps stored ones

DGF-06: src/diagram/create.ts createDiagram and new-diagram.ts, command sysml.newDiagram in src/diagram/commands.ts, tool sysml_create_diagram in crates/sysml-core/src/tools/diagram_tools.rs

DGF-07: crates/sysml-core/src/edit/diagrams.rs (stale_sources, serialize_v1) rewrites references in the rename or move plan, edit/rename.rs, src/diagram/session.ts followRename for open diagrams

DGF-08: src/diagram/commands.ts newDiagram opens the diagram unsaved, src/diagram/new-diagram.ts picks the intended path, src/diagram/diagram-editor.ts keeps a new diagram without file until saved (D37)

DGF-09: tool sysml_create_diagram (crates/sysml-core/src/tools/diagram_tools.rs) and src/diagram/agent-service.ts (VsCodeDiagramService) write the file at once

DGF-10: src/diagram/style.ts (showsLegend, hiddenCompartments, aspectsOf) stores the keys, crates/sysml-core/src/diagram/mod.rs keeps unknown keys (extra), src/diagram/format.ts

DGF-11: commands sysml.diagram.saveImage and copyImage in src/diagram/commands.ts, saveImage in src/diagram/diagram-editor.ts, src/webview/diagram/export-map.ts exportBox, renderer.ts toSvgString

DGF-12: src/diagram/style.ts (applyFrame, applyBanner, applyNodeStyle) and src/diagram/visibility.ts (setNodeFlag, exposePackage) held in memory until save, written by diagram/mod.rs

DGF-13: src/diagram/edits.ts applyEdgeLayout stores the snap, src/webview/diagram/route-edit.ts (snapRouteEnds, keepSnapPoints) and snap.ts (planSnapSides) choose it

DGF-14: src/webview/diagram/crossings.ts (hoppedPath, setHopsEnabled) and svg.ts draw hops from the routes only; no code writes them to the diagram file

