/**
 * A click on a row of any compartment, or on the description, selects it (#1034): real pointer events in the page.
 * Run with `npm run test:page`.
 */
import { afterAll, describe, expect, it } from "vitest";
import { closeWebviews, openWebview, type Message, type Webview } from "./webview.js";

afterAll(closeWebviews);

const props = (kind: string, name: string, extra: object = {}): any => ({ kind, isUsage: true, qualifiedName: `P::Arch::${name}`, name, ...extra });
const vm = (): any => ({
  kind: "general", root: "P", descriptions: true,
  nodes: [{
    id: "n1", shape: "definition", label: "Arch", keyword: "«part def»", resolved: true, doc: "What the architecture is for.",
    props: { kind: "part def", isUsage: false, qualifiedName: "P::Arch", name: "Arch", documentation: "What the architecture is for." },
    compartments: [
      { title: "parts", lines: ["engine : Engine"], rows: { 0: { qualifiedName: "P::Arch::engine", props: props("part", "engine", { type: "Engine" }) } } },
      { title: "attributes", lines: ["speed : Real", "mass : Real"], inherited: { 1: "P::Base" }, rows: { 0: { qualifiedName: "P::Arch::speed", props: props("attribute", "speed", { type: "Real" }) }, 1: { qualifiedName: "P::Arch::mass", props: props("attribute", "mass", { type: "Real", locked: "inherited" }) } } },
      { title: "decides", lines: ["choose"], rows: { 0: { qualifiedName: "P::Arch::choose", props: props("decide", "choose") } } },
    ],
  }],
  edges: [],
});

async function open(): Promise<Webview> {
  const w = await openWebview("diagram", {});
  await w.send({ type: "render", viewModel: vm(), generation: 1 });
  await w.page.waitForFunction(() => (window as any).__sent.some((m: any) => m.type === "rendered"));
  await w.page.waitForTimeout(100);
  await w.page.locator("svg.diagram").focus();
  await w.sent();
  await w.press("1");
  await w.page.waitForTimeout(100);
  return w;
}
const textAt = (w: Webview, s: string) => w.page.evaluate((t) => { const e = [...document.querySelectorAll('[data-node="n1"] text')].find((x) => x.textContent?.includes(t))!; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, s);
const click = async (w: Webview, p: { x: number; y: number }): Promise<void> => { await w.page.mouse.move(p.x, p.y); await w.page.mouse.click(p.x, p.y); await w.page.waitForTimeout(80); };
const sel = (w: Webview) => w.page.locator("[data-row-sel]").getAttribute("data-row-sel");
const prop = (w: Webview, f: string) => w.page.locator(`#prop-${f}`).inputValue();
const selections = async (w: Webview): Promise<Message[]> => (await w.sent("selection"));

describe("rows and the description are selectable (#1034)", () => {
  it("a click on an attribute row outlines it and shows that element in Properties", async () => {
    const w = await open();
    await click(w, await textAt(w, "speed"));
    expect(await sel(w)).toBe("P::Arch::speed");
    expect(await prop(w, "name")).toBe("speed");
    expect(await prop(w, "type")).toBe("Real");
    expect(await w.page.locator("#prop-name").isDisabled()).toBe(false);
    const m = (await selections(w)).at(-1)!;
    expect(m.ids).toEqual(["n1"]);
    expect(m.row).toBe("P::Arch::speed");
    expect(w.errors).toEqual([]);
  });
  it("a row of a `decides` compartment and a part row work the same; an inherited row is locked", async () => {
    const w = await open();
    await click(w, await textAt(w, "choose"));
    expect(await sel(w)).toBe("P::Arch::choose");
    expect(await prop(w, "name")).toBe("choose");
    await click(w, await textAt(w, "engine"));
    expect(await sel(w)).toBe("P::Arch::engine");
    await click(w, await textAt(w, "mass"));
    expect(await sel(w)).toBe("P::Arch::mass");
    expect(await w.page.locator("#prop-name").isDisabled()).toBe(true);
  });
  it("a click on the description outlines it, and Properties shows the node with the Documentation field in view and not focused", async () => {
    const w = await open();
    await click(w, await textAt(w, "What the architecture"));
    expect(await sel(w)).toBe("description");
    expect(await prop(w, "name")).toBe("Arch");
    expect(await prop(w, "documentation")).toBe("What the architecture is for.");
    expect(await w.page.evaluate(() => document.activeElement?.id)).not.toBe("prop-documentation");
    expect((await selections(w)).at(-1)!.doc).toBe(true);
  });
  it("a click on the title leaves the row (no drag)", async () => {
    const w = await open();
    await click(w, await textAt(w, "speed"));
    expect(await w.page.locator("[data-row-sel]").count()).toBe(1);
    await click(w, await textAt(w, "Arch"));
    expect(await w.page.locator("[data-row-sel]").count()).toBe(0);
  });
  it("dragging from a row moves the node", async () => {
    const w = await open();
    await click(w, await textAt(w, "speed"));
    const before = await w.page.evaluate(() => document.querySelector('[data-node="n1"]')!.getBoundingClientRect().left);
    const p = await textAt(w, "speed");
    await w.page.mouse.move(p.x, p.y);
    await w.page.mouse.down();
    await w.page.mouse.move(p.x + 60, p.y + 30, { steps: 5 });
    await w.page.mouse.up();
    await w.page.waitForTimeout(100);
    const after = await w.page.evaluate(() => document.querySelector('[data-node="n1"]')!.getBoundingClientRect().left);
    expect(after).toBeGreaterThan(before + 20);
  });
});
