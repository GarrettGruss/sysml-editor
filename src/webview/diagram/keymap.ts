/**
 * The key map of the diagram canvas (D193). The table is the one place the keys are written down: the handler resolves events through
 * `keyAction`, and the shortcut list and the docs page read `KEYMAP`. Key names are `KeyboardEvent.key` values, so they follow the layout.
 * Keys act only while the canvas itself has focus; the renderer checks that and stops propagation of each key that acts (VS Code
 * forwards a key to its own keybindings also after `preventDefault`). No DOM, no `vscode`.
 */

export type KeyAction = "toggle" | "next" | "prev" | "first" | "last" | "zoomIn" | "zoomOut" | "fit" | "actual" | "menu";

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
  { keys: "Tab, Shift+Tab, arrows, Enter, Escape in a mode", does: "A mode (Reconnect Source, Reconnect Target, Nest Into, Resize, Bend, Move Label, Resize Label, from the menu): Tab chooses, arrows move, Enter applies as one edit, Escape leaves without a change", status: "new" },
  { keys: "Shift+Enter", does: "Go Up", status: "new" },
  { keys: "Shift+F10, Menu key", does: "Context menu of the selected node or line; with several selected, of the first one", action: "menu", status: "new" },
  { keys: "Ctrl/Cmd+G, Ctrl/Cmd+Shift+G", does: "Group the selected nodes for layout in a row in the order selected, dissolve their group; Properties changes the title, arrangement and order. The canvas keeps these keys: VS Code's Go to Line (Ctrl+G) works in text editors and wherever the canvas has no focus", status: "new" },
  { keys: "Ctrl/Cmd+C, V, D", does: "Copy, paste, duplicate", status: "existing" },
  { keys: "Ctrl/Cmd+F", does: "Find; from anywhere in the page except a text field", status: "existing" },
  { keys: "Alt+Arrow, Alt+Shift+Arrow", does: "Create the successor, open the picker", status: "existing" },
  { keys: "Space held", does: "A drag pans", status: "existing" },
  { keys: "+ or =, -", does: "Zoom in, out", action: "zoomIn", status: "new" },
  { keys: "0, 1", does: "Fit the diagram, 100%", action: "fit", status: "new" },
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
    default: return undefined;
  }
}
