# Design

## Context

Decision numbers continue after D181 (the highest used under `openspec/`). Source: issue #877 and its approved mockup `docs/mockups/drill-down.html`. The maintainer settled four points: (1) Enter opens the inside of the selected element and Shift+Enter goes up; (2) the marker is shown on nodes that have a diagram of their own and is left out of exports; (3) a usage without its own diagram opens its definition's diagram, and the path still shows the usage the user came from; (4) an element with no diagram opens a new, unsaved one.

### Code that exists today (read for this design)

- `showInDiagram` in `src/diagram/commands.ts` finds diagrams that *show* an element (`DiagramFileIndex.showing`) and opens one with `openAndSelect` (`diagram-editor.ts`). It does not find diagrams *about* an element.
- `sysml_shown_in` (Rust `crates/sysml-core/src/tools/diagram_tools.rs`, TypeScript twin removed) answers the same "shows" question for agents.
- New diagrams: `createNewDiagram`-style code in `commands.ts` builds a document with `createDiagram` and calls `deps.diagrams.openNew(uri, text)`, which keeps the text in memory until the user saves (D37). `diagramKindsFor` in `src/diagram/create.ts` lists the kinds that fit an element.
- `DiagramFileIndex` (`src/diagram/diagram-index.ts`) parses diagram files lazily and is kept current by a file watcher. A document has a `root` (qualified name).
- `NavHistory` (`src/diagram/nav-history.ts`) keeps Back and Forward per editor group, in memory.
- The webview handles Tab, arrows, F2, Delete, Escape, Ctrl+A/C/V/D, Alt+Arrow, Shift+F10 and Space (`renderer.ts`, `interaction.ts`); Enter and Shift+Enter are free. Backspace removes a selected line, so it is not used for Go Up.

## Decisions

### D182: One resolution path, built on what exists
"Has a diagram" and "open inside" use one host function `diagramsInside(element)`. It extends `DiagramFileIndex` with a map from root qualified name to diagram URIs, built where a document is parsed and kept current by the same watcher and the same open-document overlay that `showing` already uses (unsaved open documents count). The command `sysml.diagram.openInside` reuses `openAndSelect`-style opening and `openNew` for the unsaved case; `showInDiagram` is not duplicated. Reason: a second index would drift from the first.

### D183: Which diagram opens
For an element E:
1. Diagrams whose root is E. If there are any, they are the candidates.
2. Otherwise, if E is a usage, diagrams whose root is E's definition (the first definition reachable by typing, specialisation not followed). They are the candidates.
3. One candidate opens directly. Several: a quick pick lists each file with its kind and ends with "New diagram…". None: a new unsaved diagram opens, rooted at E (a usage: at the usage, so the path and the content match what the user looked at), of the first kind in `diagramKindsFor(E)` after "general" when one fits, else "general" (default; see Open questions).
4. An element that cannot be a root or has nothing inside (no members) is not opened; it stays selected and the status line and the announcement say "Nothing is inside <name>".
The new unsaved diagram is created by the same code as "New Diagram…" and is saved only by the user; closing it asks as any unsaved diagram does.

### D184: Ways in and what Enter does
Enter on one selected node runs Open Inside. Shift+Enter runs Go Up. The node menu starts with "Open Inside" (shortcut label Enter), then "Go Up". The marker is a 16 px control at the node's top-right corner with the accessible name "Open the inside of <name>"; activating it runs Open Inside. Enter is ignored while an inline editor, the find box or a menu is open, with several nodes selected, with a line selected, and while a palette tool is active (then Enter places the element, D191). Double-click stays rename.

### D185: Breadcrumb and the remembered usage
A `nav` above the canvas lists the owners of the diagram's root from the outermost package to the root, then the root. A level whose element has a diagram (D182) is a button that opens it; the others, and the last (`aria-current="page"`), are text. When a diagram opened for a usage through its definition (D183 step 2), the host remembers the usage in memory per editor tab as a "via" entry beside the `NavHistory` entry, and the breadcrumb shows the usage's path (`dispatchSystem / centre`) instead of the definition's. The entry is not written to any file and is dropped when the tab is closed. Opening the same diagram by another way shows the definition's own path. Long paths shorten in the middle and the full path is the button's tooltip.

### D186: Go Up
Go Up opens the diagram of the nearest owner level that has a diagram (the previous via entry when there is one), selects the node that shows the element the user came from and scrolls it into view without marking the diagram changed. If the parent diagram no longer shows that element, nothing is selected and the view is fitted. With no parent diagram, Go Up is disabled and Shift+Enter does nothing. Back and Forward keep their own history; Go Up appends to it like any open.

### D187: The marker is editor chrome
The marker is drawn in the webview next to the pin mark, is not part of the diagram document, is not in `.sysmld` files, and is left out of PNG and SVG export and of the Markdown preview. It is shown for a node whose element has a diagram by D183 steps 1 or 2. It never depends on a color alone: it is a shape, and it has a name. The set of marked nodes is sent by the host with the render message (`hasDiagram` ids) and refreshed when the index changes.

### D188: Connections that lie outside
Ports stay on the frame in standard notation; no extra symbols are drawn. The Properties panel lists, under "Connected to", every connection of the selected element: the other end's name, the connector or flow name, and, when the other end is not on this diagram, the text "outside this diagram". Each row is a button: it selects the other end when it is on the diagram, otherwise it opens the nearest diagram that shows it (the existing shown-in lookup) with it selected. With nothing selected, the frame's outside connections are listed. The wider relationship groups of #879 belong to `add-accessibility-requirements`; this change only needs the Connections group.

### D189: Agent surface
`sysml_ui_diagram` gets steps `openInside {id}`, `goUp`, `breadcrumb {label}` (clicks a button of the path) and `marker {id}`; the `key` gesture already reaches Enter and Shift+Enter. `sysml_ui_diagram` results and `sysml_ui_state` report, per open diagram: `breadcrumb` (labels, which are buttons, the current one), `markers` (node ids with a marker) and `unsaved` for a new diagram. The step results say which diagram opened (`path`, `unsaved`). `sysml_ui_state` navigation history lists the via entries. Tool descriptions in `package.json` and the `sysml-ui-testing` skill are updated.

### D190: The Markdown preview stays read-only
The preview draws no marker, no breadcrumb and handles no key. Its link still opens the diagram editor.

### D191: Shared key map
Enter, Shift+Enter and the palette-tool exception follow the key map of `add-accessibility-requirements` (its design.md); this change adds only these two keys and the menu items.

## Looking inside never writes a file

Opening, choosing, going up and closing an unsaved diagram change no file. A new diagram is created in memory by `openNew`. Opening an existing diagram does not mark it changed, and neither does selecting or scrolling to the node on Go Up.

## Open questions

1. Default kind for a new diagram when none exists. Recommended: Interconnection View for a part, item, interface or connection (as `diagramKindsFor` puts it second), the first fitting behaviour kind for an action or state, otherwise General View. Alternative: always General View.
2. Where a usage's new unsaved diagram is rooted when only the definition has no diagram. Recommended: at the usage (what the user looked at); alternative: at the definition, so one diagram serves every usage.

## Risks

- Diagram files are indexed lazily; the index must settle all pending files before the first marker pass (TBR cost for 1,000 diagrams, measured in the performance docs).
- A root that is renamed or moved leaves a diagram with an unresolved root; it is not a candidate until it resolves.
