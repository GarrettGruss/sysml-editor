/** The requirements editor used by keyboard (`add-accessibility-requirements`, D202). Run with `npm run test:page`. */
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
