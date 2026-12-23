# Keyboard

The keys of the diagram editor and of the views beside it. The tables are made from the key map in `src/webview/diagram/keymap.ts`; a test fails when this page and the map
disagree. The same list is in the editor: press `?` with the canvas focused, use the **Keys** button of the toolbar, or run the command
**Diagram: Keyboard Shortcuts**.

The keys of the canvas work while the canvas itself has focus, not in the find box, an inline editor, the palette search or a menu. Each is left alone with Ctrl,
Cmd or Alt, except those named with them.

Hide Palette, Hide Properties and Diagram Outline have no default key: they are commands, and **Preferences: Open Keyboard Shortcuts** binds a key to them
(`sysml.diagram.togglePalette`, `sysml.diagram.toggleProperties`). Click the edge of a panel or Tab to it, and the arrow keys resize it
(Shift for larger steps; Home and End for the smallest and largest width).

<!-- keymap:start -->
## Diagram canvas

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
| Shift+Enter | Go Up |
| Shift+F10, Menu key | Context menu of the selected node or line; with several selected, of the first one |
| Ctrl/Cmd+G, Ctrl/Cmd+Shift+G | Group the selected nodes for layout in a row in the order selected, dissolve their group; Properties changes the title, arrangement and order. The canvas keeps these keys: VS Code's Go to Line (Ctrl+G) works in text editors and wherever the canvas has no focus |
| Ctrl/Cmd+C, V, D | Copy, paste, duplicate |
| Ctrl/Cmd+F | Find; from anywhere in the page except a text field |
| Alt+Arrow, Alt+Shift+Arrow | Create the successor, open the picker |
| Space held | A drag pans |
| + or =, - | Zoom in, out |
| 0, 1 | Fit the diagram, 100% |
| ? | Show this list of keys; Escape closes it |

## A mode started from the menu (Resize, Bend, Move Label, Resize Label, Nest Into, Reconnect)

| Keys | What it does |
|---|---|
| Arrow keys | Resize, Bend and the label modes: change by one grid step; Shift for 4 steps |
| Tab, Shift+Tab | Nest Into and Reconnect: next, previous possible node. Bend: next, previous segment |
| Enter | Apply, as one undo step |
| Escape | Leave without a change |

## Menus, fields and panels of the diagram

| Keys | What it does |
|---|---|
| Arrow Up, Arrow Down, Enter | In a menu or the picker of new elements: move, choose. Escape closes it |
| Enter, Escape | In a name or a Properties field: apply, cancel. Shift+Enter starts a new line where the text can have several |
| Enter, Shift+Enter | In Find: next, previous match. Escape closes it |
| Arrow Left, Arrow Right | On the edge of the palette or Properties: resize; Shift for larger steps. Home and End for the limits |

## Model view and Diagram Outline

| Keys | What it does |
|---|---|
| Arrow keys, Enter | Move in the tree; Enter shows the element, or selects the row of the outline in the diagram |
| F2 | Rename (Model view) |
| Ctrl/Cmd+D | Duplicate (Model view) |
| Shift+F10, Menu key | Context menu, with Add to Diagram in the Model view |

## Properties view in the sidebar

| Keys | What it does |
|---|---|
| Enter, Escape | Apply, cancel the change of a field |
| Ctrl/Cmd+Enter | Apply an expression |

## Requirements editor

| Keys | What it does |
|---|---|
| Shift+F10, Menu key | Menu of the requirement; Enter or Space on its drag handle opens it too |
| Arrow Up, Arrow Down, Home, End | Move in the menu; Escape closes it |
| Alt+Arrow Up, Alt+Arrow Down | Document view: move the requirement up, down |
| Alt+Shift+Arrow Right, Alt+Shift+Arrow Left | Document view: nest, un-nest (on macOS from the drag handle) |
| F2 | Document view: rename |
| Enter, Escape | Apply, cancel the change of a field; Escape also ends adding and moving |

## What the pointer does, without a pointer

| With the pointer | Without it |
|---|---|
| Click a node or line | Tab, Shift+Tab, Home, End |
| Shift+click, lasso | Shift+Space, or **Add to Selection**; Ctrl/Cmd+A for all nodes |
| Double-click a node | F2 |
| Double-click a line | **Add Bend** |
| Right-click | Shift+F10 or the Menu key |
| Click the marker of a node, a level of the path | Enter opens the inside, Shift+Enter goes up; the path is reached with Tab |
| Click a row in a compartment | Select the feature in the Model view |
| Click or double-click the frame, legend or banner | The commands **Set Diagram Frame…**, **Set Diagram Legend…** and **Set Diagram Banner…** |
| Click the border of the frame, the dashed outline of a layout group or its title | The frame commands above; for a group, select its members and use the Layout group section of Properties, Group for Layout and Ungroup |
| Drag a node | Arrow keys |
| Drag a node into another | **Nest Into…** |
| Drag a resize handle | **Resize** |
| Drag a palette tool, or click with it | Choose the tool, then Enter on the canvas |
| Drag from node to node with a connection tool | Choose the tool, then Enter on the source and on the target |
| Click or drag a quick handle | Alt+Arrow, Alt+Shift+Arrow |
| Drag the end of a line | **Reconnect Source**, **Reconnect Target** |
| Drag a segment of a line | **Bend** |
| Drag or resize a label | **Move Label**, **Resize Label** |
| Drag an element from the Model view | **Add to Diagram** in the menu of the Model view |
| Drag the edge of a panel | Tab to the edge, then Arrow Left and Arrow Right |
| Drag with Space or the middle button, wheel | Arrow keys with nothing selected; +, -, 0, 1 |
| Choose the snap point of a line | None: it changes only the drawing (an exception in `accessibility.md`) |
<!-- keymap:end -->
