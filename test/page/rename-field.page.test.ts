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

  it("the test gesture for a click elsewhere saves too", async () => {
    const w = await open();
    await typing(w);
    await w.send({ type: "testGesture", requestId: 3, gesture: { kind: "inline", text: "ShipY", end: "blur" } });
    await w.page.waitForTimeout(150);
    const sent = await w.sent("model");
    expect(sent.map((m) => m.intent)).toEqual([{ kind: "rename", id: "n1", name: "ShipY" }]);
  });

  it("Enter and Escape of an input method neither save nor cancel", async () => {
    const w = await open();
    await typing(w);
    for (const key of ["Enter", "Escape"]) await w.page.locator(".inline-wrap input").evaluate((e, k) => e.dispatchEvent(new KeyboardEvent("keydown", { key: k, isComposing: true, bubbles: true })), key);
    await w.page.waitForTimeout(100);
    expect((await metrics(w)).inlineEditor).toBe(true);
    expect((await w.sent("model")).length).toBe(0);
  });

  it("Escape saves nothing and Tab saves once; the host knows the open text until then", async () => {
    const w = await open();
    await typing(w);
    expect((await w.sent("draft")).at(-1)).toEqual({ type: "draft", intent: { kind: "rename", id: "n1", name: "ShipX" } });
    await w.press("Escape");
    expect(await w.sent("draft", "model")).toEqual([{ type: "draft" }]);
    await typing(w);
    await w.press("Tab");
    await w.page.waitForTimeout(150);
    const sent = await w.sent("draft", "model");
    expect(sent.filter((m) => m.type === "model").length).toBe(1);
    expect(sent.filter((m) => m.type === "draft").at(-1)).toEqual({ type: "draft" });
  });

  it("opening the name of another node at once saves the first name, once", async () => {
    const w = await open();
    await typing(w);
    await w.send({ type: "testGesture", requestId: 4, gesture: { kind: "dblclick", id: "n2", area: "name" } });
    await w.page.waitForTimeout(200);
    expect((await w.sent("model")).map((m) => m.intent)).toEqual([{ kind: "rename", id: "n1", name: "ShipX" }]);
    expect(await field(w)).toMatchObject({ value: "Frigate", focused: true });
  });

  it("a click into the frame title saves the name, although the title takes the place of the field in the same press", async () => {
    const w = await open();
    await typing(w);
    await w.page.locator("[data-frame-part]").first().click({ position: { x: 4, y: 4 } });
    await w.page.waitForTimeout(150);
    expect((await w.sent("model")).map((m) => m.intent)).toEqual([{ kind: "rename", id: "n1", name: "ShipX" }]);
  });

  it("says what was typed when the node goes away meanwhile", async () => {
    const w = await open();
    await typing(w);
    const v = vm();
    v.nodes.shift();
    await w.send({ type: "render", viewModel: v, generation: 2 });
    await w.page.waitForTimeout(150);
    expect((await metrics(w)).inlineEditor).toBe(false);
    expect(await w.page.getByText("what you typed was not saved: ShipX").count()).toBeGreaterThan(0);
    expect((await w.sent("model")).length).toBe(0);
  });

  it("a rename right after one that was cancelled is saved (the gestures of the tests and agents)", async () => {
    const w = await open();
    for (const gesture of [
      { kind: "inlineRename", id: "n1", text: "Nope", commit: false },
      { kind: "select", id: "n1" }, { kind: "key", key: "F2" }, { kind: "key", key: "Escape" },
      { kind: "inlineRename", id: "n1", text: "Motor", commit: true },
    ]) { await w.send({ type: "testGesture", requestId: 5, gesture }); await w.page.waitForTimeout(100); }
    const sent = await w.sent("model", "gestureResult", "draft");
    expect(sent.filter((m) => m.type === "model").map((m) => m.intent)).toEqual([{ kind: "rename", id: "n1", name: "Motor" }]);
    expect((await metrics(w)).inlineEditor).toBe(false);
  });
});
