/**
 * The strip above the canvas (D185, D183): the path to the open diagram, the Go Up and Open Inside buttons and the unsaved notice.
 * Built with DOM calls only (no innerHTML), so labels from the model cannot inject markup.
 */
import type { InsideState, PathLevelState } from "../../diagram/protocol.js";

export const NAV_LABEL = "Where this diagram is in the model";
export const UNSAVED_TEXT = "New diagram, not saved. Looking inside wrote no file.";
/** Longer paths show the first level, an ellipsis and the last three. */
export const MAX_LEVELS = 5;

export interface StripItem { index: number; level: PathLevelState }

/** The levels that are shown, with their index in the full path; `shortened` when levels were left out of the middle. */
export function visibleLevels(path: readonly PathLevelState[], max = MAX_LEVELS): { items: StripItem[]; shortened: boolean } {
  const all = path.map((level, index) => ({ index, level }));
  if (path.length <= max) return { items: all, shortened: false };
  return { items: [all[0]!, ...all.slice(all.length - (max - 2))], shortened: true };
}

/** The full path as text, for the tooltip. */
export const fullPath = (path: readonly PathLevelState[]): string => path.map((l) => l.label).join(" / ");

export interface StripHandlers { openLevel(index: number): void; goUp(): void; openInside(): void; save(): void }
export interface StripView { state: InsideState; canOpenInside: boolean }

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
};

/** Fills `host` (the strip) from the state. Idempotent: it replaces what the strip showed. */
export function renderStrip(host: HTMLElement, view: StripView, h: StripHandlers): void {
  const { state } = view;
  host.replaceChildren();
  const bar = el("div", "drill-bar");
  const nav = el("nav", "drill-path");
  nav.setAttribute("aria-label", NAV_LABEL);
  nav.title = fullPath(state.path);
  const list = el("ol");
  const { items, shortened } = visibleLevels(state.path);
  const last = state.path.length - 1;
  items.forEach((it, i) => {
    if (shortened && i === 1) {
      const gap = el("li", "drill-gap");
      gap.textContent = "\u2026";
      gap.title = fullPath(state.path);
      list.append(gap);
    }
    const li = el("li");
    if (it.level.button && it.index !== last) {
      const b = el("button", "drill-level");
      b.type = "button";
      b.textContent = it.level.label;
      b.setAttribute("aria-label", `${it.level.label}, open its diagram`);
      b.title = it.level.qualifiedName ?? it.level.label;
      b.addEventListener("click", () => h.openLevel(it.index));
      li.append(b);
    } else {
      const s = el("span", it.index === last ? "drill-current" : "drill-text");
      s.textContent = it.level.label;
      if (it.index === last) s.setAttribute("aria-current", "page");
      li.append(s);
    }
    list.append(li);
  });
  nav.append(list);
  const up = el("button", "drill-btn");
  up.type = "button";
  up.textContent = "Go Up";
  up.disabled = !state.canGoUp;
  up.setAttribute("aria-label", "Go Up to the parent diagram");
  up.setAttribute("aria-keyshortcuts", "Shift+Enter");
  up.addEventListener("click", () => h.goUp());
  const inside = el("button", "drill-btn");
  inside.type = "button";
  inside.textContent = "Open Inside";
  inside.disabled = !view.canOpenInside;
  inside.setAttribute("aria-label", "Open Inside the selected element");
  inside.setAttribute("aria-keyshortcuts", "Enter");
  inside.addEventListener("click", () => h.openInside());
  bar.append(nav, up, inside);
  host.append(bar);
  if (state.unsaved) {
    const n = el("div", "drill-notice");
    n.setAttribute("role", "status");
    const t = el("span");
    t.textContent = UNSAVED_TEXT;
    const save = el("button", "drill-btn");
    save.type = "button";
    save.textContent = "Save";
    save.setAttribute("aria-label", "Save this diagram");
    save.addEventListener("click", () => h.save());
    n.append(t, save);
    host.append(n);
  }
}
