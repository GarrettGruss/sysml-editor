/**
 * The keyboard focus across a redraw of the requirements editor: every model change draws the page again, so the control that had the focus
 * is found again in the new page, and a requirement that moved (its qualified name changed) is followed to its new place. No `vscode`.
 */

/** Where the focus was: the block or row (`qn`), the control in it, which of the controls that look the same, and the text selection. */
export interface FocusMark {
  qn?: string;
  control: string;
  nth: number;
  caret?: [number, number];
}

const ATTRS = ["data-testid", "data-attr"] as const;
const quote = (v: string): string => `"${v.replace(/["\\]/g, "\\$&")}"`;

/** A selector for a control that does not name the requirement, so it also finds the control after the requirement moved. */
function controlOf(e: Element, qn: string | undefined): string {
  const key = e.getAttribute("data-key");
  // A field's key is `<qualified name>|<field>`.
  if (key !== null) return qn !== undefined && key.startsWith(`${qn}|`) ? `[data-key$=${quote(key.slice(qn.length))}]` : `[data-key=${quote(key)}]`;
  return e.tagName.toLowerCase() + ATTRS.flatMap((a) => { const v = e.getAttribute(a); return v === null ? [] : [`[${a}=${quote(v)}]`]; }).join("");
}

const ownerOf = (e: Element): HTMLElement | null => e.closest<HTMLElement>(".item[data-qn], tr[data-qn], section[data-qn], li.toc-item[data-qn]");
/** The controls of one block or row, without those of the blocks nested in it. */
const candidates = (scope: ParentNode, control: string, qn: string | undefined): HTMLElement[] =>
  [...scope.querySelectorAll<HTMLElement>(control)].filter((e) => ownerOf(e)?.dataset.qn === qn);

export function markFocus(root: HTMLElement): FocusMark | undefined {
  const e = root.ownerDocument.activeElement;
  if (!(e instanceof HTMLElement) || e === root || !root.contains(e)) return undefined;
  const qn = ownerOf(e)?.dataset.qn;
  const control = controlOf(e, qn);
  const nth = Math.max(0, candidates(ownerOf(e) ?? root, control, qn).indexOf(e));
  const text = e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && e.type === "text") ? e : undefined;
  return { ...(qn !== undefined ? { qn } : {}), control, nth, ...(text ? { caret: [text.selectionStart ?? 0, text.selectionEnd ?? 0] } : {}) };
}

/** Put the focus back; `follow` gives the present name of a requirement that moved. Returns whether a control was found. */
export function restoreFocus(root: HTMLElement, mark: FocusMark, follow: (qn: string) => string = (q) => q): boolean {
  const qn = mark.qn === undefined ? undefined : follow(mark.qn);
  const scopes = qn === undefined ? [root] : [...root.querySelectorAll<HTMLElement>(`[data-qn=${quote(qn)}]`)].filter((e) => ownerOf(e) === e);
  const found = scopes.flatMap((s) => candidates(s, mark.control, qn));
  const e = found[mark.nth] ?? found[found.length - 1];
  if (!e) return false;
  e.focus({ preventScroll: true });
  if (mark.caret && (e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement)) e.setSelectionRange(...mark.caret);
  return e.ownerDocument.activeElement === e;
}

/** The last segment of a qualified name; a quoted name may contain `::`. */
export const lastSegment = (qn: string): string => /(?:^|::)('(?:[^'\\]|\\.)*'|[^:']+)$/.exec(qn)?.[1] ?? qn;

/**
 * Where a requirement of the page before is now: under its own name, else, when it moved to another owner, under the one new name that ends
 * in the same way. Undefined when it was deleted or renamed, or when several could be meant.
 */
export function movedTo(qn: string, before: ReadonlySet<string>, now: ReadonlySet<string>): string | undefined {
  if (now.has(qn)) return qn;
  const name = lastSegment(qn);
  const fresh = [...now].filter((q) => !before.has(q) && lastSegment(q) === name);
  return fresh.length === 1 ? fresh[0] : undefined;
}
