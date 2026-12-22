# web-viewer Specification

## Purpose
A read-only web page in the gallery that draws a release's diagrams in a browser, without VS Code or a language server.

## Requirements

### Requirement: Read-only viewer
The gallery SHALL offer a page that draws a release's `.sysmld` diagrams in a browser, without VS Code and without a language server. The page SHALL offer no editing.

#### Scenario: Read only
- **WHEN** a reader drags a node or presses Delete
- **THEN** the diagram does not change

### Requirement: Same drawing as the editor
The viewer SHALL place nodes, lines and labels as the Markdown preview does for the same diagram and model.

#### Scenario: Same positions
- **WHEN** the viewer and the Markdown preview draw the same diagram in the same browser
- **THEN** boxes, line routes and label texts are the same

### Requirement: Navigation in a diagram
A reader SHALL be able to pan, zoom and fit the diagram, by pointer, by touch and by keyboard.

#### Scenario: Keyboard
- **WHEN** a reader uses only the keyboard
- **THEN** panning, zooming and fitting are possible

### Requirement: Selection and details
A reader SHALL be able to select a node or a line. The viewer SHALL then show its name, kind, qualified name, type, multiplicity, documentation, owner and relationships, as far as the element has them.

#### Scenario: Select a part
- **WHEN** a reader selects a part that has documentation
- **THEN** the documentation and the part's relationships are shown

### Requirement: Find
A reader SHALL be able to find nodes of the open diagram by a part of their label.

#### Scenario: Two matches
- **WHEN** a reader searches for a text that two nodes contain
- **THEN** each can be brought into view in turn

### Requirement: Data prepared in advance
The data of the viewer SHALL be computed when a case is added to the gallery and published as static files. Preparing the same case twice SHALL give the same files.

#### Scenario: Diagram that cannot be built
- **WHEN** a diagram file of the case cannot be read
- **THEN** the preparation fails and names the file

#### Scenario: Allocation lines
- **WHEN** a diagram shows both ends of an `@Allocation` record
- **THEN** the viewer draws the allocation line, as the editor does

### Requirement: Links
Each diagram, and each node and line in it, SHALL have an address. Opening the address SHALL show the diagram with the item selected and in view.

#### Scenario: Shared link
- **WHEN** a link to a node is opened in a new tab
- **THEN** its diagram opens with the node selected and its details shown

### Requirement: Back and Forward
Opening another diagram SHALL add one step to the browser history. Selecting an item SHALL change the address without adding a step.

#### Scenario: Back
- **WHEN** a reader opens a diagram, selects three nodes, opens another diagram and presses Back
- **THEN** the first diagram is shown with the last selected node selected

### Requirement: Links that do not match
An address that does not match the release SHALL show a message and a way to the diagrams that exist.

#### Scenario: Unknown diagram
- **WHEN** a link names a diagram the case does not contain
- **THEN** a message and the list of the case's diagrams appear

### Requirement: One level per view
The viewer SHALL show one diagram at a time, mark each node that has a diagram of its own, open that diagram on Enter, and go up on Shift+Enter with the node the reader came from selected.

#### Scenario: Open and go up
- **WHEN** a reader presses Enter on a marked node and then Shift+Enter
- **THEN** the inner diagram is shown, then the outer one with the node selected and in view

### Requirement: Breadcrumb
The viewer SHALL show the owners of the open diagram's root, with a link for each that has a diagram.

#### Scenario: Usage shown through its definition
- **WHEN** a reader opens a usage that has no diagram and whose definition has one
- **THEN** the definition's diagram opens and the path shows the usage

### Requirement: Several diagrams or none
When an element has several diagrams the viewer SHALL let the reader choose, with the kind of each. When it has none, the viewer SHALL show its details and create nothing.

#### Scenario: Several
- **WHEN** a reader opens an element with two diagrams
- **THEN** both are offered with their kinds

#### Scenario: None
- **WHEN** a reader presses Enter on a node without a diagram
- **THEN** its details are shown

### Requirement: Outline as text version
The viewer SHALL show every node and line of the open diagram as a nested text list, unresolved ones marked as unresolved. Selecting a row SHALL select the item in the drawing and bring it into view, and selecting in the drawing SHALL mark the row.

#### Scenario: Screen reader
- **WHEN** a reader uses only the list
- **THEN** every node and every line of the diagram can be read and selected

### Requirement: Colours
The viewer SHALL be readable in light, dark and forced colours. Selection and focus SHALL not depend on colour alone.

#### Scenario: Forced colours
- **WHEN** the browser has forced colours on
- **THEN** text, lines and the selection use system colours and the selection has a thicker outline

### Requirement: Touch targets
Each control outside the drawing SHALL be at least 44 by 44 CSS pixels, and every action offered on an item in the drawing SHALL also be offered by such a control.

#### Scenario: Marker on a small screen
- **WHEN** a reader on a phone selects a marked node
- **THEN** a button of at least 44 by 44 pixels opens its diagram

### Requirement: Blocked storage
The viewer SHALL work when every access to browser storage fails.

#### Scenario: Storage throws
- **WHEN** every storage access throws an error
- **THEN** diagrams, links and the theme control work

### Requirement: Viewer kept with its release
Each release's gallery SHALL be published with the viewer it was made with, and publishing a later release SHALL not change it.

#### Scenario: Later release
- **WHEN** a later release is published
- **THEN** the viewer and data of the earlier release are byte-identical

### Requirement: Galleries without viewer data
The pages of a release that has no viewer data SHALL be the same as before this change.

#### Scenario: v0.13.0
- **WHEN** the gallery is built with the v0.13.0 case, which has no viewer data
- **THEN** its page is byte-identical to before and has no link to a viewer

### Requirement: Size limit
The viewer's script SHALL be at most 2 MB, and at most 600 KB when compressed with gzip.

#### Scenario: Limit exceeded
- **WHEN** a change makes the script larger than the limit
- **THEN** a test fails

### Requirement: No other sites
The viewer SHALL request files only from the site it was loaded from, and SHALL run under a content security policy that forbids `eval` and other origins.

#### Scenario: Request log
- **WHEN** the viewer loads a diagram while its requests are logged
- **THEN** every request goes to the page's own origin
