_Exported from package `ReqModelTreeView` on 2026-12-24T15:29:03Z. A snapshot: regenerate it to refresh._

# ReqModelTreeView <!-- qn: ReqModelTreeView -->

1 **MTV ModelTreeViewCapability** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability -->

The Model tree view of the workspace: browsing, selecting, and acting on elements and files.

- Satisfied by: ExtensionHost, RustCore

1.1 **MTV-01 NativeTreeViewOfModelHierarchy** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy -->

The extension SHALL contribute a VS Code native tree view (not a webview) rooted at the workspace folders, showing folders, then files, then their contents. A filter in the view's title bar, remembered per workspace, SHALL switch between three views that all keep the folder structure: Elements (the default), which shows `.sysml` files and the ownership hierarchy of their elements; Diagrams, which shows `.sysmld` diagram files; and All, which shows both.

- Satisfied by: ModelTreeView

1.1.1 **MTV-01.1 WorkspaceWithSysMLFilesInFolders** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy::WorkspaceWithSysMLFilesInFolders -->

WHEN the workspace contains `fixtures/sysml-v2-models/SE_Models/Vehicle.sysml` and the user opens the SysML Model view in the Elements view THEN the tree shows `fixtures`, then `sysml-v2-models`, then `SE_Models`, then `Vehicle.sysml`, and expanding the file shows its top-level elements, whose owned members appear in source order

1.1.2 **MTV-01.2 DiagramsView** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy::DiagramsView -->

WHEN the workspace contains `models/vehicle/vehicle-general.sysmld` and the user switches the filter to Diagrams THEN the tree shows `models`, then `vehicle`, then `vehicle-general.sysmld` with its diagram kind (for example "General") as description; the diagram file has no children and selecting it opens it in the diagram editor; `.sysml` files are not shown

1.1.3 **MTV-01.3 WorkspaceWithoutDiagrams** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy::WorkspaceWithoutDiagrams -->

WHEN the workspace contains no `.sysmld` files and the Diagrams view is selected THEN the tree shows the workspace folders and their subfolders, all marked "no diagrams"

1.1.4 **MTV-01.4 AllView** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy::AllView -->

WHEN the folder `models/vehicle` contains `vehicle.sysml` and `vehicle-general.sysmld` and the user switches the filter to All THEN `vehicle` lists its subfolders, then `vehicle.sysml` (expandable to its elements), then `vehicle-general.sysmld` (a leaf with its kind), and a folder is marked empty ("no SysML files or diagrams") only when nothing below it holds either; search matches element, `.sysml` file and diagram names

1.1.5 **MTV-01.5 MultiRootWorkspace** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy::MultiRootWorkspace -->

WHEN the workspace has more than one workspace folder THEN each view has one root node per workspace folder

1.1.6 **MTV-01.6 WorkspaceWithoutSysMLFiles** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy::WorkspaceWithoutSysMLFiles -->

WHEN the workspace contains no `.sysml` files and the Elements view is selected THEN the tree still shows the workspace folders and their folders, all marked "no SysML files", and "New File" is available from the view's title bar and from each folder's context menu, creating the file in that folder

1.1.7 **MTV-01.7 NoWorkspaceFolder** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NativeTreeViewOfModelHierarchy::NoWorkspaceFolder -->

WHEN no folder is open THEN the view shows a welcome message with an action to open a folder

1.2 **MTV-02 FoldersWithoutSysMLFiles** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::FoldersWithoutSysMLFiles -->

In every view the tree SHALL show each workspace folder that is not hidden (dot folder) and not excluded by `files.exclude` or `sysml.exclude`, also one with no file of the kind the view shows. Such a folder SHALL have a dimmed icon and the description "no SysML files", "no diagrams" (Diagrams view) or "no SysML files or diagrams" (All view); expanding it SHALL show only its subfolders, marked the same way. Folders appear before files, each sorted by name.

- Satisfied by: ModelTreeView

1.2.1 **MTV-02.1 FolderWithNoSysMLFiles** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::FoldersWithoutSysMLFiles::FolderWithNoSysMLFiles -->

WHEN the workspace contains a folder `docs/` with no `.sysml` file below it THEN `docs` appears in the tree, marked "no SysML files", and expanding it shows only its subfolders, each marked "no SysML files"

1.2.2 **MTV-02.2 ExcludedFolder** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::FoldersWithoutSysMLFiles::ExcludedFolder -->

WHEN a folder matches `files.exclude` or `sysml.exclude` (for example `node_modules`) THEN it does not appear in the tree

1.2.3 **MTV-02.3 FolderCreatedOrDeleted** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::FoldersWithoutSysMLFiles::FolderCreatedOrDeleted -->

WHEN a folder is created, deleted or gains its first `.sysml` file THEN the tree updates without collapsing unaffected expanded nodes

1.3 **MTV-03 ElementPresentation** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::ElementPresentation -->

Each tree item SHALL show the element's declared name (or short name / `<unnamed>` when absent), an icon distinguishing its kind (e.g. package, part def, part, port, action, requirement, connection), and a description showing its type (e.g. `: Engine`) when it is a typed usage.

- Satisfied by: ModelTreeView

1.3.1 **MTV-03.1 TypedUsage** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::ElementPresentation::TypedUsage -->

WHEN the model contains `part engine : Engine;` THEN the tree item label is `engine`, its icon is the part-usage icon, and its description includes `Engine`

1.4 **MTV-04 NavigationFromTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NavigationFromTree -->

Selecting a tree item SHALL offer navigation to the element's declaration in the text editor.

- Satisfied by: ModelTreeView

1.4.1 **MTV-04.1 RevealInSource** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NavigationFromTree::RevealInSource -->

WHEN the user invokes "Go to Definition" on a tree item THEN the defining `.sysml` file opens with the element's declaration selected

1.5 **MTV-05 TreeReflectsModelChanges** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeReflectsModelChanges -->

The tree SHALL refresh affected nodes when any `.sysml` file changes (from text edits, diagram edits, or file system changes) without collapsing unaffected expanded nodes.

- Satisfied by: ModelTreeView, ModelMirror

1.5.1 **MTV-05.1 TextEditAddsElement** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeReflectsModelChanges::TextEditAddsElement -->

WHEN the user types a new `part def Wheel;` into a package and the document changes THEN `Wheel` appears under that package within one second, and other expanded nodes remain expanded

1.6 **MTV-06 TreeAndTextSelectionSync** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeAndTextSelectionSync -->

While `sysml.tree.followCursor` is on (the default), moving the cursor onto a declaration in the text editor SHALL reveal and select the corresponding tree node.

- Satisfied by: ModelTreeView

1.6.1 **MTV-06.1 CursorOnDeclaration** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeAndTextSelectionSync::CursorOnDeclaration -->

WHEN the user places the cursor on `part engine : Engine;` in the text editor THEN the `engine` tree item is revealed and selected

1.7 **MTV-07 DiagramListKeptCurrentWithoutPollingTheWorkspace** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DiagramListKeptCurrentWithoutPollingTheWorkspace -->

The Diagrams view SHALL keep its list of `.sysmld` files current from file-system events, and SHALL NOT periodically search the whole workspace. Because file watchers can miss changes inside a folder created moments earlier, the extension SHALL re-read only a newly created folder a small number of times over the following seconds, then stop.

- Satisfied by: ModelTreeView

1.7.1 **MTV-07.1 DiagramDeletedFromAJustCreatedFolder** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DiagramListKeptCurrentWithoutPollingTheWorkspace::DiagramDeletedFromAJustCreatedFolder -->

WHEN a folder is created, a diagram is added to it, and the diagram is deleted within a few seconds THEN within ten seconds the folder is marked "no diagrams", and no full-workspace search ran

1.7.2 **MTV-07.2 IdleWorkspace** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DiagramListKeptCurrentWithoutPollingTheWorkspace::IdleWorkspace -->

WHEN no files or folders change THEN the extension performs no directory reads or workspace searches for the Diagrams view

1.8 **MTV-08 SearchAboveTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SearchAboveTheTree -->

The view container SHALL show a single-line search box above the tree. Typing SHALL filter the active view to the nodes whose name matches the text, case-insensitively, plus the path leading to each match, expanded, including folders never expanded before. Clearing the box SHALL restore the unfiltered tree.

- Satisfied by: SidebarViews, ModelTreeView

1.8.1 **MTV-08.1 SearchBoxIsNotPartOfTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SearchAboveTheTree::SearchBoxIsNotPartOfTheTree -->

WHEN the view container is shown THEN the search box is a webview containing only the input, which talks to the extension only through `postMessage`, and the tree below it is the native tree view

1.8.2 **MTV-08.2 SearchForAnElement** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SearchAboveTheTree::SearchForAnElement -->

WHEN the Elements view is selected and the user types `engine` THEN the tree shows only the folders, files and owning elements leading to every element named like `engine`, with those elements visible, and selecting one behaves as in the unfiltered tree

1.8.3 **MTV-08.3 SearchInTheDiagramsView** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SearchAboveTheTree::SearchInTheDiagramsView -->

WHEN the Diagrams view is selected and the user types `state` THEN the tree shows only the diagram files whose names match and the folders leading to them

1.8.4 **MTV-08.4 NoMatch** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SearchAboveTheTree::NoMatch -->

WHEN the text matches nothing THEN the tree shows a single "No matches" item and the box keeps the text

1.8.5 **MTV-08.5 ClearSearch** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SearchAboveTheTree::ClearSearch -->

WHEN the user clears the box or presses Escape in it THEN the unfiltered tree returns, with previously expanded nodes still expanded

1.9 **MTV-09 DeleteASysMLFileFromTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DeleteASysMLFileFromTheTree -->

A `.sysml` file node in the Elements view SHALL offer "Delete File" in its context menu. The command SHALL ask for confirmation, naming the file and, when elements in other workspace files reference its elements, how many references in which files will no longer resolve. On confirmation the file SHALL be moved to the trash (or deleted when the trash is unavailable), its open text editors closed, and the tree and model updated.

- Satisfied by: ModelService, ModelEditHost

1.9.1 **MTV-09.1 DeleteAnUnreferencedFile** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DeleteASysMLFileFromTheTree::DeleteAnUnreferencedFile -->

WHEN the user chooses "Delete File" on `models/old.sysml` and confirms THEN the file is moved to the trash, it disappears from the tree, and its elements are no longer in the model or the agent tools

1.9.2 **MTV-09.2 DeleteAReferencedFile** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DeleteASysMLFileFromTheTree::DeleteAReferencedFile -->

WHEN the user chooses "Delete File" on `vehicle.sysml`, whose `Engine` is used by `part engine : Engine;` in `system.sysml` THEN the confirmation states that 1 reference in `system.sysml` will no longer resolve, and nothing is deleted unless the user confirms

1.9.3 **MTV-09.3 Cancel** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DeleteASysMLFileFromTheTree::Cancel -->

WHEN the user cancels the confirmation THEN the file is unchanged

1.9.4 **MTV-09.4 UnsavedChanges** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DeleteASysMLFileFromTheTree::UnsavedChanges -->

WHEN the file has unsaved changes in an open editor THEN the confirmation says so, and confirming deletes the file without saving those changes

1.10 **MTV-10 DiagramActionsFromTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DiagramActionsFromTree -->

The tree SHALL offer, for an element, showing it in a diagram where it appears, adding it to the active diagram ("Add to Diagram", without changing the model), and creating a new diagram from it. While `sysml.tree.followCursor` is on and the tree is visible, selecting a node in a diagram SHALL reveal and select the corresponding tree item.

- Satisfied by: DiagramCommands, DiagramEditorPanel

1.10.1 **MTV-10.1 ShowInDiagrams** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DiagramActionsFromTree::ShowInDiagrams -->

WHEN the user invokes "Show in Diagram" on an element that appears in one or more diagram files THEN the user may pick a diagram and it opens with that element selected

1.10.2 **MTV-10.2 AddToActiveDiagram** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DiagramActionsFromTree::AddToActiveDiagram -->

WHEN the user invokes "Add to Diagram" on part def `Wheel` THEN a `Wheel` node appears on the active diagram and only the diagram file changes

1.10.3 **MTV-10.3 DiagramSelection** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DiagramActionsFromTree::DiagramSelection -->

WHEN the user selects a node in an open diagram THEN the corresponding tree item is revealed and selected

1.11 **MTV-11 TreeActionsEditTheModel** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeActionsEditTheModel -->

The tree SHALL provide context-menu actions to add a child element of an allowed kind, rename an element, and delete an element; these actions SHALL apply through the model-synchronization rules.

- Satisfied by: ModelEditHost, ModelService

1.11.1 **MTV-11.1 DeleteFromTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeActionsEditTheModel::DeleteFromTree -->

WHEN the user deletes a part usage from the tree and confirms THEN its declaration is removed from the `.sysml` text and the node disappears from the tree

1.12 **MTV-12 TreeDragIsTestedEndToEnd** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeDragIsTestedEndToEnd -->

Dragging a tree element onto a diagram SHALL work for every diagram kind and SHALL drop at the pointer position. An integration test SHALL cover it.

- Satisfied by: ModelTreeView, Renderer

1.12.1 **MTV-12.1 DropPosition** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeDragIsTestedEndToEnd::DropPosition -->

WHEN the user drags an element onto a point of a State Transition diagram THEN the node is placed at that point

1.13 **MTV-13 NewDiagramOnAFile** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NewDiagramOnAFile -->

"New Diagram…" SHALL be offered on `.sysml` file nodes in the tree and on `.sysml` files in the Explorer context menu. With one top-level element it SHALL be the root; with several a quick pick SHALL ask which. Only kinds that fit the root SHALL be offered. A file with no top-level elements or with parse errors and no last good version SHALL give a message saying why. The new diagram SHALL be placed next to the file by default and stay unsaved until saved.

- Satisfied by: DiagramCommands, DiagramState

1.13.1 **MTV-13.1 OnePackage** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NewDiagramOnAFile::OnePackage -->

WHEN the user runs "New Diagram…" on a file with one package THEN the package is the root and the kind choice follows

1.13.2 **MTV-13.2 SeveralPackages** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NewDiagramOnAFile::SeveralPackages -->

WHEN the file has two top-level packages THEN a quick pick lists them

1.13.3 **MTV-13.3 EmptyFile** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NewDiagramOnAFile::EmptyFile -->

WHEN the file has no top-level elements THEN a message says it cannot be used and why

1.14 **MTV-14 TitleBarActions** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TitleBarActions -->

The tree title bar SHALL show New File, New Folder, Refresh, and Collapse All in that order. Change View SHALL stay, and Clear Search SHALL show while a search is active. Collapse All SHALL use the built-in collapse. Refresh SHALL do a full rescan.

- Satisfied by: Activation, TreeActions

1.14.1 **MTV-14.1 CollapseAll** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TitleBarActions::CollapseAll -->

WHEN the user clicks Collapse All THEN all nodes collapse

1.14.2 **MTV-14.2 Refresh** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TitleBarActions::Refresh -->

WHEN a file is added outside VS Code and the user clicks Refresh THEN the file appears in the tree

1.15 **MTV-15 NewFileAndNewFolderTarget** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NewFileAndNewFolderTarget -->

New File and New Folder SHALL create in the selected folder, the folder of the selected file or element, or else the workspace root.

- Satisfied by: TreeActions

1.15.1 **MTV-15.1 SelectedElement** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NewFileAndNewFolderTarget::SelectedElement -->

WHEN a part is selected in `a/b.sysml` and the user clicks New File THEN the file is created in folder `a`

1.16 **MTV-16 PlaceholderRowWithLiveName** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::PlaceholderRowWithLiveName -->

New File and New Folder SHALL add a placeholder row in the target folder, revealed and selected, with the default name `untitled.sysml` or `New Folder` and a distinct icon, and open an input box at the top. The placeholder label SHALL follow the typed text. The row SHALL stay first among its kind while typing. Nothing SHALL be on disk until Enter.

- Satisfied by: TreeActions

1.16.1 **MTV-16.1 LiveLabel** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::PlaceholderRowWithLiveName::LiveLabel -->

WHEN the user types `engine` in the input box THEN the placeholder row shows `engine.sysml`

1.16.2 **MTV-16.2 Create** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::PlaceholderRowWithLiveName::Create -->

WHEN the user presses Enter THEN the file is created, the placeholder becomes the real node, and the file opens in the text editor

1.16.3 **MTV-16.3 Cancel** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::PlaceholderRowWithLiveName::Cancel -->

WHEN the user presses Escape or the input box hides without accept THEN the placeholder is removed and nothing is written

1.17 **MTV-17 NameValidation** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NameValidation -->

The input box SHALL show an error for a duplicate name or invalid characters and SHALL append `.sysml` to a file name when missing.

- Satisfied by: TreeActions

1.17.1 **MTV-17.1 Duplicate** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::NameValidation::Duplicate -->

WHEN the typed name already exists in the folder THEN the input box shows an error and Enter does not create it

1.18 **MTV-18 CreateRelationshipInTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::CreateRelationshipInTheTree -->

The tree's context menu on an element SHALL offer "Create Relationship..." with the same valid kinds, a picker for the other end, and the same result as the diagram action.

- Satisfied by: TreeActions, RelationEdits, ModelService

1.18.1 **MTV-18.1 FromTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::CreateRelationshipInTheTree::FromTheTree -->

WHEN the user chooses Create Relationship on a requirement and picks a part THEN the satisfy relationship is written to the text and saved at once

1.19 **MTV-19 RedefineActionOnInheritedFeatures** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::RedefineActionOnInheritedFeatures -->

The context menu of a usage SHALL offer "Redefine Inherited Feature…" when the usage inherits a feature that can be redefined, and SHALL NOT offer it otherwise. It asks which feature to redefine. After the action the tree SHALL show the redefinition under the usage.

- Satisfied by: ModelEditHost, RelationEdits

1.19.1 **MTV-19.1 RedefineFromTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::RedefineActionOnInheritedFeatures::RedefineFromTheTree -->

WHEN the user chooses Redefine Inherited Feature on a usage and picks `mass` THEN the usage shows its own `mass` redefinition and the definition is unchanged

1.19.2 **MTV-19.2 NotRedefinable** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::RedefineActionOnInheritedFeatures::NotRedefinable -->

WHEN a usage inherits no feature that can be redefined THEN the context menu has no Redefine entry

1.20 **MTV-20 FindAndReplaceInModel** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::FindAndReplaceInModel -->

The tree view and Command Palette SHALL offer "Find and Replace in Model..." that shows a preview before applying.

- Satisfied by: ModelEditHost, RenameMove

1.20.1 **MTV-20.1 OpenFromTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::FindAndReplaceInModel::OpenFromTheTree -->

WHEN the user runs the command THEN it asks for find and replace text and shows the preview list

1.21 **MTV-21 SelectionFollowsIntoOpenDiagrams** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SelectionFollowsIntoOpenDiagrams -->

Selecting a tree item SHALL select its node in each open diagram that shows it, without saving layout, while `sysml.tree.selectInDiagrams` is on (the default). A selection that the tree restores after a refresh, or that a slow reveal makes, SHALL NOT replace a newer selection of the user in a diagram or in the tree.

- Satisfied by: Activation, DiagramNavigation

1.21.1 **MTV-21.1 FollowSelection** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SelectionFollowsIntoOpenDiagrams::FollowSelection -->

WHEN the user selects `engine` in the tree and a diagram shows it THEN its node is selected in that diagram

1.21.2 **MTV-21.2 ANewerSelectionStays** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::SelectionFollowsIntoOpenDiagrams::ANewerSelectionStays -->

WHEN the tree refreshes after a file change while the user selects three nodes in a diagram with Shift THEN the three nodes stay selected, and the tree shows the last of them

1.22 **MTV-22 TreeFiltersAndLibraries** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeFiltersAndLibraries -->

The `sysml.tree.*` settings SHALL turn on and off in the tree the standard libraries, user libraries, root namespaces, memberships and expression internals, and the tree SHALL have a Libraries category whose elements are read-only.

- Satisfied by: ModelTreeView

1.22.1 **MTV-22.1 EditInLibraryRefused** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeFiltersAndLibraries::EditInLibraryRefused -->

WHEN the user renames an element under Libraries THEN a message explains it is read-only and nothing changes, and an agent edit to the same file is refused the same way

1.23 **MTV-23 DragAndDropMove** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DragAndDropMove -->

Dragging a tree element onto another SHALL move its declaration when valid, saved at once, and refuse invalid targets with a message.

- Satisfied by: ModelTreeView, RenameMove, ModelService

1.23.1 **MTV-23.1 InvalidTarget** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::DragAndDropMove::InvalidTarget -->

WHEN a package is dropped into its own child THEN a message is shown and nothing changes

1.24 **MTV-24 InheritanceAndStructureTrees** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::InheritanceAndStructureTrees -->

With `sysml.tree.structure` on (off by default), the tree SHALL show branches for a definition's specializations and usages, a usage's type chain and inherited features, and a "Related elements" branch. Selecting an entry SHALL open its text.

- Satisfied by: ModelTreeView

1.24.1 **MTV-24.1 Specializations** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::InheritanceAndStructureTrees::Specializations -->

WHEN `sysml.tree.structure` is on and a definition has two specializations THEN both are listed under it

1.25 **MTV-25 TreeOptions** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeOptions -->

The tree SHALL offer sort order, qualified names and a relations branch as persisted settings that refresh the tree at once.

- Satisfied by: ModelTreeView

1.25.1 **MTV-25.1 QualifiedNames** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::TreeOptions::QualifiedNames -->

WHEN the user enables qualified names THEN tree labels show qualified names immediately

1.26 **MTV-26 ExpressionsInTheTree** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::ExpressionsInTheTree -->

The tree SHALL show expression text on attributes, constraints, successions and transitions, and hide expression internals by default.

- Satisfied by: ModelTreeView

1.26.1 **MTV-26.1 ShowValue** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::ExpressionsInTheTree::ShowValue -->

WHEN an attribute has `= 2 + 3` THEN the tree item shows `= 2 + 3` beside its label

1.27 **MTV-27 ScopedSearchAndShownIn** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::ScopedSearchAndShownIn -->

Search SHALL accept an `under:` scope, and a Shown In list SHALL list the diagrams and tables showing the selected element and open or delete one with confirmation, removing only the diagram file.

- Satisfied by: ModelTreeView, DiagramState, DiagramCommands

1.27.1 **MTV-27.1 DeleteADiagram** (requirement) <!-- qn: ReqModelTreeView::ModelTreeViewCapability::ScopedSearchAndShownIn::DeleteADiagram -->

WHEN the user deletes a diagram from the Shown In list and confirms THEN only the `.sysmld` file is removed
