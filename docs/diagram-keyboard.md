# Diagram editor: keyboard

The keys of the diagram editor. The table is made from the key map in `src/webview/diagram/keymap.ts`; a test fails when this page and the map
disagree. The same list is in the editor: press `?` with the canvas focused, use the **Keys** button of the toolbar, or run the command
**Diagram: Keyboard Shortcuts**.

Keys work while the canvas itself has focus, not in the find box, an inline editor, the palette search or a menu. Each is left alone with Ctrl,
Cmd or Alt, except those named with them.

Hide Palette, Hide Properties and Diagram Outline have no default key: they are commands, and **Preferences: Open Keyboard Shortcuts** binds a key to them
(`sysml.diagram.togglePalette`, `sysml.diagram.toggleProperties`). Click the edge of a panel or Tab to it, and the arrow keys resize it
(Shift for larger steps; Home and End for the smallest and largest width).

<!-- keymap:start -->
| Keys | What it does |
|---|---|
| Tab, Shift+Tab | Next, previous item: node, its outgoing lines, next node. Past the last or first item, focus leaves the canvas |
| Home, End | First, last item in the Tab order |
| Arrow keys, nothing selected | Pan; Shift for a larger step |
| Arrow keys, nodes selected | Nudge; Shift for 4 steps |
| Escape | Cancel the innermost thing: tutor callout, lasso, inline editor, connection, line drag, mode (no change), tool, moving without selecting (keeps the selection), selection |
| Shift+Space | Start moving without selecting; then add or remove the current item. With nothing selected, select the first item |
| Ctrl/Cmd+A | Select all nodes |
| Delete | Remove from Diagram: node, line or frame part |
| Backspace | The same for a line or a frame part; nothing for a node |
| Alt+Delete | Delete from model, showing the impact first |
| F2 | Rename a node, edit a frame part |
| Enter | One node selected: Open Inside. Palette tool active: place the element in the selected container or the diagram. Connection tool active: choose the source, then the target |
| Tab, Shift+Tab, arrows, Enter, Escape in a mode | A mode (Reconnect Source, Reconnect Target, Nest Into, Resize, Bend, Move Label, Resize Label, from the menu): Tab chooses, arrows move, Enter applies as one edit, Escape leaves without a change |
| Shift+Enter | Go Up |
| Shift+F10, Menu key | Context menu of the selected node or line; with several selected, of the first one |
| Ctrl/Cmd+C, V, D | Copy, paste, duplicate |
| Ctrl/Cmd+F | Find; from anywhere in the page except a text field |
| Alt+Arrow, Alt+Shift+Arrow | Create the successor, open the picker |
| Space held | A drag pans |
| + or =, - | Zoom in, out |
| 0, 1 | Fit the diagram, 100% |
| ? | Show this list of keys; Escape closes it |
<!-- keymap:end -->
