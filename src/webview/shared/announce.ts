/**
 * The live region of a webview (D195): one visually hidden `role="status"` element per document that says what happened without moving focus.
 * An identical text is made distinct so that it is spoken again; a repeat within `REPEAT_MS` (a held key, a drag) is dropped, and
 * `settle` waits for a burst to end so that only the last text is spoken. A result that arrives while a selection waits is said together
 * with it, so neither replaces the other. No `vscode` import.
 */

export const REPEAT_MS = 400;
export const SETTLE_MS = 150;

export interface Timers {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
  now(): number;
}

const realTimers: Timers = { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>), now: () => Date.now() };

/** The region as the announcer needs it, so a test can use a fake. */
export interface RegionEl { textContent: string | null }

export class Announcer {
  private lastText = "";
  private lastAt = -Infinity;
  private flip = false;
  private pending: { id: unknown; text: string; weak: boolean } | undefined;
  private listener: ((text: string) => void) | undefined;

  constructor(private readonly region: RegionEl, private readonly timers: Timers = realTimers) {}

  /** The last text said, without the mark that makes a repeat distinct. */
  get last(): string { return this.lastText; }

  /** Called with each text actually said (the host keeps the last one for `sysml_ui_state`). */
  onSaid(fn: (text: string) => void): void { this.listener = fn; }

  /** Say `text` now. Empty text is ignored; the same text again within `REPEAT_MS` is dropped. `force` skips that check (a refusal the user caused again). */
  say(text: string, force = false): void {
    let t = text.trim();
    if (!t) return;
    const waiting = this.pending;
    this.cancelPending();
    if (waiting && !waiting.weak && waiting.text !== t) t = `${t.replace(/\.$/, "")}. ${waiting.text}`;
    const now = this.timers.now();
    if (!force && t === this.lastText && now - this.lastAt < REPEAT_MS) return;
    this.flip = t === this.lastText ? !this.flip : false;
    this.lastText = t;
    this.lastAt = now;
    this.region.textContent = this.flip ? t + "\u00a0" : t;
    this.listener?.(t);
  }

  /**
   * Say `text` after `ms` without another call; a later call replaces it. For selections that follow each other as a key repeats.
   * `weak`: a text that only stands in for a better one (a refusal without its reason): anything said in the meantime replaces it.
   */
  settle(text: string, ms = SETTLE_MS, weak = false): void {
    const t = text.trim();
    if (!t || (weak && this.pending && !this.pending.weak)) return;
    this.cancelPending();
    const slot = { id: undefined as unknown, text: t, weak };
    slot.id = this.timers.setTimeout(() => { if (this.pending === slot) { this.pending = undefined; this.say(t); } }, ms);
    this.pending = slot;
  }

  private cancelPending(): void {
    if (this.pending) this.timers.clearTimeout(this.pending.id);
    this.pending = undefined;
  }
}

const perDocument = new WeakMap<Document, Announcer>();

/** The announcer of a document; the first call adds its live region to the body. */
export function announcer(doc: Document = document): Announcer {
  let a = perDocument.get(doc);
  if (a) return a;
  const el = doc.createElement("div");
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.setAttribute("aria-atomic", "true");
  el.setAttribute("data-testid", "live-region");
  // Hidden from sight, not from the accessibility tree (set through the CSSOM: the content security policy refuses a style attribute).
  Object.assign(el.style, { position: "absolute", width: "1px", height: "1px", margin: "-1px", padding: "0", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: "0" });
  doc.body.append(el);
  a = new Announcer(el);
  perDocument.set(doc, a);
  return a;
}
