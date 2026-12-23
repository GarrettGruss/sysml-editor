/**
 * The diagram webview used by keyboard and in small windows (`add-accessibility-requirements`): the scenarios of the `accessibility` spec that
 * need focus, a layout or time. Run with `npm run test:page`.
 */
import { afterAll, describe, expect, it } from "vitest";
import dispatch from "./fixtures/dispatch.json";
import { closeWebviews, openWebview, type Message, type Webview } from "./webview.js";

afterAll(closeWebviews);

const [SYSTEM, CALLS, CENTRE, UNITS, MAP] = ["n1", "n2", "n3", "n4", "n5"];
const EDITS = ["edit", "model", "nodeCommand"];
type Vm = typeof dispatch.vm;
const vmWith = (f: (vm: any) => void): Vm => { const vm = structuredClone(dispatch.vm); f(vm); return vm; };

async function open(o: Parameters<typeof openWebview>[1] & { vm?: unknown; user?: unknown; inside?: Message } = {}): Promise<Webview> {
  const w = await openWebview("diagram", o);
  if (o.user) await w.send({ type: "panels", view: o.user });
  await w.send({ type: "render", viewModel: o.vm ?? dispatch.vm, generation: 1 });
  await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "rendered"));
  if (o.inside) await w.send(o.inside);
  await w.page.waitForTimeout(80);
  await w.page.locator("svg.diagram").focus();
  // An error of the page goes to the host as a message.
  expect((await w.sent("error")).map((m) => m.message)).toEqual([]);
  await w.leaked();
  return w;
}
const metrics = async (w: Webview): Promise<Message> => { await w.send({ type: "getMetrics", requestId: 1 }); await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "metricsResult")); return w.page.evaluate(() => { const s = (window as any).__sent; return s.splice(s.findIndex((m: any) => m.type === "metricsResult"), 1)[0]; }); };
const selected = async (w: Webview): Promise<string[]> => (await metrics(w)).selected;
const focused = (w: Webview): Promise<string> => w.page.evaluate(() => (document.activeElement!.matches("svg.diagram") ? "canvas" : document.activeElement!.textContent || document.activeElement!.tagName));
const goTo = async (w: Webview, id: string): Promise<void> => { await w.press("Home"); for (let i = 0; i < 20 && (await selected(w)).join() !== id; i++) await w.press("Tab"); expect(await selected(w)).toEqual([id]); };
const menuItems = async (w: Webview): Promise<string[]> => { await w.press("Shift+F10"); return w.page.locator(".ctx-menu button").allTextContents(); };
const choose = async (w: Webview, label: string): Promise<void> => { await menuItems(w); await w.page.locator(".ctx-menu button").getByText(label, { exact: true }).first().focus(); await w.press("Enter"); await w.page.waitForTimeout(80); };
const tool = async (w: Webview, kind: string): Promise<void> => { await w.page.locator(`.palette-item[data-kind="${kind}"]`).focus(); await w.press("Enter"); expect(await focused(w)).toBe("canvas"); };
const box = (w: Webview, s: string) => w.page.evaluate((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width }; }, s);
const zoom = (w: Webview): Promise<number> => w.page.evaluate(() => Number(/scale\(([-\d.e]+)/.exec(document.querySelector(".world")!.getAttribute("transform")!)![1]));
/** The diagram with the first line as a flow, whose ends can be reconnected. */
const flow = vmWith((vm) => { vm.edges[0] = { ...vm.edges[0], style: "flow", elementKind: "flow", label: "audio" }; });
const firstLineOf = (id: string): string => dispatch.vm.edges.find((e) => e.source === id)!.id;

describe("keys of the canvas (2.1.1, 2.1.2, 2.1.4)", () => {
  it("Tab goes from a node to its line, which has a name; Home and End; past the ends the focus leaves", async () => {
    const w = await open();
    await goTo(w, CALLS!);
    expect(await w.said()).toMatch(/^part calls : CallHandlingSystem, \d of 8, 1 line$/);
    await w.press("Tab");
    expect(await selected(w)).toEqual([firstLineOf(CALLS!)]);
    expect(await w.page.locator("g[data-edge][aria-current]").getAttribute("aria-label")).toMatch(/^connection .*from calls to centre$/);
    await w.press("Home");
    expect(await selected(w)).toEqual([SYSTEM]);
    await w.press("Shift+Tab");
    expect(await focused(w)).not.toBe("canvas");
    await w.page.locator("svg.diagram").focus();
    await w.press("End", "Tab");
    expect(await focused(w)).not.toBe("canvas");
    expect(w.errors).toEqual([]);
  });
  it("the zoom keys act on the canvas, are kept from VS Code, and are characters in Find and in a name", async () => {
    const w = await open();
    const k0 = await zoom(w);
    await w.press("+"); const k1 = await zoom(w); expect(k1).toBeGreaterThan(k0);
    await w.press("-", "-"); expect(await zoom(w)).toBeLessThan(k1);
    await w.press("1"); expect(await zoom(w)).toBeCloseTo(1);
    await w.press("0"); expect(await w.said()).toMatch(/^Diagram fitted, zoom \d+%$/);
    expect(await w.leaked()).toEqual([]);
    const k = await zoom(w);
    await w.press("Control+f"); await w.page.keyboard.type("+-01");
    expect(await w.page.locator(".find-box input").first().inputValue()).toBe("+-01");
    await w.press("Escape"); await w.page.locator("svg.diagram").focus(); await goTo(w, CALLS!);
    await w.press("F2"); await w.page.keyboard.type("+1");
    expect(await w.page.locator(".inline-wrap input").inputValue()).toMatch(/\+1$/);
    expect(await zoom(w)).toBe(k);
  });
  it("Alt+Arrow on a handle creates and does not reach VS Code, which would navigate back", async () => {
    const w = await open({ vm: vmWith((vm) => { vm.kind = "actionFlow"; vm.nodes = [{ id: "a", shape: "action", label: "pick", resolved: true, props: { kind: "action", isUsage: true, qualifiedName: "P::pick", name: "pick" } }]; vm.edges = []; }) });
    await w.press("Tab", "Alt+ArrowLeft");
    expect(await w.leaked()).not.toContain("ArrowLeft");
    expect(await w.page.locator(".inline-wrap input").count() + (await w.sent("model")).length).toBeGreaterThan(0);
    const d = await open(); await goTo(d, CALLS!); await d.leaked();
    await d.press("Alt+ArrowLeft", "Alt+Delete"); // no handle here: VS Code keeps the first, and nothing is nudged; the second is a keybinding of the extension too
    expect(await d.leaked()).toEqual(["Alt", "ArrowLeft", "Alt"]);
    expect((await d.sent(...EDITS)).map((m) => m.type)).toEqual(["model"]);
  });
  it("Shift+F10 opens the menu of a line, and of several nodes with the align commands", async () => {
    const w = await open({ vm: flow });
    await goTo(w, firstLineOf(CALLS!));
    expect(await menuItems(w)).toEqual(expect.arrayContaining(["Reconnect Source", "Reconnect Target", "Bend"]));
    await w.press("Escape");
    expect(await focused(w)).toBe("canvas");
    await w.press("Control+a");
    expect((await menuItems(w)).some((t) => t.startsWith("Align"))).toBe(true);
  });
  it("the description of the canvas names the main keys and the list of keys", async () => {
    const w = await open(), d = await w.page.locator("svg.diagram").getAttribute("aria-description");
    for (const k of ["Tab", "Enter", "Shift+F10", "?"]) expect(d).toContain(k);
  });
});

describe("selection, placing and connecting by keyboard", () => {
  it("Shift+Space adds a second node; the node reached has the ring and not the selection mark; Escape keeps the selection", async () => {
    const w = await open();
    await goTo(w, CALLS!);
    await w.press("Shift+Space", "Tab", "Tab");
    expect(await w.page.locator(".cur-ring").first().getAttribute("data-ring")).toBe(CENTRE);
    expect(await selected(w)).toEqual([CALLS]);
    await w.press("Shift+Space");
    expect((await selected(w)).sort()).toEqual([CALLS, CENTRE]);
    await w.press("Escape");
    expect((await selected(w)).sort()).toEqual([CALLS, CENTRE]);
    await w.press("Tab");
    expect((await selected(w)).length).toBe(1);
    // The same from the menu.
    await goTo(w, CALLS!); await w.press("Shift+Space", "Tab", "Tab"); await choose(w, "Add to Selection");
    expect((await selected(w)).sort()).toEqual([CALLS, CENTRE]);
  });
  it("a tool places its element in the selected container after the name; an inherited node refuses with the reason", async () => {
    const w = await open();
    await tool(w, "part"); await goTo(w, SYSTEM!); await w.press("Enter");
    expect(await w.page.evaluate(() => document.activeElement!.tagName)).toBe("INPUT");
    await w.page.keyboard.type("logger"); await w.press("Enter");
    expect((await w.sent("model"))[0]!.intent).toMatchObject({ kind: "add", paletteKind: "part", ownerId: SYSTEM, name: "logger" });
    const i = await open({ vm: vmWith((vm) => { vm.nodes[2].inherited = { from: "Base" }; }) });
    await tool(i, "part"); await goTo(i, CENTRE!); await i.press("Enter");
    expect(await i.sent("model")).toEqual([]);
    expect(await i.said()).toMatch(/inherited/);
  });
  it("the connection tool takes the source and the target with Enter; Escape after the source writes nothing", async () => {
    const w = await open();
    await tool(w, "connection"); await goTo(w, CALLS!); await w.press("Enter"); await w.press("Escape");
    expect(await w.sent(...EDITS)).toEqual([]);
    await w.press("Escape"); await tool(w, "connection"); await goTo(w, CALLS!); await w.press("Enter"); await goTo(w, MAP!); await w.press("Enter");
    const m = await w.sent("model");
    expect(m.length).toBe(1);
    expect(JSON.stringify(m[0]!.intent)).toMatch(new RegExp(`"${CALLS}".*"${MAP}"`));
  });
});

describe("modes in place of dragging (2.5.7)", () => {
  it("Nest Into moves the declaration into the node chosen with Tab", async () => {
    const w = await open();
    await goTo(w, MAP!); await choose(w, "Nest Into…"); await w.press("Tab", "Enter");
    const m = await w.sent(...EDITS);
    expect(m.length).toBe(1);
    expect(JSON.stringify(m[0])).toContain(MAP);
  });
  it("Reconnect Target ends the line at the node chosen, once; a node that cannot be an end is refused with the reason", async () => {
    const w = await open({ vm: flow }), line = firstLineOf(CALLS!);
    await goTo(w, line); await choose(w, "Reconnect Target");
    for (let i = 0; i < 8 && !/map/.test(await w.said()); i++) await w.press("Tab");
    await w.press("Enter");
    const m = await w.sent(...EDITS);
    expect(m.length).toBe(1);
    expect(JSON.stringify(m[0])).toContain(MAP);
    const x = await open({ vm: { ...flow, nodes: flow.nodes.map((n) => (n.id === MAP ? { ...n, inherited: { from: "Base" }, props: { ...n.props, locked: "inherited" } } : n)) } }); await goTo(x, line); await choose(x, "Reconnect Target");
    for (let i = 0; i < 8 && !/map/.test(await x.said()); i++) await x.press("Tab");
    await x.press("Enter");
    expect(await x.sent(...EDITS)).toEqual([]);
    expect(await x.said()).toMatch(/inherited/);
  });
  it("Resize by two steps to the right is one edit, two grid steps wider; Bend and Escape changes nothing", async () => {
    const w = await open();
    await w.press("1"); await goTo(w, CENTRE!);
    const before = (await metrics(w)).nodes.find((n: Message) => n.id === CENTRE).w;
    await choose(w, "Resize"); await w.press("ArrowRight", "ArrowRight");
    expect(await w.sent(...EDITS)).toEqual([]);
    await w.press("Enter");
    const m = await w.sent("edit");
    expect(m.length).toBe(1);
    expect(Math.abs(m[0]!.edit.boxes.find((b: Message) => b.id === CENTRE).w - before - 16)).toBeLessThan(8); // on the grid
    const b = await open(), line = firstLineOf(CALLS!), path = () => b.page.locator(`g[data-edge="${line}"]`).first().innerHTML();
    await goTo(b, line); const d = await path();
    await choose(b, "Bend"); await b.press("ArrowDown", "ArrowRight", "Escape");
    expect(await b.sent(...EDITS)).toEqual([]);
    expect(await path()).toBe(d);
  });
});

describe("announcements and the selection in view (4.1.3, 2.4.11)", () => {
  it("a selection from the model tree is not said; a refusal is, also with Properties hidden, and the focus stays", async () => {
    const w = await open();
    await w.send({ type: "select", ids: [CENTRE], reveal: true });
    expect(await w.said()).toBe("");
    expect(await selected(w)).toEqual([CENTRE]);
    await w.page.locator('[data-panel="props"]').click(); await w.page.locator("svg.diagram").focus();
    await w.send({ type: "notice", message: "queue is inherited from Handling." });
    expect(await w.said()).toBe("queue is inherited from Handling.");
    expect(await w.page.locator(".canvas-notice").isVisible()).toBe(true);
    expect(await focused(w)).toBe("canvas");
  });
  it("the notice box shows only with text, also with Properties hidden from the start (#1027)", async () => {
    for (const w of [await open(), await open({ user: { propsHidden: true } })]) {
      if (await w.page.locator(".props").isVisible()) await w.page.locator('[data-panel="props"]').click();
      expect(await w.page.locator(".canvas-notice").isVisible()).toBe(false);
      await w.send({ type: "notice", message: "queue is inherited." });
      await w.page.waitForTimeout(50); // the message is handled after `send` returns
      expect(await w.page.locator(".canvas-notice").isVisible()).toBe(true);
      expect(await w.page.locator(".canvas-notice").textContent()).toContain("queue is inherited.");
      await w.send({ type: "notice", message: "" });
      await w.page.waitForTimeout(50);
      expect(await w.page.locator(".canvas-notice").isVisible()).toBe(false);
    }
  });
  it("Tab to a node off screen brings it out clear of the panels without an edit; a visible one does not move the view", async () => {
    const w = await open(), view = () => w.page.locator(".world").getAttribute("transform");
    await w.press("1"); await goTo(w, CENTRE!); const at = await view(); await w.press("Shift+Tab", "Tab");
    expect(await view()).toBe(at);
    await w.press("Escape"); for (let i = 0; i < 30; i++) await w.press("Shift+ArrowLeft");
    await goTo(w, MAP!);
    const n = await box(w, `g[data-node="${MAP}"]`), left = await box(w, ".palette"), right = await box(w, ".props");
    expect(n.left).toBeGreaterThanOrEqual(left.right); expect(n.right).toBeLessThanOrEqual(right.left);
    expect(await w.sent(...EDITS)).toEqual([]);
  });
});

describe("panels (1.4.4, D199)", () => {
  it("hide and show by the button, resize by key, state the width, and mark nothing changed", async () => {
    const w = await open(), palette = w.page.locator('[data-panel="palette"]'), edge = w.page.locator("[data-testid=panel-sep-props]");
    const w0 = (await box(w, ".palette")).w;
    await palette.click(); expect(await w.page.locator(".palette").isVisible()).toBe(false); expect(await palette.getAttribute("aria-pressed")).toBe("false");
    await palette.click(); expect((await box(w, ".palette")).w).toBe(w0);
    await edge.focus(); await w.press("ArrowLeft");
    expect((await box(w, ".props")).w).toBe(266); expect(await edge.getAttribute("aria-valuenow")).toBe("266");
    expect(await w.sent(...EDITS)).toEqual([]);
  });
  it("are kept for the user: sent to the host, used by the next diagram, and followed by an open one without an echo", async () => {
    const w = await open();
    await w.page.locator("[data-testid=panel-sep-props]").focus(); await w.press("ArrowLeft");
    await w.page.locator('[data-panel="palette"]').click();
    const user = (await w.sent("panels")).at(-1)!.view;
    expect(user).toEqual({ paletteHidden: true, propsW: 266 });
    const next = await open({ user });
    expect(await next.page.locator(".palette").isVisible()).toBe(false); expect((await box(next, ".props")).w).toBe(266);
    await next.send({ type: "panels", view: { propsW: 300 } }); await next.page.waitForTimeout(50);
    expect(await next.page.locator(".palette").isVisible()).toBe(true); expect((await box(next, ".props")).w).toBe(300);
    expect(await next.sent("panels", "error")).toEqual([]);
  });
  it.each([[640, 380], [320, 256]])("a window of %i by %i px opens with room for the canvas and the toggle buttons in it; a zoom back shows the panels", async (width, height) => {
    const w = await open({ width, height, inside: { ...(dispatch.inside as Message), unsaved: true } });
    const hidden = async (s: string) => !(await w.page.locator(s).isVisible());
    const left = (await hidden(".palette")) ? 0 : (await box(w, ".palette")).right, right = (await hidden(".props")) ? width : (await box(w, ".props")).left;
    expect(right - left).toBeGreaterThanOrEqual(Math.min(400, width));
    for (const s of ["palette", "props"]) { const b = await box(w, `[data-panel="${s}"]`); expect(b.left).toBeGreaterThanOrEqual(0); expect(b.right).toBeLessThanOrEqual(width); }
    // Both shown: they do not cover each other or the toolbar, and end in the window.
    for (const s of ["palette", "props"]) if (await hidden(`.${s}`)) await w.page.locator(`[data-panel="${s}"]`).click();
    const bar = await box(w, ".toolbar");
    for (const s of [".palette", ".props"]) if (!(await hidden(s))) { const b = await box(w, s); expect(b.top).toBeGreaterThanOrEqual(bar.bottom); expect(b.bottom).toBeLessThanOrEqual(height); }
    if (!(await hidden(".palette")) && !(await hidden(".props"))) expect((await box(w, ".palette")).right).toBeLessThanOrEqual((await box(w, ".props")).left);
    await w.page.setViewportSize({ width: 1280, height: 760 }); await w.page.waitForTimeout(50);
    expect([await hidden(".palette"), await hidden(".props")]).toEqual([false, false]);
    expect(await w.sent("error")).toEqual([]);
  });
  it("nothing is animated with reduced motion", async () => {
    const w = await open({ reducedMotion: true });
    expect(await w.page.evaluate(() => [...document.querySelectorAll("*")].filter((e) => { const s = getComputedStyle(e); return s.transitionProperty !== "none" && s.transitionDuration !== "0s" || s.animationName !== "none"; }).length)).toBe(0);
  });
});

describe("loading, empty and the shortcut list (D201)", () => {
  it("a slow first drawing shows and says that it is laid out until it is drawn; a fast one does not", async () => {
    const w = await openWebview("diagram"), loading = w.page.locator(".canvas-status.loading");
    await w.page.waitForTimeout(400);
    expect(await loading.isVisible()).toBe(true); expect(await w.said()).toBe("Laying out…");
    await w.send({ type: "render", viewModel: dispatch.vm, generation: 1 });
    await loading.waitFor({ state: "hidden" });
    const f = await openWebview("diagram");
    await f.page.evaluate(() => { (window as any).__seen = false; new MutationObserver(() => { if (!(document.querySelector(".loading") as HTMLElement).hidden) (window as any).__seen = true; }).observe(document.querySelector(".loading")!, { attributes: true }); });
    await f.send({ type: "render", viewModel: { ...dispatch.vm, nodes: [], edges: [] }, generation: 1 });
    await f.page.waitForTimeout(300);
    expect(await f.page.evaluate(() => document.querySelector(".empty")!.hasAttribute("hidden"))).toBe(false);
    expect(await f.page.locator(".canvas-status.empty").ariaSnapshot()).toContain("This diagram is empty. Drag elements from the model tree or choose a tool in the palette.");
  });
  it("? shows the list with the focus in it, Escape gives the focus back to where it was", async () => {
    const w = await open(), dialog = w.page.getByRole("dialog", { name: "Diagram: Keyboard Shortcuts" });
    await w.press("?");
    expect(await dialog.isVisible()).toBe(true);
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await w.press("Tab", "Tab"); expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await w.press("Escape"); expect(await dialog.count()).toBe(0); expect(await focused(w)).toBe("canvas");
    await w.page.getByRole("button", { name: /^Keys/ }).focus(); await w.press("Enter", "Escape"); expect(await focused(w)).toBe("Keys");
  });
});

describe("Open Inside is enabled only where it can open something (#1033)", () => {
  const button = (w: Webview) => w.page.getByRole("button", { name: /^Open Inside/ });
  const answer = (w: Webview, node: string, canOpenInside: boolean, openInsideWhy?: string) => w.send({ type: "relations", node, groups: [], canOpenInside, ...(openInsideWhy ? { openInsideWhy } : {}) } as Message);
  it("follows the host's answer for the selected node, with the reason as tooltip; a line keeps it disabled; no flicker before the answer", async () => {
    const w = await open();
    await goTo(w, CENTRE!);
    await answer(w, CENTRE!, false, "Nothing is inside centre");
    await w.page.waitForTimeout(50);
    expect(await button(w).isDisabled()).toBe(true);
    expect(await button(w).getAttribute("title")).toBe("Nothing is inside centre");
    await answer(w, CENTRE!, true);
    await w.page.waitForTimeout(50);
    expect(await button(w).isDisabled()).toBe(false);
    expect(await button(w).getAttribute("title")).toBe("");
    // A new selection, not yet answered: the button stays as it was.
    await answer(w, CALLS!, false, "Nothing is inside calls");
    await goTo(w, CALLS!);
    expect(await button(w).isDisabled()).toBe(true);
    await goTo(w, UNITS!);
    expect(await button(w).isDisabled()).toBe(true);
    await answer(w, UNITS!, true);
    await w.page.waitForTimeout(50);
    expect(await button(w).isDisabled()).toBe(false);
    // A line is not a node.
    await goTo(w, CALLS!); await w.press("Tab");
    expect((await selected(w))[0]).toBe(firstLineOf(CALLS!));
    expect(await button(w).isDisabled()).toBe(true);
  });
  it("the disabled button does not take the focus from where it is when the answer is awaited", async () => {
    const w = await open();
    await goTo(w, CENTRE!);
    await answer(w, CENTRE!, true);
    await w.page.waitForTimeout(50);
    await button(w).focus();
    await answer(w, CENTRE!, true);
    await w.page.waitForTimeout(50);
    expect(await w.page.evaluate(() => document.activeElement?.textContent)).toBe("Open Inside");
  });
  it("the menu item is disabled too", async () => {
    const w = await open();
    await goTo(w, CENTRE!);
    await answer(w, CENTRE!, false, "Nothing is inside centre");
    await w.page.waitForTimeout(50);
    await menuItems(w);
    expect(await w.page.locator(".ctx-menu button", { hasText: "Open Inside" }).first().isDisabled()).toBe(true);
  });
});
void UNITS;
