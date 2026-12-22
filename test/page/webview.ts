/**
 * A webview of the extension in a headless browser with a stub host: the real script and stylesheet, the content security policy of the
 * extension, and the messages the page sends. For behaviour that needs focus, layout or time, which the unit tests do not have.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";

const src = resolve(__dirname, "../../src/webview");
export type Message = { type: string; [k: string]: any };
const scripts = new Map<string, string>();
let browser: Browser | undefined;

const bundle = async (name: string): Promise<string> => {
  const known = scripts.get(name);
  if (known !== undefined) return known;
  const r = await build({ entryPoints: [resolve(src, name, "main.ts")], bundle: true, format: "iife", platform: "browser", write: false, logLevel: "error" });
  scripts.set(name, r.outputFiles[0]!.text);
  return r.outputFiles[0]!.text;
};

export interface Webview {
  page: Page;
  errors: string[];
  send(m: Message): Promise<void>;
  /** Messages to the host since the last call, of the given types. */
  sent(...types: string[]): Promise<Message[]>;
  /** Keys that reached the window, which VS Code would run its own keybindings for. */
  leaked(): Promise<string[]>;
  press(...keys: string[]): Promise<void>;
  /** The text of the live region, after a selection has settled. */
  said(): Promise<string>;
}

export async function openWebview(name: "diagram" | "requirements", o: { width?: number; height?: number; state?: unknown; reducedMotion?: boolean } = {}): Promise<Webview> {
  browser ??= await chromium.launch();
  const context = await browser.newContext({ viewport: { width: o.width ?? 1280, height: o.height ?? 760 }, reducedMotion: o.reducedMotion ? "reduce" : "no-preference" });
  const page = await context.newPage(), errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const css = await readFile(resolve(src, name, `${name}.css`), "utf8"), js = await bundle(name);
  const stub = `window.__sent=[];window.__keys=[];let st=${JSON.stringify(o.state)};window.acquireVsCodeApi=()=>({postMessage:(m)=>{window.__sent.push(m);if(m.type==="nameCheck")setTimeout(()=>window.postMessage({type:"nameCheckResult",requestId:m.requestId},"*"),0);},getState:()=>st,setState:(s)=>{st=s}});window.addEventListener("keydown",(e)=>window.__keys.push(e.key));`;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src http://webview.test; script-src http://webview.test"><link rel="stylesheet" href="/s.css"><title>t</title></head><body class="vscode-dark"><script src="/stub.js"></script><script src="/a.js"></script></body></html>`;
  await page.route("http://webview.test/**", (r) => {
    const p = new URL(r.request().url()).pathname;
    const [contentType, body] = p === "/s.css" ? ["text/css", `:root{--vscode-font-size:13px;--vscode-font-family:sans-serif} ${css}`] : p === "/stub.js" ? ["text/javascript", stub] : p === "/a.js" ? ["text/javascript", js] : ["text/html", html];
    return r.fulfill({ contentType, body });
  });
  await page.goto("http://webview.test/");
  return {
    page, errors,
    send: (m) => page.evaluate((x) => window.postMessage(x, "*"), m),
    sent: async (...types) => { await page.waitForTimeout(50); return (await page.evaluate(() => (window as any).__sent.splice(0) as any[])).filter((m) => types.includes(m.type)); },
    leaked: () => page.evaluate(() => (window as any).__keys.splice(0)),
    press: async (...keys) => { for (const k of keys) await page.keyboard.press(k); },
    said: async () => { await page.waitForTimeout(260); return ((await page.locator('[role="status"]').first().textContent()) ?? "").replace(/\u00a0/g, "").trim(); },
  };
}

export const closeWebviews = async (): Promise<void> => { await browser?.close(); browser = undefined; };
