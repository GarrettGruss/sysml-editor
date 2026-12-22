/**
 * The list of keys (D201): a dialog in the webview and the tables of `docs/diagram-keyboard.md`, both made from `KEY_GROUPS`, so a key added
 * there is in the list and a test fails when the docs page is behind. `POINTER_ACTIONS` is the check of 2.1.1 and 2.5.7: what a pointer can do and how without one.
 */
import { KEY_GROUPS } from "./keymap.js";

export const SHORTCUTS_TITLE = "Diagram: Keyboard Shortcuts";

/** Each thing a pointer can do on a diagram, and how to do it without one. Names in bold are menu items, commands or buttons; a test checks that they exist. */
export const POINTER_ACTIONS: readonly (readonly [pointer: string, without: string])[] = [
  ["Click a node or line", "Tab, Shift+Tab, Home, End"],
  ["Shift+click, lasso", "Shift+Space, or **Add to Selection**; Ctrl/Cmd+A for all nodes"],
  ["Double-click a node", "F2"],
  ["Double-click a line", "**Add Bend**"],
  ["Right-click", "Shift+F10 or the Menu key"],
  ["Click the marker of a node, a level of the path", "Enter opens the inside, Shift+Enter goes up; the path is reached with Tab"],
  ["Click a row in a compartment", "Select the feature in the Model view"],
  ["Click or double-click the frame, legend or banner", "The commands **Set Diagram Frame…**, **Set Diagram Legend…** and **Set Diagram Banner…**"],
  ["Drag a node", "Arrow keys"],
  ["Drag a node into another", "**Nest Into…**"],
  ["Drag a resize handle", "**Resize**"],
  ["Drag a palette tool, or click with it", "Choose the tool, then Enter on the canvas"],
  ["Drag from node to node with a connection tool", "Choose the tool, then Enter on the source and on the target"],
  ["Click or drag a quick handle", "Alt+Arrow, Alt+Shift+Arrow"],
  ["Drag the end of a line", "**Reconnect Source**, **Reconnect Target**"],
  ["Drag a segment of a line", "**Bend**"],
  ["Drag or resize a label", "**Move Label**, **Resize Label**"],
  ["Drag an element from the Model view", "**Add to Diagram** in the menu of the Model view"],
  ["Drag the edge of a panel", "Tab to the edge, then Arrow Left and Arrow Right"],
  ["Drag with Space or the middle button, wheel", "Arrow keys with nothing selected; +, -, 0, 1"],
  ["Choose the snap point of a line", "None: it changes only the drawing (an exception in `accessibility.md`)"],
];

const cell = (t: string) => t.replace(/\|/g, "\\|");
const markdownTable = (head: readonly [string, string], rows: readonly (readonly [string, string])[]): string =>
  [`| ${head[0]} | ${head[1]} |`, "|---|---|", ...rows.map((r) => `| ${cell(r[0])} | ${cell(r[1])} |`)].join("\n");

/** What the docs page holds between its markers. */
export function keymapMarkdown(groups = KEY_GROUPS): string {
  return [
    ...groups.map((g) => `## ${g.title}\n\n${markdownTable(["Keys", "What it does"], g.rows.map((r) => [r.keys, r.does]))}`),
    `## What the pointer does, without a pointer\n\n${markdownTable(["With the pointer", "Without it"], POINTER_ACTIONS)}`,
  ].join("\n\n");
}

/** Show the list over the page. Escape or the button closes it; the focus goes back to where it was, or `onClose` puts it when that is gone. Returns a function that closes it. */
export function showShortcuts(host: HTMLElement, onClose: (back: HTMLElement | undefined) => void): () => void {
  const opener = document.activeElement;
  const back = document.createElement("div");
  back.className = "shortcuts-back";
  const box = document.createElement("div");
  box.className = "shortcuts";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-labelledby", "shortcuts-title");
  const title = document.createElement("h2");
  title.id = "shortcuts-title";
  title.textContent = SHORTCUTS_TITLE;
  const scroll = document.createElement("div");
  scroll.className = "shortcuts-scroll";
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Keys");
  KEY_GROUPS.forEach((g, i) => {
    const h = document.createElement("h3");
    h.id = `shortcuts-g${i}`;
    h.textContent = g.title;
    const table = document.createElement("table");
    table.setAttribute("aria-labelledby", h.id);
    const head = table.createTHead().insertRow();
    for (const t of ["Keys", "What it does"]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = t;
      head.append(th);
    }
    const body = table.createTBody();
    for (const r of g.rows) {
      const tr = body.insertRow();
      const k = document.createElement("th");
      k.scope = "row";
      k.textContent = r.keys;
      tr.append(k);
      tr.insertCell().textContent = r.does;
    }
    scroll.append(h, table);
  });
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  close.className = "shortcuts-close";
  box.append(title, scroll, close);
  back.append(box);
  let open = true;
  const done = () => {
    if (!open) return;
    open = false;
    back.remove();
    onClose(opener instanceof HTMLElement && opener !== document.body && opener.isConnected ? opener : undefined);
  };
  close.addEventListener("click", done);
  back.addEventListener("pointerdown", (e) => { if (e.target === back) done(); });
  box.addEventListener("keydown", (e) => {
    // Other keys go on, so the commands of VS Code still work; Find would open behind the list.
    if (e.key === "Escape" || e.key === "Tab" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f")) e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); done(); return; }
    if (e.key !== "Tab" || e.ctrlKey) return;
    // Two stops: the keys and the button. Focus does not leave the dialog.
    const to = e.shiftKey ? (document.activeElement === scroll ? close : scroll) : document.activeElement === close ? scroll : close;
    e.preventDefault();
    to.focus();
  });
  host.append(back);
  scroll.focus({ preventScroll: true }); // the arrow keys scroll the list at once
  return done;
}
