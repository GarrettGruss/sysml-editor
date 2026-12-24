/** The mark of a route drawn by hand (#1073): set by dragging a segment, shown in Properties, removed by Reset Route. Run with `npm run test:page`. */
import { afterAll, describe, expect, it } from "vitest";
import dispatch from "./fixtures/dispatch.json";
import { closeWebviews, openWebview, type Message, type Webview } from "./webview.js";

afterAll(closeWebviews);

const FIRST = dispatch.vm.edges[0]!.id;
const render = async (vm: unknown): Promise<Webview> => {
  const w = await openWebview("diagram", {});
  await w.send({ type: "render", viewModel: vm, generation: 1 });
  await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "rendered"));
  await w.page.waitForTimeout(1500);
  return w;
};
const edits = async (w: Webview): Promise<Message[]> => (await w.sent("edit")).filter((m) => m.edit?.kind === "edgeLayout");
/** Select the first line by its drawn path and read its Properties. */
async function select(w: Webview): Promise<void> {
  const path = w.page.locator(`g[data-edge="${FIRST}"] polyline`).first();
  const b = (await path.boundingBox())!;
  await w.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await w.page.waitForTimeout(80);
}

describe("a route drawn by hand", () => {
  it("is marked when a segment is dragged", async () => {
    const w = await render(dispatch.vm);
    await select(w);
    const b = (await w.page.locator(`g[data-edge="${FIRST}"] polyline`).first().boundingBox())!;
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await w.page.mouse.move(x, y);
    await w.page.mouse.down();
    await w.page.mouse.move(x, y + 24, { steps: 4 });
    await w.page.mouse.move(x, y + 48, { steps: 4 });
    await w.page.mouse.up();
    const sent = await edits(w);
    expect(sent.length).toBe(1);
    expect(sent[0]!.edit.label).toBe("Route");
    expect(sent[0]!.edit.edges[0]).toMatchObject({ id: FIRST, byHand: true });
    expect(w.errors).toEqual([]);
  });
  it("is not marked by a drag that comes back to where it began, nor by one that Escape cancels", async () => {
    for (const cancel of [false, true]) {
      const w = await render(dispatch.vm);
      await select(w);
      // Not a double click on the line, which adds a bend.
      await w.page.waitForTimeout(700);
      const b = (await w.page.locator(`g[data-edge="${FIRST}"] polyline`).first().boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
      await w.page.mouse.move(x, y);
      await w.page.mouse.down();
      await w.page.mouse.move(x, y + 48, { steps: 4 });
      if (cancel) await w.page.keyboard.press("Escape");
      else await w.page.mouse.move(x, y, { steps: 4 });
      await w.page.mouse.up();
      expect(await edits(w)).toEqual([]);
      expect(w.errors).toEqual([]);
    }
  });
  it("shows By hand with Reset Route, and Reset Route sends the edit that takes the mark away", async () => {
    const stored = [{ x: 300, y: 300 }, { x: 340, y: 300 }];
    const vm = structuredClone(dispatch.vm) as any;
    vm.edges[0] = { ...vm.edges[0], points: stored, byHand: true };
    const w = await render(vm);
    await w.page.evaluate((id) => { /* the line is selected by the host's selection message */ void id; }, FIRST);
    await w.send({ type: "select", ids: [FIRST] });
    await w.page.waitForTimeout(120);
    await w.sent();
    expect(await w.page.locator(".props-route").textContent()).toContain("By hand");
    await w.page.locator(".props-reset-route").click();
    const sent = await edits(w);
    expect(sent[0]!.edit).toMatchObject({ kind: "edgeLayout", label: "Reset" });
    expect(sent[0]!.edit.edges[0]).toEqual({ id: FIRST, points: null, label: null, snap: null, byHand: false });
  });
});
