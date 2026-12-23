/**
 * The strip above the canvas (D185, D183): the path to the open diagram, the Go Up and Open Inside buttons and the unsaved notice.
 * Built with DOM calls only (no innerHTML), so labels from the model cannot inject markup.
 */
import type { InsideState, PathLevelState } from "../../diagram/protocol.js";

export const NAV_LABEL = "Where this diagram is in the model";
export const UNSAVED_TEXT = "New diagram, not saved. Looking inside wrote no file.";
/** Longer paths show the first level, an ellipsis and the last three. In a narrow window fewer levels show, but never less than the first and the current one. */
export const MAX_LEVELS = 5;
const MIN_LEVELS = 3;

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
export interface StripView { state: InsideState; canOpenInside: boolean; /** Why Open Inside is disabled, for its tooltip. */ insideWhy?: string }

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
};

/** The levels as a list; `max` as in `visibleLevels`. The names of the levels that are left out stay readable for a screen reader. */
function pathList(path: readonly PathLevelState[], max: number, h: () => StripHandlers): HTMLElement {
  const list = el("ol");
  const { items, shortened } = visibleLevels(path, max);
  const last = path.length - 1;
  items.forEach((it, i) => {
    if (shortened && i === 1) {
      const gap = el("li", "drill-gap");
      const dots = el("span");
      dots.textContent = "\u2026";
      dots.setAttribute("aria-hidden", "true");
      const names = el("span", "drill-sr");
      names.textContent = path.slice(1, it.index).map((l) => l.label).join(" / ");
      gap.append(dots, names);
      list.append(gap);
    }
    const li = el("li");
    if (it.level.button && it.index !== last) {
      const b = el("button", "drill-level");
      b.type = "button";
      b.textContent = it.level.label;
      b.setAttribute("aria-label", `${it.level.label}, open its diagram`);
      b.setAttribute("data-level", String(it.index));
      b.title = it.level.qualifiedName ?? it.level.label;
      b.addEventListener("click", () => h().openLevel(it.index));
      li.append(b);
    } else {
      const s = el("span", it.index === last ? "drill-current" : "drill-text");
      s.textContent = it.level.label;
      if (it.index === last) s.setAttribute("aria-current", "page");
      li.append(s);
    }
    list.append(li);
  });
  return list;
}

/** What a strip shows now. Its elements are kept and changed in place, so keyboard focus stays and a screen reader is not told the notice again. */
interface Strip { nav: HTMLElement; up: HTMLButtonElement; inside: HTMLButtonElement; notice?: HTMLElement; path: readonly PathLevelState[]; key: string; handlers: StripHandlers }
const strips = new WeakMap<HTMLElement, Strip>();

function actionButton(text: string, name: string, key: string | undefined, run: () => void): HTMLButtonElement {
  const b = el("button", "drill-btn");
  b.type = "button";
  b.textContent = text;
  b.setAttribute("aria-label", name);
  if (key !== undefined) {
    b.setAttribute("aria-keyshortcuts", key);
    b.setAttribute("data-key", key); // drawn at the right by the CSS, as in the node menu
  }
  b.addEventListener("click", run);
  return b;
}

function make(host: HTMLElement, h: StripHandlers): Strip {
  const nav = el("nav", "drill-path");
  nav.setAttribute("aria-label", NAV_LABEL);
  const strip: Strip = {
    nav, path: [], key: "", handlers: h,
    up: actionButton("Go Up", "Go Up to the parent diagram", "Shift+Enter", () => strip.handlers.goUp()),
    inside: actionButton("Open Inside", "Open Inside the selected element", "Enter", () => strip.handlers.openInside()),
  };
  const bar = el("div", "drill-bar");
  bar.append(nav, strip.up, strip.inside);
  host.append(bar);
  strips.set(host, strip);
  return strip;
}

/** Draws the path with as many levels as fit the width; what is still too long is cut with an ellipsis by the CSS. Focus stays on its level. */
export function fitPath(host: HTMLElement): void {
  const s = strips.get(host);
  if (!s) return;
  const focused = s.nav.contains?.(document.activeElement) ? document.activeElement?.getAttribute("data-level") : undefined;
  s.nav.className = "drill-path measuring";
  for (let max = MAX_LEVELS; max >= MIN_LEVELS; max--) {
    s.nav.replaceChildren(pathList(s.path, max, () => s.handlers));
    if (!(s.nav.scrollWidth > s.nav.clientWidth)) break;
  }
  s.nav.className = "drill-path";
  if (focused != null) s.nav.querySelector<HTMLElement>(`[data-level="${focused}"]`)?.focus({ preventScroll: true });
}

/** Shows the state in `host` (the strip). Only what changed is touched. */
export function renderStrip(host: HTMLElement, view: StripView, h: StripHandlers): void {
  const { state } = view;
  const s = strips.get(host) ?? make(host, h);
  s.handlers = h;
  const key = JSON.stringify(state.path);
  if (key !== s.key) {
    s.key = key;
    s.path = state.path;
    s.nav.title = fullPath(state.path);
    fitPath(host);
  }
  s.up.disabled = !state.canGoUp;
  s.inside.disabled = !view.canOpenInside;
  s.inside.title = !view.canOpenInside && view.insideWhy ? view.insideWhy : "";
  if (state.unsaved && !s.notice) {
    const n = el("div", "drill-notice");
    n.setAttribute("role", "status");
    const t = el("span");
    t.textContent = UNSAVED_TEXT;
    n.append(t, actionButton("Save", "Save this diagram", undefined, () => s.handlers.save()));
    host.append(n);
    s.notice = n;
  } else if (!state.unsaved && s.notice) {
    s.notice.remove();
    delete s.notice;
  }
}
