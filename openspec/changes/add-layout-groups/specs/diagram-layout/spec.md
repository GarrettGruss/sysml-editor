## ADDED Requirements

### Requirement: Layout groups in the diagram file
A diagram SHALL be able to hold groups of nodes, each with its own layout (algorithm and direction), and groups SHALL nest. Groups SHALL be stored in the `.sysmld` file as view data under a `groups` key, SHALL be ignored (and preserved) by readers that do not know them, and SHALL NOT change the file format version. A model edit (rename, delete, move, create) SHALL NOT write, add or remove groups.

#### Scenario: Older reader
- **WHEN** an editor that does not know groups opens, edits and saves a diagram that has groups
- **THEN** the diagram is drawn as before and the saved file still holds the groups

#### Scenario: Rename
- **WHEN** a member element is renamed in the model
- **THEN** the group still contains that node and the groups are unchanged

#### Scenario: Delete from the model
- **WHEN** a member element is deleted from the model
- **THEN** its node stays in the diagram as unresolved and in its group until the node is removed from the diagram, which also removes it from the group

#### Scenario: New element
- **WHEN** an element is added to a diagram with groups and all its lines go to nodes of one group
- **THEN** it joins that group, otherwise it is laid out beside the groups and the tool answer lists it as ungrouped

### Requirement: Members at different nesting levels
When the members of a group sit in different containers, the system SHALL place the group in the lowest common container and SHALL represent a deeper member by its ancestor that is a direct child of that container. It SHALL report each such lift, and SHALL report and ignore a group that overlaps another group or contains itself.

#### Scenario: Deep member
- **WHEN** a group lists a node and a node nested two levels deeper in another container
- **THEN** the second node's top container joins the group and the answer lists the lift

### Requirement: Groups as nested layouts
Each group SHALL be laid out with its own algorithm inside its region, and its size SHALL be taken into account by the level above. Layout SHALL stay in the diagram webview. The same input SHALL give the same layout.

#### Scenario: Mixed algorithms
- **WHEN** a diagram has a `layered` group and a `columns` group joined by lines
- **THEN** both groups are laid out by their algorithms, placed without overlap, and every line between them is drawn and counted

### Requirement: Lines across group borders
The router SHALL draw every line whose ends are in different groups, SHALL cross a group border once per line, SHALL bundle lines of the same pair of groups in parallel runs, and SHALL count them in the crossings of the diagram. A line that cannot be drawn without passing through a node it does not end on SHALL be reported.

#### Scenario: Bundled lines
- **WHEN** eight lines join two groups
- **THEN** they cross the border in parallel runs and the crossings between them are counted

### Requirement: Algorithms
The system SHALL offer the layouts `layered`, `tree`, `radial`, `stress`, `grid` and `columns`. An unknown value SHALL fall back to the diagram's layout and be reported.

#### Scenario: Unknown algorithm
- **WHEN** a group names an algorithm that does not exist
- **THEN** the group uses the diagram's algorithm and the answer reports it

### Requirement: Defaults by diagram kind
A call to `sysml_layout_diagram` with no strategy SHALL choose layout groups and options from the diagram's kind and shape (hub, context, two-sided allocation or satisfaction, state machine, action flow, tree, interconnection). Automatic groups SHALL NOT be written into the file.

#### Scenario: Hub
- **WHEN** an interconnection diagram has a part with at least eight interfaces and the tool is called with no arguments
- **THEN** the hub is placed in the middle with its neighbours on both sides and the answer names the `hub` strategy

### Requirement: Candidates and the better result
The tool SHALL lay the diagram out with up to three candidates, report crossings and size for each, and keep the result with the fewest crossings. When the best result has more crossings than the current layout it SHALL keep the current layout unless forced.

#### Scenario: Worse layout
- **WHEN** the best candidate has more crossings than the stored layout
- **THEN** the stored layout is kept, `kept` is true and the candidates are listed

### Requirement: Tool and editor surface
`sysml_layout_diagram` SHALL accept `strategy`, `groups` and `maxNodes`. The editor SHALL offer commands to group the selected nodes, ungroup, set a group's layout and set the diagram's strategy. All layout edits SHALL be undoable and unsaved until the diagram is saved.

#### Scenario: Group the selection
- **WHEN** the user runs Group Selected Nodes on three nodes and sets the group layout to `columns`
- **THEN** the three nodes are laid out as a column and the diagram is marked unsaved

### Requirement: Diagram list
A project SHALL be able to commit a `diagrams.toml` listing diagrams (path, kind, root, elements, optional strategy and groups). `sysml diagrams check` SHALL run without the editor and SHALL fail when a listed file is missing, does not match the resolved elements, has saved crossings above the bar, or is over the size limit.

#### Scenario: Missing file
- **WHEN** a listed diagram file does not exist
- **THEN** `sysml diagrams check` fails and names it

### Requirement: Build and refresh
`sysml diagrams build` and `refresh` SHALL update node sets without the editor and SHALL lay out through the open editor; without an editor they SHALL report the diagrams still needing layout and exit non-zero.

#### Scenario: No editor
- **WHEN** `sysml diagrams build` runs with no editor connected
- **THEN** node sets are updated, no positions are written and the command reports the diagrams pending layout

#### Scenario: Refresh after a rename
- **WHEN** a model element is renamed and `sysml diagrams refresh` runs
- **THEN** diagrams whose nodes and crossings still meet the bar are left unchanged

### Requirement: Size limit
The system SHALL report, for each laid-out diagram, its node count, the limit (default 20 nodes per view (TBR)), and the owners and groups with at least 5 nodes (TBR) that could be shown in a detail diagram. A diagram over the limit SHALL be reported with a warning and SHALL still be laid out.

#### Scenario: Over the limit
- **WHEN** a diagram has 30 nodes
- **THEN** the answer reports `over: true` with the suggested owners and the layout is applied

### Requirement: Node size follows edges
Auto layout SHALL make a node larger when it has more line ends so that the ends on one side are at least 16 px apart (TBR), SHALL keep the size of a node with few lines, and SHALL NOT make a node smaller than a size set by the user.

#### Scenario: Hub with 28 edges
- **WHEN** a hub has 28 lines
- **THEN** the line ends on each side are at least 16 px apart

### Requirement: Layout benchmark
The repository SHALL hold a fixed benchmark of 30 diagrams, a fixed set of model edits, a readability bar, exact agent prompts and a record schema under `test/benchmark/layout/`. The benchmark SHALL run unchanged on the v0.13.0 build and on later builds, and SHALL record tool calls, tokens and wall time.

#### Scenario: Baseline
- **WHEN** the benchmark runs on the v0.13.0 build
- **THEN** a baseline record is committed before v0.14.0 layout work is measured
