/**
 * Real pointer input for the UI tests (D138). Events go through Chrome DevTools Protocol
 * `Input.dispatchMouseEvent` to the diagram webview, so the browser itself builds the
 * pointerdown, pointerup, click and dblclick sequence, which the synthetic driver gestures skip.
 * If the webview target cannot be reached the helper throws; it never falls back to synthetic events.
 */

import { readFileSync } from "node:fs";
import * as path from "node:path";

export interface Pt { x: number; y: number }
export interface View { x: number; y: number; k: number }
export type Mod = "ctrl" | "shift" | "alt" | "meta";

/** The DevTools port: SYSML_CDP_PORT when set, else the one Chromium wrote to DevToolsActivePort in the user-data dir. */
function debugPort(): number {
  const forced = Number(process.env.SYSML_CDP_PORT || 0);
  if (forced) return forced;
  const dir = process.env.SYSML_USER_DATA;
  if (!dir) throw new Error("no DevTools port: neither SYSML_CDP_PORT nor SYSML_USER_DATA is set (the test host was not started by runTest)");
  let text: string;
  try { text = readFileSync(path.join(dir, "DevToolsActivePort"), "utf8"); } catch { throw new Error(`no DevToolsActivePort in ${dir}: the test host did not open a debugging port (is --remote-debugging-port taken or blocked?)`); }
  const port = Number(text.split("\n")[0]);
  if (!port) throw new Error(`unreadable DevToolsActivePort in ${dir}`);
  return port;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Cdp {
  private id = 0;
  private readonly waiting = new Map<number, { ok(v: unknown): void; fail(e: Error): void }>();
  private constructor(private readonly ws: WebSocket) {
    ws.addEventListener("message", (m) => {
      const d = JSON.parse(String(m.data)) as { id?: number; result?: unknown; error?: { message: string } };
      const w = d.id !== undefined ? this.waiting.get(d.id) : undefined;
      if (!w) return;
      this.waiting.delete(d.id!);
      if (d.error) w.fail(new Error(d.error.message)); else w.ok(d.result);
    });
  }
  static open(url: string): Promise<Cdp> {
    return new Promise((ok, fail) => {
      const ws = new WebSocket(url);
      ws.addEventListener("open", () => ok(new Cdp(ws)));
      ws.addEventListener("error", () => fail(new Error(`cannot open ${url}`)));
      setTimeout(() => fail(new Error(`opening ${url} timed out`)), 5000);
    });
  }
  send<T = unknown>(method: string, params: object = {}): Promise<T> {
    const id = ++this.id;
    return new Promise<T>((ok, fail) => {
      const timer = setTimeout(() => { this.waiting.delete(id); fail(new Error(`${method} timed out`)); }, 8000);
      this.waiting.set(id, { ok: (v) => { clearTimeout(timer); (ok as (v: unknown) => void)(v); }, fail: (e) => { clearTimeout(timer); fail(e); } });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close(): void { this.ws.close(); }
}

/** Drives the mouse of the one diagram webview that shows an `svg.diagram`. */
export class Pointer {
  private constructor(private readonly cdp: Cdp) {}

  /** Find the webview target that holds the diagram canvas. Throws when none can be reached. */
  static async connect(): Promise<Pointer> {
    const port = debugPort();
    const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; url: string; webSocketDebuggerUrl?: string }[];
    const seen: string[] = [];
    for (const t of list) {
      if (!t.webSocketDebuggerUrl) continue;
      seen.push(`${t.type} ${t.url.slice(0, 60)}`);
      let c: Cdp | undefined;
      try {
        c = await Cdp.open(t.webSocketDebuggerUrl);
        const r = await c.send<{ result: { value?: boolean } }>("Runtime.evaluate", { expression: "(() => { let d = document; for (let i = 0; i < 4; i++) { if (d.querySelector('svg.diagram')) return true; const f = d.querySelector('iframe'); if (!f || !f.contentDocument) return false; d = f.contentDocument; } return false; })()", returnByValue: true });
        if (r.result.value) return new Pointer(c);
      } catch { /* not a page target */ }
      c?.close();
    }
    throw new Error(`no diagram webview among the debug targets: ${seen.join("; ")}`);
  }

  close(): void { this.cdp.close(); }

  /** Evaluate in the document that holds the diagram (`document` is that inner document). */
  async eval<T>(expression: string): Promise<T> {
    const wrapped = `((document) => (${expression}))((() => { let d = document; for (let i = 0; i < 4; i++) { if (d.querySelector('svg.diagram')) return d; const f = d.querySelector('iframe'); if (!f || !f.contentDocument) break; d = f.contentDocument; } return d; })())`;
    const r = await this.cdp.send<{ result: { value: T }; exceptionDetails?: unknown }>("Runtime.evaluate", { expression: wrapped, returnByValue: true });
    return r.result.value;
  }

  /** The top-left corner of the SVG in the webview's viewport. */
  async origin(): Promise<Pt> {
    const r = await this.cdp.send<{ result: { value: { x: number; y: number } | null } }>("Runtime.evaluate", { returnByValue: true, expression: "(() => { let d = document, ox = 0, oy = 0; for (let i = 0; i < 4; i++) { const s = d.querySelector('svg.diagram'); if (s) { const r = s.getBoundingClientRect(); return { x: ox + r.left, y: oy + r.top }; } const f = d.querySelector('iframe'); if (!f || !f.contentDocument) return null; const r = f.getBoundingClientRect(); ox += r.left; oy += r.top; d = f.contentDocument; } return null; })()" });
    if (!r.result.value) throw new Error("the diagram canvas is gone");
    return r.result.value;
  }

  /** Canvas coordinates (as in the metrics) to viewport coordinates. */
  async at(view: View, p: Pt): Promise<Pt> {
    const o = await this.origin();
    return { x: o.x + view.x + p.x * view.k, y: o.y + view.y + p.y * view.k };
  }

  private static bits(mods: readonly Mod[]): number {
    return (mods.includes("alt") ? 1 : 0) | (mods.includes("ctrl") ? 2 : 0) | (mods.includes("meta") ? 4 : 0) | (mods.includes("shift") ? 8 : 0);
  }

  mouse(type: "mouseMoved" | "mousePressed" | "mouseReleased", p: Pt, o: { button?: "left" | "right"; buttons?: number; clicks?: number; mods?: readonly Mod[] } = {}): Promise<unknown> {
    return this.cdp.send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: type === "mouseMoved" ? (o.buttons ? "left" : "none") : (o.button ?? "left"), buttons: o.buttons ?? 0, clickCount: o.clicks ?? 0, modifiers: Pointer.bits(o.mods ?? []) });
  }

  move(p: Pt, mods: readonly Mod[] = []): Promise<unknown> { return this.mouse("mouseMoved", p, { mods }); }

  /** One press and release; `clicks` is the browser's click count (2 makes the second one a double-click). */
  async click(p: Pt, o: { mods?: readonly Mod[]; clicks?: number; button?: "left" | "right" } = {}): Promise<void> {
    const btn = o.button ?? "left";
    const buttons = btn === "left" ? 1 : 2;
    const clicks = o.clicks ?? 1;
    await this.move(p, o.mods);
    await this.mouse("mousePressed", p, { button: btn, buttons, clicks, mods: o.mods });
    await this.mouse("mouseReleased", p, { button: btn, buttons: 0, clicks, mods: o.mods });
  }

  async modClick(p: Pt, ...mods: Mod[]): Promise<void> { await this.click(p, { mods }); }

  /** Two clicks as a user makes them, so the browser decides whether a dblclick fires. */
  async doubleClick(p: Pt): Promise<void> {
    await this.click(p, { clicks: 1 });
    await sleep(60);
    await this.click(p, { clicks: 2 });
  }

  /** Move in small steps, so the pointer crosses every gap on the way. */
  async hoverThenMove(from: Pt, to: Pt, step = 2, mods: readonly Mod[] = []): Promise<void> {
    await this.move(from, mods);
    const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / step));
    for (let i = 1; i <= n; i++) await this.move({ x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n }, mods);
  }

  /** Press at `from`, move to `to` in steps, release. */
  async drag(from: Pt, to: Pt, o: { mods?: readonly Mod[]; step?: number; hover?: boolean } = {}): Promise<void> {
    const mods = o.mods ?? [];
    await this.move(from, mods);
    await this.mouse("mousePressed", from, { buttons: 1, clicks: 1, mods });
    const n = Math.max(2, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (o.step ?? 8)));
    for (let i = 1; i <= n; i++) await this.mouse("mouseMoved", { x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n }, { buttons: 1, mods });
    await this.mouse("mouseReleased", to, { buttons: 0, clicks: 1, mods });
  }
}
