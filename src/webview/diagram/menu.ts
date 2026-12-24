/** A small keyboard-accessible context menu. */
export interface MenuItem<A extends string> { label: string; action: A; /** A check item: shown with a check mark while on. */ checked?: boolean; /** Shown at the right and exposed as `aria-keyshortcuts`. */ key?: string; /** Shown but not acting (aria-disabled); it stays reachable by keyboard. */ disabled?: boolean }

/** Where a menu of size w by h opens at (x, y) in a view of vw by vh: it flips upward or shifts left to stay visible, never past the top or left, and scrolls (maxHeight) when taller than the view (D143). */
export function placeMenu(x: number, y: number, w: number, h: number, vw: number, vh: number): { left: number; top: number; maxHeight?: number } {
  const left = Math.max(0, x + w > vw ? vw - w : x);
  if (h >= vh) return { left, top: 0, maxHeight: vh };
  let top = y;
  if (top + h > vh) top = y - h >= 0 ? y - h : vh - h;
  return { left, top: Math.max(0, top) };
}

export function showMenu<A extends string>(host: HTMLElement, x: number, y: number, items: MenuItem<A>[], onPick: (a: A) => void, onClose: () => void): void {
  host.querySelector(".ctx-menu")?.remove();
  const menu = document.createElement("div");
  menu.className = "ctx-menu";
  menu.setAttribute("role", "menu");
  menu.style.left = `${Math.max(0, x)}px`;
  menu.style.top = `${Math.max(0, y)}px`;
  const buttons: HTMLButtonElement[] = [];
  const close = (refocus = true) => {
    menu.remove();
    document.removeEventListener("pointerdown", outside, true);
    if (refocus) onClose();
  };
  const outside = (e: Event) => { if (!menu.contains(e.target as Node)) close(false); };
  for (const it of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", it.checked === undefined ? "menuitem" : "menuitemcheckbox");
    if (it.checked !== undefined) b.setAttribute("aria-checked", String(it.checked));
    b.textContent = it.label;
    if (it.key !== undefined) { b.dataset.key = it.key; b.setAttribute("aria-keyshortcuts", it.key.replace("Ctrl", "Control").replace("Cmd", "Meta")); }
    if (it.disabled) b.setAttribute("aria-disabled", "true");
    b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") === "true") return; close(); onPick(it.action); });
    menu.append(b);
    buttons.push(b);
  }
  menu.addEventListener("keydown", (e) => {
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") buttons[(i + 1) % buttons.length]!.focus();
    else if (e.key === "ArrowUp") buttons[(i - 1 + buttons.length) % buttons.length]!.focus();
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  host.append(menu);
  const at = placeMenu(Math.max(0, x), Math.max(0, y), menu.offsetWidth, menu.offsetHeight, window.innerWidth, window.innerHeight);
  menu.style.left = `${at.left}px`;
  menu.style.top = `${at.top}px`;
  if (at.maxHeight !== undefined) { menu.style.maxHeight = `${at.maxHeight}px`; menu.style.overflowY = "auto"; }
  document.addEventListener("pointerdown", outside, true);
  buttons[0]?.focus();
}

/** An item of the open menu can, or can no longer, be used. Nothing happens when no menu with that item is open. */
export function setMenuItemDisabled(label: string, disabled: boolean): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>(".ctx-menu button")) if (b.textContent === label) { if (disabled) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); }
}

/** The menu item for a compartment: "Hide X" while it is shown, "Show X" while it is hidden. */
export function compartmentLabel(t: string, shown: boolean): string {
  return `${shown ? "Hide" : "Show"} ${t === "doc" ? "Description" : t.charAt(0).toUpperCase() + t.slice(1)}`;
}

/** The two nodes "Create Relationship..." relates (first selected is the source), or undefined unless exactly two resolved nodes are selected and the menu is on one of them. */
export function relatePair(selection: readonly string[], id: string, resolved: (id: string) => boolean): { sourceId: string; targetId: string } | undefined {
  if (selection.length !== 2 || !selection.includes(id) || !selection.every(resolved)) return undefined;
  return { sourceId: selection[0]!, targetId: selection[1]! };
}

/** The drill-down items that start a node menu, with their keys (D184): Open Inside, Go Up (disabled without a parent diagram) and, for a resolved node, Shown In. */
export function drillItems(canGoUp: boolean, resolved: boolean, canOpenInside = true): MenuItem<"openInside" | "goUp" | "shownIn">[] {
  return [
    { label: "Open Inside", action: "openInside", key: "Enter", disabled: !canOpenInside },
    { label: "Go Up", action: "goUp", key: "Shift+Enter", disabled: !canGoUp },
    ...(resolved ? [{ label: "Shown In\u2026", action: "shownIn" as const }] : []),
  ];
}
