# Design

## Context

Decision numbers continue after D181 (the highest used under `openspec/`). Source: issue #877 and its approved mockup, copied as a static page to `docs/mockups/drill-down.html`. The maintainer settled four points on 2026-12-21: (1) Enter opens the inside of the selected element and Shift+Enter goes up; (2) the marker is shown on nodes that have a diagram of their own and is left out of exports; (3) a usage without its own diagram opens its definition's diagram, and the path still shows the usage the user came from; (4) an element with no diagram opens a new, unsaved one. Several diagrams: a chooser with kinds and a New diagram entry. Double-click stays rename.

"Properties panel" in this change is the panel inside the diagram editor (`src/webview/diagram/tools.ts`), not the Properties view in the sidebar (`src/webview/properties/`).

### Code that exists today (read for this design)

- `showInDiagram` in `src/diagram/commands.ts` finds diagrams that *show* an element (`DiagramFileIndex.showing`) and opens one with `openAndSelect` (`diagram-editor.ts`). `shownInList` does the same with `shownIn` and adds the requirements tables. Neither finds diagrams *about* an element. `sysml_shown_in` (Rust, `crates/sysml-core/src/tools/diagram_tools.rs`) answers the "shows" question for agents and does not change.
- `newDiagram` in `commands.ts` asks for a kind, chooses a free file name beside the element's file, builds the document with `createDiagram` and calls `deps.diagrams.openNew(uri, text)`, which keeps it in memory until the user saves (D37).
- `diagramKindsFor` (`src/diagram/create.ts`) lists `general` first, then `interconnection` for structure, then always `requirements`, then the behaviour kinds. "The first kind after general" is therefore `requirements` for an action or a state, so it cannot be used as the default.
- `createDiagram` draws the root and the members the root itself *owns*, so a diagram rooted at a usage without members of its own shows them only as compartment lines, not as nodes. `setMembers` (`src/diagram/related.ts`) can add inherited parts and ports with their lines, but not inherited steps or states.
- `DiagramFileIndex` parses files lazily; `DiagramFiles` (`commands.ts`) keeps it current with a file watcher but reports no changes. `openDocuments()` gives the content of open diagrams, unsaved ones included.
- `NavHistory` keeps Back and Forward per editor group, in memory. `navigate` skips and forgets an entry whose file does not exist, so today it forgets an unsaved diagram.
- `openAndSelect` selects; it neither scrolls nor focuses the canvas.
- The canvas fills the whole page; toolbar, palette and Properties float over it (`diagram.css`). The pin mark is drawn at the top right of a node (`svg.ts`).
- The webview uses Tab, arrows, F2, Delete, Backspace, Escape, Ctrl/Cmd+A, C, V, D, F, Alt+Arrow, Alt+Shift+Arrow, Alt+Delete, Shift+F10, the Menu key and Space. Enter and Shift+Enter are free on the canvas; the inline editors, find box, palette search and quick bar use Enter themselves.

## Decisions

### D182: One resolution path, built on what exists
`DiagramFileIndex` gets `rootedAt(element, index, sourceOf, overrides)`, with the same parameters as `showing`. It narrows by the root's qualified name and then resolves the root the way nodes are resolved (`resolveReference` with the diagram's `sources` and URI), because several files may declare the same qualified name (#349). Unsaved open diagrams count. Marker, path, Open Inside and Go Up all use it. Opening goes through `openAndSelect` and `openNew`. Reason: a second index would drift from the first.

### D183: Which diagram opens
The *definition* of a usage is the first user-defined definition (not in a library) that it is typed by; when it declares no type, the one that the feature it subsets or redefines is typed by. Specialisations of the definition are not followed.

| Case for element E | Result |
|---|---|
| Diagrams rooted at E | These are the candidates |
| Else E is a usage and diagrams are rooted at its definition | These are the candidates |
| One candidate | It opens |
| Several candidates | A list: file, kind, last "New diagram…", which asks for the kind as New Diagram… does; its root is E, also when the candidates are the definition's |
| None, and E has a member that a diagram can show, own or inherited from a user-defined definition | A new unsaved diagram rooted at E |
| None, and nothing inside | E stays selected; "Nothing is inside <name>" |
| E unresolved | It stays selected; the message says it cannot be resolved |

**Root of a new diagram (decided).** E itself, also when E is a usage, as the approved mockup shows (`«part» calls : CallHandlingSystem`). What the user then sees and can do:

- The members that E inherits are drawn as nodes, marked as inherited, with the lines between them; E's own members are drawn beside them.
- Inherited members cannot be renamed, retyped or deleted here; the refusal offers Go to Definition (requirement "Inherited features are read-only").
- New members go into the body of E and leave the definition and its other usages alone.

`createDiagram` gets an option for this (`inherited`), for the four kinds below; only Open Inside sets it, so New Diagram… and the agent tools keep their result. Inherited members of library definitions are left out.

*Alternative considered:* rooted at the definition, so that one diagram serves every usage and its contents can be edited. Rejected because the approved mockup shows the usage, and the user would land on another element than the one opened. A user who wants a shared diagram makes one of the definition with New Diagram…; Open Inside then finds it for every usage without a diagram of its own.

**Kind of a new diagram (decided).** Taken from E:

| Root | Kind |
|---|---|
| Part, item, interface or connection, definition or usage (`isStructure`), also when it performs actions | Interconnection View |
| Action (`isActionLike`) | Action Flow View |
| State (`isStateKind`) | State Transition View |
| Anything else | General View |

File name and folder come from the root as in New Diagram…. Without a workspace folder the existing message "Open a folder to create a diagram file." is shown. The unsaved diagram shows the notice "New diagram, not saved. Looking inside wrote no file." with a Save button that runs the normal save. Its tab is marked unsaved from the start, so that closing it asks and a reload of the window restores it; a diagram from New Diagram… stays clean until it is changed (D37). The notice applies to every diagram that has never been saved, also one from New Diagram….

### D184: Ways in and what Enter does
Commands `sysml.diagram.openInside` and `sysml.diagram.goUp`. With a tree node as argument Open Inside uses that element; without one it uses the single node selected in the active diagram. No VS Code keybinding is contributed: the webview handles the keys, so they act only with the canvas focused.

- Enter runs Open Inside for one selected node. Shift+Enter runs Go Up whatever is selected.
- The node menu starts with "Open Inside" (Enter), then "Go Up" (Shift+Enter, disabled without a parent); "Shown In…" joins it and runs `sysml.shownIn`. The menu component today has no key labels and no disabled items; both are added.
- The strip has the buttons "Go Up" and "Open Inside" of the mockup.
- Guards: the exceptions in the spec, and `repeat` key events are ignored, so holding Enter does not fall through several levels.
- The handler calls `preventDefault` and `stopPropagation`. VS Code forwards every `keydown` that reaches the webview's window to its own keybindings, whether or not `preventDefault` was called; only stopping propagation keeps a key from the workbench.
- With a palette or connection tool active, Enter does not open the inside. Placing by Enter comes with `add-accessibility-requirements` (D193).

### D185: Path and remembered origin
When Open Inside opens a diagram, the host remembers an *origin* in memory, for the tab it opened in (also when the tab moves to another editor group): the diagram the user came from, the node and element opened, and that diagram's own origin (so the chain survives when a preview tab is replaced). A later Open Inside into the same tab replaces it. The origin holds no model elements, because the model is indexed again after every edit: it holds the diagram's URI, the node's ID and the qualified name the element had, and the element is read from the node when it is needed. A diagram's references follow renames and moves, so the node does too. When the element was deleted, the path ends with the root of the open diagram and Go Up opens the origin diagram with nothing selected. It is dropped when the tab is closed and when one of our commands other than Back, Forward or Go Up opens the diagram; VS Code does not tell us that an open tab was only revealed from the Explorer, so it is kept then.

- **Without an origin** the path is the owners of the root from the outermost package, then the root.
- **With an origin** the path is the origin diagram's path, then the nodes that contain the opened node in that diagram (without its root node), then the opened element. It is the usage's name; when the diagram is the definition's, `name : Definition`. This holds for every Open Inside, not only for definitions: an inherited part is owned by the definition, so its owners would not show where the user came from.
- A level is a button when `rootedAt` finds a diagram for it, or when it is an origin diagram; an origin level opens that origin diagram. Several diagrams of an ownership level: the chooser. Activating a level selects and shows the element of the next level, as Go Up does.
- The last level has `aria-current="page"`. The `nav` is named "Where this diagram is in the model". Long paths shorten in the middle; the full path is available as a tooltip and in the accessible names.
- The strip sits above the canvas, which gets smaller by its height; toolbar, palette and Properties move down with it.

### D186: Go Up
The parent is the origin diagram when it still exists (saved, or open and unsaved). Otherwise it is the diagram of the nearest owner of the root that has one; several give the chooser. The node to select is the origin node, or else the node that shows the root. It is scrolled into view with the smallest pan, without an edit, so nothing becomes dirty; if it is not shown, nothing is selected and the drawing is fitted. The canvas then has focus. `select` gets the optional fields `reveal` and `focus`; `add-accessibility-requirements` (D196) reuses the same function.

Go Up opens a diagram like any other open, so Back returns to the inside. `navigate` treats an open unsaved diagram as existing; otherwise Back would forget the diagram the user just looked at.

### D187: Marker
The marker is the approved shape, a small square inside a square, at the node's top-right corner; the pin mark, if any, moves to its left on screen. It is drawn 16 px with a hit area of at least 24 px at 100% zoom. Below 100% it shrinks with the diagram, so it never covers the node's name; above 100% it keeps that size. A first line as wide as the node moves into the padding beside it, on screen only. It is drawn in the overlay layer of `renderer.ts`, not by `buildSvg` in `svg.ts`, because image export and the Markdown preview use `buildSvg`. Nodes have `role="img"`, which hides children from assistive technology, so the marker is not a child of the node. It is not a Tab stop: Enter on the node does the same, and the node's accessible name says "has a diagram". The overlay ignores the pointer today, so the marker needs its own pointer handling before the node hit test.

The host sends marker ids, path, parent and unsaved state in a new message `inside`, not in `render`: finding them reads every diagram file once, and the drawing must not wait for that (see `add-diagram-open-budget`). It is sent after the first drawing and when `DiagramFiles`, an open diagram or the model changes.

### D188: Connected to and Flows in Properties
Ports stay on the frame in standard notation; no extra symbols are drawn. The host answers a selection with a `relations` message (`src/diagram/connections.ts`), so the panel does not search the model. The connections and flows are found in one walk of the model per model revision and looked up by element. `relatedElements` was not used: it lists one line per pair of elements and names the definition that declares a port instead of the part at the other end. Allocations and dependencies are not connections.

Groups: "Inside" (what Open Inside would do), "Connected to" (the title in the mockup) and "Flows"; a group without rows is left out. `add-accessibility-requirements` (D198) adds Typed by, Satisfies and Shown in. With nothing selected, the titles are "Connected to, outside this diagram" and "Flows, outside this diagram", and the groups list what lies outside: for a diagram with an origin, the connections of the opened usage; else those of the root.

A row selects the other end when it is on the diagram. Otherwise it opens the origin diagram if that shows it, else the diagram that shows it (`showing`), with the list of Show in Diagram when there are several.

### D189: Agent surface
`DiagramGesture` gets `openInside {id}`, `goUp`, `breadcrumb {label}` and `marker {id}`; the gesture `key` already reaches Enter and Shift+Enter. After these the observation is of the diagram that is now active, not of the `path` that was asked: opening can replace the panel (a preview tab), and waiting for the old one would fail. The result adds `opened` (path), `unsaved`, `breadcrumb` (label, button, current), `markers` and `prompts`. `sysml_ui_state` adds `diagrams`: path, `breadcrumb`, `canGoUp`, `unsaved` for each open diagram. Its present `navigation` field is about the requirements editor and stays.

### D190: The Markdown preview stays read-only
The preview draws no marker, no path and handles no key. Its link still opens the diagram editor.

### D191: Shared key map
Enter and Shift+Enter follow the key map of `add-accessibility-requirements` (D193). This change is done first and adds only these two keys, the menu items and the buttons.

## Risks

- The first marker pass reads every pending diagram file (cost for 1,000 diagrams TBR; measure it in `docs/performance.md`).
- A root that was renamed outside the editor leaves a diagram whose root does not resolve; it is no candidate until it resolves.
- The same diagram can be open in two editor groups with different origins; `inside` is therefore sent per panel, not per document.
