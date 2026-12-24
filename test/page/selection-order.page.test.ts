/** The page keeps what the user selected last when an older `select` of the extension arrives (#1075). Run with `npm run test:page`. */
import { afterAll, describe, expect, it } from "vitest";
import { closeWebviews, openWebview, type Webview } from "./webview.js";

afterAll(closeWebviews);

const node = (id: string, name: string, x: number, y: number): any => ({
  id, shape: "definition", label: name, keyword: "«part def»", resolved: true,
  props: { kind: "part def", isUsage: false, qualifiedName: `P::${name}`, name },
  geometry: { x, y, w: 160, h: 60 },
});
const ship = {
  ...node("n1", "Ship", 40, 40), geometry: { x: 40, y: 40, w: 160, h: 110 },
  compartments: [{ title: "attributes", lines: ["speed : Real"], rows: { 0: { qualifiedName: "P::Ship::speed", props: { kind: "attribute", isUsage: true, qualifiedName: "P::Ship::speed", name: "speed" } } } }],
};
const vm = (nodes = ["n1", "n2", "n3"]): any => ({
  kind: "general", root: "P", nodes: [ship, node("n2", "Frigate", 40, 200), node("n3", "Destroyer", 300, 360)].filter((n) => nodes.includes(n.id)),
  edges: nodes.includes("n2") ? [{ id: "e1", kind: "specialization", source: "n2", target: "n1", resolved: true }] : [],
  frame: { title: "Fleet" }, groups: [{ id: "g1", title: "Fleet", members: ["n1", "n2"], hull: "dashed" }],
});

async function open(): Promise<Webview> {
  const w = await openWebview("diagram");
  await w.send({ type: "render", viewModel: vm(), generation: 1 });
  await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "rendered"));
  await w.page.waitForTimeout(100);
  await w.sent();
  return w;
}
/** A press and release at the node (the palette may lie over it here, so not with the mouse of the browser). */
const click = (w: Webview, id: string, shift = false): Promise<void> => w.send({ type: "testGesture", requestId: 9, gesture: { kind: "select", id, ...(shift ? { shift } : {}) } });
const selected = async (w: Webview): Promise<string[]> => {
  await w.sent();
  await w.send({ type: "getMetrics", requestId: 1 });
  return [...((await w.sent("metricsResult")).at(-1)!.selected as string[])].sort();
};

describe("the newest selection wins in the page", () => {
  it("a select sent before the user's newest click is ignored; one sent after it is obeyed at once", async () => {
    const w = await open();
    await click(w, "n1");
    const first = (await w.sent("selection")).at(-1)!;
    expect(first).toMatchObject({ ids: ["n1"], chosen: 1, asked: 0 });
    await click(w, "n2", true);
    await w.send({ type: "select", ids: ["n1"], chosen: first.chosen, asked: 1 });
    await click(w, "n3", true);
    await w.send({ type: "select", ids: ["n2"], chosen: first.chosen, asked: 2 });
    expect(await selected(w)).toEqual(["n1", "n2", "n3"]);
    await w.send({ type: "select", ids: ["n2"], chosen: 3, asked: 3 });
    expect(await selected(w)).toEqual(["n2"]);
    expect(w.errors).toEqual([]);
  });

  it("a line the extension selected and a node a redraw dropped are reported, but not as the user's choice", async () => {
    const w = await open();
    await w.send({ type: "select", ids: ["e1"], chosen: 0, asked: 1 });
    expect((await w.sent("selection")).at(-1)).toMatchObject({ ids: ["e1"], chosen: 0, asked: 1 });
    await click(w, "n1");
    await click(w, "n3", true);
    await w.sent();
    await w.send({ type: "render", viewModel: vm(["n1", "n2"]), generation: 1 });
    await w.page.waitForTimeout(100);
    expect((await w.sent("selection")).at(-1)).toMatchObject({ ids: ["n1"], chosen: 2 });
  });

  it("Ctrl+A and Escape count as well", async () => {
    const w = await open();
    await w.page.locator("svg.diagram").focus();
    await click(w, "n1");
    await w.sent();
    await w.press("Control+a");
    await w.send({ type: "select", ids: ["n1"], chosen: 1, asked: 1 });
    expect(await selected(w)).toEqual(["n1", "n2", "n3"]);
    await w.press("Escape");
    await w.send({ type: "select", ids: ["n1"], chosen: 2, asked: 2 });
    expect(await selected(w)).toEqual([]);
  });

  /** Click the middle of the first element that matches, below the palette. */
  const mouse = async (w: Webview, css: string, text?: string): Promise<void> => {
    const l = text === undefined ? w.page.locator(css).first() : w.page.locator(css, { hasText: text }).first(), b = (await l.boundingBox())!;
    await w.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await w.page.waitForTimeout(80);
  };
  for (const [what, choose, mark] of [
    ["a line", (w: Webview) => w.send({ type: "testGesture", requestId: 9, gesture: { kind: "selectEdge", id: "e1" } }), undefined],
    ["a row", (w: Webview) => mouse(w, 'g[data-node="n1"] text', "speed"), "[data-row-sel]"],
    ["a layout group", (w: Webview) => mouse(w, 'g[data-group="g1"] > text'), "[data-group-sel]"],
    ["the frame", (w: Webview) => mouse(w, "g[data-frame] text"), '[data-frame-part="frame"][data-selected]'],
  ] as const) it(`${what} stays selected when an older select arrives, and gives way to a newer one`, async () => {
    const w = await open();
    await w.page.locator("svg.diagram").focus();
    await w.press("1");
    await w.page.waitForTimeout(100);
    await w.sent();
    await choose(w);
    const m = (await w.sent("selection")).at(-1)!;
    expect(m.chosen).toBeGreaterThan(0);
    const before = await selected(w);
    await w.send({ type: "select", ids: ["n3"], chosen: m.chosen - 1, asked: 1 });
    expect(await selected(w)).toEqual(before);
    if (mark) expect(await w.page.locator(mark).count()).toBe(1);
    await w.send({ type: "select", ids: ["n3"], chosen: m.chosen, asked: 2 });
    expect(await selected(w)).toEqual(["n3"]);
    if (mark) expect(await w.page.locator(mark).count()).toBe(0);
    expect(w.errors).toEqual([]);
  });
});
