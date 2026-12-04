# sysml-editor

A VS Code extension for SysML v2 (Node 22+, npm).

## Install

Requires Node 22 or newer and VS Code 1.106 or newer.

```bash
curl -fsSL https://github.com/GarrettGruss/sysml-editor/releases/latest/download/install.sh | sh
```

This installs the `sysml` CLI, the VS Code extension (if `code` is on your PATH) and the Claude Code skills. Set `SYSML_VERSION=0.6.0` to pick a version, `SYSML_NO_EXTENSION=1` to skip the extension, `SYSML_NO_SKILLS=1` to skip the skills, `SYSML_NO_MCP=1` to skip registering the MCP server with Claude Code (done when `claude` is on the PATH). The skills are optional: an agent connected over MCP gets the same guidance from the server itself (see **AI agents**).

Manually, from a [release](https://github.com/GarrettGruss/sysml-editor/releases):

```bash
npm install -g https://github.com/GarrettGruss/sysml-editor/releases/download/v0.6.0/sysml-editor-0.6.0.tgz   # the CLI
code --install-extension sysml-editor-0.6.0.vsix                                                                # the extension
```

### CLI

```bash
sysml skills          # optional: install the skills into ~/.claude/skills for Claude Code skill discovery
sysml skills -p       # ... or into ./.claude/skills
sysml skills -pf      # overwrite skills that differ
sysml mcp install     # register the MCP bridge with Claude Code (user scope); install.sh does this when `claude` is found
sysml mcp status      # running VS Code servers
sysml -h              # help; also: sysml skills -h, man sysml
```

## Development

```bash
npm install                 # install dependencies
npm run typecheck           # tsc --noEmit
npm run build               # bundle dist/extension.js and dist/mcp-bridge.js
npm test                    # Vitest unit tests (vscode-free modules)
npm run test:integration    # @vscode/test-electron (needs a display and downloads VS Code)
```

## SysML Model view

The SysML activity bar icon opens the **SysML Model** view: a native tree of the elements declared in the workspace's `.sysml` files (the standard library is not listed). Its three views keep the folder structure (workspace folder, then folders) and are switched with the **Change View** button in the title bar (a pick list of Elements, Diagrams and All, marking the current one), remembered per workspace. **Elements** (the default) shows the `.sysml` files and, below each, its elements. **Diagrams** shows the `.sysmld` diagram files as leaves with their kind (General, Interconnection, Action Flow, State Transition, Sequence, Requirements) as description; selecting one opens it in the diagram editor. **All** shows both: in each folder its subfolders, then its `.sysml` files (expandable to their elements), then its `.sysmld` diagrams; a folder is marked "no SysML files or diagrams" only when it holds neither below it, and search matches element, `.sysml` file and diagram names. Every folder not hidden by `files.exclude` or `sysml.exclude` is shown; one with nothing to show in the current view is dimmed, marked "no SysML files" or "no diagrams", and cannot be expanded. The folder tree is shown even when the workspace has no `.sysml` file (every folder marked "no SysML files"); only with no folder open does the view offer **Open Folder**. The title bar has **New File**, **New Folder**, **Refresh** (rereads the workspace's files and folders), **Collapse All**, then **Change View** and, while a search is active, **Clear Search**. New File and New Folder create in the selected folder, else the folder of the selected file or element, else the first workspace folder: a placeholder row (`untitled.sysml` or `New Folder`) appears there, selected, and an input box at the top names it; the row's label follows what you type, `.sysml` is appended to a file name when missing, a duplicate or invalid name shows an error and Enter does nothing, Escape removes the row, and Enter creates the file (opened in the editor) or folder. **New File** and **New Folder** are also on each folder's context menu (creating in that folder), and are refused in an untrusted workspace; a search is cleared when you start one. Windows reserved names (CON, NUL, COM1, …) and names ending in a dot are refused. The **Search** box above the tree filters the active view as you type: in Elements it matches element names (declared or short name, case-insensitive) in every workspace file, in Diagrams it matches `.sysmld` file names; only the folders, files and owning elements leading to a match stay, expanded, and "No matches" shows when there are none. Escape or the clear button restores the tree and what you had expanded. The Diagrams view follows file-system events and re-reads a newly created folder a few times over the next seconds (watchers can miss files inside it), but never polls the workspace. Items show the declared name, a kind icon and a description (`: Type [mult]` for typed usages, the kind for definitions, the file name for packages at the root). Unsaved editor text is reflected within a fraction of a second. A root package whose file has syntax errors shows an error icon and keeps its last good contents; hover for the first error.

- While the standard library and the workspace files load in the background the view shows **Loading SysML model…**; activation never waits for it.
- A file that has never parsed cleanly appears as a root named after the file with an error icon and the description `syntax error`; click it to jump to the first error.
- Setting `sysml.exclude` (array of globs relative to the workspace folder, default `["**/node_modules/**"]`) lists `.sysml` files that are not indexed. It is applied together with `files.exclude` and `search.exclude` to the initial scan, file watching and opened documents. This repository's `.vscode/settings.json` excludes `fixtures/**`.
- Command **Go to Definition** (tree item click or context menu) opens the file with the element's name selected.
- In a workspace without `.sysml` files the view offers **New File** (`sysml.tree.newFile`).
- Setting `sysml.tree.followCursor` (default `true`) reveals and selects the tree node for the declaration under the text cursor while the view is visible. It also makes the tree follow the node selected in a diagram (see below).
- Context menu on an element: **New Diagram…**, **Show in Diagram** and **Add to Diagram** (see below), and the editing commands in the next section.

### Editing from the tree

The context menu of an element edits the model; every edit changes the `.sysml` text with a minimal edit (formatting, comments and order of the rest are kept) and **saves the file at once**.

- **Add Child…** asks for the kind (package, part def, part, port def, port, attribute def, attribute, item def, item, action def, action, requirement def, requirement; only the kinds that fit under the element are offered), then for a name (checked against the owner's own and inherited members while you type). Names that need it are quoted. A body is created when the owner is a declaration ending in `;`.
- **Rename…** (also **F2** in the tree) prefills the name and updates the declaration, every reference that resolves in the workspace and the `.sysmld` files that refer to the element. If some mentions of the old name could not be judged, a warning says how many.
- **Delete File** (context menu of a `.sysml` file in the Elements view) asks for confirmation naming the file, says when it has unsaved changes (they are discarded) and how many references in which other workspace files will no longer resolve, then closes its editors and moves it to the trash (deleting it permanently, with a notice, when the trash is unavailable). Not available in untrusted workspaces.
- **Delete…** always asks for confirmation and states how many elements the element owns, how many references elsewhere it has (with the first locations) and, separately, how many other textual mentions of its names could not be checked (for example inside expressions); it removes the whole declaration (body, owned members, its documentation comment) and the element's entries from every diagram. References elsewhere are left as they are and no longer resolve.
- A file with a syntax error is not edited: the message links to the error ("Go to error"). A valid file with constructs the tools do not show (state machines, calculations) can be edited.
- One **Undo** in the text editor reverses an edit made from the tree.
- **Find and Replace in Model…** (the tree's title menu and the Command Palette) asks for the text to find, the replacement and options (match case, whole word, also replace in documentation), then lists every planned change in a checkable list; untick what to keep and Enter applies the rest as one edit, saved at once and undone in one step. By default only names are replaced, each through the rename logic (references and `.sysmld` files follow); documentation text is opt-in and only the text inside `doc` comments changes. A replacement that would give two siblings the same name is refused with the clashes listed. Library files are skipped. Agents use `sysml_find_replace` (preview, then `apply: true`).
- Elements in the standard library, in files outside every workspace folder, excluded by `sysml.exclude` or that are not files on disk are read-only: the context menu offers no Add Child, Rename or Delete for them, and the properties panel and palette are disabled for them. The model service refuses such edits whoever asks (tree, diagram or agent).
- If an edit is applied but a file cannot be saved, the edit still counts: a warning names the unsaved files and offers **Save All**.

Test fixtures in `fixtures/` are git submodules: run `git submodule update --init` after cloning (tests that need them are skipped otherwise).

To try the extension, open this folder in VS Code and press F5 (Extension Development Host).

## Diagram editor

A `.sysmld` file opens in a graphical editor: a General View, an Interconnection View, a Requirements View, an Action Flow View, a State Transition View or a Sequence View of the model. A diagram stores which elements are shown and where, in the `.sysmld` file (format: [docs/diagram-format.md](docs/diagram-format.md)); names, types, compartments and relationships are read from the model and follow it within a second of a text edit. A member added to an element in the model appears in the owner's compartment (General View) but is not added as a new node; add it yourself. Layout and style actions never change SysML text; the model-editing actions described under **Editing the model from a diagram** do, and they save the `.sysml` file at once.

**Same name in several files.** A diagram refers to elements by qualified name, and several files may declare the same one (for example many models that each have a root package `Model`). Such a reference resolves, in this order, to the copy in a file listed in the diagram's `sources`; else in the `.sysml` file in the diagram's own folder, or in the nearest ancestor folder; else in any other file. Selecting a node and **Show in Tree** reveal that same copy, never another model's.

**Commands** (Command Palette, tree and toolbar)

| Command | What it does |
| --- | --- |
| `SysML: New Diagram…` (`sysml.newDiagram`) | Tree context menu or palette. Pick a view (the behaviour views are offered only for an element that fits: an action for the Action Flow View, a state for the State Transition View, an occurrence, part or interaction that owns messages for the Sequence View), then a file name (default `<element>.sysmld` next to the element's source file; an existing file is never overwritten, `Name 2.sysmld` is suggested instead). The file is created from the element and its direct members and opened. |
| `Show in Diagram` (`sysml.showInDiagram`) | Tree context menu. Lists the `.sysmld` files in the workspace that show the element, opens the chosen one and selects the node. |
| `Add to Diagram` (`sysml.addToActiveDiagram`) | Tree context menu, enabled while a diagram editor is active. Adds the element as a node (inside the node of its owner in an Interconnection View when that is shown, otherwise at top level), with relationship edges to elements already shown. |
| `SysML: Auto-layout Diagram` (`sysml.diagram.autoLayout`, toolbar **Auto-layout**) | Lays out the selected nodes again (and the lines among them), keeping them near where they were and clear of the other nodes; with nothing selected, every node. Other nodes keep their positions. |

**Mouse**: click selects, Shift-click toggles, Shift-drag on the background selects with a rubber band, drag moves (children move with their container and cannot leave it; ports slide along their owner's border), drag a handle of a selected node to resize (not below its content, nor under its nested nodes). Drag the background, use the middle button or hold Space and drag to pan. Ctrl/Cmd + wheel zooms, the wheel pans; the toolbar has **Fit**, zoom in and out. Right-click a node for **Remove from Diagram**; on an unresolved item also **Re-link…**.
Positions and sizes snap to an 8 px grid. A drag or resize is one edit when you release the button.

**Keyboard**: the diagram takes focus (visible focus ring). Tab and Shift+Tab move the selection between nodes, arrow keys nudge the selection by one grid step (Shift: four; presses within 500 ms are one edit), Ctrl/Cmd+A selects all, Escape clears the selection or cancels a gesture, Delete or Backspace performs **Remove from Diagram**, the Menu key (or Shift+F10) opens the context menu. Selected nodes are announced with their kind and name.

**What is saved when**: moving, resizing, nudging, Auto-layout, adding an element, Remove from Diagram and Re-link are each one undoable edit that makes the diagram dirty; nothing is written until you save. Automatic layout of nodes that have no stored position (on open) is not an edit: the diagram stays clean, and the computed positions are written the next time you save. **Remove from Diagram** only removes the node (with its child nodes and attached edges) from the file; the model is never changed. A reference whose element was deleted stays as an **unresolved** node (dashed, with the stored name) until you remove or re-link it; a rename typed in the text editor is followed automatically.

**Edges** are routed orthogonally: automatically laid-out diagrams use the routes ELK computes, manually placed nodes get a route with one or two bends from the sides that face each other; a stored route is kept while neither end moved. Labels sit beside the edge. A Requirements View draws satisfy and verify edges (dashed, labelled) from the satisfying or verifying element to the requirement, and `#derivation connection` statements as dashed `«derive»` edges from the derived to the original requirement (a connection with several derived ends draws only the first).

**Dragging from the tree**: dragging elements from the SysML Model view carries their qualified names on the data transfer (MIME type `application/vnd.sysml-editor.elements`, also as plain text), and the diagram accepts a drop of that type. Whether VS Code delivers a tree drag into a custom editor's webview depends on the VS Code version and was not confirmed in automated tests (they exercise the drop handler and the tree's side separately); **Add to Diagram** and **Show Element…** do the same without dragging and are always available.

**Theme**: colours come from VS Code theme variables, so light, dark and high-contrast themes work; in high contrast, borders use the contrast border colour. The PNG export used for tests and agents keeps a fixed light theme.

### Behaviour views and use cases

- **Action Flow View** (root: an action or action definition): actions as rounded boxes (`«action»`, name and `: Type`), the start node (filled circle), done (bull's-eye), fork and join bars, decision and merge diamonds, successions as solid arrows with their guard in brackets, parameter flows as dashed arrows labelled with the item or the parameter ends. Nested actions sit inside their owner. Layout runs top to bottom.
- **State Transition View** (root: a state or state definition): states as rounded boxes with `entry / ...`, `do / ...` and `exit / ...` compartments, nested states inside their owner, the initial pseudostate, and transitions labelled `trigger [guard] / effect` (absent parts are left out).
- **Sequence View** (root: an occurrence, part or interaction that owns `message` usages): lifelines as columns, messages as horizontal arrows from top to bottom in time order. A self-message is a small loop. Where the model leaves the order of two messages open they are drawn in source order and marked with `≈`. The lifeline order and widths are stored in the `.sysmld`; the vertical position of a message is computed from the time order and is never stored, so dragging a message does nothing and it snaps back.
- **Use cases** in the General View: a use case is an oval with its name inside; its subject and actors are boxes (`«subject»`, `«actor»`) joined to it by lines, and an `include` is a dashed arrow labelled `«include»`.

The palettes write the language's own statements and never rewrite an existing one: Action Flow offers Action, Fork, Join, Decide, Merge and Succession (`first a then b;`, refused when it already exists); State Transition offers State and Transition (`transition first a then b;`; the trigger, guard and effect of a selected transition are text fields in the properties panel, and the statement is written again from its parts, e.g. `transition first a accept T if g do e then b;`; text that does not parse is refused with the syntax error and nothing changes); Sequence offers Message (`message [name] from a to b;`, written as `then message ...;` right after the last message so it comes last in time order). Click an edge to select it, Delete (the key) only removes it from the diagram, and **Delete from Model…** on a node or an edge also deletes the successions or transitions that connect it, after listing them in the confirmation. A succession written as part of a node declaration (`then action b;`) has no statement of its own and cannot be deleted separately. The rules below (immediate save, inherited features read-only, reference writing) apply unchanged.

### Editing the model from a diagram

The SysML text is the source of truth and the diagram is always kept in step with it.

- **Palette** (left of the canvas): lists the kinds valid for the diagram (General: part def, port def, attribute def, item def, action def and the matching usages; Interconnection: part, port, attribute and Connection; Requirements: requirement def and requirement). Click an item, then click the container (or the canvas for the diagram's root) to create the element there. You are asked for a name; the declaration is inserted into the container's body and the node is placed where you clicked, as one edit. In a General View, nodes inside a definition always sit below its header and compartments; a click on the compartment text places the node just below it, and the definition grows to fit. Escape cancels the tool.
- **Connection**: choose Connection in the palette, click the source (port or part), then the target. `connect a.x to b.y;` is added to the nearest element that contains both ends (refused if there is none on the diagram) and the edge appears.
- **Inline rename**: double-click a node's label or press **F2** on a selected node; Enter renames (declaration, references and diagram files), Escape cancels.
- **Properties panel** (right): for a single selected node, shows kind and qualified name (read-only) and edits name, short name, type (with completion from definitions of the matching kind), multiplicity and documentation; each field commits when you leave it or press Enter. Fields are disabled, with an explanation, for inherited features, standard library elements and unresolved nodes.
- **Delete from Model…** (node context menu or command `SysML: Delete from Model…`) deletes the SysML element and what it owns from the source and removes it from every open diagram and every diagram file that shows it; it asks first when the element owns members or is referenced elsewhere. **Delete (the key) and Remove from Diagram only remove the node from the diagram and never change the model.**
- **Undo** from the diagram reverses both the text change and the diagram change. If the text was changed after the edit, nothing is undone (neither the text nor the diagram) and a warning says so; if you already undid the text yourself, only the diagram part is reverted. The tab shows as modified after such an edit (VS Code ties undo to that marker) although the files are already saved.

**Properties view (SysML sidebar).** Below the Model view, a Properties view shows the element selected in the model tree, in a diagram or under the text cursor: name, short name, kind (read-only), documentation, type, multiplicity and a relationships list (kind and other end; click to go to it). Each field commits when you leave it or press Enter; the edit goes through the same planners as the diagram and is saved at once, as one undo step. On a usage, an **Inherited (read-only)** section lists the features it inherits with the definition that declares them and a **Redefine** button (where Redefine is allowed) that inserts `:>>` in the usage. Disabled inputs say why (inherited, library or read-only file, no name, a definition has no type). The view follows the text as it changes and shows "removed" when the element is gone. The diagram's own properties panel keeps working.

**What is saved when.** A model edit (from the tree, a diagram or an agent) is written to the `.sysml` file and saved immediately, so the text and the graphical editors never disagree; saving also saves whatever else you had typed and not saved in that file. What the edit forces on diagram files (a node for the element just created, renamed references, entries removed on delete) is written to each `.sysmld` on top of its last *saved* state, also at once. Layout and style (moves, resizes, auto-layout) stay in memory until you save the diagram: a model edit never saves pending layout, and if you close without saving, the text and the diagram both show the edit but the unsaved layout is gone. Undo in the text editor removes the element and the diagram entry that was created for it (no unresolved placeholder), but only when the file parses without errors at that moment: while you type an incomplete statement, nodes are never dropped and nothing is written. If the element comes back (Redo in the text editor), its node returns at its previous position.

**Inherited features.** A usage inherits the features of its definition and supertypes. In a General View a usage lists them (in italics) in a compartment; in an Interconnection View of a usage, inherited parts and ports that are on the diagram are drawn **dashed on a muted fill** (they are not added automatically). Inherited features, and everything inside them, cannot be deleted, renamed, retyped or extended from the usage by a person or an agent (nodes and compartment lines nested under an inherited node are drawn inherited too; standard library supertypes are not followed): the message names the definition and offers **Go to Definition**. Adding a feature inside a usage adds it to that usage only; the definition and other usages are unchanged. To change an inherited feature in one usage, **Redefine Inherited Feature…** (tree context menu on a usage, or an agent's `sysml_redefine_feature`) inserts `attribute :>> mass;` into the usage's body (kind and direction are copied; an optional type, multiplicity or value can be given) and never edits the definition. It is offered for usages only, not for a definition's inherited features, and is refused for a feature that is already redefined, a library or read-only member, or one that cannot be redefined. Afterwards the feature is listed under the usage as its own member.

## Requirements editor

`SysML: Open Requirements Editor` (tree context menu on a package, Explorer menu on a `.sysml` file, or the command palette) opens a **Table**
of the requirements of a package or file (id, name, text, owner, satisfy and verify counts; inline editing, add, delete, relationships,
navigation) and a **Document** view that renders the package as a numbered specification with a table of contents, paragraphs and appendices. SysML text
stays the only stored form. See [docs/requirements-document.md](docs/requirements-document.md) for the mapping, the `DocumentAnnotations` metadata library
(`SysML: Copy Document Annotations Library to Workspace`), the `*\/` comment-terminator convention and the Markdown subset. The Requirements View palette
offers Satisfy, Verify and Derivation tools, and agents get `sysml_read_requirements_document`, `sysml_read_verification_matrix` and `sysml_create_requirement`.

## AI agents

Agents can read and validate the open SysML model, edit diagrams and edit the model (create, delete, rename, change properties, connect and satisfy) through Language Model Tools and MCP (the behaviour views included: actions, states, successions, transitions, messages), and can ask what the user is looking at (`sysml_get_editor_context`: active diagram, hovered and selected elements); model edits go through the same operations as the tree and the diagrams, are saved at once, are one undo step and are refused in untrusted workspaces. See [docs/agents.md](docs/agents.md).

**Agent guidance ships in the MCP server.** The server sends instructions on connect, offers the `sysml_guide` tool (topics `sysml-modeling`, `sysml-dodaf`, `sysml-ui-testing`, `sysml-tutor`; without a topic it lists them) and exposes the same four guides as MCP prompts. An agent connected over MCP needs no separate skill install. `sysml skills` (see **CLI**) only copies the guides into a Claude skills folder, for Claude Code skill discovery.

More, with the details in the linked docs:

- **DoDAF 2.02 documents**: `sysml_dodaf_generate` builds the views (the SV-1 Systems Interface Description among them) from annotated elements. See [docs/dodaf.md](docs/dodaf.md).
- **Diagram linter**: warns about diagrams with too many elements (`sysml.diagram.maxElements`), too large an extent, or lifelines without messages. Warnings for saved `.sysmld` files appear in the Problems panel.
- **Search filters**: the Model view search accepts `kind:<kind>` (for example `kind:part_def`), `in:<package or file>` and `doc:` (also search documentation).
- **Relationship commands**: the tree context menu offers **Convert Kind…**, **Replace Reference…** and **Reverse Relationship**.
- **Create Relationship…**: select two diagram elements and choose **Create Relationship…** in the context menu, or use it on a tree element and pick the other end. Only the kinds valid for the pair are offered (specialization, satisfy, verify, derivation, allocate, dependency, connection, flow, succession, transition); the relationship is written to the text and saved at once, and Undo restores the text. Agents can ask `sysml_relationship_kinds` first.
- **Tool schemas**: `schemas/mcp-tools.schema.json` publishes the input schemas of the MCP tools (generated by `scripts/generate-manifest.ts`).
- **Debug logging**: run "Developer: Set Log Level…" and choose SysML to see debug messages in the SysML output channel.

## License

MIT, see [LICENSE](LICENSE). Bundled third-party material (the SysML v2 grammar and standard library, antlr4ng, elkjs) keeps its own license; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
