# Design

## Context

Decision numbers continue after D181 (the highest in `openspec/` at the start); D182 to D191 belong to `add-diagram-drill-down`, so this change uses D192 to D205. Sources: issues #881, #875, #876, #878, #879, #880, #882, and `/home/garre/review/floorplan-comparison.md` (concepts only; no code or wording from the floorplan project is used). Facts about screen readers are inferred from markup and marked TBR until tested (D205).

## Decisions

### D192: Target and scope
WCAG 2.2 A and AA for desktop use, on the diagram editor, requirements editor (Document and Matrix views), Properties and Markdown preview. The model tree is a native VS Code tree and out of scope. Exceptions are listed in `docs/accessibility.md`.

### D193: One key map for the canvas
All keys work only while the canvas has focus and no inline editor, find box, or menu has it. Single-character keys also need no modifier other than Shift. Key names are `KeyboardEvent.key` values, so they follow the keyboard layout.

| Key | Action | Status |
|---|---|---|
| Tab, Shift+Tab | Next, previous item: node, then its outgoing lines, then the next node | Existing for nodes; lines new |
| Arrow keys, no selection | Pan; Shift for a larger step | Existing |
| Arrow keys, selection | Nudge the selection; Shift for 4 steps | Existing |
| Home, End | First, last item in Tab order | New |
| Escape | Cancel the current gesture or mode, then clear selection | Existing |
| Ctrl/Cmd+A | Select all | Existing |
| Shift+Space | Add or remove the current item in the selection. After it, Tab moves the current item without changing the selection until Escape | New |
| Delete | Remove from Diagram | Existing |
| Alt+Delete | Delete from model with impact | Existing |
| Backspace | Remove a selected line or frame part | Existing |
| F2 | Rename | Existing |
| Enter | Open Inside (one selected node); with a palette tool active, place the element in the selected container, or pick the source and then the target | New (D184, D191) |
| Shift+Enter | Go Up | New (D184) |
| Shift+F10, Menu key | Context menu of the selection (node, line, label) | Existing; lines new |
| Ctrl/Cmd+C, V, D | Copy, paste, duplicate | Existing |
| Ctrl/Cmd+F | Find | Existing |
| Alt+Arrow, Alt+Shift+Arrow | Create successor, open the picker | Existing |
| `+` or `=`, `-` | Zoom in, out | New |
| `0`, `1` | Fit the diagram, 100% | New |
| `?` | Open the keyboard shortcut list (D201) | New |
| Mode keys (Reconnect, Resize, Bend, Move label) | Arrows move the end, size, bend or label by one grid step (Shift: 4); Enter commits; Escape cancels | New; entered from the menu only |

No default key is given to Hide Palette, Hide Properties or Open Outline: they are commands users may bind.

### Conflicts found and how each is resolved

Checked against the keys the webview handles today (`renderer.ts`, `interaction.ts`, `connect.ts`, `view-input.ts`, `menu.ts`) and against VS Code defaults.

| # | Conflict | Resolution |
|---|---|---|
| 1 | Enter and Shift+Enter: drill-down (#877) and palette placement (#878) both want them | Decided in #877/#878. Enter opens the inside, except that with a palette tool active it places. Shift+Enter is Go Up only. A selected line: Enter does nothing (menu via Shift+F10). |
| 2 | Space: held Space turns a drag into a pan (`renderer.ts` sets `space`, `e.preventDefault()`), but "add to selection" wants a key | Shift+Space adds to the selection; plain held Space keeps panning. Ctrl+Space was rejected: it toggles input methods in some CJK input methods. |
| 3 | Tab selects and moves; adding items to a selection by Tab has no way to keep the old selection | The "current item" idea: after Shift+Space, Tab moves the current item without changing the selection (see table). |
| 4 | Arrow keys: pan with no selection, nudge with one; spatial navigation between nodes by arrows would collide | Keep both existing meanings; navigation is Tab, Home and End and the outline. |
| 5 | Alt+Arrow creates successors on nodes with a handle, and VS Code uses Alt+Left and Alt+Right for navigate back and forward | Existing rule kept: the canvas consumes the key only when it acts; elsewhere the workbench keeps it. Not extended. |
| 6 | Alt+Left, Alt+Right for nest and un-nest in the Requirements Document view | Rejected for the same reason as 5. Menu commands plus Alt+Shift+Right (nest) and Alt+Shift+Left (un-nest), which VS Code binds only in text editors. |
| 7 | Backspace removes a selected line, so it cannot be Go Up | Go Up is Shift+Enter. |
| 8 | Ctrl+= and Ctrl+- zoom the whole workbench; Ctrl+0 focuses the side bar; Ctrl+1 to 9 focus editor groups | The canvas uses `+`, `-`, `0`, `1` without Ctrl, only with canvas focus. Ctrl+wheel zoom is kept. |
| 9 | Ctrl+F: VS Code find in a webview vs the canvas find | Existing: the canvas find opens wherever focus is on the diagram page, except in a text field. Unchanged. |
| 10 | F6 cycles workbench parts, F1 opens the palette, Ctrl+Shift+P the command palette | Not used. Panes are reached with Tab; help is `?` and a command. |
| 11 | `?` and `+` are single-character keys (WCAG 2.1.4) | Allowed because they act only while the canvas has focus; the same functions exist as toolbar buttons and commands that users can bind. |
| 12 | Enter in the palette search box, the find box, inline editors and menus commits or activates there | Canvas Enter handling is skipped when the event target is one of these. |
| 13 | Ctrl+D duplicates on the canvas and is "Add selection to next find match" in text editors | Existing and canvas-only; unchanged. |
| 14 | Escape ladder: lasso, editor, connect, line gesture, tool, line selection, selection | Mode keys join the ladder first (cancel the mode). |
| 15 | Shift+F10 and the Menu key on a line | Same handler as for nodes (`onMenu`), opened for the line. |

### D194: Lines and keyboard modes
`tabOrder(scene)` returns node, then the lines whose source is that node, ordered by target position. A line has the accessible name "<kind> from <source> to <target>" (and its label). Reconnect, Bend, Move label and Resize are menu commands that start a mode (D193); each is one undo step, and Escape restores the state before the mode.

### D195: Announcements
One shared module `src/webview/shared/announce.ts` owns a visually hidden `role="status"` / `aria-live="polite"` element per webview. Text rules: "<kind> <name>, <n> of <total>, <k> lines" for selection; the edit's result sentence or the refusal reason for edits; the Matrix filter count. A repeated identical text is made distinct so it is announced again. The tutor callout gets `aria-labelledby`/`role="dialog"` with a name and its text goes through the live region. `sysml_ui_state` reports `announcement` (the last text) per open webview. The final markup (live region vs `aria-activedescendant` on the canvas) is decided after the screen reader test of D205.

### D196: Selection in view
`ensureVisible(item)` pans the minimum distance to show the item, with a margin of one grid step, used by Tab, the tree, the outline, Find and Go Up. It calls `onView` as panning does today and never an edit, so the diagram is not dirty.

### D197: Outline
A pure module next to `src/diagram/describe.ts` builds the outline model (nodes nested, then lines, unresolved marked) from the view model with no `vscode` import. A native `TreeDataProvider` under `src/tree/` shows it for the active diagram; the Markdown preview calls the same function for its text summary. Selecting a row posts the item id to the diagram editor, which selects it and calls `ensureVisible`. See Open questions for view placement.

### D198: Relationships in Properties
Groups in order: Connections, Flows, Typed by, Satisfies, Shown in (default; see Open questions). Rows come from `src/diagram/related.ts` and `src/tree/related.ts`, reused. The Connections group is first built by `add-diagram-drill-down` (D188); this change adds the other groups and the shared row component.

### D199: Panels
Two toggle buttons in the toolbar, `sysml.diagram.togglePalette` and `sysml.diagram.toggleProperties`, a splitter that is a focusable `role="separator"` adjusted with arrow keys (Shift for larger steps), and widths kept in the webview state, not the file. At 200% zoom (viewport about 640 CSS px wide, TBR) the panels default to hidden when the canvas would be narrower than 400 px (TBR).

### D200: Targets, contrast, motion
Handles and ports keep their drawn size but get a 24 px hit area or an equivalent menu command (2.5.8 allows the equivalent). The CSS adds `@media (prefers-reduced-motion: reduce)` for any transition. Contrast is checked per theme kind by axe and by a unit test that every colour comes from a `--vscode-*` variable (exists in `theme.test.ts`).

### D201: Loading, empty, shortcuts
"Laying out…" shows after 160 ms (TBR; a common flicker threshold). Empty text: "This diagram is empty. Drag elements from the model tree or choose a tool in the palette." Command `sysml.diagram.showShortcuts` shows the table of D193; `docs/diagram-keyboard.md` is linked from the walkthrough.

### D202: Exports, preview, requirements editor
Exported SVG: `role="img"`, `<title>`, `<desc>`. Markdown preview: `aria-label` plus a visually available `<details>` summary from the outline. Matrix rows lose `aria-selected`; the filter result goes to the live region. The Document view drag handle gets `tabindex="0"` and the same menu as the keys.

### D203: axe-core
Development dependency only, MPL-2.0 (`npm view axe-core license` returned `MPL-2.0`, version 4.14.1, repository `dequelabs/axe-core`). It is not bundled into the extension; the test injects it into the webview under test. MPL-2.0 is file-level copyleft and applies to modified axe-core files only; the repository does not modify it. It is recorded in `THIRD-PARTY-NOTICES.md` as a development tool.

### D204: Test layers
Unit tests for names, announcements, outline and key handling (Vitest). Integration: axe in each webview in dark, light, high contrast dark and high contrast light (the theme is set by the existing UI-agent theme control, TBR), and one keyboard-only scenario. Integration suites run one at a time on this machine.

### D205: Screen reader record
Before the live-region markup is final, test NVDA (Windows) and Orca (Linux) on the current build: selection by Tab, an edit, a refusal. Results go to `docs/accessibility.md`. All statements here about what a screen reader says are inferred and TBR until then.

## Open questions

1. Outline placement (#876): its own view in the SysML container, or a branch in the Model view. Recommended: its own view "Diagram Outline", because the Model view shows the model while this shows the open diagram.
2. Relationship groups and order in Properties (#879). Recommended: Connections, Flows, Typed by, Satisfies, Shown in, as in the issue.
3. Whether Shift+Space is acceptable as the add-to-selection key. Recommended: yes; alternative is a menu command only.

## Risks

- axe cannot judge the drawn canvas; names and announcements are tested directly.
- A live region may be heard twice with some screen readers if both selection and focus change are announced (TBR; D205).
- Several groups edit `renderer.ts` and `tools.ts`; the task order in tasks.md avoids two agents in one file.
