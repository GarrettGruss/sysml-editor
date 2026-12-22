# Accessibility

The conformance record of the SysML Editor, and the sheet a person uses to test it with a screen reader. The change is
`openspec/changes/archive/2026-12-22-add-accessibility-requirements/` (decisions D192 to D205). Statements about what a screen reader says are
inferred from markup and are marked **TBR** (to be reviewed) until the sheet below has been run with a real screen reader
(D205). Nothing here is a claim of conformance.

## Target and scope (D192)

WCAG 2.2 level A and AA for desktop use in VS Code, on the diagram editor, the requirements editor (Document and Matrix
views), the Properties view in the sidebar and the Markdown preview. The model tree and the diagram outline are native VS
Code trees and out of scope. The web viewer has its own check (`npm run test:page`). The checker (axe-core) runs in the integration suite (see Automated checks).

## Status of the change

| Group | What | State |
|---|---|---|
| 1 | This record | Exceptions below; the screen reader sheet is written, nobody has run it (1.3 open, for a person) |
| 2 | Live region, selection, edit results, refusals, notices, tutor callout, `sysml_ui_state` | Done |
| 3 | Key map, lines in the Tab order, Home and End, zoom keys, selection kept in view | Done |
| 4 | Shift+Space, Add to Selection and Remove from Selection | Done |
| 5 | Enter places with a palette tool and connects with a connection tool | Done |
| 6 | Modes in place of dragging: Reconnect Source, Reconnect Target, Nest Into, Resize, Bend, Move Label, Resize Label | Done |
| 7 | Diagram Outline view | Done |
| 8 | Typed by, Satisfies and Shown in in both Properties views | Done |
| 9 | Panels: hide, show, resize; 24 px targets; pressed state in high contrast; reduced motion | Done |
| 10 | "Laying out…", the empty message, the shortcut list (`?`, the Keys button, the command) | Done |
| 11 | Exported SVG, Markdown preview, requirements editor | Done |
| 12 | axe-core in the integration suite, and one keyboard-only scenario | Done (see Automated checks) |

## What is built (groups 2 and 3)

- One polite live region (`role="status"`) per webview: diagram, requirements editor and Properties view. It never takes
  focus. A text that repeats within 400 ms (a held key, a drag) is spoken once; the same text after a pause is made
  distinct so that it is spoken again. A run of selections (a held Tab) is spoken once, for the last item, after 150 ms.
- Said, with the kind and the name first and never an id (texts in `src/diagram/spoken.ts` and `src/webview/diagram/names.ts`):
  - a node: "part centre : DispatchCentre, 4 of 8, 3 lines" (", inherited" after the name when it is); a line: "connection from calls to
    centre, 3 of 8"; several: "3 elements and 1 line selected"; Escape: "nothing selected"; a match of Find with its number;
  - the result of an edit made in the diagram: "part centre renamed to hub", "connection from calls to centre added", "part map deleted from the
    model", "part map moved", "diagram laid out", "Undone: Move". The host sends it (`editDone`) for a model edit, a command, Undo and Redo, only to
    the view the user acted in; the page says its own layout edits. An edit that was cancelled says nothing;
  - a refusal: its reason, or "part map was not moved" when there is none; every notice of the Properties panel and the requirements editor;
  - the zoom after a zoom key, and the text of a tutor callout.
- An edit made elsewhere (another view, an agent, the text) is not said, unless it changes what is selected: "part centre is now part hub",
  "part centre is no longer on the diagram". A selection that only follows the model tree is not said. Open Inside, Go Up and a row of
  Properties take the user to a node, so that node is said.
- When a result arrives while a selection waits to be said (a nudge, then Tab at once), both are said as one text.
- Keys (table in `src/webview/diagram/keymap.ts`, read by the handler): Tab and Shift+Tab move between nodes and, after each
  node, the lines that start at it (ordered by where they end), its ports and what is inside it; after a removal Tab goes on from the same place. Home and End go to the first and last item; `+` or `=` and `-`
  zoom, `0` fits, `1` shows 100%; Shift+F10 or the Menu key opens the menu of the selected node or line, of the first node
  when several are selected. Each key works only while the canvas itself has focus (not in the find box, an inline editor, the
  palette search or a menu), is left alone with Ctrl, Cmd or Alt and while an input method composes, works with Shift where a layout needs it (digits on a French keyboard), and stops propagation when it acts, because VS Code still
  forwards a key to its own keybindings after `preventDefault`. This holds for every key that acts on the canvas (Alt+Left, Alt+Delete), except Escape, which also closes a tutor callout. Tab past the last item and Shift+Tab before the first are not
  used, so focus leaves the canvas. Enter and Shift+Enter belong to drill-down.
- The selected item is brought into view with the smallest pan, with a margin of one grid step, clear of the palette and
  the Properties panel. An item that is wholly visible does not move the view. A node larger than the free area shows its top
  left corner, a longer line its start. The pan is a view change only: it never marks the diagram changed.
- The canvas is named "SysML diagram" with the name of what it shows, and described by its main keys. Lines are named in the page only (not in exported
  SVG; an exported picture has one name and description). `sysml_ui_state` reports the last announcement of each open editor as `announcements`.

## What is built (groups 8 and 11)

- Properties of the diagram editor lists Typed by, Satisfies and Shown in after Connected to and Flows; the Properties view in the sidebar lists the
  same facts with the same words. A row is a button (a link in the sidebar) that Enter activates. An end on the open diagram is
  selected there; one on another diagram opens it, with a choice when there are several; a requirement that no other diagram shows opens in the
  requirements editor, selected and with the focus; otherwise a message says that no diagram shows it.
- An exported SVG has `role="img"`, a `<title>` ("DispatchSystem (interconnection view)") and a `<desc>` (kind, number of elements and lines, the
  outermost elements). They have no ids, so several pictures can be inline on one page.
- The Markdown preview names each picture and has a closed "Text summary" under it with the content of the Diagram Outline: the elements as a nested list,
  each with its lines and their other end (at most 200 rows; the rest is counted).
- Requirements editor: the page is drawn again after every change, and the focus returns to the same control, also when the requirement moved to
  another owner. Nest and Un-nest are in the menu of a requirement and on Alt+Shift+Right and Alt+Shift+Left (on macOS from the drag handle only,
  because these keys select a word in a text field). The result, or the reason why it is not possible, is said once. The filter of the Matrix says
  how many requirements it leaves. The current requirement has `aria-current="true"`: it is the one whose details other views show; there is always at
  most one, and it is not a multiple selection.
- The requirements editor has no undo of its own: a move is undone in the text editor of the file (or by the opposite move), and the
  focus in the requirements editor follows it.

## What is built (groups 4 to 6)

- Shift+Space starts moving without selecting: a solid ring shows the current item, Tab, Home and End move it, Shift+Space adds or removes it.
  Escape ends it and keeps the selection. "Add to Selection" and "Remove from Selection" are in the menus. Delete removes the selected nodes and lines.
- With a palette tool, Enter places the element in the selected element, or on the diagram with nothing selected, at the first free place on
  screen, and then asks for the name. With a connection tool, Enter chooses the source and then the target; a refused target leaves the line waiting.
- The modes start from the menu (Shift+F10). Each sends the edit that the same drag sends, as one undo step. Enter applies. Escape, a pointer press, a
  redraw and the loss of focus leave without a change, and that is said.
- Add Bend in the menu of a line does what a double-click on it does; a straight line has no segment to bend before that.
- Each tool and mode says its keys and the way out when it starts, and shows them at the bottom of the canvas (a tool chosen with the mouse only says them).
- A Sequence View offers no Nest Into, Bend, Reconnect or label mode; a lifeline can be made wider, not higher.

## Known exceptions (1.1)

An entry is an exception when it has a reason and an alternative. There is no open gap.

| Criterion | Surface | Reason | Alternative | Kind |
|---|---|---|---|---|
| 1.4.10 Reflow | Drawn diagram canvas | A diagram is a two-dimensional drawing | The Diagram Outline and the Properties panel give every fact as text | Exception |
| 2.1.4 Character key shortcuts | `+`, `-`, `0`, `1`, `?` | Single-character keys | They act only while the canvas has focus; toolbar buttons and commands do the same | Exception (allowed by 2.1.4 for keys that act only on focus) |
| 2.5.7 Dragging movements | Choosing a snap point of a line by pointer | It changes only the drawing | Bend and Reset Position in the menu | Exception |
| 2.5.7 Dragging movements | Move, nest, resize, reconnect, bend, move label | A drag needs a pointer | Arrow keys move; Nest Into, Resize, Reconnect Source and Target, Bend, Move Label and Resize Label in the menu | Met |
| 2.1.1 Keyboard | Add to the selection, place with a tool, connect with a tool | | Shift+Space or the menu; Enter with a tool | Met |
| 2.5.8 Target size (minimum) | 8 px resize handles and ports | Handles keep their drawn size | Menu commands and Tab selection | Exception |
| 2.5.8 Target size (minimum) | Toolbar, palette, menu, find and strip buttons | At least 24 px high and wide (group 9) | | Met |
| 1.4.3, 1.4.11 Contrast | Items the user has faded | Faded items are meant to recede | Unfade in the menu | Exception |
| 1.4.3, 1.4.11 Contrast | Diagram editor | Checked by axe-core in CI in four theme kinds (group 12); drawn text is not covered by axe | Calculated once, see below | Met for the page; the drawing is checked by calculation |
| 1.4.3, 1.4.11 Contrast | Requirements editor, Properties view, Markdown preview | Checked by axe-core in CI in four theme kinds (group 12) | | Met |
| 2.4.11 Focus not obscured | Item under a panel | Panels float over the canvas | Selection in view clears the panels (group 3); panels can be hidden (group 9) | Met |
| Shortcut list | `?`, the Keys button and the command | Built (group 10); the page is `docs/diagram-keyboard.md` | | Met |

Not checked at all: whether Shift+Space reaches the page with Korean and some Chinese and Japanese input methods
(D193, conflict 6), and whether Alt+Shift switches the input language on Windows at the moment of release (conflict 10).
Both are **TBR**.

## Check of the diagram editor with axe-core (2026-12-22)

axe-core 4 in the real diagram page in headless Chromium (outside this repository), with the colours of the four default themes; plain, with a
node selected, with a menu, the rename field, Find and the tutor callout open. No critical violation.

| Finding | Done |
|---|---|
| Serious, 2.5.3: the button "Guides" had a name without the word on it | Fixed: the name starts with "Guides" |
| Moderate, best practice: no `main` landmark, no level-one heading, toolbar, palette and menu outside a landmark | Accepted: the page is a panel inside VS Code, not a document. No WCAG criterion fails |
| Not decided by axe: contrast of text drawn in the diagram | Calculated for the default colours: text at least 5.5:1, focus colour at least 3.6:1, in all four themes. Elements the user coloured are not covered |
| Not decided by axe: "+", "−" and "×" on buttons | Named "Zoom in", "Zoom out" and "Close"; symbols, so 2.5.3 does not apply |
| Found by reading the CSS: the reason why an element is locked was text in the warning colour, 3:1 in the light theme | Fixed: normal text colour with a coloured edge |

## Check of the requirements editor, Properties and the Markdown preview with axe-core (2026-12-22)

The same method, with the rules of WCAG 2.0 to 2.2 A and AA: Matrix, table and Document view, plain, with a requirement selected and with its menu
open; the relationship groups, the Properties view and the preview. No violation is left in the four themes.

| Finding | Done |
|---|---|
| 1.4.3: status words, "Delete", grey text on the selected row, the active tab in high contrast dark (2.5:1 to 4.4:1) | Fixed: signal colours are mixed with the text colour, the border keeps the pure colour |
| 1.4.1: a link inside "centre via C1" differed by colour only | Fixed: underlined |
| 2.5.3: "Move up", "Move down" and "Hide legend" had names without the words on them | Fixed |
| 2.5.8: rows of the relationship groups were 18 to 22 px high | Fixed: 24 px |
| Found in the pictures: the menu of a requirement was cut off at the bottom of the window, Nest and Un-nest with it | Fixed: it moves up, and scrolls in a low window |

## Screen reader sheet (1.2)

For one person and one screen reader, about 45 minutes; no experience with a screen reader is needed. Do it with NVDA on Windows or with
Orca on Linux; the other one can be another person. **Copy the exact words from the text window described below**; do not write
from memory, and do not correct them. If a step does not work within two minutes, write "stuck" and go on.

**1. Set up the screen reader (10 minutes)**

| | NVDA (Windows) | Orca (Linux, GNOME) |
|---|---|---|
| Get it | Download from nvaccess.org, run it, choose "Continue running" (nothing is installed) | Usually there; otherwise install the package `orca` |
| Start | Open the program. It speaks at once | Alt+Super+S, or run `orca` in a terminal |
| Stop | Insert+Q, Enter | Alt+Super+S again |
| Silence it for a moment | Ctrl | Ctrl |
| See what it says as text | Insert+N, Tools, Speech viewer. Keep this window beside VS Code | Start it as `orca --debug-file=$HOME/orca.txt` and read the lines with `SPEECH OUTPUT` in that file |
| Switch browse and focus mode | Insert+Space (a click sound: focus mode, keys go to the page) | Insert+A |

The Insert key is the "screen reader key": hold it while you press the other key. On a laptop without Insert, NVDA can use Caps Lock (it asks at the
start); Orca has a laptop layout in its preferences.

**2. Set up the editor (10 minutes)**

1. Install the extension: in VS Code, Extensions view, menu "...", "Install from VSIX...", and choose the file of the build to test. Write
   down its version, and the versions of VS Code (Help, About), the screen reader and the operating system.
2. Make an empty folder with one file `dispatch.sysml` with this text, and open the folder in VS Code (choose to trust it):

   ```
   package Dispatch {
     part def Handling { part queue; part recorder; connection audio connect queue to recorder; }
     part def System {
       part calls : Handling;
       part centre;
       part map;
       connection reportLink connect calls to centre;
       connection mapFeed connect map to centre;
     }
     part station : Handling;
   }
   ```
3. Press Ctrl+Shift+P, type "New Diagram", press Enter. Choose the Interconnection View and the element `System`. Then make a second one the same way
   for the element `station`. Save both with Ctrl+S.
4. Set the setting `editor.accessibilitySupport` to `on`. Start the screen reader now. The mouse may be used wherever a step does not name a key.

**3. The test (25 minutes)**

"Expected" is what the page asks the screen reader to say (**TBR**). Different words, an extra "image" or "graphic", or nothing at all are results,
not mistakes of yours. In every row also note whether something was said **twice**. Put the diagram of `System` in front and click an empty place in it first.

| # | Do this | Expected | Words spoken (exact) | Twice? |
|---|---|---|---|---|
| A1 | Press Shift+Tab, then Tab, so that the focus comes back to the drawing | "SysML diagram System", "application", and maybe a list of keys | | |
| A2 | NVDA only: did it click and change to focus mode by itself? | Yes | | |
| B1 | Press Home | "part def System, 1 of 6, no lines" (the numbers may differ) | | |
| B2 | Press Tab, wait for the end, and again, until a line is said | "part calls : Handling, ..." then "connection reportLink from calls to centre, ..." | | |
| B3 | Press End, then Tab | The last item, "6 of 6"; then the name of something outside the drawing | | |
| B4 | Click the drawing, press Home, hold Tab for two seconds | One item, after you let go | | |
| B5 | Press Ctrl+A, then Escape | "4 elements selected"; "nothing selected" | | |
| B6 | Select `map` in the Model view at the side | The tree says it; the diagram says nothing more | | |
| C1 | Click the box `map`, press Arrow Right, wait | "part map moved" | | |
| C2 | Press F2, type `chart`, press Enter | "part map renamed to chart" | | |
| C3 | Press Ctrl+Z | "Undone: ..." with what was undone | | |
| C4 | Press `+`, `0`, `1`, waiting after each | "Zoom ...%"; "Diagram fitted, zoom ...%"; "Zoom 100%" | | |
| C5 | With `map` selected press Shift+F10, Arrow Down twice, Escape | "menu", the first items; after Escape the drawing again | | |
| C6 | With `map` selected press Alt+Delete, confirm | "part map deleted from the model" | | |
| D1 | Open the diagram of `station`, select `queue` with Tab, press F2 | "part queue, inherited, ..."; then a reason why it cannot be renamed | | |
| D2 | Press F2 again at once, then again after five seconds | Nothing or the reason; then the reason again | | |

*Only if there is time left (10 minutes), in the requirements editor, for issue #875:* open a requirements document from the Model view. NVDA: press
Insert+Space until it is in browse mode. Read down with Arrow Down.

| # | Do this | Expected | Words spoken (exact) | Twice? |
|---|---|---|---|---|
| E1 | Read one requirement in the Document view | Its id, name and text, and the status as words | | |
| E2 | Change to the Matrix view and read one row | The cells with their column names | | |
| E3 | Change the name of a requirement | "Changed the name of ..." | | |

**4. Hand in**

Send the filled tables, the versions and one sentence: could you have done this work without looking at the screen, and if not, where did you lose
your way? A maintainer adds the result to the record at the end of this page.

**What to decide from the result** (for the maintainer)

- If a node is spoken twice (once by focus, once by the live region), the live region may be dropped for nodes and the
  canvas may get `aria-activedescendant` instead. Both live in `src/webview/shared/announce.ts` and one call in the renderer
  (D195).
- If a line is not spoken, or is spoken without its ends, change `edgeName` in `src/diagram/spoken.ts`.
- If a held Tab speaks every item, raise `SETTLE_MS` in `announce.ts`.

## Record of tests with a screen reader (D205)

| Date | Screen reader and version | OS | VS Code | Build | Tester | Result |
|---|---|---|---|---|---|---|
| | NVDA | Windows | | | | Not tested (**TBR**) |
| | Orca | Linux | | | | Not tested (**TBR**) |

Until a row is filled in, every statement above about what NVDA or Orca says is **TBR**.

## What is built (groups 7, 9 and 10)

- Diagram Outline (a view beside the Model view, built by `src/diagram/outline.ts`): the nodes of the active diagram nested as drawn, each with its lines and their other
  end; an unresolved one says so. It follows the diagram without a refresh. A row selects its node or line in the diagram and brings it into view.
- Palette and Properties: a toolbar button each (pressed = shown), the commands Diagram: Toggle Palette and Diagram: Toggle Properties (no default key; bind one in
  Keyboard Shortcuts), and two items in the View menu. A hidden panel leaves the canvas free; a notice then shows over the canvas, below the toolbar.
- The inner edge of each panel is a focusable separator (`role="separator"`, `aria-valuenow`): Left and Right arrows resize by 16 px, with Shift by 64 px, Home and End go to the
  limits; a drag does the same.
- Widths and hidden panels are kept per user: they hold for every diagram, open or not, and after a restart. They are never in the diagram file and do not mark it changed.
- Properties, then the palette, are hidden while less than 400 px (TBR) of canvas would be left, at opening and after a resize or zoom; that is not kept as a choice. A panel shown
  in such a window stays for that view only. When both do not fit side by side, showing one hides the other.
- In a narrow window the toolbar takes several rows, in a low one (400% zoom) it is one row that scrolls; the panels start below it and scroll.
- A pressed palette tool or toolbar toggle has a bar under it in every theme and a border in the two high contrast themes. Buttons are at least 24 px. Reduced motion switches off every transition.
- "Laying out…" shows (and is announced) when nothing is drawn 160 ms (TBR) after the page loaded. An empty diagram says how to add elements by mouse and by keyboard.
- `?`, the Keys button or Diagram: Keyboard Shortcuts show every key in a dialog: canvas, modes, menus and fields, Model view and outline, sidebar, requirements editor. The arrow keys scroll it,
  Escape closes it and the focus goes back to where it was. `docs/diagram-keyboard.md` holds the same tables, and what each pointer action is without a pointer. Tests compare the page with the
  tables, the tables with the keys the handlers use, and the pointer table with the menu items and commands it names.

## Automated checks (group 12, D203, D204)

- axe-core (a development dependency, MPL-2.0, never bundled; see `THIRD-PARTY-NOTICES.md`) is run in the real webviews during the integration suite
  (`test/integration/accessibility.ts`), over the DevTools connection that the pointer tests use, so the content security policy and the shipped code do not change.
  It runs in the diagram editor (plain, with the shortcut list, and with the menu of a selected node), the requirements editor (Document and Matrix, each plain and with the menu of a requirement),
  the Properties view and the diagrams in the Markdown preview (the page around them is VS Code's own), each in the four theme kinds (Default Dark Modern, Default Light Modern, Default High Contrast, Default High Contrast Light). The rules are
  WCAG 2.0 to 2.2 level A and AA and axe's best practices. The Properties view is transparent, so the test puts the colour of the side bar behind it; axe would judge against white.
- Every finding is printed in the log. A finding whose rule is not in the table below, for that surface, fails the test and is named with its element. An unlisted finding is a defect to fix.
  `test/axe-accepted.test.ts` checks that no WCAG rule is accepted and that each row has a known surface and a reason.
- Two scenarios use keys only (real key events through the same connection, so VS Code's own key handling takes part). The first: Tab selects, Shift+F10 opens the menu, `?` shows the shortcut list,
  Escape goes back to the canvas, F2 renames. The second: select a node and a line, place a part and connect two parts with tools reached by Tab, open the inside of a part and go up.
  The only step that is not a key is putting the focus into the page, as Tab from the editor tab does for a person.
- axe cannot judge the drawn canvas. Names and announcements have unit tests, and the scenarios of the `accessibility` spec that need focus, a layout or time (keys, selection, placing, connecting,
  the modes, the panels in small windows, the messages, the shortcut list, the Document and Matrix views) run in the real pages in a headless browser: `test/page/`, `npm run test:page`, also in CI.

## Accepted axe findings

Surfaces: `diagram`, `requirements`, `properties`, `preview`, or `all`. Only best practices that do not apply to a panel are here; no WCAG rule is. A defect is fixed, not listed.

| Rule | Surfaces | Reason |
|---|---|---|
| `region` | all | The page is a panel inside VS Code, not a document; the toolbar, palette and panels are named regions of their own (`role="toolbar"`, `role="region"`). No WCAG criterion fails (best practice only) |
| `landmark-one-main` | all | The same: VS Code supplies the window around a webview, which has no page-level `main` landmark (best practice only) |
| `page-has-heading-one` | all | The same: a panel has no page title of its own (best practice only) |

See also [the comparison with another project](accessibility-comparison.md) (study for #797).
