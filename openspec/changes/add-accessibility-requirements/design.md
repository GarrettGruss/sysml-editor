# Design

## Context

Decision numbers continue after D181 (the highest in `openspec/` at the start); D182 to D191 belong to `add-diagram-drill-down`, so this change uses D192 to D205. Sources: issues #881, #875, #876, #878, #879, #880, #882, and `/home/garre/review/floorplan-comparison.md` (concepts only; no code or wording from the floorplan project is used). Facts about screen readers are inferred from markup and marked TBR until tested (D205). "Properties panel" is the panel inside the diagram editor (`src/webview/diagram/tools.ts`); "Properties view" is the sidebar view (`src/webview/properties/`), which already lists relationships and is only checked here.

## Decisions

### D192: Target and scope
WCAG 2.2 A and AA for desktop use, on the diagram editor, requirements editor (Document and Matrix views), Properties view and Markdown preview. The model tree and the outline are native VS Code trees and out of scope. Exceptions are listed in `docs/accessibility.md`.

### D193: One key map for the canvas
The map is a table in `src/webview/diagram/keymap.ts`; the handler, the shortcut list and the test of the docs page read it. Unless noted, keys act only while the canvas itself has focus, so not in an inline editor, the find box, the palette search, a menu or the quick bar. Key names are `KeyboardEvent.key` values, so they follow the keyboard layout.

| Key | Action | Status |
|---|---|---|
| Tab, Shift+Tab | Next, previous item: node, its outgoing lines, next node. Past the last or first item, focus leaves the canvas | Existing for nodes; lines new |
| Home, End | First, last item in Tab order | New |
| Arrow keys, nothing selected | Pan; Shift for a larger step | Existing |
| Arrow keys, nodes selected | Nudge; Shift for 4 steps | Existing |
| Escape | Cancel the innermost thing: tutor callout, lasso, inline editor, connection, line drag, mode, tool, current item, selection | Existing; mode and current item new |
| Ctrl/Cmd+A | Select all nodes | Existing |
| Shift+Space | Start moving without selecting; then add or remove the current item (see below) | New |
| Delete | Remove from Diagram: node, line or frame part | Existing |
| Backspace | The same for a line or a frame part; nothing for a node | Existing |
| Alt+Delete | Delete from model, showing the impact first | Existing |
| F2 | Rename a node, edit a frame part | Existing |
| Enter | One node selected: Open Inside. Palette tool active: place. Connection tool active: choose the source, then the target. Anything else: nothing | New (D184, D191) |
| Shift+Enter | Go Up; nothing with a tool active | New (D184) |
| Shift+F10, Menu key | Context menu of the selected node or line; with several selected, of the first one; of the current item while moving without selecting | Existing for one node; rest new |
| Ctrl/Cmd+C, V, D | Copy, paste, duplicate | Existing |
| Ctrl/Cmd+F | Find; from anywhere in the page except a text field | Existing |
| Alt+Arrow, Alt+Shift+Arrow | Create the successor, open the picker | Existing |
| Space held | A drag pans | Existing |
| `+` or `=`, `-` | Zoom in, out | New |
| `0`, `1` | Fit the diagram, 100% | New |
| `?` | Shortcut list (D201) | New |

Inside a mode (D194) the arrows, Tab, Enter and Escape belong to the mode. Hide Palette, Hide Properties and the outline get no default key: they are commands that users may bind.

**Shift+Space (decided).** With one item selected, the first press keeps the selection and starts *moving without selecting*: Tab, Home and End move the current item. Each further Shift+Space adds the current item or removes it. Escape or a pointer press ends it and keeps the selection; a second Escape clears the selection. With nothing selected, the first press selects the first item. The menu commands "Add to Selection" and "Remove from Selection" do the same for the item the menu is on, so the key is never the only way.

**Placing with Enter.** The element goes into the selected container, or into the diagram's root with nothing selected, at the first free grid position in the visible part of it; when that is full, elsewhere in it, and when all is full, under its content. The rest is the click path (`toolClick`): the same refusals, the inline name editor, no name for control nodes. A connection tool uses `connectProblem` as the pointer does.

### Conflicts found and how each is resolved

Checked against the keys the webview handles today (`renderer.ts`, `interaction.ts`, `connect.ts`, `view-input.ts`, `menu.ts`, `inline-input.ts`, `find.ts`, `highlight.ts`), the extension's own keybindings, VS Code defaults, and screen readers. Statements about screen readers are TBR (D205).

| # | Conflict | Resolution |
|---|---|---|
| 1 | VS Code forwards every `keydown` that reaches the webview's window to its own keybindings, also after `preventDefault` (webview host page, VS Code 1.106 and 1.146). A comment in `renderer.ts` assumes that `preventDefault` is enough | A key that acts calls `stopPropagation` too. A key that does not act is left alone, so the workbench keeps it. The tutor's Escape and Ctrl+F listen outside the canvas and must keep working |
| 2 | Alt+Left and Alt+Right create successors and are also VS Code's Back and Forward on Windows | Rule 1: only the canvas acts when the node has a handle on that side |
| 3 | Alt+Delete is handled by the webview and is also a keybinding of the extension (`sysml.diagram.deleteImpact`), so it can run twice | Rule 1 for the webview; the keybinding stays for focus outside the canvas |
| 4 | Enter: drill-down (#877) and placing (#878) | Decided: Enter opens the inside, except with a tool active |
| 5 | Held Space pans, and today also with Shift | Shift+Space is handled first and does not set the pan flag |
| 6 | Ctrl+Space toggles input methods in Chinese IMEs; Shift+Space switches Hangul or full width in Korean and some Chinese and Japanese IMEs, and then may not reach the page | Shift+Space stays, as decided; the menu command is the way out |
| 7 | Tab replaces the selection, so items could not be added | Moving without selecting, above |
| 8 | Arrow keys pan or nudge, so they cannot also move between nodes | Both meanings stay; moving is by Tab, Home, End and the outline |
| 9 | Alt+Left, Alt+Right for nesting in the Document view | Rejected (see 2). Alt+Shift+Right nests and Alt+Shift+Left un-nests, with the handle or the title row focused; in a text field they are ignored, because on macOS they select words there |
| 10 | Alt+Shift switches the input language on Windows | It acts on release without another key (TBR); the menu does the same |
| 11 | Backspace removes a selected line | It is not used for Go Up |
| 12 | Ctrl+=, Ctrl+- and Ctrl+Numpad0 zoom the window; Ctrl+0 focuses the side bar; Ctrl+1 to 9 focus editor groups | The canvas uses the keys without Ctrl |
| 13 | `+`, `-`, `0`, `1` and `?` are single-character keys (2.1.4) | Allowed because they act only with the canvas focused; toolbar buttons and commands do the same |
| 14 | NVDA and Orca use the numeric keypad for their own review commands | Main keys and toolbar buttons work; nothing depends on the keypad |
| 15 | Browse mode takes letters, digits, arrows, Enter and Space before the page sees them | The canvas has `role="application"`, which switches NVDA and JAWS to focus mode when it gets focus. The Document view, Matrix and preview are read in browse mode, so everything there is also a button or a menu item. NVDA uses Alt+Up and Alt+Down in browse mode, so Move up and Move down need their menu items |
| 16 | F6, F1, Ctrl+Shift+P | Not used |
| 17 | Ctrl+D is "add next match" in text editors | Only with a text editor focused; unchanged |
| 18 | Enter in the palette search, find box, inline editors, menus and quick bar | These handle it; the canvas handler ignores events from them |
| 19 | A held key repeats | Enter, Shift+Enter, Shift+Space and `?` ignore repeats |

### D194: Lines and keyboard modes
`tabOrder` returns each node, then the lines whose source it is, ordered by the position of the target, then its ports and the nodes inside it. Today it covers scene items only and a selected line lives in the renderer (`selectedEdge`), so the interaction model gets the lines too. A line's name is "<kind> <label> from <source> to <target>".

Modes start from the menu only, are named in the announcement and in a hint on the canvas, and end with Enter (one undo step) or Escape (as before). A pointer press, a redraw and the loss of focus also end a mode without a change, and say so. The tools say their keys in the same way:

| Mode | On | Keys in the mode |
|---|---|---|
| Reconnect Source, Reconnect Target | Line | Tab and Shift+Tab choose the node; refusals as when dragging |
| Nest Into… | Node | Tab and Shift+Tab choose the container, or out of the present one: one level up, as a drop outside it does. Not in a Sequence View |
| Resize | Node | Arrows move the right and bottom edges by one grid step, Shift by four; a lifeline only gets wider |
| Bend | Line | Tab chooses a segment; arrows move it across its direction |
| Move Label, Resize Label | Line with a label | Arrows |

How each pointer action is reached without a pointer (the shortcut list and the docs page carry this table):

| Pointer action | Keyboard |
|---|---|
| Click, Ctrl or Shift click, rubber band, lasso | Tab, Shift+Space, Ctrl+A |
| Drag a node or port | Arrow keys |
| Ctrl+drag to pin | Pin in the menu |
| Drop on a node, or out of it | Nest Into… |
| Resize handles | Resize |
| Bend and segment handles, snap points | Bend; Reset Position in the menu. The choice of a snap point by key is an exception listed in `docs/accessibility.md`: it changes only the drawing |
| Double-click on a line, to add a bend | Add Bend, in the middle of its longest segment |
| Line end | Reconnect Source, Reconnect Target |
| Label drag and resize | Move Label, Resize Label; the label's own menu items join the line's menu |
| Quick handles, quick bar | Alt+Arrow, Alt+Shift+Arrow |
| Palette click, connection drag | Enter with the tool active |
| Double-click to rename or edit the description | F2, Edit Description in the menu |
| Drag from the tree | Add to Diagram in the tree |
| Frame, banner, legend | The commands Set Frame, Set Banner, Set Legend |
| Wheel, drag to pan | `+`, `-`, `0`, `1`, arrow keys |
| Marker | Enter |

### D195: Announcements
One shared module `src/webview/shared/announce.ts` owns a visually hidden `role="status"` element per webview (diagram, requirements, Properties view). Texts: "<kind> <name>, <n> of <total>, <k> lines" for a node; the name and position for a line; "<n> elements and <k> lines selected" for several; the edit's result (for a model edit, a command, Undo and Redo the host sends `editDone` to the view the user acted in) or the refusal reason; an edit made elsewhere only when it changes what is selected; the Matrix filter count. A repeated identical text is made distinct so that it is announced again. Selections that the host makes while the webview has no focus are not announced. The announcer listens to the same places that fill `tools.notice` and the requirements notice, so there is one path for visible and spoken notices.

The tutor callout already has `role="dialog"`; it gets a name, and its text goes through the live region. `sysml_ui_state` adds `announcement` per open webview. The canvas label stays short ("SysML diagram <name>") and the keys move to a description.

Whether the live region is enough, or the canvas also needs `aria-activedescendant`, depends on the test of D205. Both stay inside `announce.ts` and one call in the renderer.

### D196: Selection in view
One function in the renderer pans the smallest distance that shows the item with a margin of one grid step; for an item larger than the free area it shows the top left corner. The free area is the canvas without the palette and Properties, which float over it. `add-diagram-drill-down` adds the function for Go Up (D186); this change makes it aware of the panels and uses it for Tab, Home, End, the model tree and the outline. Find keeps centring the match, as its own requirement says. The pan is reported with `onView`, never as an edit.

### D197: Outline
A pure module next to `src/diagram/describe.ts` builds the outline model (nodes nested as drawn, each with its lines from both ends, unresolved marked) from the view model with no `vscode` import. A native tree in its own view "Diagram Outline" (`sysmlDiagramOutline`, SysML container, shown while a diagram is visible: the active one, else the last active one that is still visible, so it stays while the user works in the text or Properties beside it) shows it (decided: not a branch of the Model view, which shows the model and not this diagram); the Markdown preview calls the same function for its text summary. Selecting a row posts the item id to the diagram editor, which selects it and brings it into view (D196). It is a list, not a second renderer.

### D198: Relationships in Properties
Groups in order (decided): Connected to, Flows, Typed by, Satisfies, Shown in. The first two and the row component come from `add-diagram-drill-down` (D188). Rows for Typed by and Satisfies come from `relatedElements` (`src/diagram/related.ts`), and for Shown in from `shownIn` (`src/diagram/shown-in.ts`) without the open diagram. `relatedElements` reports typing and satisfy in both directions; Typed by lists only the definitions of a usage, and Satisfies only the requirements the element satisfies. A group without rows is left out. The "Inside" text of D188 stays above the groups.

### D199: Panels
Two toggle buttons in the toolbar and the commands `sysml.diagram.togglePalette` and `sysml.diagram.toggleProperties`. The inner edge of each panel is a focusable `role="separator"` with `aria-valuenow`, moved with the arrow keys (Shift for larger steps). Widths and hidden panels are kept per user (`globalState`, sent to each diagram as `panels`), so they hold for every diagram and after a restart; the view keeps a copy in the webview state (`PanelState` in `main.ts`). Nothing is written to the file. The panels start hidden when they would leave less than 400 px (TBR) of canvas, checked again when the window is resized or zoomed; that is not stored as the user's choice. Showing a panel in a window that narrow holds for that view only, so that a diagram always opens with room. Notices are shown inside Properties today (`tools.notice`); with that panel hidden they are shown over the canvas.

### D200: Targets, contrast, motion
Handles and ports keep their drawn size. Where 24 px areas would overlap (small nodes, neighbouring ports), the menu commands of D194 and Tab selection are the equivalent that 2.5.8 allows. Toolbar, palette and menu buttons are at least 24 px high. Nothing animates today; the CSS adds `@media (prefers-reduced-motion: reduce)` so that later transitions are covered. Contrast is checked per theme kind by axe and by a unit test that every colour comes from a `--vscode-*` variable (exists in `theme.test.ts`).

### D201: Loading, empty, shortcuts
"Laying out…" shows when nothing is drawn 160 ms after the page loaded (TBR; a common flicker threshold). That covers the wait for the model as well as the layout. Empty text: "This diagram is empty. Drag elements from the model tree or choose a tool in the palette." Command `sysml.diagram.showShortcuts`, titled "Diagram: Keyboard Shortcuts", shows the tables of D193 and D194, and the keys of the menus, fields, trees and the requirements editor, in a dialog in the webview; `docs/diagram-keyboard.md` is linked from the walkthrough.

### D202: Exports, preview, requirements editor
The SVG root is built by `wrapStandalone` (`src/webview/diagram/svg.ts`), which the image export and the Markdown preview share: `role="img"`, `<title>`, `<desc>`. The preview keeps its own `aria-label` and adds a `<details>` summary from the outline function. Matrix rows get `aria-current="true"` in place of `aria-selected`; `matrixMetrics` reads that attribute and changes with it.

Document view: Nest and Un-nest are items of the Edit group in `doc-menu.ts` and use the existing `moveRequirement` intent (`{ ownerQn, beforeQn? }`), so refusals and undo are those of dragging. The menu already opens with Shift+F10. The drag handle has `role="button"` already; it gets `tabindex="0"`, and Enter or Space opens the menu.

### D203: axe-core
Development dependency only, MPL-2.0 (`npm view axe-core license` returned `MPL-2.0`, version 4.14.1, repository `dequelabs/axe-core`). It is not bundled into the extension; the test injects it into the webview under test. MPL-2.0 is file-level copyleft and applies to modified axe-core files only; the repository does not modify it. It is recorded in `THIRD-PARTY-NOTICES.md` as a development tool.

### D204: Test layers
Unit tests for names, announcements, outline and key handling (Vitest). Integration: axe in each webview in the four theme kinds, set through `workbench.colorTheme` as the existing theme tests do, and one keyboard-only scenario. axe is evaluated in the webview over the DevTools connection that the pointer tests use (`test/integration/pointer.ts`), so the content security policy of the webviews and the shipped code do not change. Key events go the same way, so that VS Code's own key handling takes part. Scenarios that need focus, a layout or time but not VS Code run in the real pages in a headless browser (`test/page/`, `npm run test:page`). CI runs the suites; on the maintainer's machine only one runs at a time.

### D205: Screen reader record
NVDA (Windows) and Orca (Linux) are tested on a real build: selection by Tab, an edit, a refusal, browse mode in the Document view. Issue #875 asks for this before the live region. A person must do it; an agent cannot. The live region is built without waiting, because 4.1.3 requires it whatever the test shows; the test decides whether it is enough (D195). The test blocks no task group (decided). Results go to `docs/accessibility.md`. All statements here about what a screen reader says are inferred and TBR until then.

## Decided by the lead (2026-12-21)

1. The outline has its own view, "Diagram Outline" (D197).
2. Relationship groups in Properties: Connected to, Flows, Typed by, Satisfies, Shown in (D198).
3. Shift+Space adds to the selection, and a menu command does the same (D193).

## Risks

- axe cannot judge the drawn canvas; names and announcements are tested directly.
- A live region may be heard twice with some screen readers (TBR; D205).
- Several groups edit `renderer.ts`; the order in tasks.md keeps two agents out of one file.
- Names on lines and the title of exported SVGs change the SVG snapshots and exported files.
