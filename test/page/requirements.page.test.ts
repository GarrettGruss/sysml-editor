/** The requirements editor used by keyboard (`add-accessibility-requirements`, D202). Run with `npm run test:page`. */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import state from "./fixtures/requirements.json";
import plannedState from "./fixtures/requirements-planned.json";
import { parseIntent } from "../../src/requirements/intent-guard.js";
import { closeWebviews, openWebview, type Webview } from "./webview.js";

afterAll(closeWebviews);

async function open(view: "document" | "matrix"): Promise<Webview> {
  const w = await openWebview("requirements", { state: { view } });
  await w.send({ type: "render", state, scope: { kind: "package", qualifiedName: "Spec" }, view, generation: 1 });
  await w.page.waitForSelector(view === "document" ? ".item" : "tr[data-kind=requirement]");
  await w.sent();
  return w;
}
const BETA = "Spec::Calls::Beta";

describe("Document view", () => {
  it("the drag handle is a Tab stop; Enter on it opens the menu with the moves; Nest moves into the requirement above", async () => {
    const w = await open("document"), handle = w.page.locator(`.item[data-qn="${BETA}"] > .req-block .drag-handle`);
    expect(await handle.getAttribute("tabindex")).toBe("0");
    await handle.focus(); await w.press("Enter");
    const items = await w.page.locator(".item-menu [role=menuitem]").allTextContents();
    for (const t of ["Move up", "Move down", "Nest", "Un-nest"]) expect(items.some((x) => x.startsWith(t)), t).toBe(true);
    await w.page.locator("[data-testid=menu-nest]").focus(); await w.press("Enter");
    const m = await w.sent("intent");
    expect(m[0]!.intent).toMatchObject({ type: "moveRequirement", qn: BETA, how: { ownerQn: "Spec::Calls::Alpha" } });
    expect(w.errors).toEqual([]);
  });
  it("a status that has a tint is also there as text", async () => {
    const w = await open("document");
    const items = await w.page.locator(".item > .req-block").evaluateAll((l) => l.map((b) => ({ status: (b as HTMLElement).dataset.status, text: b.textContent ?? "" })));
    expect(items.some((i) => i.status && i.status !== "covered")).toBe(true);
    for (const i of items) if (i.status && i.status !== "covered") expect(i.text, i.status).toMatch(/not (yet )?(satisfied|verified)|partly|verification method missing/i);
  });
});

describe("Scenarios inside a requirement (D274)", () => {
  const SC = "Spec::Calls::Alpha::OnlyAlpha";
  const row = (w: Webview) => w.page.locator(`.scenario[data-qn="${SC}"]`);
  it("a scenario is named as one to a screen reader, shows method and test, and its text is edited as documentation", async () => {
    const w = await open("document");
    expect(await row(w).getAttribute("aria-label")).toBe("Scenario C1.1 OnlyAlpha");
    expect(await row(w).getAttribute("role")).toBe("listitem");
    expect(await w.page.locator(`.scenario[data-qn="Spec::Units::TrackUnits::TracksTwo"] [data-testid=scenario-evidence]`).textContent()).toBe("Method: test · Test: crates/sysml-cli/tests/track.rs tracks_two");
    expect(await row(w).locator("[data-testid=scenario-evidence]").textContent()).toBe("Method: none");
    const text = row(w).locator("textarea");
    await text.fill("WHEN alpha is asked for THEN the answer is Alpha"); await text.blur();
    expect((await w.sent("intent")).map((m) => m.intent)).toEqual([{ type: "setCell", qn: SC, field: "text", value: "WHEN alpha is asked for THEN the answer is Alpha", expected: "WHEN alpha is asked for THEN the answer is alpha" }]);
    expect(w.errors).toEqual([]);
  });
  it("moving a scenario by keyboard or palette is refused with the reason, and nothing is sent", async () => {
    const w = await open("document");
    await row(w).focus(); await w.press("Alt+ArrowDown");
    expect(await w.said()).toContain("A scenario cannot be moved or nested");
    expect((await w.sent("intent")).length).toBe(0);
    for (const open of [() => row(w).click({ button: "right", position: { x: 6, y: 6 } }), async () => { await row(w).focus(); await w.press("Shift+F10"); }]) {
      await open();
      const menu = w.page.locator("[data-testid=item-menu]");
      await menu.waitFor();
      expect(await menu.getAttribute("aria-label")).toBe("Actions of the scenario");
      expect(await w.page.locator("[data-testid=menu-move-up]").getAttribute("aria-description")).toContain("stays inside its requirement");
      await w.page.locator("[data-testid=menu-move-up]").focus(); await w.press("Enter");
      expect(await w.said()).toContain("A scenario cannot be moved or nested");
      expect((await w.sent("intent")).length).toBe(0);
    }
    expect(w.errors).toEqual([]);
  });
  it("a case inside is not named again in the trace line, and the focus stays on the row when a move is refused", async () => {
    const w = await open("document");
    const trace = w.page.locator('.item[data-qn="Spec::Calls::Alpha"] > .req-block [data-testid=trace]');
    expect(await trace.textContent()).toBe("Satisfied by: centre · Verification method missing");
    await row(w).focus(); await w.press("Alt+ArrowUp");
    expect(await w.page.evaluate(() => (document.activeElement as HTMLElement).dataset.qn)).toBe(SC);
    // Without Shift these keys do not nest, so nothing is refused.
    await w.press("Escape"); await row(w).locator("textarea").focus();
    const said = await w.said(); await w.press("Alt+ArrowLeft");
    expect(await w.said()).toBe(said);
  });
  it("a text field is as high as its text, also when the page gets narrower", async () => {
    const w = await open("document");
    const text = row(w).locator("textarea"), height = () => text.evaluate((e) => e.getBoundingClientRect().height);
    const all = await w.page.locator(".req-col textarea").evaluateAll((l) => l.map((e) => ({ h: e.getBoundingClientRect().height, over: e.scrollHeight - e.clientHeight })));
    for (const a of all) { expect(a.over).toBeLessThanOrEqual(0); expect(a.h).toBeGreaterThanOrEqual(24); expect(a.h).toBeLessThan(30); }
    await text.fill("WHEN a\nAND b\nTHEN c");
    expect(await height()).toBeGreaterThan(50);
    await text.fill("WHEN alpha is asked for more than once in a short time THEN the answer is alpha each time");
    const wide = await height();
    await w.page.setViewportSize({ width: 340, height: 760 });
    await w.page.waitForTimeout(100);
    // Nor does a long text make the page wider than the panel.
    expect(await w.page.evaluate(() => document.documentElement.scrollWidth)).toBe(340);
    expect(await height()).toBeGreaterThan(wide);
  });
  it("no violation from axe-core in the document with scenarios, in the light, dark and high contrast themes", async () => {
    const w = await open("document");
    await w.page.evaluate(await readFile(resolve(__dirname, "../../node_modules/axe-core/axe.min.js"), "utf8"));
    for (const theme of ["vscode-dark", "vscode-light", "vscode-high-contrast", "vscode-high-contrast vscode-high-contrast-light"]) {
      await w.page.evaluate((t) => { document.body.className = t; }, theme);
      const found = await w.page.evaluate(async () => (await (window as any).axe.run(".req-block, .legend")).violations.map((v: any) => `${v.id}: ${JSON.stringify(v.nodes.map((n: any) => [n.target, n.any[0]?.message]))}`));
      expect(found, theme).toEqual([]);
    }
  });
  it.runIf(process.env.SCEN_PICTURES)("pictures of the page, light and dark", async () => {
    const w = await open("document");
    for (const theme of ["dark", "light"]) {
      await w.page.evaluate((t) => { document.body.className = `vscode-${t}`; }, theme);
      await w.page.evaluate(() => window.scrollTo(0, 0));
      await w.page.screenshot({ path: `${process.env.SCEN_PICTURES}/after-${theme}.png`, fullPage: true });
    }
  });
});

describe("Planned work (D260, D267)", () => {
  const ALPHA = "Spec::Calls::Alpha";
  /** The state of `fixtures/planned.sysml` (src/requirements/planning.test.ts keeps the two equal). */
  async function planned(view: "document" | "matrix" = "document"): Promise<Webview> {
    const w = await openWebview("requirements", { state: { view } });
    await w.send({ type: "render", state: plannedState, scope: { kind: "package", qualifiedName: "Spec" }, view, generation: 1 });
    await w.page.waitForSelector(view === "document" ? ".item" : "tr[data-kind=requirement]");
    await w.sent();
    return w;
  }
  const word = (w: Webview, qn: string) => w.page.locator(`.item[data-qn="${qn}"] > .req-block .item-head [data-testid=plan-status]`).allTextContents();
  it("an open requirement says so in words, with its reason and question below the text", async () => {
    const w = await planned();
    const head = w.page.locator(`.item[data-qn="${ALPHA}"] > .req-block`);
    expect(await head.locator("[data-testid=plan-status]").first().textContent()).toBe("open");
    expect(await head.locator("[data-testid=plan-rationale]").first().textContent()).toContain("callers hang up after 5 s");
    expect(await head.locator("[data-testid=plan-issue]").textContent()).toContain("Who approves");
    expect(await head.locator("[data-testid=item-attributes]").textContent()).toBe("risk: high");
    expect(await head.locator("[data-testid=artifact-status]").allTextContents()).toEqual(["waits for approval"]);
    expect(w.errors).toEqual([]);
  });
  it("a child of an open requirement says open too, a finished one below it says done, and a finished one elsewhere nothing", async () => {
    const w = await planned();
    expect(await word(w, `${ALPHA}::Child`)).toEqual(["open"]);
    expect(await word(w, `${ALPHA}::Built`)).toEqual(["done"]);
    expect(await word(w, "Spec::Calls::Delta")).toEqual([]);
    // A definition of which every usage is open says so too, and its trace line names no gap.
    expect(await word(w, "Spec::Planned")).toEqual(["open"]);
    expect(await w.page.locator('.item[data-qn="Spec::Planned"] > .req-block [data-testid=trace]').textContent()).toBe("Open: not counted as a gap");
    expect(await w.page.locator(".scenario [data-testid=plan-status]").count()).toBe(0);
  });
  it("the open mark is quiet: no outline, and the matrix counts the open ones by themselves", async () => {
    const w = await planned();
    const css = await w.page.locator(`.item[data-qn="${ALPHA}"] > .req-block`).evaluate((e) => ({ outline: getComputedStyle(e).outlineStyle, border: getComputedStyle(e).borderTopStyle }));
    expect(css).toEqual({ outline: "none", border: "none" });
    const m = await planned("matrix");
    expect(await m.page.locator(`tr[data-qn="${ALPHA}"]`).textContent()).toContain("open");
    expect(await m.page.locator("body").textContent()).toContain("3 open (not counted)");
  });
  it("text, reasons, values, files and trace start at one edge, and the reason of a scenario stands below its text", async () => {
    const w = await planned();
    const edges = (sel: string, parts: string[]) => w.page.locator(sel).first().evaluate((root, parts) => parts.map((p) => {
      const e = root.querySelector(p)!;
      if (e instanceof HTMLTextAreaElement) { const c = getComputedStyle(e); return e.getBoundingClientRect().left + parseFloat(c.borderLeftWidth) + parseFloat(c.paddingLeft); }
      const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left;
    }), parts);
    const item = await edges(`.item[data-qn="${ALPHA}"] > .req-block > .req-col`, [":scope > textarea", ":scope > .plan-reasons", ":scope > .plan-attrs", ":scope > .artifacts", ":scope > .trace-row .trace"]);
    for (const x of item) expect(Math.abs(x - item[0]!), item.join()).toBeLessThan(1);
    const sc = await edges(".scenario", ["textarea", ".scenario-head", ".plan-reasons", ".scenario-evidence"]);
    for (const x of sc) expect(Math.abs(x - sc[0]!), sc.join()).toBeLessThan(1);
    expect(await w.page.locator(".scenario").first().evaluate((e) => [...e.children].map((c) => c.tagName === "TEXTAREA" ? "text" : c.className))).toEqual(["scenario-head", "text", "plan-reasons", "scenario-evidence"]);
  });
  it("many attribute values are one line that unfolds, without the default of the definition", async () => {
    const w = await planned();
    const box = w.page.locator('.item[data-qn="Spec::Calls::Beta"] [data-testid=item-attributes]');
    expect(await box.locator("summary").textContent()).toBe("4 attribute values");
    expect(await box.locator(".plan-line").first().isVisible()).toBe(false);
    await box.locator("summary").focus(); await w.press("Enter");
    expect(await box.locator(".plan-line").first().isVisible()).toBe(true);
    expect(await box.textContent()).not.toContain("Pad 39");
    expect(await w.page.locator('.item[data-qn="Spec::Calls::Delta"] [data-testid=item-attributes]').count()).toBe(0);
  });
  it("the filter for open requirements keeps the open ones and hides the others", async () => {
    const w = await planned();
    expect(await w.page.locator(".item:visible").count()).toBeGreaterThan(1);
    await w.page.locator("[data-testid=filter-open-only]").click();
    expect(await w.page.locator(".item:visible").evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.qn))).toEqual(["Spec::Planned", ALPHA, `${ALPHA}::Child`]);
    expect(await w.page.locator("[data-testid=filter-open-only]").getAttribute("aria-pressed")).toBe("true");
    expect(await w.said()).toContain("Only open requirements are shown");
  });
  it("a file opens from the requirement by an intent that names the file, not by its path", async () => {
    const w = await planned();
    const file = w.page.locator('[data-testid=artifact-open][data-qn="Spec::listMockup"]');
    expect(await file.getAttribute("aria-label")).toBe("Open cli/list.html");
    await file.focus(); await w.press("Enter");
    const m = await w.sent("intent");
    expect(m[0]!.intent).toEqual({ type: "openArtifact", qn: ALPHA, artifact: "Spec::listMockup" });
    expect(parseIntent(m[0]!.intent).ok, "the host takes it").toBe(true);
  });
  it("no violation from axe-core in the light, dark and high contrast themes", async () => {
    const w = await planned();
    await w.page.evaluate(await readFile(resolve(__dirname, "../../node_modules/axe-core/axe.min.js"), "utf8"));
    for (const theme of ["vscode-dark", "vscode-light", "vscode-high-contrast", "vscode-high-contrast vscode-high-contrast-light"]) {
      await w.page.evaluate((t) => { document.body.className = t; }, theme);
      const found = await w.page.evaluate(async () => (await (window as any).axe.run(".req-block, .legend, .doc-filter")).violations.map((v: any) => `${v.id}: ${JSON.stringify(v.nodes.map((n: any) => [n.target, n.any[0]?.message]))}`));
      expect(found, theme).toEqual([]);
    }
  });
  it.runIf(process.env.PLAN_PICTURES)("pictures of the page and the matrix, light and dark", async () => {
    for (const view of ["document", "matrix"] as const) {
      const w = await planned(view);
      for (const theme of ["dark", "light"]) {
        await w.page.evaluate((t) => { document.body.className = `vscode-${t}`; }, theme);
        await w.page.evaluate(() => window.scrollTo(0, 0));
        await w.page.screenshot({ path: `${process.env.PLAN_PICTURES}/after-${view}-${theme}.png`, fullPage: true });
      }
    }
  });
});

describe("Matrix view", () => {
  it("the current row has aria-current and no row has aria-selected; a filter says how many requirements it leaves", async () => {
    const w = await open("matrix");
    await w.page.locator(`tr[data-qn="${BETA}"]`).first().click({ position: { x: 6, y: 6 } });
    expect(await w.page.locator('tr[aria-current="true"]').count()).toBe(1);
    expect(await w.page.locator("tr[aria-selected]").count()).toBe(0);
    await w.page.locator("[data-testid=filter-not-satisfied]").focus(); await w.press("Enter");
    expect(await w.said()).toMatch(/^Not satisfied: \d+ of \d+ requirements shown$/);
  });
});

describe("Remove derivation and Show in Diagram in the palette (#982)", () => {
  const BLOCKED = "This derivation is written by hand";
  const derived = structuredClone(state) as unknown as { table: { rows: { qn: string; derivedFrom: object[]; derives: object[] }[] } };
  const row = derived.table.rows.find((r) => r.qn === BETA)!;
  row.derivedFrom = [{ key: "k1", label: "R1 Alpha", connectionKey: "k1", derivedQn: BETA }, { key: "k2", label: "R4 Delta", connectionKey: "k2", derivedQn: BETA, removeBlocked: BLOCKED }];
  for (const view of ["document", "matrix"] as const) {
    it(`${view}: by mouse, Shift+F10 and the menu key; a refusal says why; no violation from axe-core with the menu open`, async () => {
      const w = await open(view);
      await w.send({ type: "render", state: derived, scope: { kind: "package", qualifiedName: "Spec" }, view, generation: 2 });
      await w.page.waitForTimeout(100);
      const place = w.page.locator(view === "document" ? `.item[data-qn="${BETA}"] > .req-block .item-head` : `tr[data-qn="${BETA}"]`).first();
      const focus = w.page.locator(view === "document" ? `.item[data-qn="${BETA}"] > .req-block .drag-handle` : `tr[data-qn="${BETA}"] [data-cell=requirement] a`).first();
      const menu = w.page.locator("[data-testid=item-menu]");
      const byKey = (k: string) => async () => { await focus.focus(); await w.press(k); };
      for (const openMenu of [() => place.click({ button: "right" }), byKey("Shift+F10"), byKey("ContextMenu")]) {
        await openMenu(); await menu.waitFor(); await w.sent();
        await w.page.locator("[data-testid=menu-remove-derivation-0]").focus(); await w.press("Enter");
        expect((await w.sent("intent")).map((m) => m.intent)).toEqual([{ type: "removeDerivation", connectionKey: "k1", derivedQn: BETA }]);
        await openMenu(); await menu.waitFor();
        await w.page.locator("[data-testid=menu-show-in-diagram]").focus(); await w.press("Enter");
        expect((await w.sent("intent")).map((m) => m.intent)).toEqual([{ type: "navigate", qn: BETA, to: "diagram" }]);
      }
      await byKey("Shift+F10")(); await menu.waitFor();
      await w.page.evaluate(await readFile(resolve(__dirname, "../../node_modules/axe-core/axe.min.js"), "utf8"));
      const found = await w.page.evaluate(async () => (await (window as any).axe.run("[data-testid=item-menu]")).violations.map((v: any) => `${v.id}: ${JSON.stringify(v.nodes.map((n: any) => n.target))}`));
      expect(found).toEqual([]);
      await w.page.locator("[data-testid=menu-remove-derivation-1]").focus(); await w.press("Enter");
      expect(await w.said()).toContain(BLOCKED);
      expect(await w.sent("intent")).toEqual([]);
      expect(w.errors).toEqual([]);
    });
  }
});
