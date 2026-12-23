/**
 * The frame border and the outline of a layout group take the pointer (#1029): real pointer events in the page, at zoom 1 and zoomed out.
 * Run with `npm run test:page`.
 */
import { afterAll, describe, expect, it } from "vitest";
import dispatch from "./fixtures/dispatch.json";
import { closeWebviews, openWebview, type Webview } from "./webview.js";

afterAll(closeWebviews);

const vmWith = (flat: boolean): any => {
  const vm = structuredClone(dispatch.vm) as any;
  vm.frame = { kind: "diagram", title: "Dispatch" };
  vm.groups = [{ id: "g1", title: "Core", members: ["n2", "n3"], hull: "dashed" }, { id: "g2", members: ["n4"], hull: "dashed" }, { id: "o", title: "Outer", members: ["g1", "g2"], hull: "dashed" }];
  // Flat: no box round the parts, so that a press between them reaches the canvas (and not the container that holds them).
  if (flat) { vm.nodes = vm.nodes.filter((n: any) => n.id !== "n1").map(({ parent: _p, ...n }: any) => n); vm.edges = vm.edges.filter((e: any) => e.source !== "n1" && e.target !== "n1"); }
  return vm;
};

async function open(flat = false): Promise<Webview> {
  const w = await openWebview("diagram", {});
  await w.send({ type: "render", viewModel: vmWith(flat), generation: 1 });
  await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "rendered"));
  await w.page.waitForTimeout(100);
  await w.page.locator("svg.diagram").focus();
  await w.sent();
  return w;
}
const k = (w: Webview): Promise<number> => w.page.evaluate(() => Number(/scale\(([-\d.e]+)/.exec(document.querySelector(".world")!.getAttribute("transform")!)![1]));
const setZoom = async (w: Webview, zoom: 1 | "out"): Promise<void> => {
  if (zoom === 1) await w.press("1"); else await w.press("-", "-", "-");
  await w.page.waitForTimeout(150);
  expect(zoom === 1 ? Math.abs((await k(w)) - 1) < 0.01 : (await k(w)) < 0.7).toBe(true);
};
interface R { left: number; top: number; right: number; bottom: number }
const rect = (w: Webview, q: string): Promise<R> => w.page.evaluate((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }, q);
/** The point is on the canvas, not under a panel beside it. */
const onCanvas = (w: Webview, x: number, y: number): Promise<boolean> => w.page.evaluate(([a, b]) => !!document.elementFromPoint(a!, b!)?.closest("svg.diagram"), [x, y]);
const mid = (r: R) => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 });
const selected = async (w: Webview): Promise<string[]> => { await w.send({ type: "getMetrics", requestId: 7 }); await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "metricsResult")); return w.page.evaluate(() => { const s = (window as any).__sent; return s.splice(s.findIndex((m: any) => m.type === "metricsResult"), 1)[0].selected; }); };
const click = async (w: Webview, x: number, y: number, button: "left" | "right" = "left"): Promise<void> => { await w.page.mouse.move(x, y); await w.page.mouse.click(x, y, { button }); await w.page.waitForTimeout(60); };
const groupField = (w: Webview, f: string) => w.page.locator(`[data-group-field="${f}"]`);
const menu = (w: Webview) => w.page.locator(".ctx-menu button").allTextContents();

for (const zoom of [1, "out"] as const) describe(`outline and frame border at zoom ${zoom}`, () => {
  it("a click near the border of the frame selects the frame, as its tab; double-click edits, right-click has Edit and Remove", async () => {
    const w = await open(); await setZoom(w, zoom);
    const f = await rect(w, "g[data-frame] > rect"), x = mid(f).x;
    expect(await onCanvas(w, x, f.bottom - 3)).toBe(true);
    await click(w, x, f.bottom - 3);
    expect(await w.page.locator('[data-frame-part="frame"][data-selected]').count()).toBe(1);
    expect(await w.page.locator("#prop-title").inputValue()).toBe("Dispatch");
    await click(w, x + 40, f.top + 2, "right");
    expect(await menu(w)).toEqual(["Edit Frame", "Remove Frame"]);
    await w.press("Escape");
    await w.page.waitForTimeout(600);
    await w.page.mouse.dblclick(x, f.bottom + 2);
    expect(await w.page.locator(".inline-wrap input").inputValue()).toBe("Dispatch");
    expect(w.errors).toEqual([]);
  });
  it("a click near a dashed outline selects its group, the nearest of nested outlines; Properties shows the section", async () => {
    const w = await open(); await setZoom(w, zoom);
    const o = await rect(w, 'g[data-group="o"] > rect'), g1 = await rect(w, 'g[data-group="g1"] > rect'), g2 = await rect(w, 'g[data-group="g2"] > rect');
    await click(w, o.left + 1, o.bottom - 8);
    expect(await groupField(w, "title").inputValue()).toBe("Outer");
    expect(await selected(w)).toEqual(expect.arrayContaining(["n2", "n3", "n4"]));
    expect(await w.page.locator('[data-group-sel="o"]').count()).toBe(1);
    await click(w, g1.left, mid(g1).y);
    expect(await groupField(w, "title").inputValue()).toBe("Core");
    expect(new Set(await selected(w))).toEqual(new Set(["n2", "n3"]));
    expect(await w.page.locator("#prop-group-title").count()).toBe(1);
    // A group with one member, and a group in a group, show the section too.
    await click(w, g2.right, mid(g2).y);
    expect(await w.page.locator("h3.props-section", { hasText: "Layout group" }).count()).toBe(1);
    expect(await groupField(w, "title").getAttribute("placeholder")).toBe("Group 2");
    expect(await selected(w)).toEqual(["n4"]);
    await click(w, g1.left, mid(g1).y);
    expect(await w.page.locator(".props-row", { hasText: "Inside" }).textContent()).toContain("Outer");
  });
  it("a click on the title selects the group, double-click edits it in place, right-click offers Rename Group and Ungroup", async () => {
    const w = await open(); await setZoom(w, zoom);
    const t = mid(await rect(w, 'g[data-group="g1"] > text'));
    await click(w, t.x, t.y);
    expect(await groupField(w, "title").inputValue()).toBe("Core");
    await w.page.mouse.dblclick(t.x, t.y);
    const input = w.page.locator(".inline-wrap input");
    expect(await input.inputValue()).toBe("Core");
    await input.fill("Heart"); await w.press("Enter");
    const [cmd] = await w.sent("nodeCommand");
    expect(cmd).toMatchObject({ command: "renameGroup", arg: { group: "g1", title: "Heart" } });
    await click(w, t.x, t.y, "right");
    expect(await menu(w)).toEqual(["Rename Group\u2026", "Ungroup"]);
    await w.page.locator(".ctx-menu button", { hasText: "Ungroup" }).click();
    expect((await w.sent("nodeCommand"))[0]).toMatchObject({ command: "ungroup", arg: { group: "g1" } });
    // Escape cancels the edit.
    await w.page.mouse.dblclick(t.x, t.y); await w.page.locator(".inline-wrap input").fill("zz"); await w.press("Escape");
    expect(await w.sent("nodeCommand")).toEqual([]);
  });
  it("a drag of the outline moves the whole group", async () => {
    const w = await open(); await setZoom(w, zoom);
    const g1 = await rect(w, 'g[data-group="g1"] > rect'), y = mid(g1).y;
    await w.page.mouse.move(g1.left, y); await w.page.mouse.down(); await w.page.mouse.move(g1.left, y - 30, { steps: 6 }); await w.page.mouse.up();
    await w.page.waitForTimeout(80);
    const edits = await w.sent("edit");
    expect(JSON.stringify(edits)).toMatch(/n2/); expect(JSON.stringify(edits)).toMatch(/n3/);
    expect(JSON.stringify(edits)).not.toMatch(/n4/);
  });
  it("a line on top of an outline wins, a node near it wins", async () => {
    const w = await open(); await setZoom(w, zoom);
    const o = await rect(w, 'g[data-group="o"] > rect');
    const p = await w.page.evaluate((x) => {
      const path = document.querySelector('g[data-edge="e3"] polyline') as SVGPolylineElement, m = path.getScreenCTM()!;
      const pts = Array.from(path.points).map((q) => new DOMPoint(q.x, q.y).matrixTransform(m));
      let best = { d: 1e9, x: 0, y: 0 };
      for (let i = 1; i < pts.length; i++) for (let t = 0; t <= 1; t += 0.01) { const qx = pts[i - 1]!.x + (pts[i]!.x - pts[i - 1]!.x) * t, qy = pts[i - 1]!.y + (pts[i]!.y - pts[i - 1]!.y) * t; if (Math.abs(qx - x) < best.d) best = { d: Math.abs(qx - x), x: qx, y: qy }; }
      return best;
    }, o.left);
    expect(p.d).toBeLessThan(2);
    await click(w, p.x, p.y);
    expect(await selected(w)).toEqual(["e3"]);
    const n2 = await rect(w, 'g[data-node="n2"]');
    await click(w, n2.left + 1, mid(n2).y);
    expect(await selected(w)).toEqual(["n2"]);
  });
});

describe("the inside stays as it is", () => {
  it("a click in the empty inside of a group or the frame clears the selection; a drag there pans", async () => {
    const w = await open(true); await setZoom(w, 1);
    const g1 = await rect(w, 'g[data-group="g1"] > rect'), n2 = await rect(w, 'g[data-node="n2"]'), n3 = await rect(w, 'g[data-node="n3"]'), f = await rect(w, "g[data-frame] > rect");
    const gap = { x: (n2.right + n3.left) / 2, y: n2.top + 2 };
    expect(gap.y - g1.top).toBeGreaterThan(10);
    await click(w, mid(n2).x, mid(n2).y); expect(await selected(w)).toEqual(["n2"]);
    await click(w, gap.x, gap.y); expect(await selected(w)).toEqual([]);
    await click(w, mid(n2).x, mid(n2).y);
    const e = await w.page.evaluate((fr) => {
      const boxes = [...document.querySelectorAll('g[data-group] > rect, g[data-node], g[data-edge]')].map((x) => x.getBoundingClientRect());
      for (let y = fr.bottom - 10; y > fr.top + 30; y -= 6) for (let x = fr.left + 10; x < fr.right - 10; x += 6) {
        if (boxes.every((b) => x < b.left - 20 || x > b.right + 20 || y < b.top - 20 || y > b.bottom + 20) && document.elementFromPoint(x, y)?.closest("svg.diagram")) return { x, y };
      }
      return undefined;
    }, f);
    expect(e).toBeDefined();
    await click(w, e!.x, e!.y); expect(await selected(w)).toEqual([]);
    expect(await w.page.locator('[data-frame-part="frame"][data-selected]').count()).toBe(0);
    const before = await w.page.locator(".world").getAttribute("transform");
    await w.page.mouse.move(e!.x, e!.y); await w.page.mouse.down(); await w.page.mouse.move(e!.x + 30, e!.y + 10, { steps: 4 }); await w.page.mouse.up();
    expect(await w.page.locator(".world").getAttribute("transform")).not.toBe(before);
    expect(await w.sent("edit")).toEqual([]);
  });
});

describe("a selected group or frame and what the keys and clicks do with it", () => {
  const near = async (w: Webview, g: string): Promise<void> => { const r = await rect(w, `g[data-group="${g}"] > rect`); await click(w, g === "g2" ? r.right : r.left, mid(r).y); };
  const marks = (w: Webview) => w.page.locator("[data-group-sel]").count();
  it("a click on the only member of the selected group selects the node", async () => {
    const w = await open(); await setZoom(w, 1);
    await near(w, "g2"); expect(await marks(w)).toBe(1);
    const n = mid(await rect(w, 'g[data-node="n4"]'));
    await click(w, n.x, n.y);
    expect(await marks(w)).toBe(0);
    expect(await w.page.locator("#prop-name").count()).toBe(1);
  });
  it("Enter and F2 act on the group, not on its only member; Ctrl+Shift+G dissolves the outer group that is selected", async () => {
    const w = await open(); await setZoom(w, 1);
    await near(w, "g2"); await w.sent();
    await w.press("Enter"); expect(await w.sent("openInside")).toEqual([]);
    await w.press("F2"); expect(await w.page.locator(".inline-wrap input").getAttribute("aria-label")).toBe("Group title"); await w.press("Escape");
    const o = await rect(w, 'g[data-group="o"] > rect'); await click(w, o.left + 1, o.bottom - 8);
    await w.sent(); await w.press("Control+Shift+G");
    expect((await w.sent("nodeCommand"))[0]).toMatchObject({ command: "ungroup", arg: { group: "o" } });
  });
  it("a double-click on the title of a group in a box edits the group and does not also rename the box", async () => {
    const w = await open(); await setZoom(w, 1);
    const t = mid(await rect(w, 'g[data-group="g1"] > text'));
    await w.page.mouse.dblclick(t.x, t.y); await w.page.waitForTimeout(80);
    expect(await w.page.locator(".inline-wrap").count()).toBe(1);
    expect(await w.page.locator(".inline-wrap input").inputValue()).toBe("Core");
  });
  it("a click right after a drag of the title is not a double-click", async () => {
    const w = await open(); await setZoom(w, 1);
    const t = mid(await rect(w, 'g[data-group="g1"] > text'));
    await w.page.mouse.move(t.x, t.y); await w.page.mouse.down(); await w.page.mouse.move(t.x, t.y - 24, { steps: 3 }); await w.page.mouse.up();
    const n = mid(await rect(w, 'g[data-group="g1"] > text'));
    await w.page.mouse.click(n.x, n.y);
    await w.page.waitForTimeout(60);
    expect(await w.page.locator(".inline-wrap").count()).toBe(0);
    expect(await marks(w)).toBe(1);
  });
  it("the group follows a change of its members, and is no longer selected when it is gone", async () => {
    const w = await open(); await setZoom(w, 1);
    await near(w, "g1");
    const vm = vmWith(false); vm.groups[0].members = ["n2", "n3", "n4"]; vm.groups.splice(1, 1); vm.groups[1].members = ["g1"];
    await w.send({ type: "render", viewModel: vm, generation: 2 }); await w.page.waitForTimeout(150);
    expect(await marks(w)).toBe(1);
    expect(new Set(await selected(w))).toEqual(new Set(["n2", "n3", "n4"]));
    const none = vmWith(false); delete none.groups;
    await w.send({ type: "render", viewModel: none, generation: 3 }); await w.page.waitForTimeout(150);
    expect(await marks(w)).toBe(0);
    expect((await selected(w)).length).toBe(3);
  });
  it("a click on the empty inside and Escape end the selection of the frame", async () => {
    const w = await open(true); await setZoom(w, 1);
    const on = () => w.page.locator('[data-frame-part="frame"][data-selected]').count();
    const f = await rect(w, "g[data-frame] > rect"), x = mid(f).x;
    await click(w, x, f.bottom - 3); expect(await on()).toBe(1);
    const g1 = await rect(w, 'g[data-group="g1"] > rect'), n2 = await rect(w, 'g[data-node="n2"]'), n3 = await rect(w, 'g[data-node="n3"]');
    expect(g1.right).toBeGreaterThan(n2.right);
    await click(w, (n2.right + n3.left) / 2, n2.top + 2); expect(await on()).toBe(0);
    await w.page.waitForTimeout(600);
    await click(w, x, f.bottom - 3); expect(await on()).toBe(1);
    await w.press("Escape"); expect(await on()).toBe(0);
  });
  it("a lasso ends the selection of a group", async () => {
    const w = await open(true); await setZoom(w, 1);
    await near(w, "g1"); expect(await marks(w)).toBe(1);
    const n = await rect(w, 'g[data-node="n4"]');
    await w.page.keyboard.down("Alt");
    await w.page.mouse.move(n.left - 14, n.top - 14); await w.page.mouse.down();
    for (const [x, y] of [[n.right + 14, n.top - 14], [n.right + 14, n.bottom + 14], [n.left - 14, n.bottom + 14], [n.left - 14, n.top - 10]] as const) await w.page.mouse.move(x, y, { steps: 5 });
    await w.page.mouse.up(); await w.page.keyboard.up("Alt"); await w.page.waitForTimeout(80);
    expect(await marks(w)).toBe(0);
    expect(await selected(w)).toContain("n4");
  });
});
