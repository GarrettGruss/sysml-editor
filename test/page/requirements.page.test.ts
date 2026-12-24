/** The requirements editor used by keyboard (`add-accessibility-requirements`, D202). Run with `npm run test:page`. */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import state from "./fixtures/requirements.json";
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
    for (const i of items) if (i.status && i.status !== "covered") expect(i.text, i.status).toMatch(/not (yet )?(satisfied|verified)|partly|no verification method/i);
  });
});

describe("Scenarios inside a requirement (D274)", () => {
  const ALPHA = "Spec::Calls::Alpha", SC = "Spec::Calls::Alpha::OnlyAlpha";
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
    expect(ALPHA).toBeTruthy();
    expect(w.errors).toEqual([]);
  });
  it.runIf(process.env.SCEN_PICTURES)("pictures of the page, light and dark", async () => {
    const w = await open("document");
    for (const theme of ["dark", "light"]) {
      await w.page.evaluate((t) => { document.body.className = `vscode-${t}`; }, theme);
      await w.page.locator(`.item[data-qn="Spec::Units::TrackUnits"]`).scrollIntoViewIfNeeded();
      await w.page.screenshot({ path: `${process.env.SCEN_PICTURES}/document-${theme}.png`, fullPage: true });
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
