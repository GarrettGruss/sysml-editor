/** The name field of an inline rename stays open, with its text and cursor, while the page gets a drawing, a selection of the extension or loses the window focus (#1059). Run with `npm run test:page`. */
import { afterAll, describe, expect, it } from "vitest";
import { closeWebviews, openWebview, type Webview } from "./webview.js";

afterAll(closeWebviews);

const node = (id: string, name: string, x: number, y: number): any => ({
  id, shape: "definition", label: name, keyword: "«part def»", resolved: true,
  props: { kind: "part def", isUsage: false, qualifiedName: `P::${name}`, name },
  geometry: { x, y, w: 160, h: 60 },
});
const vm = (dx = 0): any => ({ kind: "general", root: "P", nodes: [node("n1", "Ship", 40 + dx, 40), node("n2", "Frigate", 40, 200)], edges: [], frame: { title: "Fleet" } });

async function open(): Promise<Webview> {
  const w = await openWebview("diagram");
  await w.send({ type: "render", viewModel: vm(), generation: 1 });
  await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "rendered"));
  await w.page.waitForTimeout(100);
  await w.sent();
  return w;
}
const metrics = async (w: Webview): Promise<any> => {
  await w.sent();
  await w.send({ type: "getMetrics", requestId: 1 });
  return (await w.sent("metricsResult")).at(-1)!;
};
/** Open the name of n1 and type into it, leaving the cursor after "Ship" + "X". */
async function typing(w: Webview): Promise<void> {
  await w.send({ type: "testGesture", requestId: 2, gesture: { kind: "dblclick", id: "n1", area: "name" } });
  expect((await metrics(w)).inlineEditor).toBe(true);
  const f = w.page.locator(".inline-wrap input");
  await f.press("End");
  await f.pressSequentially("X");
  expect(await f.inputValue()).toBe("ShipX");
}
const field = async (w: Webview): Promise<{ value: string; cursor: number | null; focused: boolean }> =>
  w.page.locator(".inline-wrap input").evaluate((e: HTMLInputElement) => ({ value: e.value, cursor: e.selectionStart, focused: document.activeElement === e }));

describe("the name field of an inline rename", () => {
  it("keeps field, text and cursor when a new drawing arrives, and follows its node", async () => {
    const w = await open();
    await typing(w);
    const before = await w.page.locator(".inline-wrap").boundingBox();
    await w.send({ type: "render", viewModel: vm(200), generation: 2 });
    await w.page.waitForTimeout(150);
    expect((await metrics(w)).inlineEditor).toBe(true);
    expect(await field(w)).toEqual({ value: "ShipX", cursor: 5, focused: true });
    const after = await w.page.locator(".inline-wrap").boundingBox();
    expect(after!.x).toBeGreaterThan(before!.x + 50);
    expect(w.errors).toEqual([]);
  });

  it("keeps field, text and cursor when the extension selects the node and asks for the focus", async () => {
    const w = await open();
    await typing(w);
    await w.send({ type: "select", ids: ["n1"], chosen: 9, asked: 1, focus: true, reveal: true });
    await w.page.waitForTimeout(150);
    expect((await metrics(w)).inlineEditor).toBe(true);
    expect(await field(w)).toEqual({ value: "ShipX", cursor: 5, focused: true });
    // Nothing was saved behind the user's back.
    expect((await w.sent("model")).length).toBe(0);
  });

  it("keeps the field when the window loses the focus, and saves only on Enter", async () => {
    const w = await open();
    await typing(w);
    await w.page.locator(".inline-wrap input").evaluate((e: HTMLInputElement) => e.dispatchEvent(new FocusEvent("blur")));
    await w.page.waitForTimeout(150);
    expect((await metrics(w)).inlineEditor).toBe(true);
    expect((await w.sent("model")).length).toBe(0);
    await w.page.locator(".inline-wrap input").press("Enter");
    await w.page.waitForTimeout(150);
    const sent = await w.sent("model");
    expect((await metrics(w)).inlineEditor).toBe(false);
    expect(sent.at(-1)).toMatchObject({ intent: { kind: "rename", id: "n1", name: "ShipX" } });
  });

  it("a click elsewhere still saves", async () => {
    const w = await open();
    await typing(w);
    await w.page.locator("svg.diagram").focus();
    await w.page.waitForTimeout(150);
    const sent = await w.sent("model");
    expect((await metrics(w)).inlineEditor).toBe(false);
    expect(sent.at(-1)).toMatchObject({ intent: { kind: "rename", id: "n1", name: "ShipX" } });
  });
});
