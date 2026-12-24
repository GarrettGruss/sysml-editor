/**
 * The quick create handles show only on the selected node (#1036): real pointer events in the page, at zoom 1 and zoomed out.
 * Run with `npm run test:page`.
 */
import { afterAll, describe, expect, it } from "vitest";
import { closeWebviews, openWebview, type Webview } from "./webview.js";

afterAll(closeWebviews);

const state = (id: string, label: string): any => ({ id, shape: "state", label, resolved: true, keyword: "«state»", props: { kind: "state", isUsage: true, qualifiedName: `M::${label}`, name: label } });
const vm = (): any => ({
  kind: "stateTransition", root: "M", descriptions: true,
  nodes: [state("a", "a"), state("b", "b"), state("c", "c")],
  edges: [{ id: "e1", source: "a", target: "b", style: "transition", derived: false, resolved: true, elementKind: "transition" }],
});

async function open(zoom: 1 | "out"): Promise<Webview> {
  const w = await openWebview("diagram", {});
  await w.send({ type: "render", viewModel: vm(), generation: 1 });
  await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "rendered"));
  await w.page.waitForTimeout(100);
  await w.page.locator("svg.diagram").focus();
  await w.sent();
  if (zoom === 1) await w.press("1"); else await w.press("-", "-", "-");
  await w.page.waitForTimeout(150);
  return w;
}
interface R { left: number; top: number; right: number; bottom: number }
const rect = (w: Webview, q: string): Promise<R> => w.page.evaluate((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }, q);
const mid = (r: R) => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 });
const nodeBox = (w: Webview, id: string) => rect(w, `[data-node="${id}"]`);
const handles = (w: Webview) => w.page.locator("[data-connect-handle]").count();
const ghost = (w: Webview) => w.page.locator("[data-ghost]").count();
const selected = async (w: Webview): Promise<string[]> => { await w.send({ type: "getMetrics", requestId: 7 }); await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "metricsResult")); return w.page.evaluate(() => { const s = (window as any).__sent; return s.splice(s.findIndex((m: any) => m.type === "metricsResult"), 1)[0].selected; }); };
const click = async (w: Webview, p: { x: number; y: number }): Promise<void> => { await w.page.mouse.move(p.x, p.y); await w.page.mouse.click(p.x, p.y); await w.page.waitForTimeout(60); };
const hover = async (w: Webview, p: { x: number; y: number }): Promise<void> => { await w.page.mouse.move(p.x, p.y, { steps: 3 }); await w.page.waitForTimeout(60); };

for (const zoom of [1, "out"] as const) describe(`quick handles at zoom ${zoom} (#1036)`, () => {
  it("show on the selected node only: not on hover, kept when the pointer is elsewhere or over another node", async () => {
    const w = await open(zoom);
    const a = mid(await nodeBox(w, "a")), b = mid(await nodeBox(w, "b"));
    await hover(w, a);
    expect(await handles(w)).toBe(0);
    await click(w, a);
    expect(await selected(w)).toEqual(["a"]);
    expect(await handles(w)).toBe(4);
    await hover(w, b);
    expect(await handles(w)).toBe(4);
    await hover(w, { x: 3, y: 3 });
    expect(await handles(w)).toBe(4);
    const own = await rect(w, '[data-connect-handle="R"]');
    expect(own.left).toBeGreaterThan((await nodeBox(w, "a")).right - 1);
    expect(w.errors).toEqual([]);
  });
  it("a press on an unselected node selects it and shows its handles; it starts no line", async () => {
    const w = await open(zoom);
    await click(w, mid(await nodeBox(w, "a")));
    const c = mid(await nodeBox(w, "c"));
    await w.page.mouse.move(c.x, c.y);
    await w.page.mouse.down();
    await w.page.mouse.move(c.x + 3, c.y + 3);
    expect(await ghost(w)).toBe(0);
    await w.page.mouse.up();
    await w.page.waitForTimeout(60);
    expect(await selected(w)).toEqual(["c"]);
    expect(await handles(w)).toBe(4);
    // A press where a handle of the node that is not selected would be: on the canvas, no line.
    const bx = await nodeBox(w, "b");
    await w.page.mouse.move(bx.right + 8, mid(bx).y);
    await w.page.mouse.down();
    await w.page.mouse.move(bx.right + 30, mid(bx).y + 20);
    expect(await ghost(w)).toBe(0);
    await w.page.mouse.up();
  });
  it("a press on a handle starts a line; a press on the resize handle of the same node resizes, and no line starts", async () => {
    const w = await open(zoom);
    await click(w, mid(await nodeBox(w, "c")));
    const q = mid(await rect(w, '[data-connect-handle="R"]'));
    await w.page.mouse.move(q.x, q.y);
    await w.page.mouse.down();
    await w.page.mouse.move(q.x + 60, q.y + 30, { steps: 4 });
    expect(await ghost(w)).toBeGreaterThan(0);
    await w.page.mouse.up();
    await w.page.keyboard.press("Escape");
    await w.page.waitForTimeout(100);
    await click(w, mid(await nodeBox(w, "c")));
    const r = mid(await rect(w, '[data-handle="e"]'));
    const before = await nodeBox(w, "c");
    await w.page.mouse.move(r.x, r.y);
    await w.page.mouse.down();
    await w.page.mouse.move(r.x + 40, r.y, { steps: 4 });
    expect(await ghost(w)).toBe(0);
    await w.page.mouse.up();
    await w.page.waitForTimeout(100);
    expect((await nodeBox(w, "c")).right).toBeGreaterThan(before.right + 1);
  });
  it("no handles with two nodes selected or while a palette tool is active", async () => {
    const w = await open(zoom);
    await click(w, mid(await nodeBox(w, "a")));
    await w.page.keyboard.down("Shift");
    await click(w, mid(await nodeBox(w, "c")));
    await w.page.keyboard.up("Shift");
    expect((await selected(w)).length).toBe(2);
    expect(await handles(w)).toBe(0);
    await click(w, mid(await nodeBox(w, "b")));
    expect(await handles(w)).toBe(4);
    await w.page.locator('.palette-item[data-kind="transition"]').focus();
    await w.press("Enter");
    expect(await handles(w)).toBe(0);
  });
  it("a press on the upper handle of a node right below the frame text starts a line, not the frame text", async () => {
    const w = await open(zoom);
    const framed = vm(); framed.frame = { kind: "stm", title: "Lamp", legend: Array.from({ length: 80 }, () => "wide text").join(" ") };
    await w.send({ type: "render", viewModel: framed, generation: 2 });
    await w.page.waitForTimeout(200);
    const tops = await Promise.all(["a", "b", "c"].map(async (id) => ({ id, top: (await nodeBox(w, id)).top }))), top = tops.sort((x, y) => x.top - y.top)[0]!.id;
    await click(w, mid(await nodeBox(w, top)));
    const h = await rect(w, '[data-connect-handle="U"]');
    await w.page.mouse.move(mid(h).x, h.top + 0.5);
    await w.page.mouse.down();
    await w.page.mouse.move(mid(h).x + 60, h.top - 20, { steps: 4 });
    expect(await ghost(w)).toBeGreaterThan(0);
    await w.page.mouse.up();
    expect(await w.page.locator('[data-frame-part="legend"][data-selected]').count()).toBe(0);
  });
  it("show after a selection made by the host (tree, outline, a tool), and not when quick handles are off", async () => {
    const w = await open(zoom);
    await w.send({ type: "select", ids: ["b"] });
    await w.page.waitForTimeout(80);
    expect(await handles(w)).toBe(4);
    await w.send({ type: "render", viewModel: { ...vm(), quickHandles: false }, generation: 2 });
    await w.page.waitForTimeout(120);
    expect(await selected(w)).toEqual(["b"]);
    expect(await handles(w)).toBe(0);
  });
});
