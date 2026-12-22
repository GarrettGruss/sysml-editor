/**
 * The list of keys of the diagram editor (D201): a dialog in the webview and the table of `docs/diagram-keyboard.md`, both made from `KEYMAP`,
 * so a key added to the map is in the list and a test fails when the docs page is behind.
 */
import { KEYMAP } from "./keymap.js";

export const SHORTCUTS_TITLE = "Diagram: Keyboard Shortcuts";

/** The map as a Markdown table: what the docs page holds between its markers. */
export function keymapMarkdown(rows = KEYMAP): string {
  const cell = (t: string) => t.replace(/\|/g, "\\|");
  return ["| Keys | What it does |", "|---|---|", ...rows.map((r) => `| ${cell(r.keys)} | ${cell(r.does)} |`)].join("\n");
}

/** Show the list over the page. Escape or the button closes it and `onClose` gives the focus back. Returns a function that closes it. */
export function showShortcuts(host: HTMLElement, onClose: () => void): () => void {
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
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  for (const h of ["Keys", "What it does"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = h;
    head.append(th);
  }
  const body = table.createTBody();
  for (const r of KEYMAP) {
    const tr = body.insertRow();
    const k = document.createElement("th");
    k.scope = "row";
    k.textContent = r.keys;
    tr.append(k);
    tr.insertCell().textContent = r.does;
  }
  scroll.append(table);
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
    onClose();
  };
  close.addEventListener("click", done);
  back.addEventListener("pointerdown", (e) => { if (e.target === back) done(); });
  box.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); done(); return; }
    if (e.key !== "Tab") return;
    // Two stops: the keys and the button. Focus does not leave the dialog.
    const to = e.shiftKey ? (document.activeElement === scroll ? close : scroll) : document.activeElement === close ? scroll : close;
    e.preventDefault();
    to.focus();
  });
  host.append(back);
  close.focus();
  return done;
}
