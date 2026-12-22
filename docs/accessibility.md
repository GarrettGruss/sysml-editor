# Accessibility

The conformance record of the SysML Editor, and the sheet a person uses to test it with a screen reader. The change is
`openspec/changes/add-accessibility-requirements/` (decisions D192 to D205). Statements about what a screen reader says are
inferred from markup and are marked **TBR** (to be reviewed) until the sheet below has been run with a real screen reader
(D205). Nothing here is a claim of conformance.

## Target and scope (D192)

WCAG 2.2 level A and AA for desktop use in VS Code, on the diagram editor, the requirements editor (Document and Matrix
views), the Properties view in the sidebar and the Markdown preview. The model tree and the diagram outline are native VS
Code trees and out of scope. The checker (axe-core) comes with a later group of the change (D203, D204); until then no
automated accessibility check runs in CI.

## Status of the change

| Group | What | State |
|---|---|---|
| 1 | This record | Exceptions below; the screen reader sheet is written, nobody has run it (1.3 open) |
| 2 | Live region, selection, edit results, refusals, notices, tutor callout, `sysml_ui_state` | Done |
| 3 | Key map, lines in the Tab order, Home and End, zoom keys, selection kept in view | Done |
| 4 to 12 | Add to the selection by key, place and connect by Enter, modes in place of dragging, outline, relationships in Properties, panels, loading and shortcut list, exports and preview, axe | Not done: the gaps below stay open |

## What is built (groups 2 and 3)

- One polite live region (`role="status"`) per webview: diagram, requirements editor and Properties view. It never takes
  focus. A text that repeats within 400 ms (a held key, a drag) is spoken once; the same text after a pause is made
  distinct so that it is spoken again. A run of selections (a held Tab) is spoken once, for the last item, after 150 ms.
- Said: the selected node as "<kind> <name>, <n> of <total>, <k> lines", a line as "<kind> <label> from <source> to
  <target>, <n> of <total>", several as "<n> selected", the zoom after a zoom key, "<edit> done" for a layout edit the host
  accepted, "<edit> was not applied" for one it rejected (when the host gives a reason as a notice, the reason is said
  instead), every notice and refusal that is shown in the Properties panel or the requirements editor, and the text of a tutor
  callout. A selection made by the host (the model tree, the outline) is not said by the diagram.
- Not said yet: the success of a model edit (rename, add, connect). The host sends the page no acknowledgement of those; only
  refusals arrive, as notices. A later change should add an acknowledgement.
- Keys (table in `src/webview/diagram/keymap.ts`, read by the handler): Tab and Shift+Tab move between nodes and, after each
  node, the lines that start at it (ordered by where they end); Home and End go to the first and last item; `+` or `=` and `-`
  zoom, `0` fits, `1` shows 100%; Shift+F10 or the Menu key opens the menu of the selected node or line, of the first node
  when several are selected. Each key works only while the canvas itself has focus (not in the find box, an inline editor, the
  palette search or a menu), is left alone with Ctrl, Cmd or Alt, and stops propagation when it acts, because VS Code still
  forwards a key to its own keybindings after `preventDefault`. Tab past the last item and Shift+Tab before the first are not
  used, so focus leaves the canvas. Enter and Shift+Enter belong to drill-down.
- The selected item is brought into view with the smallest pan, with a margin of one grid step, clear of the palette and
  the Properties panel. An item that is wholly visible does not move the view. An item larger than the free area shows its top
  left corner. The pan is a view change only: it never marks the diagram changed.
- The canvas is named "SysML diagram" and described by its main keys. Lines are named in the page only (not in exported
  SVG; that comes with group 11). `sysml_ui_state` reports the last announcement of each open editor as `announcements`.

## Known exceptions and open gaps (1.1)

An entry is an exception when it has a reason and an alternative. An entry marked **gap** is planned in a later group of the
change; until that group is done, the criterion is not met.

| Criterion | Surface | Reason | Alternative | Kind |
|---|---|---|---|---|
| 1.4.10 Reflow | Drawn diagram canvas | A diagram is a two-dimensional drawing | The diagram outline and the Properties panel give every fact as text (groups 7 and 8) | Exception; alternative is a **gap** |
| 2.1.4 Character key shortcuts | `+`, `-`, `0`, `1`, `?` | Single-character keys | They act only while the canvas has focus; toolbar buttons and commands do the same | Exception (allowed by 2.1.4 for keys that act only on focus) |
| 2.5.7 Dragging movements | Choosing a snap point of a line by pointer | It changes only the drawing | Bend and Reset Position in the menu | Exception |
| 2.5.7 Dragging movements | Move, nest, resize, reconnect, bend, move label | Need modes | Arrow keys nudge today; Nest Into, Resize, Reconnect, Bend modes come in group 6 | **Gap** |
| 2.1.1 Keyboard | Add to the selection, place with a tool, connect with a tool | Not yet by key | Shift+Space, Enter with a tool (groups 4 and 5) | **Gap** |
| 2.5.8 Target size (minimum) | 8 px resize handles and ports | Handles keep their drawn size | Menu commands and Tab selection (groups 6 and 9) | Exception once group 6 exists; **gap** now |
| 1.4.3, 1.4.11 Contrast | Items the user has faded | Faded items are meant to recede | Unfade in the menu | Exception |
| 1.4.3, 1.4.11 Contrast | All surfaces in the four theme kinds | Not yet checked by a tool | axe-core in the integration suite (group 12) | **Gap** (not measured) |
| 2.4.11 Focus not obscured | Item under a panel | Panels float over the canvas | Selection in view clears the panels (group 3, done); panels can be hidden (group 9) | Met for selection; **gap** for hiding |
| 1.1.1 Text alternative | Exported SVG, Markdown preview | Not named yet | Group 11 | **Gap** |
| 4.1.3 Status messages | Matrix filter count | Not announced yet | Group 11 | **Gap** |
| 1.3.1, 4.1.2 | Matrix `aria-selected` on rows | Wrong state for a table row | `aria-current` (group 11) | **Gap** |
| 2.5.7 Dragging | Nest and un-nest in the Document view | Drag only | Group 11 | **Gap** |
| Shortcut list | `?` and the command | Not built | Group 10 | **Gap** |

Not checked at all: whether Shift+Space (planned) reaches the page with Korean and some Chinese and Japanese input methods
(D193, conflict 6), and whether Alt+Shift switches the input language on Windows at the moment of release (conflict 10).
Both are **TBR**.

## Screen reader sheet (1.2)

Do this on a real build, once with NVDA on Windows and once with Orca on Linux. An agent cannot do it. Take notes as you go
in the table at the end. Write down exactly what is spoken, in the words the screen reader uses, not what you expected.

**Before you start**

1. Write down the versions: the screen reader (NVDA, Orca), the operating system, VS Code (Help, About), the extension build
   (commit or version), the speech synthesizer, and the browser engine shown by VS Code.
2. Build and start the extension: open the repository in VS Code and press F5 (Run Extension), or install a packaged build.
3. In the new window turn on screen reader mode: Help, Accessibility Help (Alt+F1), or the setting
   `editor.accessibilitySupport` set to `on`. Note whether VS Code asked.
4. Open the folder `architecture/` of this repository. Open `architecture/diagrams/interfaces/McpTools.sysmld` (any diagram with
   at least three nodes and two lines will do; write down which one you used). Wait until it is drawn.
5. Start the screen reader. Set its speech to the level you normally use, and write it down.

**A. Focus and the canvas description**

1. Tab (or Ctrl+PageDown) into the diagram until the canvas has focus. Write down what is spoken when focus arrives: the name
   ("SysML diagram"), the role, and whether the description (the list of keys) is spoken, in full or not at all.
2. NVDA: write down whether it switched to focus mode by itself and whether it said so. Orca: write down whether it
   stays out of its own browse (structural) navigation on the canvas.
3. Press Tab once to leave the canvas and Shift+Tab to return. Write down anything that is spoken.

**B. Selection by Tab (the live region)**

1. With the canvas focused and nothing selected, press Tab. Expected (TBR): "<kind> <name>, 1 of N, k lines" once.
   Write down the exact words, and whether any part is spoken twice (once by the focus change and once by the live
   region).
2. Press Tab again until a line is reached (a name that starts with the line kind and says "from ... to ..."). Write down the
   words. Expected (TBR): "connection <label> from <source> to <target>, n of N".
3. Press Tab until the end, one more time. Write down where focus went and what was spoken. Expected: focus leaves the canvas.
4. Return to the canvas, press Home, then End. Write down what is spoken each time. Expected: first item "1 of N", last item
   "N of N".
5. Hold Tab down for about two seconds. Write down how many items are spoken. Expected (TBR): the screen reader says only
   the last one, after you stop (the page waits 150 ms for the burst to end).
6. Press Ctrl+A (select all nodes). Expected: "N selected".
7. Select a node with the mouse or from the model tree while the canvas does not have focus. Expected: the diagram says
   nothing (the tree does). Write down what you hear.

**C. An edit**

1. Select a node with Tab. Press Arrow Right once and wait one second. Write down what is spoken. Expected (TBR): "Nudge
   done" once, after the edit is saved. Press Ctrl+Z to undo.
2. Press `+`, then `-`, then `0`, then `1`. Write down what is spoken. Expected (TBR): "Zoom 125%", "Zoom 100%" (or the
   value you reached), "Fit, n%", "Zoom 100%".
3. Press Shift+F10 on a node, then Escape. Write down what is spoken when the menu opens (the item names, whether the
   first item is read) and where focus is after Escape (expected: the canvas).

**D. A refusal**

1. Open a diagram that shows a part usage typed by a definition (a node that is drawn with the text "inherited from"). Select
   an inherited feature node with Tab and press F2 (or double-click it) to rename it. Expected: the rename does not open and the refusal is
   shown in the Properties panel.
2. Write down whether the refusal is spoken, the exact words, and whether focus stays on the canvas. Repeat the same refusal
   at once, and again after five seconds. Expected (TBR): once the first time and not repeated while it repeats quickly; the
   second time after the pause is spoken again.
3. Open the model tree, select an element, and write down whether the diagram stays silent.

**E. Browse mode in the requirements editor and the Properties view**

1. Open a requirements document (Document view). With the screen reader in browse mode (NVDA: Insert+Space to toggle,
   Orca: the default), move through the requirements with the arrow keys and with the screen reader's table and heading
   commands. Write down what is read for a requirement row and whether the status is spoken as text.
2. Switch to the Matrix view. Write down how a row is announced and whether the current row is spoken (it uses
   `aria-selected` at present, which is not valid on a table row: **TBR**).
3. In the Document view, cause a refusal (move a requirement where it is not allowed). Write down whether the notice is
   spoken (it is routed through the live region now; before this change the notice element was its own region).
4. Select an element in the model tree while the Properties view is not focused, then click into the Properties view and
   select another element. Expected (TBR): "Properties of <name>" is spoken only for the second one.

**F. The tutor callout** (needs an agent or the MCP tool `sysml_ui_highlight`)

1. Ask an agent to highlight a node with a short text. Write down whether the text is spoken once, and whether the callout is
   reachable and named ("Tutor hint").

**Record**

Copy this table once per screen reader and fill it in. A blank cell means not tested.

| Item | Words spoken (exact) | Matches expected? | Spoken twice? | Notes |
|---|---|---|---|---|
| A1 canvas on focus | | | | |
| A2 focus mode / browse | | | | |
| B1 first Tab | | | | |
| B2 a line | | | | |
| B3 past the last item | | | | |
| B4 Home, End | | | | |
| B5 held Tab | | | | |
| B6 Ctrl+A | | | | |
| B7 selection made elsewhere | | | | |
| C1 nudge result | | | | |
| C2 zoom keys | | | | |
| C3 Shift+F10 menu | | | | |
| D1/D2 refusal | | | | |
| D3 tree selection | | | | |
| E1 Document browse | | | | |
| E2 Matrix row | | | | |
| E3 Document notice | | | | |
| E4 Properties view | | | | |
| F1 tutor callout | | | | |

**What to decide from the result**

- If a node is spoken twice (once by focus, once by the live region), the live region may be dropped for nodes and the
  canvas may get `aria-activedescendant` instead. Both live in `src/webview/shared/announce.ts` and one call in the renderer
  (D195).
- If a line is not spoken, or is spoken without its ends, change `edgeName` in `src/webview/diagram/names.ts`.
- If a held Tab speaks every item, raise `SETTLE_MS` in `announce.ts`.

## Record of tests with a screen reader (D205)

| Date | Screen reader and version | OS | VS Code | Build | Tester | Result |
|---|---|---|---|---|---|---|
| | NVDA | Windows | | | | Not tested (**TBR**) |
| | Orca | Linux | | | | Not tested (**TBR**) |

Until a row is filled in, every statement above about what NVDA or Orca says is **TBR**.
