# model-tree-view Specification

## Purpose
The Model tree view of the workspace: browsing, selecting, and acting on elements and files.

## Requirements

### Requirement: Native tree view of model hierarchy
The extension SHALL contribute a VS Code native tree view (not a webview) rooted at the workspace folders, showing folders, then files, then their contents. A filter in the view's title bar, remembered per workspace, SHALL switch between three views that all keep the folder structure: Elements (the default), which shows `.sysml` files and the ownership hierarchy of their elements; Diagrams, which shows `.sysmld` diagram files; and All, which shows both.

#### Scenario: Workspace with SysML files in folders
- **WHEN** the workspace contains `fixtures/sysml-v2-models/SE_Models/Vehicle.sysml` and the user opens the SysML Model view in the Elements view
- **THEN** the tree shows `fixtures`, then `sysml-v2-models`, then `SE_Models`, then `Vehicle.sysml`, and expanding the file shows its top-level elements, whose owned members appear in source order

#### Scenario: Diagrams view
- **WHEN** the workspace contains `models/vehicle/vehicle-general.sysmld` and the user switches the filter to Diagrams
- **THEN** the tree shows `models`, then `vehicle`, then `vehicle-general.sysmld` with its diagram kind (for example "General") as description; the diagram file has no children and selecting it opens it in the diagram editor; `.sysml` files are not shown

#### Scenario: Workspace without diagrams
- **WHEN** the workspace contains no `.sysmld` files and the Diagrams view is selected
- **THEN** the tree shows the workspace folders and their subfolders, all marked "no diagrams"

#### Scenario: All view
- **WHEN** the folder `models/vehicle` contains `vehicle.sysml` and `vehicle-general.sysmld` and the user switches the filter to All
- **THEN** `vehicle` lists its subfolders, then `vehicle.sysml` (expandable to its elements), then `vehicle-general.sysmld` (a leaf with its kind), and a folder is marked empty ("no SysML files or diagrams") only when nothing below it holds either; search matches element, `.sysml` file and diagram names

#### Scenario: Multi-root workspace
- **WHEN** the workspace has more than one workspace folder
- **THEN** each view has one root node per workspace folder

#### Scenario: Workspace without SysML files
- **WHEN** the workspace contains no `.sysml` files and the Elements view is selected
- **THEN** the tree still shows the workspace folders and their folders, all marked "no SysML files", and "New File" is available from the view's title bar and from each folder's context menu, creating the file in that folder

#### Scenario: No workspace folder
- **WHEN** no folder is open
- **THEN** the view shows a welcome message with an action to open a folder

### Requirement: Folders without SysML files
In every view the tree SHALL show each workspace folder that is not hidden (dot folder) and not excluded by `files.exclude` or `sysml.exclude`, also one with no file of the kind the view shows. Such a folder SHALL have a dimmed icon and the description "no SysML files", "no diagrams" (Diagrams view) or "no SysML files or diagrams" (All view); expanding it SHALL show only its subfolders, marked the same way. Folders appear before files, each sorted by name.

#### Scenario: Folder with no SysML files
- **WHEN** the workspace contains a folder `docs/` with no `.sysml` file below it
- **THEN** `docs` appears in the tree, marked "no SysML files", and expanding it shows only its subfolders, each marked "no SysML files"

#### Scenario: Excluded folder
- **WHEN** a folder matches `files.exclude` or `sysml.exclude` (for example `node_modules`)
- **THEN** it does not appear in the tree

#### Scenario: Folder created or deleted
- **WHEN** a folder is created, deleted or gains its first `.sysml` file
- **THEN** the tree updates without collapsing unaffected expanded nodes

### Requirement: Element presentation
Each tree item SHALL show the element's declared name (or short name / `<unnamed>` when absent), an icon distinguishing its kind (e.g. package, part def, part, port, action, requirement, connection), and a description showing its type (e.g. `: Engine`) when it is a typed usage.

#### Scenario: Typed usage
- **WHEN** the model contains `part engine : Engine;`
- **THEN** the tree item label is `engine`, its icon is the part-usage icon, and its description includes `Engine`

### Requirement: Navigation from tree
Selecting a tree item SHALL offer navigation to the element's declaration in the text editor.

#### Scenario: Reveal in source
- **WHEN** the user invokes "Go to Definition" on a tree item
- **THEN** the defining `.sysml` file opens with the element's declaration selected

### Requirement: Tree reflects model changes
The tree SHALL refresh affected nodes when any `.sysml` file changes (from text edits, diagram edits, or file system changes) without collapsing unaffected expanded nodes.

#### Scenario: Text edit adds element
- **WHEN** the user types a new `part def Wheel;` into a package and the document changes
- **THEN** `Wheel` appears under that package within one second, and other expanded nodes remain expanded

### Requirement: Tree and text selection sync
While `sysml.tree.followCursor` is on (the default), moving the cursor onto a declaration in the text editor SHALL reveal and select the corresponding tree node.

#### Scenario: Cursor on declaration
- **WHEN** the user places the cursor on `part engine : Engine;` in the text editor
- **THEN** the `engine` tree item is revealed and selected

### Requirement: Diagram list kept current without polling the workspace
The Diagrams view SHALL keep its list of `.sysmld` files current from file-system events, and SHALL NOT periodically search the whole workspace. Because file watchers can miss changes inside a folder created moments earlier, the extension SHALL re-read only a newly created folder a small number of times over the following seconds, then stop.

#### Scenario: Diagram deleted from a just-created folder
- **WHEN** a folder is created, a diagram is added to it, and the diagram is deleted within a few seconds
- **THEN** within ten seconds the folder is marked "no diagrams", and no full-workspace search ran

#### Scenario: Idle workspace
- **WHEN** no files or folders change
- **THEN** the extension performs no directory reads or workspace searches for the Diagrams view

### Requirement: Search above the tree
The view container SHALL show a single-line search box above the tree. Typing SHALL filter the active view to the nodes whose name matches the text, case-insensitively, plus the path leading to each match, expanded, including folders never expanded before. Clearing the box SHALL restore the unfiltered tree.

#### Scenario: Search box is not part of the tree
- **WHEN** the view container is shown
- **THEN** the search box is a webview containing only the input, which talks to the extension only through `postMessage`, and the tree below it is the native tree view

#### Scenario: Search for an element
- **WHEN** the Elements view is selected and the user types `engine`
- **THEN** the tree shows only the folders, files and owning elements leading to every element named like `engine`, with those elements visible, and selecting one behaves as in the unfiltered tree

#### Scenario: Search in the Diagrams view
- **WHEN** the Diagrams view is selected and the user types `state`
- **THEN** the tree shows only the diagram files whose names match and the folders leading to them

#### Scenario: No match
- **WHEN** the text matches nothing
- **THEN** the tree shows a single "No matches" item and the box keeps the text

#### Scenario: Clear search
- **WHEN** the user clears the box or presses Escape in it
- **THEN** the unfiltered tree returns, with previously expanded nodes still expanded

### Requirement: Delete a SysML file from the tree
A `.sysml` file node in the Elements view SHALL offer "Delete File" in its context menu. The command SHALL ask for confirmation, naming the file and, when elements in other workspace files reference its elements, how many references in which files will no longer resolve. On confirmation the file SHALL be moved to the trash (or deleted when the trash is unavailable), its open text editors closed, and the tree and model updated.

#### Scenario: Delete an unreferenced file
- **WHEN** the user chooses "Delete File" on `models/old.sysml` and confirms
- **THEN** the file is moved to the trash, it disappears from the tree, and its elements are no longer in the model or the agent tools

#### Scenario: Delete a referenced file
- **WHEN** the user chooses "Delete File" on `vehicle.sysml`, whose `Engine` is used by `part engine : Engine;` in `system.sysml`
- **THEN** the confirmation states that 1 reference in `system.sysml` will no longer resolve, and nothing is deleted unless the user confirms

#### Scenario: Cancel
- **WHEN** the user cancels the confirmation
- **THEN** the file is unchanged

#### Scenario: Unsaved changes
- **WHEN** the file has unsaved changes in an open editor
- **THEN** the confirmation says so, and confirming deletes the file without saving those changes

### Requirement: Diagram actions from tree
The tree SHALL offer, for an element, showing it in a diagram where it appears, adding it to the active diagram ("Add to Diagram", without changing the model), and creating a new diagram from it. While `sysml.tree.followCursor` is on and the tree is visible, selecting a node in a diagram SHALL reveal and select the corresponding tree item.

#### Scenario: Show in diagrams
- **WHEN** the user invokes "Show in Diagram" on an element that appears in one or more diagram files
- **THEN** the user may pick a diagram and it opens with that element selected

#### Scenario: Add to active diagram
- **WHEN** the user invokes "Add to Diagram" on part def `Wheel`
- **THEN** a `Wheel` node appears on the active diagram and only the diagram file changes

#### Scenario: Diagram selection
- **WHEN** the user selects a node in an open diagram
- **THEN** the corresponding tree item is revealed and selected

### Requirement: Tree actions edit the model
The tree SHALL provide context-menu actions to add a child element of an allowed kind, rename an element, and delete an element; these actions SHALL apply through the model-synchronization rules.

#### Scenario: Delete from tree
- **WHEN** the user deletes a part usage from the tree and confirms
- **THEN** its declaration is removed from the `.sysml` text and the node disappears from the tree

### Requirement: Tree drag is tested end to end
Dragging a tree element onto a diagram SHALL work for every diagram kind and SHALL drop at the pointer position. An integration test SHALL cover it.

#### Scenario: Drop position
- **WHEN** the user drags an element onto a point of a State Transition diagram
- **THEN** the node is placed at that point

### Requirement: New Diagram on a file
"New Diagram…" SHALL be offered on `.sysml` file nodes in the tree and on `.sysml` files in the Explorer context menu. With one top-level element it SHALL be the root; with several a quick pick SHALL ask which. Only kinds that fit the root SHALL be offered. A file with no top-level elements or with parse errors and no last good version SHALL give a message saying why. The new diagram SHALL be placed next to the file by default and stay unsaved until saved.

#### Scenario: One package
- **WHEN** the user runs "New Diagram…" on a file with one package
- **THEN** the package is the root and the kind choice follows

#### Scenario: Several packages
- **WHEN** the file has two top-level packages
- **THEN** a quick pick lists them

#### Scenario: Empty file
- **WHEN** the file has no top-level elements
- **THEN** a message says it cannot be used and why

### Requirement: Title bar actions
The tree title bar SHALL show New File, New Folder, Refresh, and Collapse All in that order. Change View SHALL stay, and Clear Search SHALL show while a search is active. Collapse All SHALL use the built-in collapse. Refresh SHALL do a full rescan.

#### Scenario: Collapse All
- **WHEN** the user clicks Collapse All
- **THEN** all nodes collapse

#### Scenario: Refresh
- **WHEN** a file is added outside VS Code and the user clicks Refresh
- **THEN** the file appears in the tree

### Requirement: New File and New Folder target
New File and New Folder SHALL create in the selected folder, the folder of the selected file or element, or else the workspace root.

#### Scenario: Selected element
- **WHEN** a part is selected in `a/b.sysml` and the user clicks New File
- **THEN** the file is created in folder `a`

### Requirement: Placeholder row with live name
New File and New Folder SHALL add a placeholder row in the target folder, revealed and selected, with the default name `untitled.sysml` or `New Folder` and a distinct icon, and open an input box at the top. The placeholder label SHALL follow the typed text. The row SHALL stay first among its kind while typing. Nothing SHALL be on disk until Enter.

#### Scenario: Live label
- **WHEN** the user types `engine` in the input box
- **THEN** the placeholder row shows `engine.sysml`

#### Scenario: Create
- **WHEN** the user presses Enter
- **THEN** the file is created, the placeholder becomes the real node, and the file opens in the text editor

#### Scenario: Cancel
- **WHEN** the user presses Escape or the input box hides without accept
- **THEN** the placeholder is removed and nothing is written

### Requirement: Name validation
The input box SHALL show an error for a duplicate name or invalid characters and SHALL append `.sysml` to a file name when missing.

#### Scenario: Duplicate
- **WHEN** the typed name already exists in the folder
- **THEN** the input box shows an error and Enter does not create it

### Requirement: Create Relationship in the tree
The tree's context menu on an element SHALL offer "Create Relationship..." with the same valid kinds, a picker for the other end, and the same result as the diagram action.

#### Scenario: From the tree
- **WHEN** the user chooses Create Relationship on a requirement and picks a part
- **THEN** the satisfy relationship is written to the text and saved at once

### Requirement: Redefine action on inherited features
The context menu of a usage SHALL offer "Redefine Inherited Feature…" when the usage inherits a feature that can be redefined, and SHALL NOT offer it otherwise. It asks which feature to redefine. After the action the tree SHALL show the redefinition under the usage.

#### Scenario: Redefine from the tree
- **WHEN** the user chooses Redefine Inherited Feature on a usage and picks `mass`
- **THEN** the usage shows its own `mass` redefinition and the definition is unchanged

#### Scenario: Not redefinable
- **WHEN** a usage inherits no feature that can be redefined
- **THEN** the context menu has no Redefine entry

### Requirement: Find and Replace in Model
The tree view and Command Palette SHALL offer "Find and Replace in Model..." that shows a preview before applying.

#### Scenario: Open from the tree
- **WHEN** the user runs the command
- **THEN** it asks for find and replace text and shows the preview list

### Requirement: Selection follows into open diagrams
Selecting a tree item SHALL select its node in each open diagram that shows it, without saving layout, while `sysml.tree.selectInDiagrams` is on (the default). A selection that the tree restores after a refresh, or that a slow reveal makes, SHALL NOT replace a newer selection of the user in a diagram or in the tree.

#### Scenario: Follow selection
- **WHEN** the user selects `engine` in the tree and a diagram shows it
- **THEN** its node is selected in that diagram

#### Scenario: A newer selection stays
- **WHEN** the tree refreshes after a file change while the user selects three nodes in a diagram with Shift
- **THEN** the three nodes stay selected, and the tree shows the last of them

### Requirement: Tree filters and Libraries
The `sysml.tree.*` settings SHALL turn on and off in the tree the standard libraries, user libraries, root namespaces, memberships and expression internals, and the tree SHALL have a Libraries category whose elements are read-only.

#### Scenario: Edit in library refused
- **WHEN** the user renames an element under Libraries
- **THEN** a message explains it is read-only and nothing changes, and an agent edit to the same file is refused the same way

### Requirement: Drag and drop move
Dragging a tree element onto another SHALL move its declaration when valid, saved at once, and refuse invalid targets with a message.

#### Scenario: Invalid target
- **WHEN** a package is dropped into its own child
- **THEN** a message is shown and nothing changes

### Requirement: Inheritance and structure trees
With `sysml.tree.structure` on (off by default), the tree SHALL show branches for a definition's specializations and usages, a usage's type chain and inherited features, and a "Related elements" branch. Selecting an entry SHALL open its text.

#### Scenario: Specializations
- **WHEN** `sysml.tree.structure` is on and a definition has two specializations
- **THEN** both are listed under it

### Requirement: Tree options
The tree SHALL offer sort order, qualified names and a relations branch as persisted settings that refresh the tree at once.

#### Scenario: Qualified names
- **WHEN** the user enables qualified names
- **THEN** tree labels show qualified names immediately

### Requirement: Expressions in the tree
The tree SHALL show expression text on attributes, constraints, successions and transitions, and hide expression internals by default.

#### Scenario: Show value
- **WHEN** an attribute has `= 2 + 3`
- **THEN** the tree item shows `= 2 + 3` beside its label

### Requirement: Scoped search and shown-in
Search SHALL accept an `under:` scope, and a Shown In list SHALL list the diagrams and tables showing the selected element and open or delete one with confirmation, removing only the diagram file.

#### Scenario: Delete a diagram
- **WHEN** the user deletes a diagram from the Shown In list and confirms
- **THEN** only the `.sysmld` file is removed
