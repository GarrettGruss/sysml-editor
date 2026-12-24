/**
 * The built viewer in a headless browser (D257, D259). Run with `npm run test:page` (needs `npx playwright-core install chromium`); `npm test` leaves it out.
 * It builds a small gallery the way the release does, serves it over HTTP on a free port and drives the page.
 */
import { AddressInfo } from "node:net";
import { createServer, type Server } from "node:http";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import { build } from "esbuild";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { galleryBuild } from "../../scripts/gallery-build";
import { galleryAdd } from "../../scripts/gallery-lib";
import { buildViewer } from "../../scripts/gallery-viewer";
import { MAX_CASE_BYTES, MAX_DIAGRAM_BYTES, viewerData } from "../../scripts/viewer-data";
import { binary } from "../support/model";

process.env["SYSML_BIN"] ??= binary;
const axeSource = resolve(__dirname, "../../node_modules/axe-core/axe.min.js");
const fixture = resolve(__dirname, "../gallery/fixture-run");
const report = resolve(__dirname, "../gallery/report.md");
const olderGallery = resolve(__dirname, "../../docs/gallery/0.13.0");

const model = `package L { part def Fn; part def Sys { part a : Fn { doc /* The first part. */ } part b : Fn; part c : Fn; } }
package Ph { part m1; }
package S { part def Shop { part till; part store; message pick from till to store; } }
`;
const diagram = JSON.stringify({
  version: 1, kind: "general", root: "L::Sys", sources: ["m.sysml"],
  nodes: [{ id: "n1", ref: "L::Sys" }, { id: "n2", ref: "L::Sys::a", parent: "n1" }, { id: "n3", ref: "L::Sys::b", parent: "n1" }, { id: "n4", ref: "L::Sys::c", parent: "n1" }],
  edges: [{ id: "e1", ref: "L::Sys::a", source: "n2", target: "n3" }],
});
const second = JSON.stringify({ version: 1, kind: "general", root: "L::Fn", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "L::Fn" }], edges: [] });
const sequence = JSON.stringify({
  version: 1, kind: "sequence", root: "S::Shop", sources: ["m.sysml"],
  nodes: [{ id: "n1", ref: "S::Shop" }, { id: "n2", ref: "S::Shop::till", parent: "n1" }, { id: "n3", ref: "S::Shop::store", parent: "n1" }],
  edges: [{ id: "e1", ref: "S::Shop::pick", source: "n2", target: "n3" }],
});
const MIME: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".md": "text/markdown", ".svg": "image/svg+xml" };

let tmp: string, site: string, server: Server, base: string, browser: Browser;
const open: BrowserContext[] = [];

beforeAll(async () => {
  tmp = await mkdtemp(join(tmpdir(), "viewer-page-"));
  const run = join(tmp, "run");
  await cp(fixture, run, { recursive: true });
  await rm(join(run, "diagrams"), { recursive: true });
  await mkdir(join(run, ".sysml"), { recursive: true });
  await writeFile(join(run, "model.sysml"), model);
  await writeFile(join(run, ".sysml", "ids.json"), JSON.stringify({ version: 1, elements: {} }));
  await writeFile(join(run, "m.sysml"), model);
  await writeFile(join(run, "main.sysmld"), diagram);
  await writeFile(join(run, "fn.sysmld"), second);
  await writeFile(join(run, "seq.sysmld"), sequence);
  const root = join(tmp, "gallery");
  await cp(olderGallery, join(root, "0.13.0"), { recursive: true });
  const dest = await galleryAdd("0.14.0", "small", run, report, root);
  await viewerData(run, dest);
  await buildViewer(join(root, "0.14.0", "viewer"));
  site = join(tmp, "site");
  await galleryBuild(site, root);
  server = createServer((req, res) => {
    const p = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]!)).replace(/^(\.\.[/\\])+/, "");
    const f = join(site, p.endsWith("/") ? p + "index.html" : p);
    readFile(f).then((b) => { res.writeHead(200, { "content-type": MIME[extname(f)] ?? "application/octet-stream" }); res.end(b); }, () => { res.writeHead(404); res.end(); });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  browser = await chromium.launch();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  await new Promise((r) => server?.close(r));
  await rm(tmp, { recursive: true, force: true });
});

const viewerUrl = (hash = ""): string => `${base}/0.14.0/viewer/index.html${hash}`;

interface Watch { errors: string[]; origins: Set<string> }
async function newPage(opts: Parameters<Browser["newContext"]>[0] = {}, init?: string): Promise<{ page: Page; ctx: BrowserContext; watch: Watch }> {
  const ctx = await browser.newContext(opts);
  open.push(ctx);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const watch: Watch = { errors: [], origins: new Set() };
  page.on("pageerror", (e) => watch.errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") watch.errors.push(m.text()); });
  page.on("request", (r) => { if (!r.url().startsWith("data:")) watch.origins.add(new URL(r.url()).origin); });
  return { page, ctx, watch };
}
const drawn = async (page: Page): Promise<void> => {
  try { await page.waitForSelector('body[data-state="drawn"]', { timeout: 15_000 }); } catch (e) {
    throw new Error(`not drawn: state=${await page.evaluate(() => document.body.dataset["state"])} status=${await page.locator("#status").innerText()} (${(e as Error).message})`);
  }
};
const closeAll = async (): Promise<void> => { while (open.length) await open.pop()!.close(); };
afterAll(closeAll);

describe("the viewer page in a browser", () => {
  it("loads every page without an error, and no request leaves its origin", async () => {
    const { page, watch } = await newPage();
    const urls = [
      `${base}/index.html`, `${base}/0.14.0/small/index.html`, `${base}/0.13.0/syson-parity/index.html`, viewerUrl(), viewerUrl("#/small"),
      viewerUrl("#/small/main"), viewerUrl("#/small/main/n2"), viewerUrl("#/small/fn"), viewerUrl("#/small/seq"),
    ];
    for (const u of urls) { await page.goto(u); await page.waitForLoadState("networkidle"); }
    expect(watch.errors).toEqual([]);
    expect([...watch.origins]).toEqual([base]);
    // An address that does not match says so, and still lists what exists.
    await page.goto(viewerUrl("#/small/nope/n9")); 
    await page.waitForSelector('body[data-state="error"]');
    expect(await page.locator("#status").innerText()).toContain("does not match");
    expect(await page.locator("#diagram-links a").count()).toBe(3);
    await page.goto(viewerUrl("#/other-case"));
    await page.waitForFunction(() => document.querySelector("#status a") !== null);
    expect(await page.locator("#status").innerText()).toContain("Back to the gallery");
  });

  for (const [name, opts] of Object.entries({
    light: { colorScheme: "light" as const },
    dark: { colorScheme: "dark" as const },
    "forced colours": { forcedColors: "active" as const },
  })) {
    it(`has no violation from axe-core in ${name}`, async () => {
      const { page } = await newPage(opts);
      await page.goto(viewerUrl("#/small/main/n2"));
      await drawn(page);
      const width = await page.locator('g[data-node="n2"][data-selected] rect').first().evaluate((e) => getComputedStyle(e).strokeWidth);
      expect(width).toBe(name === "forced colours" ? "5px" : "3px");
      // Served from the page's own origin, so the page's CSP stays as it is.
      await page.route("**/axe.min.js", (r) => r.fulfill({ path: axeSource, contentType: "text/javascript" }));
      await page.addScriptTag({ url: `${base}/axe.min.js` });
      const result = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run(): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }> } }).axe.run();
        // A box of the drawing is named by its kind and label; the documentation drawn in it is read in the details, not in the name.
        const inDrawing = (t: unknown): boolean => /^g\[data-node/.test(String(t));
        return r.violations.map((v) => ({ id: v.id, at: v.nodes.map((n) => n.target).filter((t) => v.id !== "label-content-name-mismatch" || !inDrawing(t)) }))
          .filter((v) => v.at.length > 0).map((v) => `${v.id}: ${JSON.stringify(v.at)}`);
      });
      expect(result).toEqual([]);
    }, 60_000);
  }

  it("reaches the whole main path with the keyboard alone", async () => {
    const { page } = await newPage();
    await page.goto(viewerUrl("#/small"));
    await page.waitForSelector("#diagram-links a");
    const tabTo = async (sel: string): Promise<void> => {
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("Tab");
        if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, sel)) return;
      }
      throw new Error(`Tab never reached ${sel}`);
    };
    await tabTo('#diagram-links a[data-id="main"]');
    await page.keyboard.press("Enter");
    await drawn(page);
    await tabTo("g[data-node]");
    await page.keyboard.press("Space");
    expect(await page.evaluate(() => document.body.dataset["selected"])).not.toBe("");
    expect(await page.locator("#details h2").innerText()).not.toBe("Details");
    // The outline reaches a line that has no tab stop in the drawing, and selects it there.
    await tabTo('#outline button[data-kind="line"]');
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => document.body.dataset["selected"])).toBe("e1");
    // The focus stays in the list, so the next row is one Tab away.
    expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset["id"])).toBe("e1");
    expect(await page.locator('#outline button[aria-current="true"]').count()).toBeGreaterThan(0);
    // And the other way round: a node chosen in the drawing is marked in the outline.
    await page.locator("g[data-node]").nth(2).focus();
    await page.keyboard.press("Space");
    const key = await page.evaluate(() => document.body.dataset["selected"]);
    expect(await page.locator(`#outline button[data-id="${key}"][aria-current="true"]`).count()).toBe(1);
    // Zoom, pan and fit, then find, all from the keyboard.
    const box = (): Promise<string | null> => page.locator("svg.diagram").getAttribute("viewBox");
    await page.keyboard.press("0");
    const fitted = await box();
    await page.keyboard.press("+");
    const zoomed = await box();
    expect(zoomed).not.toBe(fitted);
    await page.keyboard.press("ArrowRight");
    expect(await box()).not.toBe(zoomed);
    await page.keyboard.press("0");
    expect(await box()).toBe(fitted);
    await page.keyboard.press("/");
    await page.keyboard.type(": Fn");
    const found = new Set<string | undefined>();
    for (let i = 0; i < 3; i++) { await page.keyboard.press("Enter"); found.add(await page.evaluate(() => document.body.dataset["selected"])); }
    expect(found.size).toBe(3);
  });

  it("draws boxes, lines and texts where the Markdown preview does", async () => {
    const bundle = await build({ bundle: true, platform: "browser", format: "iife", target: "es2022", write: false, entryPoints: [resolve(__dirname, "../../src/webview/markdown/preview.ts")] });
    const { page } = await newPage();
    await page.route("**/preview-test*", (r) => (r.request().url().endsWith(".js") ? r.fulfill({ body: bundle.outputFiles[0]!.text, contentType: "text/javascript" }) : r.fulfill({ body: '<!DOCTYPE html><html lang="en"><body><script src="/preview-test.js"></script></body></html>', contentType: "text/html" })));
    const drawing = (): Promise<string[]> => page.evaluate(() => [...document.querySelectorAll("svg [data-node], svg [data-edge], svg [data-context]")].flatMap((g) => [...g.querySelectorAll("rect, line, polyline, path, text")].map((e) => [e.tagName, ...["x", "y", "width", "height", "x1", "y1", "x2", "y2", "points", "d"].map((a) => e.getAttribute(a) ?? ""), e.textContent].join(" "))));
    for (const d of ["main", "seq"]) {
      await page.goto(viewerUrl(`#/small/${d}`));
      await page.waitForFunction((h) => location.hash === h && document.body.dataset["state"] === "drawn", `#/small/${d}`);
      const viewer = await drawing();
      const vm = await readFile(join(site, "0.14.0", "small", "viewer", "diagrams", `${d}.json`), "utf8");
      await page.goto(`${base}/preview-test.html`);
      await page.evaluate((v) => { const e = document.createElement("div"); e.className = "sysml-diagram"; e.dataset["sysmlVm"] = v; document.body.append(e); }, vm);
      await page.waitForSelector(".sysml-diagram svg");
      expect(viewer.length).toBeGreaterThan(8);
      expect(viewer).toEqual(await drawing());
    }
  });

  it("changes nothing in the drawing on a drag or Delete", async () => {
    const { page } = await newPage();
    await page.goto(viewerUrl("#/small/main/n2"));
    await drawn(page);
    const content = (): Promise<string> => page.evaluate(() => [...document.querySelectorAll("svg.diagram g[data-node] :is(rect, text), svg.diagram g[data-edge] polyline")].map((e) => ["x", "y", "width", "height", "points"].map((a) => e.getAttribute(a)).join() + e.textContent).join("|"));
    const before = await content();
    expect(before.length).toBeGreaterThan(50);
    const b = (await page.locator('g[data-node="n2"]').boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + 120, b.y + 90, { steps: 4 });
    await page.mouse.up();
    await page.locator('g[data-node="n2"]').focus();
    await page.keyboard.press("Delete");
    expect(await content()).toBe(before);
  });

  it("goes back to the diagram before with its last selection, and shows documentation", async () => {
    const { page } = await newPage();
    await page.goto(viewerUrl("#/small/main"));
    await drawn(page);
    for (const id of ["n4", "n3", "n2"]) await page.locator(`#outline button[data-id="${id}"]`).click();
    expect(await page.locator("#details").innerText()).toContain("The first part.");
    await page.locator('#diagram-links a[data-id="seq"]').click();
    await page.waitForSelector("svg.diagram g[data-context]");
    await page.goBack();
    await page.waitForSelector('svg.diagram g[data-node="n2"][data-selected]');
    expect(page.url()).toBe(viewerUrl("#/small/main/n2"));
  });

  it("opens the diagram inside a node on Enter and goes up on Shift+Enter with the node selected", async () => {
    const { page } = await newPage();
    await page.goto(viewerUrl("#/small/main"));
    await drawn(page);
    await page.locator('g[data-node="n3"]').focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => location.hash === "#/small/fn" && document.body.dataset["state"] === "drawn");
    await page.keyboard.press("Shift+Enter");
    await page.waitForSelector('svg.diagram g[data-node="n3"][data-selected]');
    expect(page.url()).toBe(viewerUrl("#/small/main/n3"));
  });

  it("selects every row of the outline, the owner of a sequence's lifelines too", async () => {
    const { page } = await newPage();
    for (const d of ["main", "seq"]) {
      await page.goto(viewerUrl(`#/small/${d}`));
      await page.waitForFunction((h) => location.hash === h && document.body.dataset["state"] === "drawn", `#/small/${d}`);
      const rows = page.locator("#outline-list button");
      expect(await rows.count()).toBeGreaterThan(3);
      for (let i = 0; i < await rows.count(); i++) {
        await rows.nth(i).click();
        expect(await page.evaluate(() => document.body.dataset["selected"])).toBe(await rows.nth(i).getAttribute("data-id"));
        expect(await page.locator("svg.diagram g[data-selected]").count()).toBe(1);
      }
    }
  });

  it("leaves the drawing more than half of a 1280 px window beside the panels", async () => {
    const { page } = await newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(viewerUrl("#/small/main/n2"));
    await drawn(page);
    expect((await page.locator("#stage").boundingBox())!.width).toBeGreaterThan(640);
    expect((await page.locator("#outline").boundingBox())!.height).toBeGreaterThan(150);
  });

  it("hides the outline, and folds it on a phone width", async () => {
    const { page } = await newPage({ viewport: { width: 390, height: 800 }, hasTouch: true });
    await page.goto(viewerUrl("#/small/main"));
    await drawn(page);
    expect(await page.locator("#outline").evaluate((e) => (e as HTMLDetailsElement).open)).toBe(false);
    await page.locator("#outline summary").click();
    expect(await page.locator("#outline button").count()).toBeGreaterThan(0);
    await page.locator("#outline-toggle").click();
    expect(await page.locator("#outline").isHidden()).toBe(true);
    await page.screenshot({ path: process.env["PAGE_SHOTS"] ? join(process.env["PAGE_SHOTS"], "step7-phone-hidden.png") : join(tmp, "p.png") });
  });

  it("opens a copied link in a fresh browser at the same selection", async () => {
    const first = await newPage();
    await first.page.goto(viewerUrl("#/small/main"));
    await drawn(first.page);
    await first.page.locator("g[data-node]").nth(1).click();
    const link = first.page.url();
    expect(link).toMatch(/#\/small\/main\/n\d/);
    await first.ctx.close();
    const fresh = await newPage();
    await fresh.page.goto(link);
    await drawn(fresh.page);
    expect(fresh.page.url()).toBe(link);
    expect(await fresh.page.evaluate(() => document.body.dataset["selected"])).toBe(link.split("/").pop());
    expect(await fresh.page.locator("#details h2").innerText()).not.toBe("Details");
  });

  it("works with blocked storage", async () => {
    const block = `for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(window, k, { get() { throw new DOMException("blocked", "SecurityError"); } });`;
    const { page, watch } = await newPage({}, block);
    await page.goto(viewerUrl("#/small/main/n2"));
    await drawn(page);
    await page.locator("#theme").click();
    await page.locator("#outline-toggle").click();
    expect(watch.errors).toEqual([]);
    expect(await page.evaluate(() => document.body.dataset["selected"])).toBe("n2");
  });

  it("keeps controls at 44 px and the data and page within the limits of the design", async () => {
    const { page } = await newPage({ viewport: { width: 390, height: 800 }, hasTouch: true });
    await page.goto(viewerUrl("#/small/main/n3"));
    await drawn(page);
    await page.locator("#outline summary").click();
    await page.locator("#diagrams summary").click();
    expect(await page.locator(".drill-btn").count()).toBeGreaterThan(0);
    const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button, summary, input, #diagrams a")].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44 ? `${e.id || e.textContent}: ${r.width}x${r.height}` : ""; }).filter(Boolean));
    expect(small).toEqual([]);
    // What the marker offers in the drawing is a button outside it too.
    await page.getByRole("button", { name: "Open Inside the selected element" }).click();
    await page.waitForFunction(() => location.hash === "#/small/fn");
    const v = join(site, "0.14.0", "viewer");
    expect((await stat(join(v, "viewer.css"))).size).toBeLessThanOrEqual(60_000);
    expect((await stat(join(v, "viewer.js"))).size).toBeLessThanOrEqual(2_000_000);
    let total = 0;
    const walk = async (d: string): Promise<void> => { for (const e of await readdir(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) await walk(p); else { const s = (await stat(p)).size; total += s; if (p.includes("diagrams")) expect(s).toBeLessThanOrEqual(MAX_DIAGRAM_BYTES); } } };
    await walk(join(site, "0.14.0", "small", "viewer"));
    expect(total).toBeLessThanOrEqual(MAX_CASE_BYTES);
  });

  it("shows less detail when zoomed out and focuses on the selected item; with both off the drawing is as before", async () => {
    const { page, watch } = await newPage({ viewport: { width: 390, height: 800 }, hasTouch: true });
    await page.goto(viewerUrl("#/small/main"));
    await drawn(page);
    await page.locator("#outline summary").click();
    // Both buttons can be reached at phone width with the outline open, and nothing sticks out of the page.
    for (const id of ["detail", "focus"]) { const b = (await page.locator(`#${id}`).boundingBox())!; expect(b.x >= 0 && b.x + b.width <= 390 && b.width >= 44 && b.height >= 44).toBe(true); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const content = (): Promise<string> => page.evaluate(() => document.querySelector("svg.diagram > g")!.innerHTML.replace(/ class=""/g, ""));
    while (await page.locator("svg.zd-low").count()) await page.locator("#zoom-in").click();
    const before = await content();
    for (let i = 0; i < 8; i++) await page.locator("#zoom-out").click();
    expect(await page.locator("svg.zd-low .zd-big").count()).toBeGreaterThan(3);
    await page.locator("#focus").click();
    expect(await page.locator(".fc-dim").count()).toBe(0);
    await page.locator('#outline button[data-id="n4"]').click();
    expect(await page.locator('g[data-node="n4"].fc-keep').count()).toBe(1);
    expect(await page.locator('g[data-node="n2"].fc-dim').count()).toBe(1);
    await page.locator("#detail").click();
    await page.locator("#focus").click();
    expect(await page.locator("#detail").getAttribute("aria-pressed")).toBe("false");
    await page.evaluate(() => document.querySelectorAll("[data-selected]").forEach((e) => { e.removeAttribute("data-selected"); e.removeAttribute("aria-current"); }));
    const plain = (x: string): string => x.replace(/ (aria-current|aria-pressed)="[^"]*"/g, "");
    expect(plain(await content())).toBe(plain(before));
    expect(watch.errors).toEqual([]);
  });

  it.skipIf(!process.env["PAGE_SHOTS"])("takes pictures for a look (PAGE_SHOTS=folder)", async () => {
    for (const [name, opts] of Object.entries({ light: { colorScheme: "light" as const }, dark: { colorScheme: "dark" as const }, phone: { viewport: { width: 390, height: 800 }, hasTouch: true } })) {
      const { page } = await newPage(opts);
      await page.goto(viewerUrl("#/small/main/n2"));
      await drawn(page);
      if (name === "phone") await page.locator("#outline summary").click();
      await page.screenshot({ path: join(process.env["PAGE_SHOTS"]!, `step7-${name}.png`) });
      await page.locator("#focus").click();
      for (let i = 0; i < 4; i++) await page.locator("#zoom-out").click();
      await page.screenshot({ path: join(process.env["PAGE_SHOTS"]!, `view-options-${name}.png`) });
    }
  });
  it("leaves an older gallery unchanged: no viewer link and no viewer folder", async () => {
    const html = await readFile(join(site, "0.13.0", "syson-parity", "index.html"), "utf8");
    expect(html).not.toContain("viewer");
    await expect(stat(join(site, "0.13.0", "viewer"))).rejects.toThrow();
    const { page } = await newPage();
    const res = await page.goto(`${base}/0.13.0/syson-parity/index.html`);
    expect(res?.status()).toBe(200);
  });
});
