# ModelTreeView <!-- qn: SysMLEditorRequirements::ModelTreeView -->

1 **TREE modelTreeViewCapability** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability -->

The Model tree view of the workspace: browsing, selecting, and acting on elements and files.

1.1 **TREE-01 nativeTreeViewOfModelHierarchy** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy -->

The extension SHALL contribute a VS Code native tree view (not a webview) rooted at the workspace folders, showing folders, then files, then their contents. A filter in the view's title bar, remembered per workspace, SHALL switch between three views that all keep the folder structure: Elements (the default), which shows `.sysml` files and the ownership hierarchy of their elements; Diagrams, which shows `.sysmld` diagram files; and All, which shows both.

- Satisfied by: treeModel, treeProvider

1.1.1 **TREE-01.1 workspaceWithSysMLFilesInFolders** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy::workspaceWithSysMLFilesInFolders -->

WHEN the workspace contains `fixtures/sysml-v2-models/SE_Models/Vehicle.sysml` and the user opens the SysML Model view in the Elements view THEN the tree shows `fixtures`, then `sysml-v2-models`, then `SE_Models`, then `Vehicle.sysml`, and expanding the file shows its top-level elements, whose owned members appear in source order

1.1.2 **TREE-01.2 diagramsView** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy::diagramsView -->

WHEN the workspace contains `models/vehicle/vehicle-general.sysmld` and the user switches the filter to Diagrams THEN the tree shows `models`, then `vehicle`, then `vehicle-general.sysmld` with its diagram kind (for example "General") as description; the diagram file has no children and selecting it opens it in the diagram editor; `.sysml` files are not shown

1.1.3 **TREE-01.3 workspaceWithoutDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy::workspaceWithoutDiagrams -->

WHEN the workspace contains no `.sysmld` files and the Diagrams view is selected THEN the tree shows the workspace folders and their subfolders, all marked "no diagrams"

1.1.4 **TREE-01.4 allView** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy::allView -->

WHEN the folder `models/vehicle` contains `vehicle.sysml` and `vehicle-general.sysmld` and the user switches the filter to All THEN `vehicle` lists its subfolders, then `vehicle.sysml` (expandable to its elements), then `vehicle-general.sysmld` (a leaf with its kind), and a folder is marked empty ("no SysML files or diagrams") only when nothing below it holds either; search matches element, `.sysml` file and diagram names

1.1.5 **TREE-01.5 multiRootWorkspace** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy::multiRootWorkspace -->

WHEN the workspace has more than one workspace folder THEN each view has one root node per workspace folder

1.1.6 **TREE-01.6 workspaceWithoutSysMLFiles** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy::workspaceWithoutSysMLFiles -->

WHEN the workspace contains no `.sysml` files and the Elements view is selected THEN the tree still shows the workspace folders and their folders, all marked "no SysML files", and "New SysML File" is available from the view's title bar and from each folder's context menu, creating the file in that folder

1.1.7 **TREE-01.7 noWorkspaceFolder** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nativeTreeViewOfModelHierarchy::noWorkspaceFolder -->

WHEN no folder is open THEN the view shows a welcome message with an action to open a folder

1.2 **TREE-02 foldersWithoutSysMLFiles** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::foldersWithoutSysMLFiles -->

In both views the tree SHALL show every workspace folder that is not excluded by `files.exclude` or `sysml.exclude`, including folders that contain no file of the kind the view shows at any depth. Such a folder SHALL be marked as empty (description "no SysML files" in the Elements view, "no diagrams" in the Diagrams view, and a dimmed icon); expanding it SHALL show only its subfolders, which are marked the same way. Folders appear before files, each sorted by name.

- Satisfied by: treeModel, treeProvider

1.2.1 **TREE-02.1 folderWithNoSysMLFiles** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::foldersWithoutSysMLFiles::folderWithNoSysMLFiles -->

WHEN the workspace contains a folder `docs/` with no `.sysml` file below it THEN `docs` appears in the tree, marked "no SysML files", and expanding it shows only its subfolders, each marked "no SysML files"

1.2.2 **TREE-02.2 excludedFolder** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::foldersWithoutSysMLFiles::excludedFolder -->

WHEN a folder matches `files.exclude` or `sysml.exclude` (for example `node_modules`) THEN it does not appear in the tree

1.2.3 **TREE-02.3 folderCreatedOrDeleted** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::foldersWithoutSysMLFiles::folderCreatedOrDeleted -->

WHEN a folder is created, deleted or gains its first `.sysml` file THEN the tree updates without collapsing unaffected expanded nodes

1.3 **TREE-03 elementPresentation** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::elementPresentation -->

Each tree item SHALL show the element's declared name (or short name / `<unnamed>` when absent), an icon distinguishing its kind (e.g. package, part def, part, port, action, requirement, connection), and a description showing its type (e.g. `: Engine`) when it is a typed usage.

- Satisfied by: treeModel, treeProvider

1.3.1 **TREE-03.1 typedUsage** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::elementPresentation::typedUsage -->

WHEN the model contains `part engine : Engine;` THEN the tree item label is `engine`, its icon is the part-usage icon, and its description includes `Engine`

1.4 **TREE-04 navigationFromTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::navigationFromTree -->

Selecting a tree item SHALL offer navigation to the element's declaration in the text editor.

- Satisfied by: treeProvider, activation

1.4.1 **TREE-04.1 revealInSource** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::navigationFromTree::revealInSource -->

WHEN the user invokes "Go to Definition" on a tree item THEN the defining `.sysml` file opens with the element's declaration selected

1.5 **TREE-05 treeReflectsModelChanges** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeReflectsModelChanges -->

The tree SHALL refresh affected nodes when any `.sysml` file changes (from text edits, diagram edits, or file system changes) without collapsing unaffected expanded nodes.

- Satisfied by: treeProvider, serverModelClient

1.5.1 **TREE-05.1 textEditAddsElement** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeReflectsModelChanges::textEditAddsElement -->

WHEN the user types a new `part def Wheel;` into a package and the document changes THEN `Wheel` appears under that package within one second, and other expanded nodes remain expanded

1.6 **TREE-06 treeAndTextSelectionSync** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeAndTextSelectionSync -->

When enabled, moving the cursor onto a declaration in the text editor SHALL reveal and select the corresponding tree node.

- Satisfied by: treeProvider

1.6.1 **TREE-06.1 cursorOnDeclaration** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeAndTextSelectionSync::cursorOnDeclaration -->

WHEN the user places the cursor on `part engine : Engine;` in the text editor THEN the `engine` tree item is revealed and selected

1.7 **TREE-07 diagramListKeptCurrentWithoutPollingTheWorkspace** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::diagramListKeptCurrentWithoutPollingTheWorkspace -->

The Diagrams view SHALL keep its list of `.sysmld` files current from file-system events, and SHALL NOT periodically search the whole workspace. Because file watchers can miss changes inside a folder created moments earlier, the extension SHALL re-read only a newly created folder a small number of times over the following seconds, then stop.

- Satisfied by: treeProvider

1.7.1 **TREE-07.1 diagramDeletedFromAJustCreatedFolder** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::diagramListKeptCurrentWithoutPollingTheWorkspace::diagramDeletedFromAJustCreatedFolder -->

WHEN a folder is created, a diagram is added to it, and the diagram is deleted within a few seconds THEN within ten seconds the folder is marked "no diagrams", and no full-workspace search ran

1.7.2 **TREE-07.2 idleWorkspace** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::diagramListKeptCurrentWithoutPollingTheWorkspace::idleWorkspace -->

WHEN no files or folders change THEN the extension performs no directory reads or workspace searches for the Diagrams view

1.8 **TREE-08 searchAboveTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::searchAboveTheTree -->

The view container SHALL show a single-line search box above the tree. Typing SHALL filter the active view (Elements or Diagrams) to the nodes whose name matches the text, case-insensitively, plus the path leading to each match, expanded, including folders never expanded before. Clearing the box SHALL restore the unfiltered tree.

- Satisfied by: searchBoxHost, searchWebview, treeProvider

1.8.1 **TREE-08.1 searchBoxIsNotPartOfTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::searchAboveTheTree::searchBoxIsNotPartOfTheTree -->

WHEN the view container is shown THEN the search box is a webview containing only the input, which talks to the extension only through `postMessage`, and the tree below it is the native tree view

1.8.2 **TREE-08.2 searchForAnElement** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::searchAboveTheTree::searchForAnElement -->

WHEN the Elements view is selected and the user types `engine` THEN the tree shows only the folders, files and owning elements leading to every element named like `engine`, with those elements visible, and selecting one behaves as in the unfiltered tree

1.8.3 **TREE-08.3 searchInTheDiagramsView** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::searchAboveTheTree::searchInTheDiagramsView -->

WHEN the Diagrams view is selected and the user types `state` THEN the tree shows only the diagram files whose names match and the folders leading to them

1.8.4 **TREE-08.4 noMatch** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::searchAboveTheTree::noMatch -->

WHEN the text matches nothing THEN the tree shows a single "No matches" item and the box keeps the text

1.8.5 **TREE-08.5 clearSearch** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::searchAboveTheTree::clearSearch -->

WHEN the user clears the box or presses Escape in it THEN the unfiltered tree returns, with previously expanded nodes still expanded

1.9 **TREE-09 deleteASysMLFileFromTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::deleteASysMLFileFromTheTree -->

A `.sysml` file node in the Elements view SHALL offer "Delete File" in its context menu. The command SHALL ask for confirmation, naming the file and, when elements in other workspace files reference its elements, how many references in which files will no longer resolve. On confirmation the file SHALL be moved to the trash (or deleted when the trash is unavailable), its open text editors closed, and the tree and model updated.

- Satisfied by: modelInteraction, modelService

1.9.1 **TREE-09.1 deleteAnUnreferencedFile** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::deleteASysMLFileFromTheTree::deleteAnUnreferencedFile -->

WHEN the user chooses "Delete File" on `models/old.sysml` and confirms THEN the file is moved to the trash, it disappears from the tree, and its elements are no longer in the model or the agent tools

1.9.2 **TREE-09.2 deleteAReferencedFile** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::deleteASysMLFileFromTheTree::deleteAReferencedFile -->

WHEN the user chooses "Delete File" on `vehicle.sysml`, whose `Engine` is used by `part engine : Engine;` in `system.sysml` THEN the confirmation states that 1 reference in `system.sysml` will no longer resolve, and nothing is deleted unless the user confirms

1.9.3 **TREE-09.3 cancel** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::deleteASysMLFileFromTheTree::cancel -->

WHEN the user cancels the confirmation THEN the file is unchanged

1.9.4 **TREE-09.4 unsavedChanges** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::deleteASysMLFileFromTheTree::unsavedChanges -->

WHEN the file has unsaved changes in an open editor THEN the confirmation says so, and confirming deletes the file without saving those changes

1.10 **TREE-10 diagramActionsFromTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::diagramActionsFromTree -->

The tree SHALL offer, for an element, showing it in a diagram where it appears, adding it to the active diagram, and creating a new diagram from it. When enabled, selecting a node in a diagram SHALL reveal and select the corresponding tree item.

- Satisfied by: diagramCommandBinding, diagramCustomEditor, treeProvider

1.10.1 **TREE-10.1 showInDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::diagramActionsFromTree::showInDiagrams -->

WHEN the user invokes "Show in Diagram" on an element that appears in one or more diagram files THEN the user may pick a diagram and it opens with that element selected

1.10.2 **TREE-10.2 addToActiveDiagram** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::diagramActionsFromTree::addToActiveDiagram -->

WHEN the user invokes "Add to Active Diagram" on part def `Wheel` THEN a `Wheel` node appears on the active diagram and only the diagram file changes

1.10.3 **TREE-10.3 diagramSelection** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::diagramActionsFromTree::diagramSelection -->

WHEN the user selects a node in an open diagram THEN the corresponding tree item is revealed and selected

1.11 **TREE-11 treeActionsEditTheModel** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeActionsEditTheModel -->

The tree SHALL provide context-menu actions to add a child element of an allowed kind, rename an element, and delete an element; these actions SHALL apply through the model-synchronization rules.

- Satisfied by: modelInteraction, modelService

1.11.1 **TREE-11.1 deleteFromTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeActionsEditTheModel::deleteFromTree -->

WHEN the user deletes a part usage from the tree and confirms THEN its declaration is removed from the `.sysml` text and the node disappears from the tree

1.12 **TREE-12 addToDiagram** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::addToDiagram -->

The tree's context menu SHALL offer "Add to Diagram" (replacing "Add to Active Diagram") for elements, adding them to the active diagram without changing the model. "Show in Diagram" SHALL stay.

- Satisfied by: diagramCommandBinding

1.12.1 **TREE-12.1 addFromTheContextMenu** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::addToDiagram::addFromTheContextMenu -->

WHEN the user right-clicks part def `Wheel` and chooses "Add to Diagram" THEN a `Wheel` node appears in the active diagram

1.13 **TREE-13 treeDragIsTestedEndToEnd** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeDragIsTestedEndToEnd -->

Dragging a tree element onto a diagram SHALL work for every diagram kind and SHALL drop at the pointer position. An integration test SHALL cover it.

- Satisfied by: treeProvider, diagramCustomEditor

1.13.1 **TREE-13.1 dropPosition** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeDragIsTestedEndToEnd::dropPosition -->

WHEN the user drags an element onto a point of a State Transition diagram THEN the node is placed at that point

1.14 **TREE-14 newDiagramOnAFile** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::newDiagramOnAFile -->

"New Diagram…" SHALL be offered on `.sysml` file nodes in the tree and on `.sysml` files in the Explorer context menu. With one top-level element it SHALL be the root; with several a quick pick SHALL ask which. Only kinds that fit the root SHALL be offered. A file with no top-level elements or with parse errors and no last good version SHALL give a message saying why. The new diagram SHALL be placed next to the file by default and stay unsaved until saved.

- Satisfied by: diagramCommandBinding, diagramAuthoring

1.14.1 **TREE-14.1 onePackage** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::newDiagramOnAFile::onePackage -->

WHEN the user runs "New Diagram…" on a file with one package THEN the package is the root and the kind choice follows

1.14.2 **TREE-14.2 severalPackages** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::newDiagramOnAFile::severalPackages -->

WHEN the file has two top-level packages THEN a quick pick lists them

1.14.3 **TREE-14.3 emptyFile** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::newDiagramOnAFile::emptyFile -->

WHEN the file has no top-level elements THEN a message says it cannot be used and why

1.15 **TREE-15 titleBarActions** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::titleBarActions -->

The tree title bar SHALL show New File, New Folder, Refresh, and Collapse All in that order. Change View SHALL stay, and Clear Search SHALL show while a search is active. Collapse All SHALL use the built-in collapse. Refresh SHALL do a full rescan.

- Satisfied by: activation, treeProvider

1.15.1 **TREE-15.1 collapseAll** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::titleBarActions::collapseAll -->

WHEN the user clicks Collapse All THEN all nodes collapse

1.15.2 **TREE-15.2 refresh** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::titleBarActions::refresh -->

WHEN a file is added outside VS Code and the user clicks Refresh THEN the file appears in the tree

1.16 **TREE-16 newFileAndNewFolderTarget** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::newFileAndNewFolderTarget -->

New File and New Folder SHALL create in the selected folder, the folder of the selected file or element, or else the workspace root.

- Satisfied by: newEntryFlow

1.16.1 **TREE-16.1 selectedElement** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::newFileAndNewFolderTarget::selectedElement -->

WHEN a part is selected in `a/b.sysml` and the user clicks New File THEN the file is created in folder `a`

1.17 **TREE-17 placeholderRowWithLiveName** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::placeholderRowWithLiveName -->

New File and New Folder SHALL add a placeholder row in the target folder, revealed and selected, with the default name `untitled.sysml` or `New Folder` and a distinct icon, and open an input box at the top. The placeholder label SHALL follow the typed text. The row SHALL stay first among its kind while typing. Nothing SHALL be on disk until Enter.

- Satisfied by: newEntryFlow, treeProvider

1.17.1 **TREE-17.1 liveLabel** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::placeholderRowWithLiveName::liveLabel -->

WHEN the user types `engine` in the input box THEN the placeholder row shows `engine.sysml`

1.17.2 **TREE-17.2 create** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::placeholderRowWithLiveName::create -->

WHEN the user presses Enter THEN the file is created, the placeholder becomes the real node, and the file opens in the text editor

1.17.3 **TREE-17.3 cancel** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::placeholderRowWithLiveName::cancel -->

WHEN the user presses Escape or the input box hides without accept THEN the placeholder is removed and nothing is written

1.18 **TREE-18 nameValidation** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nameValidation -->

The input box SHALL show an error for a duplicate name or invalid characters and SHALL append `.sysml` to a file name when missing.

- Satisfied by: newEntryFlow

1.18.1 **TREE-18.1 duplicate** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::nameValidation::duplicate -->

WHEN the typed name already exists in the folder THEN the input box shows an error and Enter does not create it

1.19 **TREE-19 createRelationshipInTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::createRelationshipInTheTree -->

The tree's context menu on an element SHALL offer "Create Relationship..." with the same valid kinds, a picker for the other end, and the same result as the diagram action.

- Satisfied by: relationshipCreator

1.19.1 **TREE-19.1 fromTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::createRelationshipInTheTree::fromTheTree -->

WHEN the user chooses Create Relationship on a requirement and picks a part THEN the satisfy relationship is written to the text and saved at once

1.20 **TREE-20 redefineActionOnInheritedFeatures** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::redefineActionOnInheritedFeatures -->

An inherited feature shown under a usage SHALL offer "Redefine" when it can be redefined, and no action when it cannot. After the action the tree SHALL show the redefinition under the usage.

- Satisfied by: modelInteraction, refactorEditor, treeModel

1.20.1 **TREE-20.1 redefineFromTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::redefineActionOnInheritedFeatures::redefineFromTheTree -->

WHEN the user chooses Redefine on inherited `mass` under a usage THEN the usage shows its own `mass` redefinition and the definition is unchanged

1.20.2 **TREE-20.2 notRedefinable** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::redefineActionOnInheritedFeatures::notRedefinable -->

WHEN an inherited feature cannot be redefined THEN the context menu has no Redefine entry

1.21 **TREE-21 findAndReplaceInModel** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::findAndReplaceInModel -->

The tree view and Command Palette SHALL offer "Find and Replace in Model..." that shows a preview before applying.

- Satisfied by: modelInteraction, findReplaceEngine

1.21.1 **TREE-21.1 openFromTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::findAndReplaceInModel::openFromTheTree -->

WHEN the user runs the command THEN it asks for find and replace text and shows the preview list

1.22 **TREE-22 selectionFollowsIntoOpenDiagrams** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::selectionFollowsIntoOpenDiagrams -->

Selecting a tree item SHALL select its node in each open diagram that shows it, without saving layout.

- Satisfied by: diagramCustomEditor

1.22.1 **TREE-22.1 followSelection** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::selectionFollowsIntoOpenDiagrams::followSelection -->

WHEN the user selects `engine` in the tree and a diagram shows it THEN its node is selected in that diagram

1.23 **TREE-23 treeFiltersAndLibraries** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeFiltersAndLibraries -->

The tree SHALL offer toggles for standard libraries, user libraries, root namespaces, memberships and expression internals, and a Libraries category whose elements are read-only.

- Satisfied by: treeModel, treeProvider

1.23.1 **TREE-23.1 editInLibraryRefused** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeFiltersAndLibraries::editInLibraryRefused -->

WHEN the user renames an element under Libraries THEN a message explains it is read-only and nothing changes, and an agent edit to the same file is refused the same way

1.24 **TREE-24 dragAndDropMove** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::dragAndDropMove -->

Dragging a tree element onto another SHALL move its declaration when valid, saved at once, and refuse invalid targets with a message.

- Satisfied by: treeProvider, memberEditor

1.24.1 **TREE-24.1 invalidTarget** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::dragAndDropMove::invalidTarget -->

WHEN a package is dropped into its own child THEN a message is shown and nothing changes

1.25 **TREE-25 inheritanceAndStructureTrees** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::inheritanceAndStructureTrees -->

The tree SHALL show a definition's specializations and usages, a usage's type chain and inherited features, and a Related Elements submenu that navigates to the text.

- Satisfied by: treeModel

1.25.1 **TREE-25.1 specializations** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::inheritanceAndStructureTrees::specializations -->

WHEN a definition has two specializations THEN both are listed under it

1.26 **TREE-26 treeOptions** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeOptions -->

The tree SHALL offer sort order, qualified names and a relations branch as persisted settings that refresh the tree at once.

- Satisfied by: treeModel, treeProvider

1.26.1 **TREE-26.1 qualifiedNames** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::treeOptions::qualifiedNames -->

WHEN the user enables qualified names THEN tree labels show qualified names immediately

1.27 **TREE-27 expressionsInTheTree** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::expressionsInTheTree -->

The tree SHALL show expression text on attributes, constraints, successions and transitions, and hide expression internals by default.

- Satisfied by: treeModel

1.27.1 **TREE-27.1 showValue** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::expressionsInTheTree::showValue -->

WHEN an attribute has `= 2 + 3` THEN the tree label shows `2 + 3`

1.28 **TREE-28 scopedSearchAndShownIn** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::scopedSearchAndShownIn -->

Search SHALL accept an `under:` scope, and a Shown In list SHALL list the diagrams and tables showing the selected element and open or delete one with confirmation, removing only the diagram file.

- Satisfied by: treeModel, searchBoxHost, diagramIndex, diagramCommandBinding

1.28.1 **TREE-28.1 deleteADiagram** (requirement) <!-- qn: SysMLEditorRequirements::ModelTreeView::modelTreeViewCapability::scopedSearchAndShownIn::deleteADiagram -->

WHEN the user deletes a diagram from the Shown In list and confirms THEN only the `.sysmld` file is removed

Satisfaction: the components whose code implements each requirement (one comment per requirement names the code).

src/tree/tree-model.ts rootNodes and childNodes build the folder, file and element hierarchy; src/tree/tree-provider.ts ModelTreeProvider (setFilter, VIEW_ID sysmlModel) is the native view with the three filters

src/tree/tree-model.ts FolderEnv and rootNodes list folders without SysML files; src/tree/tree-provider.ts folderItem marks them empty ("no SysML files", dimmed icon)

src/tree/tree-model.ts labelOf, descriptionOf and iconKeyOf give name, type description and kind icon; tree-provider.ts buildItem sets them on the TreeItem

src/tree/tree-provider.ts goToDefinition opens the declaration in the text editor (registered for sysml.goToDefinition in src/extension.ts)

src/tree/tree-provider.ts onModelChange and fireTargeted refresh affected nodes only; src/client/server-index.ts ServerIndex reports the changed documents from model/changed

src/tree/tree-provider.ts registerCursorSync reveals the tree node of the declaration under the cursor

src/tree/tree-provider.ts onDiagramFile, rescanCreatedFolder and runScan keep the diagram list from file events; src/tree/rescan-scheduler.ts RescanScheduler limits the re-reads of a new folder

src/tree/search-view.ts SearchViewProvider takes the text; src/tree/tree-provider.ts setQuery, elementFilterNow and stepMatch filter and expand the matches; src/webview/search draws the box

src/model-service/commands.ts registers sysml.tree.deleteFile; src/model-service/delete-file.ts referencesToFile and deleteFileConfirmation count the references that stop resolving

src/diagram/commands.ts showInDiagram, addToActiveDiagram and newDiagram; src/diagram/selection-follow.ts and src/diagram/diagram-editor.ts report a diagram selection that tree-provider.ts revealNode follows

src/model-service/commands.ts registers sysml.tree.addChild, rename and delete; src/model-service/service.ts ModelService sends them as intents to the planner

src/diagram/commands.ts addToActiveDiagram ("Add to Diagram") places the element without a model edit

src/tree/tree-provider.ts ModelTreeDragAndDrop.handleDrag puts the element on the data transfer; src/diagram/diagram-editor.ts takes the drop at the pointer position

src/diagram/commands.ts newDiagram (on file nodes and Explorer files) and src/diagram/new-diagram.ts choose the root and the fitting kinds

src/extension.ts registers sysml.tree.newFile, newFolder, refresh and clearSearch; src/tree/tree-provider.ts refreshAll does the full rescan

src/tree/new-entry.ts newEntryTarget picks the folder; src/tree/new-entry-flow.ts NewEntryFlow creates the entry

src/tree/new-entry.ts placeholderNode and withPlaceholder; src/tree/new-entry-flow.ts shows the input box; tree-provider.ts startNewEntry and updateNewEntry follow the typed text

src/tree/new-entry.ts validateName and effectiveName (duplicate name, invalid characters, .sysml suffix)

src/tree/create-relationship.ts createRelationshipFromTree, chooseKind and relationCandidates

src/model-service/commands.ts sysml.tree.redefine and src/tree/related.ts inherited features; crates/sysml-core/src/edit/redefine.rs plans the redefinition

src/model-service/commands.ts sysml.findReplace shows the preview; crates/sysml-core/src/edit/find_replace.rs plans the edits

src/diagram/selection-follow.ts selectionForOpenDiagrams selects the node in each open diagram without saving the layout

src/tree/filters.ts TreeFilters, librariesRoot and libraryRefusal (read-only libraries); tree-provider.ts librariesContent reads them

src/tree/drop.ts planTreeDrop and tree-provider.ts handleDrop refuse invalid targets; crates/sysml-core/src/edit/move_member.rs plans the move

src/tree/tree-model.ts childNodes (specializations, usages, type chain) and src/tree/related.ts relatedGroups (Related Elements)

src/tree/options.ts TreeOptions (sort, qualifiedNames, relations) read by tree-provider.ts loadOptions

src/tree/options.ts relationLines and tree-model.ts isVisible hide expression internals

src/tree/tree-model.ts and search-view.ts parse the under: scope; src/diagram/shown-in.ts shownIn and src/diagram/commands.ts shownInList open or delete a diagram file

