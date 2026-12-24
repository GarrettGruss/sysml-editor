/** Addresses, history and the list of diagrams (D254). Pure: the page passes in `history`, `location` and storage, so every part runs in Node. */
import type { Manifest, ManifestDiagram } from "./data.js";

export const MISMATCH = "This link does not match this release.";

export interface Target { case?: string; diagram?: string; item?: string }

/** `#/<case>/<diagram>/<item>`: each part is one percent-encoded segment, so a path or a key with `/` stays one part. */
export function parseHash(hash: string): Target {
  const parts = hash.replace(/^#\/?/, "").split("/").slice(0, 3);
  try {
    const [c, d, i] = parts.map((p) => decodeURIComponent(p));
    return { ...(c ? { case: c } : {}), ...(d ? { diagram: d } : {}), ...(i ? { item: i } : {}) };
  } catch {
    return {};
  }
}

export function formatHash(t: Target): string {
  if (!t.case) return "#/";
  let h = `#/${encodeURIComponent(t.case)}`;
  if (t.diagram) {
    h += `/${encodeURIComponent(t.diagram)}`;
    if (t.item) h += `/${encodeURIComponent(t.item)}`;
  }
  return h;
}

/** The browser tab's title: the diagram first, because tabs show only the start. */
export const documentTitle = (c?: string, diagram?: string): string => [diagram, c, "SysML diagram viewer"].filter(Boolean).join(" - ");

/** What an address asks for, checked against the case's manifest. Never falls back to another diagram. */
export type Resolution =
  | { kind: "choose" }
  | { kind: "diagram"; entry: ManifestDiagram; item?: string }
  | { kind: "mismatch"; reason: string };

export function resolveTarget(m: Manifest, t: Target): Resolution {
  if (!t.diagram) return { kind: "choose" };
  const entry = m.diagrams.find((d) => d.id === t.diagram);
  if (!entry) return { kind: "mismatch", reason: `${MISMATCH} The case has no diagram "${t.diagram}".` };
  return t.item === undefined ? { kind: "diagram", entry } : { kind: "diagram", entry, item: t.item };
}

/** The message for an item the diagram's details do not have. */
export const unknownItemMessage = (item: string): string => `${MISMATCH} The diagram has no item "${item}".`;

/** Selecting an item replaces the current history step, so Back goes to the previous diagram and not through every click. Opening a diagram is a link (`#/case/diagram`), which the browser adds as a step. */
export interface HistoryLike { readonly state?: unknown; replaceState(state: unknown, title: string, url: string): void }

export function selectItem(h: HistoryLike, t: Target): void {
  // The state stays: it holds the way the reader came (D255).
  try { h.replaceState(h.state ?? null, "", formatHash(t)); } catch { /* the address bar cannot be changed here: the page still works */ }
}

/** Opening a level is a new step with the origin as its state; the hash is the address. */
export interface PushLike extends HistoryLike { pushState(state: unknown, title: string, url: string): void }

export function pushLevel(h: PushLike, t: Target, state: unknown): boolean {
  try { h.pushState(state, "", formatHash(t)); return true; } catch { return false; }
}

/** Browser storage that may throw on any access (blocked cookies, private mode): a failure only means the choice is forgotten. */
export const THEME_KEY = "sysml-viewer-theme";

export function readTheme(storage: () => Pick<Storage, "getItem">): "light" | "dark" | undefined {
  try {
    const v = storage().getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : undefined;
  } catch {
    return undefined;
  }
}

export function writeTheme(storage: () => Pick<Storage, "setItem">, theme: "light" | "dark"): void {
  try { storage().setItem(THEME_KEY, theme); } catch { /* forgotten */ }
}
