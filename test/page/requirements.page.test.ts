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
    for (const i of items) if (i.status && i.status !== "covered") expect(i.text, i.status).toMatch(/not (yet )?(satisfied|verified)|partly/i);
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
