package ReqModelTreeView {
    private import Arch::*;
    requirement <'MTV'> ModelTreeViewCapability {
        doc /* The Model tree view of the workspace: browsing, selecting, and acting on elements and files. */
        @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'MTV-01'> NativeTreeViewOfModelHierarchy {
            doc /* The extension SHALL contribute a VS Code native tree view (not a webview) rooted at the workspace folders, showing folders, then files, then their contents. A filter in the view's title bar, remembered per workspace, SHALL switch between three views that all keep the folder structure: Elements (the default), which shows `.sysml` files and the ownership hierarchy of their elements; Diagrams, which shows `.sysmld` diagram files; and All, which shows both. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy"; }
            @Status { value = "implemented"; }
            requirement <'MTV-01.1'> WorkspaceWithSysMLFilesInFolders {
                doc /* WHEN the workspace contains `fixtures/sysml-v2-models/SE_Models/Vehicle.sysml` and the user opens the SysML Model view in the Elements view THEN the tree shows `fixtures`, then `sysml-v2-models`, then `SE_Models`, then `Vehicle.sysml`, and expanding the file shows its top-level elements, whose owned members appear in source order */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy: Workspace with SysML files in folders"; }
            }
            requirement <'MTV-01.2'> DiagramsView {
                doc /* WHEN the workspace contains `models/vehicle/vehicle-general.sysmld` and the user switches the filter to Diagrams THEN the tree shows `models`, then `vehicle`, then `vehicle-general.sysmld` with its diagram kind (for example "General") as description; the diagram file has no children and selecting it opens it in the diagram editor; `.sysml` files are not shown */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy: Diagrams view"; }
            }
            requirement <'MTV-01.3'> WorkspaceWithoutDiagrams {
                doc /* WHEN the workspace contains no `.sysmld` files and the Diagrams view is selected THEN the tree shows the workspace folders and their subfolders, all marked "no diagrams" */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy: Workspace without diagrams"; }
            }
            requirement <'MTV-01.4'> AllView {
                doc /* WHEN the folder `models/vehicle` contains `vehicle.sysml` and `vehicle-general.sysmld` and the user switches the filter to All THEN `vehicle` lists its subfolders, then `vehicle.sysml` (expandable to its elements), then `vehicle-general.sysmld` (a leaf with its kind), and a folder is marked empty ("no SysML files or diagrams") only when nothing below it holds either; search matches element, `.sysml` file and diagram names */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy: All view"; }
            }
            requirement <'MTV-01.5'> MultiRootWorkspace {
                doc /* WHEN the workspace has more than one workspace folder THEN each view has one root node per workspace folder */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy: Multi-root workspace"; }
            }
            requirement <'MTV-01.6'> WorkspaceWithoutSysMLFiles {
                doc /* WHEN the workspace contains no `.sysml` files and the Elements view is selected THEN the tree still shows the workspace folders and their folders, all marked "no SysML files", and "New File" is available from the view's title bar and from each folder's context menu, creating the file in that folder */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy: Workspace without SysML files"; }
            }
            requirement <'MTV-01.7'> NoWorkspaceFolder {
                doc /* WHEN no folder is open THEN the view shows a welcome message with an action to open a folder */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Native tree view of model hierarchy: No workspace folder"; }
            }
        }
        requirement <'MTV-02'> FoldersWithoutSysMLFiles {
            doc /* In every view the tree SHALL show each workspace folder that is not hidden (dot folder) and not excluded by `files.exclude` or `sysml.exclude`, also one with no file of the kind the view shows. Such a folder SHALL have a dimmed icon and the description "no SysML files", "no diagrams" (Diagrams view) or "no SysML files or diagrams" (All view); expanding it SHALL show only its subfolders, marked the same way. Folders appear before files, each sorted by name. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Folders without SysML files"; }
            @Status { value = "implemented"; }
            requirement <'MTV-02.1'> FolderWithNoSysMLFiles {
                doc /* WHEN the workspace contains a folder `docs/` with no `.sysml` file below it THEN `docs` appears in the tree, marked "no SysML files", and expanding it shows only its subfolders, each marked "no SysML files" */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Folders without SysML files: Folder with no SysML files"; }
            }
            requirement <'MTV-02.2'> ExcludedFolder {
                doc /* WHEN a folder matches `files.exclude` or `sysml.exclude` (for example `node_modules`) THEN it does not appear in the tree */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Folders without SysML files: Excluded folder"; }
            }
            requirement <'MTV-02.3'> FolderCreatedOrDeleted {
                doc /* WHEN a folder is created, deleted or gains its first `.sysml` file THEN the tree updates without collapsing unaffected expanded nodes */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Folders without SysML files: Folder created or deleted"; }
            }
        }
        requirement <'MTV-03'> ElementPresentation {
            doc /* Each tree item SHALL show the element's declared name (or short name / `<unnamed>` when absent), an icon distinguishing its kind (e.g. package, part def, part, port, action, requirement, connection), and a description showing its type (e.g. `: Engine`) when it is a typed usage. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Element presentation"; }
            @Status { value = "implemented"; }
            requirement <'MTV-03.1'> TypedUsage {
                doc /* WHEN the model contains `part engine : Engine;` THEN the tree item label is `engine`, its icon is the part-usage icon, and its description includes `Engine` */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Element presentation: Typed usage"; }
            }
        }
        requirement <'MTV-04'> NavigationFromTree {
            doc /* Selecting a tree item SHALL offer navigation to the element's declaration in the text editor. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Navigation from tree"; }
            @Status { value = "implemented"; }
            requirement <'MTV-04.1'> RevealInSource {
                doc /* WHEN the user invokes "Go to Definition" on a tree item THEN the defining `.sysml` file opens with the element's declaration selected */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Navigation from tree: Reveal in source"; }
            }
        }
        requirement <'MTV-05'> TreeReflectsModelChanges {
            doc /* The tree SHALL refresh affected nodes when any `.sysml` file changes (from text edits, diagram edits, or file system changes) without collapsing unaffected expanded nodes. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree reflects model changes"; }
            @Status { value = "implemented"; }
            requirement <'MTV-05.1'> TextEditAddsElement {
                doc /* WHEN the user types a new `part def Wheel;` into a package and the document changes THEN `Wheel` appears under that package within one second, and other expanded nodes remain expanded */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree reflects model changes: Text edit adds element"; }
            }
        }
        requirement <'MTV-06'> TreeAndTextSelectionSync {
            doc /* While `sysml.tree.followCursor` is on (the default), moving the cursor onto a declaration in the text editor SHALL reveal and select the corresponding tree node. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree and text selection sync"; }
            @Status { value = "implemented"; }
            requirement <'MTV-06.1'> CursorOnDeclaration {
                doc /* WHEN the user places the cursor on `part engine : Engine;` in the text editor THEN the `engine` tree item is revealed and selected */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree and text selection sync: Cursor on declaration"; }
            }
        }
        requirement <'MTV-07'> DiagramListKeptCurrentWithoutPollingTheWorkspace {
            doc /* The Diagrams view SHALL keep its list of `.sysmld` files current from file-system events, and SHALL NOT periodically search the whole workspace. Because file watchers can miss changes inside a folder created moments earlier, the extension SHALL re-read only a newly created folder a small number of times over the following seconds, then stop. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Diagram list kept current without polling the workspace"; }
            @Status { value = "implemented"; }
            requirement <'MTV-07.1'> DiagramDeletedFromAJustCreatedFolder {
                doc /* WHEN a folder is created, a diagram is added to it, and the diagram is deleted within a few seconds THEN within ten seconds the folder is marked "no diagrams", and no full-workspace search ran */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Diagram list kept current without polling the workspace: Diagram deleted from a just-created folder"; }
            }
            requirement <'MTV-07.2'> IdleWorkspace {
                doc /* WHEN no files or folders change THEN the extension performs no directory reads or workspace searches for the Diagrams view */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Diagram list kept current without polling the workspace: Idle workspace"; }
            }
        }
        requirement <'MTV-08'> SearchAboveTheTree {
            doc /* The view container SHALL show a single-line search box above the tree. Typing SHALL filter the active view to the nodes whose name matches the text, case-insensitively, plus the path leading to each match, expanded, including folders never expanded before. Clearing the box SHALL restore the unfiltered tree. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Search above the tree"; }
            @Status { value = "implemented"; }
            requirement <'MTV-08.1'> SearchBoxIsNotPartOfTheTree {
                doc /* WHEN the view container is shown THEN the search box is a webview containing only the input, which talks to the extension only through `postMessage`, and the tree below it is the native tree view */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Search above the tree: Search box is not part of the tree"; }
            }
            requirement <'MTV-08.2'> SearchForAnElement {
                doc /* WHEN the Elements view is selected and the user types `engine` THEN the tree shows only the folders, files and owning elements leading to every element named like `engine`, with those elements visible, and selecting one behaves as in the unfiltered tree */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Search above the tree: Search for an element"; }
            }
            requirement <'MTV-08.3'> SearchInTheDiagramsView {
                doc /* WHEN the Diagrams view is selected and the user types `state` THEN the tree shows only the diagram files whose names match and the folders leading to them */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Search above the tree: Search in the Diagrams view"; }
            }
            requirement <'MTV-08.4'> NoMatch {
                doc /* WHEN the text matches nothing THEN the tree shows a single "No matches" item and the box keeps the text */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Search above the tree: No match"; }
            }
            requirement <'MTV-08.5'> ClearSearch {
                doc /* WHEN the user clears the box or presses Escape in it THEN the unfiltered tree returns, with previously expanded nodes still expanded */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Search above the tree: Clear search"; }
            }
        }
        requirement <'MTV-09'> DeleteASysMLFileFromTheTree {
            doc /* A `.sysml` file node in the Elements view SHALL offer "Delete File" in its context menu. The command SHALL ask for confirmation, naming the file and, when elements in other workspace files reference its elements, how many references in which files will no longer resolve. On confirmation the file SHALL be moved to the trash (or deleted when the trash is unavailable), its open text editors closed, and the tree and model updated. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Delete a SysML file from the tree"; }
            @Status { value = "implemented"; }
            requirement <'MTV-09.1'> DeleteAnUnreferencedFile {
                doc /* WHEN the user chooses "Delete File" on `models/old.sysml` and confirms THEN the file is moved to the trash, it disappears from the tree, and its elements are no longer in the model or the agent tools */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Delete a SysML file from the tree: Delete an unreferenced file"; }
            }
            requirement <'MTV-09.2'> DeleteAReferencedFile {
                doc /* WHEN the user chooses "Delete File" on `vehicle.sysml`, whose `Engine` is used by `part engine : Engine;` in `system.sysml` THEN the confirmation states that 1 reference in `system.sysml` will no longer resolve, and nothing is deleted unless the user confirms */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Delete a SysML file from the tree: Delete a referenced file"; }
            }
            requirement <'MTV-09.3'> Cancel {
                doc /* WHEN the user cancels the confirmation THEN the file is unchanged */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Delete a SysML file from the tree: Cancel"; }
            }
            requirement <'MTV-09.4'> UnsavedChanges {
                doc /* WHEN the file has unsaved changes in an open editor THEN the confirmation says so, and confirming deletes the file without saving those changes */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Delete a SysML file from the tree: Unsaved changes"; }
            }
        }
        requirement <'MTV-10'> DiagramActionsFromTree {
            doc /* The tree SHALL offer, for an element, showing it in a diagram where it appears, adding it to the active diagram ("Add to Diagram", without changing the model), and creating a new diagram from it. While `sysml.tree.followCursor` is on and the tree is visible, selecting a node in a diagram SHALL reveal and select the corresponding tree item. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Diagram actions from tree"; }
            @Status { value = "implemented"; }
            requirement <'MTV-10.1'> ShowInDiagrams {
                doc /* WHEN the user invokes "Show in Diagram" on an element that appears in one or more diagram files THEN the user may pick a diagram and it opens with that element selected */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Diagram actions from tree: Show in diagrams"; }
            }
            requirement <'MTV-10.2'> AddToActiveDiagram {
                doc /* WHEN the user invokes "Add to Diagram" on part def `Wheel` THEN a `Wheel` node appears on the active diagram and only the diagram file changes */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Diagram actions from tree: Add to active diagram"; }
            }
            requirement <'MTV-10.3'> DiagramSelection {
                doc /* WHEN the user selects a node in an open diagram THEN the corresponding tree item is revealed and selected */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Diagram actions from tree: Diagram selection"; }
            }
        }
        requirement <'MTV-11'> TreeActionsEditTheModel {
            doc /* The tree SHALL provide context-menu actions to add a child element of an allowed kind, rename an element, and delete an element; these actions SHALL apply through the model-synchronization rules. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree actions edit the model"; }
            @Status { value = "implemented"; }
            requirement <'MTV-11.1'> DeleteFromTree {
                doc /* WHEN the user deletes a part usage from the tree and confirms THEN its declaration is removed from the `.sysml` text and the node disappears from the tree */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree actions edit the model: Delete from tree"; }
            }
        }
        requirement <'MTV-12'> TreeDragIsTestedEndToEnd {
            doc /* Dragging a tree element onto a diagram SHALL work for every diagram kind and SHALL drop at the pointer position. An integration test SHALL cover it. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree drag is tested end to end"; }
            @Status { value = "implemented"; }
            requirement <'MTV-12.1'> DropPosition {
                doc /* WHEN the user drags an element onto a point of a State Transition diagram THEN the node is placed at that point */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree drag is tested end to end: Drop position"; }
            }
        }
        requirement <'MTV-13'> NewDiagramOnAFile {
            doc /* "New Diagram…" SHALL be offered on `.sysml` file nodes in the tree and on `.sysml` files in the Explorer context menu. With one top-level element it SHALL be the root; with several a quick pick SHALL ask which. Only kinds that fit the root SHALL be offered. A file with no top-level elements or with parse errors and no last good version SHALL give a message saying why. The new diagram SHALL be placed next to the file by default and stay unsaved until saved. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "New Diagram on a file"; }
            @Status { value = "implemented"; }
            requirement <'MTV-13.1'> OnePackage {
                doc /* WHEN the user runs "New Diagram…" on a file with one package THEN the package is the root and the kind choice follows */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "New Diagram on a file: One package"; }
            }
            requirement <'MTV-13.2'> SeveralPackages {
                doc /* WHEN the file has two top-level packages THEN a quick pick lists them */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "New Diagram on a file: Several packages"; }
            }
            requirement <'MTV-13.3'> EmptyFile {
                doc /* WHEN the file has no top-level elements THEN a message says it cannot be used and why */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "New Diagram on a file: Empty file"; }
            }
        }
        requirement <'MTV-14'> TitleBarActions {
            doc /* The tree title bar SHALL show New File, New Folder, Refresh, and Collapse All in that order. Change View SHALL stay, and Clear Search SHALL show while a search is active. Collapse All SHALL use the built-in collapse. Refresh SHALL do a full rescan. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Title bar actions"; }
            @Status { value = "implemented"; }
            requirement <'MTV-14.1'> CollapseAll {
                doc /* WHEN the user clicks Collapse All THEN all nodes collapse */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Title bar actions: Collapse All"; }
            }
            requirement <'MTV-14.2'> Refresh {
                doc /* WHEN a file is added outside VS Code and the user clicks Refresh THEN the file appears in the tree */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Title bar actions: Refresh"; }
            }
        }
        requirement <'MTV-15'> NewFileAndNewFolderTarget {
            doc /* New File and New Folder SHALL create in the selected folder, the folder of the selected file or element, or else the workspace root. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "New File and New Folder target"; }
            @Status { value = "implemented"; }
            requirement <'MTV-15.1'> SelectedElement {
                doc /* WHEN a part is selected in `a/b.sysml` and the user clicks New File THEN the file is created in folder `a` */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "New File and New Folder target: Selected element"; }
            }
        }
        requirement <'MTV-16'> PlaceholderRowWithLiveName {
            doc /* New File and New Folder SHALL add a placeholder row in the target folder, revealed and selected, with the default name `untitled.sysml` or `New Folder` and a distinct icon, and open an input box at the top. The placeholder label SHALL follow the typed text. The row SHALL stay first among its kind while typing. Nothing SHALL be on disk until Enter. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Placeholder row with live name"; }
            @Status { value = "implemented"; }
            requirement <'MTV-16.1'> LiveLabel {
                doc /* WHEN the user types `engine` in the input box THEN the placeholder row shows `engine.sysml` */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Placeholder row with live name: Live label"; }
            }
            requirement <'MTV-16.2'> Create {
                doc /* WHEN the user presses Enter THEN the file is created, the placeholder becomes the real node, and the file opens in the text editor */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Placeholder row with live name: Create"; }
            }
            requirement <'MTV-16.3'> Cancel {
                doc /* WHEN the user presses Escape or the input box hides without accept THEN the placeholder is removed and nothing is written */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Placeholder row with live name: Cancel"; }
            }
        }
        requirement <'MTV-17'> NameValidation {
            doc /* The input box SHALL show an error for a duplicate name or invalid characters and SHALL append `.sysml` to a file name when missing. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Name validation"; }
            @Status { value = "implemented"; }
            requirement <'MTV-17.1'> Duplicate {
                doc /* WHEN the typed name already exists in the folder THEN the input box shows an error and Enter does not create it */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Name validation: Duplicate"; }
            }
        }
        requirement <'MTV-18'> CreateRelationshipInTheTree {
            doc /* The tree's context menu on an element SHALL offer "Create Relationship..." with the same valid kinds, a picker for the other end, and the same result as the diagram action. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Create Relationship in the tree"; }
            @Status { value = "implemented"; }
            requirement <'MTV-18.1'> FromTheTree {
                doc /* WHEN the user chooses Create Relationship on a requirement and picks a part THEN the satisfy relationship is written to the text and saved at once */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Create Relationship in the tree: From the tree"; }
            }
        }
        requirement <'MTV-19'> RedefineActionOnInheritedFeatures {
            doc /* The context menu of a usage SHALL offer "Redefine Inherited Feature…" when the usage inherits a feature that can be redefined, and SHALL NOT offer it otherwise. It asks which feature to redefine. After the action the tree SHALL show the redefinition under the usage. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Redefine action on inherited features"; }
            @Status { value = "implemented"; }
            requirement <'MTV-19.1'> RedefineFromTheTree {
                doc /* WHEN the user chooses Redefine Inherited Feature on a usage and picks `mass` THEN the usage shows its own `mass` redefinition and the definition is unchanged */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Redefine action on inherited features: Redefine from the tree"; }
            }
            requirement <'MTV-19.2'> NotRedefinable {
                doc /* WHEN a usage inherits no feature that can be redefined THEN the context menu has no Redefine entry */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Redefine action on inherited features: Not redefinable"; }
            }
        }
        requirement <'MTV-20'> FindAndReplaceInModel {
            doc /* The tree view and Command Palette SHALL offer "Find and Replace in Model..." that shows a preview before applying. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Find and Replace in Model"; }
            @Status { value = "implemented"; }
            requirement <'MTV-20.1'> OpenFromTheTree {
                doc /* WHEN the user runs the command THEN it asks for find and replace text and shows the preview list */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Find and Replace in Model: Open from the tree"; }
            }
        }
        requirement <'MTV-21'> SelectionFollowsIntoOpenDiagrams {
            doc /* Selecting a tree item SHALL select its node in each open diagram that shows it, without saving layout, while `sysml.tree.selectInDiagrams` is on (the default). A selection that the tree restores after a refresh, or that a slow reveal makes, SHALL NOT replace a newer selection of the user in a diagram or in the tree. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Selection follows into open diagrams"; }
            @Status { value = "implemented"; }
            requirement <'MTV-21.1'> FollowSelection {
                doc /* WHEN the user selects `engine` in the tree and a diagram shows it THEN its node is selected in that diagram */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Selection follows into open diagrams: Follow selection"; }
            }
            requirement <'MTV-21.2'> ANewerSelectionStays {
                doc /* WHEN the tree refreshes after a file change while the user selects three nodes in a diagram with Shift THEN the three nodes stay selected, and the tree shows the last of them */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Selection follows into open diagrams: A newer selection stays"; }
            }
        }
        requirement <'MTV-22'> TreeFiltersAndLibraries {
            doc /* The `sysml.tree.*` settings SHALL turn on and off in the tree the standard libraries, user libraries, root namespaces, memberships and expression internals, and the tree SHALL have a Libraries category whose elements are read-only. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree filters and Libraries"; }
            @Status { value = "implemented"; }
            requirement <'MTV-22.1'> EditInLibraryRefused {
                doc /* WHEN the user renames an element under Libraries THEN a message explains it is read-only and nothing changes, and an agent edit to the same file is refused the same way */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree filters and Libraries: Edit in library refused"; }
            }
        }
        requirement <'MTV-23'> DragAndDropMove {
            doc /* Dragging a tree element onto another SHALL move its declaration when valid, saved at once, and refuse invalid targets with a message. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Drag and drop move"; }
            @Status { value = "implemented"; }
            requirement <'MTV-23.1'> InvalidTarget {
                doc /* WHEN a package is dropped into its own child THEN a message is shown and nothing changes */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Drag and drop move: Invalid target"; }
            }
        }
        requirement <'MTV-24'> InheritanceAndStructureTrees {
            doc /* With `sysml.tree.structure` on (off by default), the tree SHALL show branches for a definition's specializations and usages, a usage's type chain and inherited features, and a "Related elements" branch. Selecting an entry SHALL open its text. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Inheritance and structure trees"; }
            @Status { value = "implemented"; }
            requirement <'MTV-24.1'> Specializations {
                doc /* WHEN `sysml.tree.structure` is on and a definition has two specializations THEN both are listed under it */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Inheritance and structure trees: Specializations"; }
            }
        }
        requirement <'MTV-25'> TreeOptions {
            doc /* The tree SHALL offer sort order, qualified names and a relations branch as persisted settings that refresh the tree at once. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree options"; }
            @Status { value = "implemented"; }
            requirement <'MTV-25.1'> QualifiedNames {
                doc /* WHEN the user enables qualified names THEN tree labels show qualified names immediately */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Tree options: Qualified names"; }
            }
        }
        requirement <'MTV-26'> ExpressionsInTheTree {
            doc /* The tree SHALL show expression text on attributes, constraints, successions and transitions, and hide expression internals by default. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Expressions in the tree"; }
            @Status { value = "implemented"; }
            requirement <'MTV-26.1'> ShowValue {
                doc /* WHEN an attribute has `= 2 + 3` THEN the tree item shows `= 2 + 3` beside its label */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Expressions in the tree: Show value"; }
            }
        }
        requirement <'MTV-27'> ScopedSearchAndShownIn {
            doc /* Search SHALL accept an `under:` scope, and a Shown In list SHALL list the diagrams and tables showing the selected element and open or delete one with confirmation, removing only the diagram file. */
            @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Scoped search and shown-in"; }
            @Status { value = "implemented"; }
            requirement <'MTV-27.1'> DeleteADiagram {
                doc /* WHEN the user deletes a diagram from the Shown In list and confirms THEN only the `.sysmld` file is removed */
                @SpecRef { spec = "openspec/specs/model-tree-view/spec.md"; title = "Scoped search and shown-in: Delete a diagram"; }
            }
        }
    }
    satisfy ModelTreeViewCapability::NativeTreeViewOfModelHierarchy by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::FoldersWithoutSysMLFiles by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::ElementPresentation by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::NavigationFromTree by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::TreeReflectsModelChanges by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::TreeReflectsModelChanges by ExtensionHostStructure::ModelMirror;
    satisfy ModelTreeViewCapability::TreeAndTextSelectionSync by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::DiagramListKeptCurrentWithoutPollingTheWorkspace by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::SearchAboveTheTree by ExtensionHostStructure::SidebarViews;
    satisfy ModelTreeViewCapability::SearchAboveTheTree by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::DeleteASysMLFileFromTheTree by ExtensionHostStructure::ModelService;
    satisfy ModelTreeViewCapability::DeleteASysMLFileFromTheTree by ExtensionHostStructure::ModelEditHost;
    satisfy ModelTreeViewCapability::DiagramActionsFromTree by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy ModelTreeViewCapability::DiagramActionsFromTree by ExtensionHostDiagramStructure::DiagramEditorPanel;
    satisfy ModelTreeViewCapability::TreeActionsEditTheModel by ExtensionHostStructure::ModelEditHost;
    satisfy ModelTreeViewCapability::TreeActionsEditTheModel by ExtensionHostStructure::ModelService;
    // Proved by the integration test test/integration/projects-views.ts (drag from the tree onto a diagram); that test is outside the model.
    satisfy ModelTreeViewCapability::TreeDragIsTestedEndToEnd by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::TreeDragIsTestedEndToEnd by DiagramWebviewStructure::Renderer;
    satisfy ModelTreeViewCapability::NewDiagramOnAFile by ExtensionHostDiagramStructure::DiagramCommands;
    satisfy ModelTreeViewCapability::NewDiagramOnAFile by ExtensionHostDiagramStructure::DiagramState;
    satisfy ModelTreeViewCapability::TitleBarActions by ExtensionHostStructure::Activation;
    satisfy ModelTreeViewCapability::TitleBarActions by ExtensionHostStructure::TreeActions;
    satisfy ModelTreeViewCapability::NewFileAndNewFolderTarget by ExtensionHostStructure::TreeActions;
    satisfy ModelTreeViewCapability::PlaceholderRowWithLiveName by ExtensionHostStructure::TreeActions;
    satisfy ModelTreeViewCapability::NameValidation by ExtensionHostStructure::TreeActions;
    satisfy ModelTreeViewCapability::CreateRelationshipInTheTree by ExtensionHostStructure::TreeActions;
    satisfy ModelTreeViewCapability::CreateRelationshipInTheTree by RustCoreEditStructure::RelationEdits;
    satisfy ModelTreeViewCapability::CreateRelationshipInTheTree by ExtensionHostStructure::ModelService;
    satisfy ModelTreeViewCapability::RedefineActionOnInheritedFeatures by ExtensionHostStructure::ModelEditHost;
    satisfy ModelTreeViewCapability::RedefineActionOnInheritedFeatures by RustCoreEditStructure::RelationEdits;
    satisfy ModelTreeViewCapability::FindAndReplaceInModel by ExtensionHostStructure::ModelEditHost;
    satisfy ModelTreeViewCapability::FindAndReplaceInModel by RustCoreEditStructure::RenameMove;
    satisfy ModelTreeViewCapability::SelectionFollowsIntoOpenDiagrams by ExtensionHostStructure::Activation;
    satisfy ModelTreeViewCapability::SelectionFollowsIntoOpenDiagrams by ExtensionHostDiagramStructure::DiagramNavigation;
    satisfy ModelTreeViewCapability::TreeFiltersAndLibraries by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::DragAndDropMove by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::DragAndDropMove by RustCoreEditStructure::RenameMove;
    satisfy ModelTreeViewCapability::DragAndDropMove by ExtensionHostStructure::ModelService;
    satisfy ModelTreeViewCapability::InheritanceAndStructureTrees by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::TreeOptions by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::ExpressionsInTheTree by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::ScopedSearchAndShownIn by ExtensionHostStructure::ModelTreeView;
    satisfy ModelTreeViewCapability::ScopedSearchAndShownIn by ExtensionHostDiagramStructure::DiagramState;
    satisfy ModelTreeViewCapability::ScopedSearchAndShownIn by ExtensionHostDiagramStructure::DiagramCommands;
    // derived from 27 of 27 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy ModelTreeViewCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 4 of 27 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy ModelTreeViewCapability by RustCoreStructure::RustCore;
}
