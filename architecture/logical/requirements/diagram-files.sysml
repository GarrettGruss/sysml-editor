package ReqDiagramFiles {
    private import Arch::*;
    requirement <'DFI'> DiagramFilesCapability {
        doc /* The .sysmld diagram file format and how diagram files are stored, loaded, and saved. */
        @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'DFI-01'> SeparateDiagramFile {
            doc /* Diagram state SHALL be stored in dedicated diagram files with the `.sysmld` extension, separate from `.sysml` files. A diagram file SHALL contain only presentation state: diagram kind, the set of shown elements and relationships, positions, sizes, edge routing, collapsed/expanded state, and style overrides. It SHALL NOT contain SysML semantic content (names, types, multiplicities, documentation, relationships) except as references. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Separate diagram file"; }
            @Status { value = "implemented"; }
            requirement <'DFI-01.1'> MovingANode {
                doc /* WHEN the user moves a node on a diagram and saves THEN only the `.sysmld` file changes; no `.sysml` file changes */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Separate diagram file: Moving a node"; }
            }
            requirement <'DFI-01.2'> DeletingTheDiagram {
                doc /* WHEN the user deletes a `.sysmld` file THEN no SysML model content is lost */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Separate diagram file: Deleting the diagram"; }
            }
        }
        requirement <'DFI-02'> HumanReadableDiffFriendlyFormat {
            doc /* Diagram files SHALL be UTF-8 JSON with a declared format `version`, deterministic key ordering, and stable element ordering, so that unchanged diagrams produce no diff on save. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Human-readable, diff-friendly format"; }
            @Status { value = "implemented"; }
            requirement <'DFI-02.1'> SaveWithoutChanges {
                doc /* WHEN a diagram is opened and saved without modification THEN the file bytes are unchanged */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Human-readable, diff-friendly format: Save without changes"; }
            }
        }
        requirement <'DFI-03'> LinkingToModelElements {
            doc /* Each diagram file SHALL declare its linked context (`root` and `sources`), and each node and edge SHALL reference its SysML element by qualified name, or by a structural locator (owner, kind, ends and, among identical statements, a position) when the element has no name. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Linking to model elements"; }
            @Status { value = "implemented"; }
            requirement <'DFI-03.1'> ReferenceByQualifiedName {
                doc /* WHEN a diagram shows `part engine` owned by `Vehicle` THEN the node stores the reference `VehicleModel::Vehicle::engine` */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Linking to model elements: Reference by qualified name"; }
            }
            requirement <'DFI-03.2'> SurvivesRename {
                doc /* WHEN `engine` is renamed with a rename command or tool THEN the stored reference is updated and the node still resolves */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Linking to model elements: Survives rename"; }
            }
            requirement <'DFI-03.3'> UnnamedConnection {
                doc /* WHEN a diagram shows a `connect` statement THEN the edge stores a locator with the owner, the kind and the ends of the connection and still resolves after unrelated statements are added */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Linking to model elements: Unnamed connection"; }
            }
        }
        requirement <'DFI-04'> FormatVersion {
            doc /* The editor, the Markdown preview and the web viewer SHALL read format version 1 only, and the editor SHALL write version 1. A version 2 file (stable IDs, written by `sysml diagram migrate --allow-version-2`) SHALL be refused with a message that names `sysml diagram migrate --to 1`. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Format version"; }
            @Status { value = "implemented"; }
            requirement <'DFI-04.1'> Version2File {
                doc /* WHEN the user opens a version 2 diagram THEN it is not drawn, and the message says how to turn it back into version 1 */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Format version: Version 2 file"; }
            }
            requirement <'DFI-04.2'> MigrationWithoutTheFlag {
                doc /* WHEN `sysml diagram migrate vehicle.sysmld` runs without `--allow-version-2` THEN nothing is written and the exit status is 2 */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Format version: Migration without the flag"; }
            }
        }
        requirement <'DFI-05'> UnresolvedReferences {
            doc /* When a diagram reference cannot be resolved to a model element (e.g. the element was deleted or renamed by an external text edit), the diagram SHALL keep the stored view state, render the item as an "unresolved" placeholder, and offer to remove it or re-link it to an existing element. Unresolved items SHALL NOT be silently dropped from the file. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Unresolved references"; }
            @Status { value = "implemented"; }
            requirement <'DFI-05.1'> ExternalDeletion {
                doc /* WHEN a part referenced by a diagram is deleted by hand in the text editor THEN the diagram shows that node as unresolved, with actions "Remove from diagram" and "Re-link…" */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Unresolved references: External deletion"; }
            }
            requirement <'DFI-05.2'> RenameTypedInTheTextEditor {
                doc /* WHEN the user hand-edits `part engine : Engine` to `part motor : Engine` and no other element under that owner changes THEN the diagram treats it as a rename, keeps the node at its position, and updates its stored reference */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Unresolved references: Rename typed in the text editor"; }
            }
        }
        requirement <'DFI-06'> AgentAuthorableDiagramFiles {
            doc /* The diagram file format SHALL be published as a JSON Schema. Node position and size fields SHALL be optional; when a diagram is opened or read and any node lacks a position, those nodes SHALL be placed by automatic layout without moving positioned nodes. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Agent-authorable diagram files"; }
            @Status { value = "implemented"; }
            requirement <'DFI-06.1'> DiagramWithoutCoordinates {
                doc /* WHEN a `.sysmld` file listing nodes with references but no positions is opened THEN the editor displays the nodes laid out automatically, and saving writes their computed positions */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Agent-authorable diagram files: Diagram without coordinates"; }
            }
        }
        requirement <'DFI-07'> DiagramCreation {
            doc /* The user SHALL be able to create a new diagram from a selected model element (via tree or command palette), choosing a diagram kind; the new diagram is pre-populated with the element and its direct owned members. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Diagram creation"; }
            @Status { value = "implemented"; }
            requirement <'DFI-07.1'> NewDiagramFromTree {
                doc /* WHEN the user picks "New Diagram…" on part def `Vehicle` and chooses "General View" THEN a new unsaved diagram opens showing `Vehicle` and its direct members */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Diagram creation: New diagram from tree"; }
            }
        }
        requirement <'DFI-08'> ReferenceMaintenanceOnRenameAndMove {
            doc /* When an element is renamed or moved through the extension (tree, diagram, or rename command), all diagram files referencing it SHALL be updated to the new qualified name. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Reference maintenance on rename and move"; }
            @Status { value = "implemented"; }
            requirement <'DFI-08.1'> RenameFromTree {
                doc /* WHEN the user renames `Engine` to `Motor` via the tree THEN every `.sysmld` file referencing `...::Engine` (or its owned members) is updated, and the diagrams still show the element at the same position */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Reference maintenance on rename and move: Rename from tree"; }
            }
        }
        requirement <'DFI-09'> NewDiagramStaysUnsaved {
            doc /* "New Diagram…" SHALL open the diagram unsaved, with the intended path shown in the tab, and SHALL NOT write the `.sysmld` file. With no edits beyond the generated layout, closing SHALL give no prompt and leave no file. Model edits from the diagram SHALL still be written to the `.sysml` text at once and mark the diagram dirty. Saving SHALL write the file at the intended path, or ask for a path if one exists there. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "New diagram stays unsaved"; }
            @Status { value = "implemented"; }
            requirement <'DFI-09.1'> CloseWithoutEdits {
                doc /* WHEN the user creates a diagram and closes it without edits THEN there is no prompt and no `.sysmld` file */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "New diagram stays unsaved: Close without edits"; }
            }
            requirement <'DFI-09.2'> ModelEditInUnsavedDiagram {
                doc /* WHEN the user adds a state from the palette of an unsaved diagram THEN the state is written to the `.sysml` file at once and the diagram stays unsaved (and is dirty) */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "New diagram stays unsaved: Model edit in unsaved diagram"; }
            }
            requirement <'DFI-09.3'> EditedThenClosed {
                doc /* WHEN the user moves or styles something in the unsaved diagram and closes it THEN the usual save prompt appears */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "New diagram stays unsaved: Edited then closed"; }
            }
            requirement <'DFI-09.4'> Save {
                doc /* WHEN the user presses Ctrl+S THEN the file is written at the intended path */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "New diagram stays unsaved: Save"; }
            }
        }
        requirement <'DFI-10'> AgentDiagramsAreWrittenAtOnce {
            doc /* The agent tool `sysml_create_diagram` SHALL write the `.sysmld` file at once. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Agent diagrams are written at once"; }
            @Status { value = "implemented"; }
            requirement <'DFI-10.1'> AgentCreatesADiagram {
                doc /* WHEN an agent calls `sysml_create_diagram` THEN the file exists on disk when the call returns */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Agent diagrams are written at once: Agent creates a diagram"; }
            }
        }
        requirement <'DFI-11'> StyleDataForLegendCompartmentsAndAspects {
            doc /* The diagram file SHALL store the legend toggle, per-node hidden compartments, and named aspects as optional style keys. Files without them SHALL load unchanged; unknown keys SHALL be kept on save. These keys change only on diagram save. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Style data for legend, compartments and aspects"; }
            @Status { value = "implemented"; }
            requirement <'DFI-11.1'> RoundTrip {
                doc /* WHEN the user hides a compartment, saves, and reopens THEN the compartment is still hidden */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Style data for legend, compartments and aspects: Round trip"; }
            }
            requirement <'DFI-11.2'> OldFile {
                doc /* WHEN a diagram saved before this change is opened THEN it loads with all compartments shown and no legend */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Style data for legend, compartments and aspects: Old file"; }
            }
        }
        requirement <'DFI-12'> SaveAndCopyDiagramAsImage {
            doc /* Commands SHALL save the open diagram as PNG or SVG to a path the user picks, and copy it to the clipboard as PNG. The image shows the whole diagram in the chosen theme (light, or the editor theme), including the legend, and is independent of zoom. A write failure SHALL show an error. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Save and copy diagram as image"; }
            @Status { value = "implemented"; }
            requirement <'DFI-12.1'> SaveSVG {
                doc /* WHEN the user runs Save Diagram as Image and picks `ship.svg` THEN `ship.svg` is a valid SVG of the whole diagram */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Save and copy diagram as image: Save SVG"; }
            }
            requirement <'DFI-12.2'> Copy {
                doc /* WHEN the user runs Copy Diagram as Image THEN the clipboard holds a PNG of the diagram */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Save and copy diagram as image: Copy"; }
            }
        }
        requirement <'DFI-13'> StoredViewState {
            doc /* A diagram file SHALL store hide, fade, pin, expose, frame, banner and node style, written only when the user saves. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Stored view state"; }
            @Status { value = "implemented"; }
            requirement <'DFI-13.1'> RoundTrip {
                doc /* WHEN a diagram with a pinned node is saved and reopened THEN the node is pinned */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Stored view state: Round trip"; }
            }
        }
        requirement <'DFI-14'> StoredLineEndSnapPoint {
            doc /* A diagram file SHALL store, for a line end the user moved, the side and index of its snap point as layout, written only when the user saves the diagram. A file without it SHALL route automatically. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Stored line-end snap point"; }
            @Status { value = "implemented"; }
            requirement <'DFI-14.1'> RoundTrip {
                doc /* WHEN the user moves a line end to another snap point, saves, and reopens THEN the line end is on the same snap point */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Stored line-end snap point: Round trip"; }
            }
            requirement <'DFI-14.2'> ModelEditDoesNotSave {
                doc /* WHEN a model edit follows an unsaved snap point change THEN the diagram file is not written */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Stored line-end snap point: Model edit does not save"; }
            }
        }
        requirement <'DFI-15'> HopsAndViewOptionsAreNotStored {
            doc /* Line hops SHALL NOT be written to the diagram file or the model. */
            @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Hops and view options are not stored"; }
            @Status { value = "implemented"; }
            requirement <'DFI-15.1'> SaveWithHops {
                doc /* WHEN a diagram with crossings is saved THEN the file holds no hop data */
                @SpecRef { spec = "openspec/specs/diagram-files/spec.md"; title = "Hops and view options are not stored: Save with hops"; }
            }
        }
    }
    satisfy DiagramFilesCapability::SeparateDiagramFile by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::SeparateDiagramFile by RustCoreStructure::DiagramFile;
    satisfy DiagramFilesCapability::HumanReadableDiffFriendlyFormat by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::HumanReadableDiffFriendlyFormat by RustCoreStructure::DiagramFile;
    satisfy DiagramFilesCapability::LinkingToModelElements by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::LinkingToModelElements by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramFilesCapability::FormatVersion by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::FormatVersion by RustCoreStructure::DiagramFile;
    satisfy DiagramFilesCapability::UnresolvedReferences by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramFilesCapability::UnresolvedReferences by ExtensionHostDiagramStructure::DiagramViewModel;
    satisfy DiagramFilesCapability::AgentAuthorableDiagramFiles by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::AgentAuthorableDiagramFiles by DiagramWebviewStructure::AutoLayout;
    satisfy DiagramFilesCapability::DiagramCreation by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramFilesCapability::DiagramCreation by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramFilesCapability::ReferenceMaintenanceOnRenameAndMove by RustCoreEditStructure::DiagramSync;
    satisfy DiagramFilesCapability::ReferenceMaintenanceOnRenameAndMove by RustCoreEditStructure::RenameMove;
    satisfy DiagramFilesCapability::NewDiagramStaysUnsaved by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramFilesCapability::NewDiagramStaysUnsaved by ExtensionHostDiagramStructure::DiagramFileIo;
    satisfy DiagramFilesCapability::AgentDiagramsAreWrittenAtOnce by RustCoreEditStructure::DiagramTools;
    satisfy DiagramFilesCapability::StyleDataForLegendCompartmentsAndAspects by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::StyleDataForLegendCompartmentsAndAspects by RustCoreStructure::DiagramFile;
    satisfy DiagramFilesCapability::SaveAndCopyDiagramAsImage by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy DiagramFilesCapability::SaveAndCopyDiagramAsImage by DiagramWebviewStructure::Renderer;
    satisfy DiagramFilesCapability::StoredViewState by ExtensionHostDiagramStructure::DiagramState;
    satisfy DiagramFilesCapability::StoredViewState by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::StoredLineEndSnapPoint by DiagramWebviewStructure::EdgeRouting;
    satisfy DiagramFilesCapability::StoredLineEndSnapPoint by ExtensionHostStructure::SharedFormat;
    satisfy DiagramFilesCapability::HopsAndViewOptionsAreNotStored by DiagramWebviewStructure::Renderer;
    // derived from 12 of 15 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy DiagramFilesCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 6 of 15 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy DiagramFilesCapability by RustCoreStructure::RustCore;
    // derived from 4 of 15 requirements (leaves of DiagramWebview satisfy them); not a judgement of its own
    satisfy DiagramFilesCapability by DiagramWebviewStructure::DiagramWebview;
}
