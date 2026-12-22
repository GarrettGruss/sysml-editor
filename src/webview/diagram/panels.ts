/**
 * The palette and the Properties panel float over the canvas. Each can be hidden and shown, and resized by its inner edge (D199): a focusable
 * separator that moves with the arrow keys and with a drag. The choices are kept per user (`userView`, by the host) and with the open view
 * (`PanelView`, webview state); they are never written to the diagram file and never mark it changed. No `vscode`.
 */
import type { PanelView } from "../../diagram/protocol.js";
export type { PanelView };

export type PanelSide = "palette" | "props";

export const DEFAULT_WIDTH: Record<PanelSide, number> = { palette: 142, props: 250 };
export const MIN_WIDTH: Record<PanelSide, number> = { palette: 110, props: 200 };
export const MAX_WIDTH: Record<PanelSide, number> = { palette: 320, props: 480 };
/** Canvas width that panels leave free when a diagram is opened (TBR, D199). */
export const MIN_CANVAS = 400;
/** The space round a panel: its margin to the window edge. */
const MARGIN = 8;
export const STEP = 16;
export const BIG_STEP = 64;

/** The width the user may give a panel: within its limits and never more than 40% of the window. */
export function clampWidth(side: PanelSide, w: number, viewport: number): number {
  const max = Math.max(MIN_WIDTH[side], Math.min(MAX_WIDTH[side], Math.floor(viewport * 0.4)));
  return Math.round(Math.min(max, Math.max(MIN_WIDTH[side], w)));
}

/** The width now: the user's, clamped, or the default. */
export function widthOf(view: PanelView, side: PanelSide, viewport: number): number {
  const w = side === "palette" ? view.paletteW : view.propsW;
  return clampWidth(side, w ?? DEFAULT_WIDTH[side], viewport);
}

/**
 * The new width for a key on the separator, or undefined when the key is not one of its keys. `grow` is the arrow that makes the panel wider:
 * Right for the palette (its edge is on its right), Left for Properties.
 */
export function stepWidth(side: PanelSide, w: number, key: string, shift: boolean, viewport: number): number | undefined {
  const grow = side === "palette" ? "ArrowRight" : "ArrowLeft";
  const shrink = side === "palette" ? "ArrowLeft" : "ArrowRight";
  const by = shift ? BIG_STEP : STEP;
  if (key === grow) return clampWidth(side, w + by, viewport);
  if (key === shrink) return clampWidth(side, w - by, viewport);
  if (key === "Home") return clampWidth(side, 0, viewport);
  if (key === "End") return clampWidth(side, Infinity, viewport);
  return undefined;
}

/** The width after a drag that moved the pointer by `dx` px to the right. */
export function dragWidth(side: PanelSide, start: number, dx: number, viewport: number): number {
  return clampWidth(side, side === "palette" ? start + dx : start - dx, viewport);
}

/** The two panels fit side by side (they do not at 400% zoom). */
export function bothFit(view: PanelView, viewport: number): boolean {
  return widthOf(view, "palette", viewport) + widthOf(view, "props", viewport) + 3 * MARGIN <= viewport;
}

/**
 * Which panels are hidden when a diagram is opened. A choice of the user stands. Without one, Properties and then the palette are hidden
 * while they would leave the canvas less than `MIN_CANVAS` px. That is not a choice and is not kept.
 */
export function initialHidden(view: PanelView, viewport: number): { palette: boolean; props: boolean } {
  let palette = view.paletteHidden ?? false, props = view.propsHidden ?? false;
  const free = () => viewport - 2 * MARGIN - (palette ? 0 : widthOf(view, "palette", viewport) + MARGIN) - (props ? 0 : widthOf(view, "props", viewport) + MARGIN);
  if (view.propsHidden === undefined && free() < MIN_CANVAS) props = true;
  if (view.paletteHidden === undefined && free() < MIN_CANVAS) palette = true;
  if (!palette && !props && !bothFit(view, viewport)) props = true; // both chosen, in a window that cannot hold them side by side
  return { palette, props };
}

/** What holds for every diagram of the user: the widths and the hidden panels. That a panel is shown in a window too narrow for it is a choice for that view only. */
export function userView(view: PanelView): PanelView {
  return {
    ...(view.paletteHidden ? { paletteHidden: true } : {}), ...(view.propsHidden ? { propsHidden: true } : {}),
    ...(view.paletteW !== undefined ? { paletteW: view.paletteW } : {}), ...(view.propsW !== undefined ? { propsW: view.propsW } : {}),
  };
}

/** The choices of this view after those of the user arrived: the user's hold, and a panel this view shows on purpose stays shown. */
export function mergeUser(local: PanelView, user: PanelView): PanelView {
  const hidden = (l: boolean | undefined, u: boolean | undefined) => (u ? true : l === false ? false : undefined);
  const palette = hidden(local.paletteHidden, user.paletteHidden), props = hidden(local.propsHidden, user.propsHidden);
  return { ...userView({ paletteW: user.paletteW, propsW: user.propsW }), ...(palette !== undefined ? { paletteHidden: palette } : {}), ...(props !== undefined ? { propsHidden: props } : {}) };
}

const NAMES: Record<PanelSide, string> = { palette: "palette", props: "Properties" };

export interface PanelsHost {
  /** The user's choices as kept now. */
  get(): PanelView;
  /** Keep the choices: with this view, and for the user unless they came from there. */
  save(view: PanelView, fromUser?: boolean): void;
  /** Visibility or width changed: buttons and the canvas follow. */
  changed(): void;
  /** Hide a panel that holds the focus: the canvas takes it. */
  focusCanvas(): void;
}

export class Panels {
  private readonly hiddenNow: Record<PanelSide, boolean>;
  private readonly seps: Record<PanelSide, HTMLElement>;
  private readonly width: Record<PanelSide, number>;
  private bar?: HTMLElement;
  /** In the next frame: placing changes the height of a panel, which inside the callback is an error of the page ("ResizeObserver loop"). */
  private readonly sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => requestAnimationFrame(() => this.place()));

  constructor(private readonly els: Record<PanelSide, HTMLElement>, root: HTMLElement, private readonly cb: PanelsHost) {
    const h = initialHidden(cb.get(), window.innerWidth);
    this.hiddenNow = { palette: h.palette, props: h.props };
    this.width = { palette: widthOf(cb.get(), "palette", window.innerWidth), props: widthOf(cb.get(), "props", window.innerWidth) };
    this.seps = { palette: this.separator("palette"), props: this.separator("props") };
    root.append(this.seps.palette, this.seps.props);
    this.apply();
    window.addEventListener("resize", () => { this.refit(); });
    this.sizes?.observe(els.palette);
    this.sizes?.observe(els.props);
  }

  /** The toolbar the panels keep clear of. */
  clearOf(bar: HTMLElement): void {
    this.bar = bar;
    this.sizes?.observe(bar);
    this.place();
  }

  hidden(side: PanelSide): boolean { return this.hiddenNow[side]; }
  widthPx(side: PanelSide): number { return this.width[side]; }

  toggle(side: PanelSide, show = this.hiddenNow[side]): void {
    if (this.hiddenNow[side] === !show) return;
    this.hiddenNow[side] = !show;
    const other = side === "palette" ? "props" : "palette";
    if (show && !this.hiddenNow[other] && !bothFit(this.cb.get(), window.innerWidth)) this.hiddenNow[other] = true; // for lack of room, so not kept as a choice
    this.cb.save({ ...this.cb.get(), ...(side === "palette" ? { paletteHidden: !show } : { propsHidden: !show }) });
    if (!show && this.els[side].contains(document.activeElement)) this.cb.focusCanvas();
    this.apply();
  }

  /** `keep` false: a step of a drag, kept when the drag ends. */
  setWidth(side: PanelSide, w: number, keep = true): void {
    const next = clampWidth(side, w, window.innerWidth);
    if (next === this.width[side]) return;
    this.width[side] = next;
    if (keep) this.keepWidth(side);
    this.apply();
  }

  private keepWidth(side: PanelSide): void {
    const next = this.width[side];
    this.cb.save({ ...this.cb.get(), ...(side === "palette" ? { paletteW: next } : { propsW: next }) });
  }

  /** The user's choices, from the host: when the page starts and when they change in another diagram. */
  adopt(user: PanelView): void {
    this.cb.save(mergeUser(this.cb.get(), user), true);
    this.refit();
  }

  /** The widths and the room rule for the window as it is now (also after a zoom). A panel that holds the focus stays. */
  private refit(): void {
    const view = this.cb.get(), h = initialHidden(view, window.innerWidth);
    for (const side of ["palette", "props"] as const) {
      this.width[side] = widthOf(view, side, window.innerWidth);
      if (!h[side] || !this.els[side].contains(document.activeElement)) this.hiddenNow[side] = h[side];
    }
    this.apply();
  }

  private apply(notify = true): void {
    const root = document.documentElement.style;
    root.setProperty("--palette-w", `${this.width.palette}px`);
    root.setProperty("--props-w", `${this.width.props}px`);
    for (const side of ["palette", "props"] as const) {
      this.els[side].hidden = this.hiddenNow[side];
      this.seps[side].hidden = this.hiddenNow[side];
      const s = this.seps[side];
      s.setAttribute("aria-valuenow", String(this.width[side]));
      s.setAttribute("aria-valuetext", `${this.width[side]} pixels`);
      s.setAttribute("aria-valuemax", String(Math.max(MIN_WIDTH[side], Math.min(MAX_WIDTH[side], Math.floor(window.innerWidth * 0.4)))));
    }
    this.place();
    if (notify) this.cb.changed();
  }

  /** The separators sit on the inner edge of their panel, as tall as the panel. */
  private place(): void {
    // The palette starts below the toolbar, which wraps in a narrow window; Properties too when the toolbar reaches it.
    const bar = this.bar?.getBoundingClientRect(), root = document.documentElement.style;
    if (bar) {
      root.setProperty("--toolbar-h", `${bar.height}px`);
      root.setProperty("--props-below", bar.right + MARGIN > window.innerWidth - MARGIN - this.width.props ? `${bar.height + MARGIN}px` : "0px");
    }
    for (const side of ["palette", "props"] as const) {
      const p = this.els[side];
      if (p.hidden) continue;
      const r = p.getBoundingClientRect();
      const s = this.seps[side];
      s.style.top = `${r.top}px`;
      s.style.height = `${Math.max(24, r.height)}px`;
      s.style.left = `${(side === "palette" ? r.right : r.left) + (side === "palette" ? -4 : -20)}px`; // mostly outside: the scroll bar and the content of the panel stay free
    }
  }

  private separator(side: PanelSide): HTMLElement {
    const s = document.createElement("div");
    s.className = `panel-sep panel-sep-${side}`;
    s.setAttribute("role", "separator");
    s.setAttribute("aria-orientation", "vertical");
    s.setAttribute("aria-label", `Resize ${NAMES[side]}`);
    s.setAttribute("aria-valuemin", String(MIN_WIDTH[side]));
    s.tabIndex = 0;
    s.dataset.testid = `panel-sep-${side}`;
    s.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const w = stepWidth(side, this.width[side], e.key, e.shiftKey, window.innerWidth);
      if (w === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      this.setWidth(side, w);
    });
    s.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      s.setPointerCapture(e.pointerId);
      s.focus({ preventScroll: true });
      const x0 = e.clientX, w0 = this.width[side];
      const move = (m: PointerEvent) => this.setWidth(side, dragWidth(side, w0, m.clientX - x0, window.innerWidth), false);
      const up = () => { s.removeEventListener("pointermove", move); s.removeEventListener("pointerup", up); s.removeEventListener("pointercancel", up); if (this.width[side] !== w0) this.keepWidth(side); };
      s.addEventListener("pointermove", move);
      s.addEventListener("pointerup", up);
      s.addEventListener("pointercancel", up);
    });
    return s;
  }
}
