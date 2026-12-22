## ADDED Requirements

### Requirement: Standalone read-only viewer
The system SHALL provide a browser bundle that draws `.sysmld` diagrams read-only with the same layout and drawing code as the diagram webview and the Markdown preview, with no VS Code API, no language server and no second renderer. It SHALL offer pan, zoom, fit, selection of nodes and lines, a details panel for the selection, and find, and SHALL offer no editing.

#### Scenario: Same drawing
- **WHEN** a diagram is drawn by the viewer and by the Markdown preview from the same view model
- **THEN** the SVG is the same

#### Scenario: No editor code
- **WHEN** the viewer bundle is inspected
- **THEN** it contains no reference to `acquireVsCodeApi` or `vscode`

#### Scenario: Read only
- **WHEN** a user drags a node or presses Delete
- **THEN** nothing changes and nothing is saved

### Requirement: Data computed at publish time
The model data and each diagram's view model SHALL be computed when the gallery is published, by the `sysml` CLI and the existing view-model code, and written as static JSON files with a format version. The viewer SHALL load them from its own origin and SHALL NOT parse SysML text.

#### Scenario: Publish
- **WHEN** the gallery is built for a release
- **THEN** each case has a viewer manifest, one view-model file per diagram, element details and outline files

#### Scenario: Newer data
- **WHEN** the viewer opens data with a newer format version
- **THEN** it says so and names the viewer of that release

### Requirement: Links to diagrams and elements
Every diagram and every selected element SHALL have an address, and opening the address SHALL show that diagram with that element selected and in view. Changing diagram or selecting an element SHALL create a history entry so that Back, Forward and bookmarks work. An address that does not match the release SHALL show a message and the list of the case's diagrams.

#### Scenario: Back
- **WHEN** a user opens a diagram, then another, then presses Back
- **THEN** the first diagram is shown

#### Scenario: Shared link
- **WHEN** a link to an element is opened in a new tab
- **THEN** the element's diagram opens with the element selected and its details shown

#### Scenario: Stale link
- **WHEN** a link names a diagram the release does not contain
- **THEN** a message and the diagram list appear, not a blank page

### Requirement: One level per view
The viewer SHALL show one diagram at a time and SHALL follow the drill-down rules of `add-diagram-drill-down`: a node with a diagram of its own is marked, Enter opens it, Shift+Enter goes up with the node the user came from selected, and a breadcrumb above the canvas lists the owners of the diagram's root with links where a diagram exists.

#### Scenario: Open inside
- **WHEN** a user selects a node that has a diagram and presses Enter
- **THEN** that diagram opens and the breadcrumb shows the path

#### Scenario: Go up
- **WHEN** a user presses Shift+Enter in that diagram
- **THEN** the parent diagram opens with the node they came from selected and in view

### Requirement: Viewer choices without creating diagrams
A usage without a diagram of its own SHALL open its definition's diagram, several diagrams for one element SHALL open a chooser, and an element with no diagram SHALL show its details only. The viewer SHALL NOT create diagrams, and the marker SHALL NOT appear in exported SVG.

#### Scenario: Usage
- **WHEN** a usage has no diagram and its definition has one
- **THEN** the definition's diagram opens and the path still shows the usage

#### Scenario: No diagram
- **WHEN** a user presses Enter on a node with no diagram
- **THEN** its details are shown and no diagram is created

#### Scenario: Several
- **WHEN** an element has two diagrams
- **THEN** a chooser lists each with its kind

### Requirement: Outline as text version
The viewer SHALL show the open diagram's outline as an HTML list: nodes as nested items followed by their lines, with unresolved items listed as unresolved, so that all of the diagram's content is available without the canvas. Selecting a row SHALL select the item in the drawing and bring it into view, and selecting an item in the drawing SHALL mark its row. The list SHALL come from the shared outline content function, not from a second description code.

#### Scenario: Text only
- **WHEN** a screen reader user reads the outline
- **THEN** every node and every line of the diagram is present

#### Scenario: Select from the list
- **WHEN** a row is activated
- **THEN** the item is selected in the drawing and in view

### Requirement: Colour modes, touch and keyboard
The viewer SHALL support light, dark and forced-colours modes, with forced colours using system colours and conveying selection and focus without relying on colour alone. Every interactive control SHALL be at least 44 by 44 CSS pixels or have 44 pixels of spacing. All functions SHALL be available by keyboard with a visible focus.

#### Scenario: Forced colours
- **WHEN** the browser has forced colours on
- **THEN** text, lines and the selection use system colours and the selection stays distinguishable

#### Scenario: Touch
- **WHEN** the viewer is opened on a touch device
- **THEN** pan, pinch zoom and every control work, and no control is smaller than 44 pixels

### Requirement: Blocked storage
The viewer SHALL work when `localStorage`, `sessionStorage`, cookies and IndexedDB are blocked or throw, and SHALL keep its state in the address.

#### Scenario: Storage throws
- **WHEN** every storage access throws
- **THEN** the viewer loads, shows diagrams and links work

### Requirement: Pinned viewer version per release
Each release's gallery SHALL carry its own viewer bundle and data, published together and never rebuilt for a later release, and its case pages SHALL link only to that viewer. Galleries of older releases SHALL keep working unchanged.

#### Scenario: Old release
- **WHEN** a later release is published
- **THEN** the earlier release's viewer bundle and data are byte-identical

### Requirement: Size and external requests
The viewer SHALL stay within a bundle size budget (TBR: 2 MB uncompressed and 600 KB gzip for the script) checked by a test, and SHALL make no request to any origin other than its own at run time, enforced by a content security policy that forbids `eval` and external origins.

#### Scenario: Budget
- **WHEN** the bundle grows beyond the budget
- **THEN** the build test fails

#### Scenario: Same origin only
- **WHEN** the viewer loads a diagram with a request interceptor
- **THEN** every request is to the page's own origin
