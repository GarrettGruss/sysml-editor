/**
 * The key map of the diagram canvas (D193). The table is the one place the keys are written down: the handler resolves events through
 * `keyAction`, and the shortcut list and the docs page read `KEY_GROUPS`, which starts with it. Key names are `KeyboardEvent.key` values, so they follow the layout.
 * Keys act only while the canvas itself has focus; the renderer checks that and stops propagation of each key that acts (VS Code
 * forwards a key to its own keybindings also after `preventDefault`). No DOM, no `vscode`.
 */

export type KeyAction = "toggle" | "next" | "prev" | "first" | "last" | "zoomIn" | "zoomOut" | "fit" | "actual" | "menu" | "shortcuts";

export interface KeyRow {
  keys: string;
  does: string;
  /** Resolved by `keyAction`; a row without one is handled elsewhere in the renderer. */
  action?: KeyAction;
  status: "existing" | "new";
}

export const KEYMAP: readonly KeyRow[] = [
  { keys: "Tab, Shift+Tab", does: "Next, previous item: node, its outgoing lines, next node. Past the last or first item, focus leaves the canvas", action: "next", status: "new" },
  { keys: "Home, End", does: "First, last item in the Tab order", action: "first", status: "new" },
  { keys: "Arrow keys, nothing selected", does: "Pan; Shift for a larger step", status: "existing" },
  { keys: "Arrow keys, nodes selected", does: "Nudge; Shift for 4 steps", status: "existing" },
  { keys: "Escape", does: "Cancel the innermost thing: tutor callout, lasso, inline editor, connection, line drag, mode (no change), tool, moving without selecting (keeps the selection), selection", status: "existing" },
  { keys: "Shift+Space", does: "Start moving without selecting; then add or remove the current item. With nothing selected, select the first item", action: "toggle", status: "new" },
  { keys: "Ctrl/Cmd+A", does: "Select all nodes", status: "existing" },
  { keys: "Delete", does: "Remove from Diagram: node, line or frame part", status: "existing" },
  { keys: "Backspace", does: "The same for a line or a frame part; nothing for a node", status: "existing" },
  { keys: "Alt+Delete", does: "Delete from model, showing the impact first", status: "existing" },
  { keys: "F2", does: "Rename a node, edit a frame part", status: "existing" },
  { keys: "Enter", does: "One node selected: Open Inside. Palette tool active: place the element in the selected container or the diagram. Connection tool active: choose the source, then the target", status: "new" },
  { keys: "Shift+Enter", does: "Go Up", status: "new" },
  { keys: "Shift+F10, Menu key", does: "Context menu of the selected node or line; with several selected, of the first one", action: "menu", status: "new" },
  { keys: "Ctrl/Cmd+G, Ctrl/Cmd+Shift+G", does: "Group the selected nodes for layout in a row in the order selected, dissolve their group; Properties changes the title, arrangement and order. The canvas keeps these keys: VS Code's Go to Line (Ctrl+G) works in text editors and wherever the canvas has no focus", status: "new" },
  { keys: "Ctrl/Cmd+C, V, D", does: "Copy, paste, duplicate", status: "existing" },
  { keys: "Ctrl/Cmd+F", does: "Find; from anywhere in the page except a text field", status: "existing" },
  { keys: "Alt+Arrow, Alt+Shift+Arrow", does: "Create the successor, open the picker", status: "existing" },
  { keys: "Space held", does: "A drag pans", status: "existing" },
  { keys: "+ or =, -", does: "Zoom in, out", action: "zoomIn", status: "new" },
  { keys: "0, 1", does: "Fit the diagram, 100%", action: "fit", status: "new" },
  { keys: "?", does: "Show this list of keys; Escape closes it", action: "shortcuts", status: "new" },
];

const row = (keys: string, does: string): KeyRow => ({ keys, does, status: "existing" });

/** Every key of the editors, by the place that has the focus: the canvas (`KEYMAP`) and what other files handle. `shortcuts.test.ts` compares it with the handlers. */
export const KEY_GROUPS: readonly { title: string; rows: readonly KeyRow[] }[] = [
  { title: "Diagram canvas", rows: KEYMAP },
  {
    title: "A mode started from the menu (Resize, Bend, Move Label, Resize Label, Nest Into, Reconnect)", rows: [
      row("Arrow keys", "Resize, Bend and the label modes: change by one grid step; Shift for 4 steps"),
      row("Tab, Shift+Tab", "Nest Into and Reconnect: next, previous possible node. Bend: next, previous segment"),
      row("Enter", "Apply, as one undo step"),
      row("Escape", "Leave without a change"),
    ],
  },
  {
    title: "Menus, fields and panels of the diagram", rows: [
      row("Arrow Up, Arrow Down, Enter", "In a menu or the picker of new elements: move, choose. Escape closes it"),
      row("Enter, Escape", "In a name or a Properties field: apply, cancel. Shift+Enter starts a new line where the text can have several"),
      row("Enter, Shift+Enter", "In Find: next, previous match. Escape closes it"),
      row("Arrow Left, Arrow Right", "On the edge of the palette or Properties: resize; Shift for larger steps. Home and End for the limits"),
    ],
  },
  {
    title: "Model view and Diagram Outline", rows: [
      row("Arrow keys, Enter", "Move in the tree; Enter shows the element, or selects the row of the outline in the diagram"),
      row("F2", "Rename (Model view)"),
      row("Ctrl/Cmd+D", "Duplicate (Model view)"),
      row("Shift+F10, Menu key", "Context menu, with Add to Diagram in the Model view"),
    ],
  },
  {
    title: "Properties view in the sidebar", rows: [
      row("Enter, Escape", "Apply, cancel the change of a field"),
      row("Ctrl/Cmd+Enter", "Apply an expression"),
    ],
  },
  {
    title: "Requirements editor", rows: [
      row("Shift+F10, Menu key", "Menu of the requirement; Enter or Space on its drag handle opens it too"),
      row("Arrow Up, Arrow Down, Home, End", "Move in the menu; Escape closes it"),
      row("Alt+Arrow Up, Alt+Arrow Down", "Document view: move the requirement up, down"),
      row("Alt+Shift+Arrow Right, Alt+Shift+Arrow Left", "Document view: nest, un-nest (on macOS from the drag handle)"),
      row("F2", "Document view: rename"),
      row("Enter, Escape", "Apply, cancel the change of a field; Escape also ends adding and moving"),
    ],
  },
];

/** The part of a keyboard event that decides the action. */
export interface KeyLike { key: string; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean; /** An input method is composing: the key belongs to it. */ isComposing?: boolean }

/** The canvas action a key stands for, or undefined. A key with Ctrl, Cmd or Alt is never one of these (Ctrl+0 and Ctrl+= zoom the window, Alt+Tab belongs to the system). */
export function keyAction(e: KeyLike): KeyAction | undefined {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return undefined;
  switch (e.key) {
    case " ": return e.shiftKey ? "toggle" : undefined;
    case "Tab": return e.shiftKey ? "prev" : "next";
    case "Home": return e.shiftKey ? undefined : "first";
    case "End": return e.shiftKey ? undefined : "last";
    case "ContextMenu": return e.shiftKey ? undefined : "menu";
    case "F10": return e.shiftKey ? "menu" : undefined;
    // `+` needs Shift on many layouts, so Shift does not matter for the zoom keys.
    case "+": case "=": return "zoomIn";
    case "-": return "zoomOut";
    case "_": return e.shiftKey ? "zoomOut" : undefined; // a key of its own on a French layout
    // Digits need Shift on a French layout; where they do not, Shift gives another character and another `key`.
    case "0": return "fit";
    case "1": return "actual";
    case "?": return "shortcuts";
    default: return undefined;
  }
}
