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
/** Without the numbers that order them (selection-order.page.test.ts). */
const selections = async (w: Webview): Promise<Message[]> => (await w.sent("selection")).map(({ chosen: _c, asked: _a, ...m }) => m as Message);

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
  it("Delete, Alt+Delete, copy, duplicate and Enter on a row do nothing to its node and say why; F2 goes to the name of the row", async () => {
    const w = await open();
    await click(w, await textAt(w, "speed"));
    await w.sent();
    await w.press("Delete", "Alt+Delete", "Control+c", "Control+d", "Enter");
    expect(await w.sent("edit", "model", "nodeCommand", "openInside")).toEqual([]);
    expect(await w.page.locator(".props-notice").textContent()).toContain("A row is selected");
    await w.press("F2");
    expect(await w.page.evaluate(() => document.activeElement?.id)).toBe("prop-name");
    expect(await w.page.locator(".inline-wrap").count()).toBe(0);
  });
  it("Delete on the description leaves the node; F2 edits the description; Enter opens the inside of the node", async () => {
    const w = await open();
    await click(w, await textAt(w, "What the architecture"));
    await w.sent();
    await w.press("Delete", "Alt+Delete");
    expect(await w.sent("edit", "model")).toEqual([]);
    await w.press("Enter");
    expect((await w.sent("openInside"))[0]).toMatchObject({ id: "n1" });
    await w.press("F2");
    expect(await w.page.locator(".inline-wrap textarea").inputValue()).toBe("What the architecture is for.");
  });
  it("a right-click shows the node selected, which its menu acts on", async () => {
    const w = await open(), p = await textAt(w, "speed");
    await click(w, p);
    await w.page.mouse.click(p.x, p.y, { button: "right" });
    expect(await w.page.locator(".ctx-menu").count()).toBe(1);
    expect(await w.page.locator("[data-row-sel]").count()).toBe(0);
    expect((await selections(w)).at(-1)).toEqual({ type: "selection", ids: ["n1"] });
  });
  it("a row that was renamed stays selected; one that is gone leaves the node selected and the host is told", async () => {
    const w = await open();
    await click(w, await textAt(w, "speed"));
    await w.sent();
    const renamed = vm(), c = renamed.nodes[0].compartments[1];
    c.lines[0] = "pace : Real"; c.rows[0] = { qualifiedName: "P::Arch::pace", props: props("attribute", "pace", { type: "Real" }) };
    await w.send({ type: "render", viewModel: renamed, generation: 2 });
    await w.page.waitForTimeout(150);
    expect(await sel(w)).toBe("P::Arch::pace");
    expect(await prop(w, "name")).toBe("pace");
    expect((await selections(w)).at(-1)).toMatchObject({ ids: ["n1"], row: "P::Arch::pace" });
    const gone = vm(); gone.nodes[0].compartments.splice(1, 1);
    await w.send({ type: "render", viewModel: gone, generation: 3 });
    await w.page.waitForTimeout(150);
    expect(await w.page.locator("[data-row-sel]").count()).toBe(0);
    expect(await prop(w, "name")).toBe("Arch");
    expect((await selections(w)).at(-1)).toEqual({ type: "selection", ids: ["n1"] });
  });
  it("the select gesture of the tools selects the node, not the row in its middle", async () => {
    const w = await open();
    await w.send({ type: "testGesture", requestId: 9, gesture: { kind: "select", id: "n1" } });
    await w.page.waitForTimeout(150);
    expect((await selections(w)).at(-1)).toEqual({ type: "selection", ids: ["n1"] });
    expect(await w.page.locator("[data-row-sel]").count()).toBe(0);
  });
  it("the menu of a node just selected by the right-click disables Open Inside when the host answers", async () => {
    const w = await open(), p = await textAt(w, "Arch");
    await w.page.mouse.click(p.x, p.y, { button: "right" });
    const item = w.page.locator(".ctx-menu button", { hasText: "Open Inside" });
    expect(await item.getAttribute("aria-disabled")).toBe(null);
    await w.send({ type: "relations", node: "n1", canOpenInside: false, openInsideWhy: "Nothing is inside Arch", groups: [] });
    await w.page.waitForTimeout(80);
    expect(await item.getAttribute("aria-disabled")).toBe("true");
  });

  // Rows of elements without a name (#1041): the address holds the place and a fingerprint of the statement.
  const states = (rows: [line: string, ref: string][]): any => ({
    kind: "stateTransition", root: "P", descriptions: true, edges: [],
    nodes: [{
      id: "n1", shape: "state", label: "Run", resolved: true, props: { kind: "state def", isUsage: false, qualifiedName: "P::Run", name: "Run" },
      compartments: [
        { title: "", lines: ["entry / boot"], rows: { 0: { qualifiedName: "P::Run::«entry0.e»", props: { kind: "entry", isUsage: false } } } },
        { title: "transitions", lines: rows.map(([l]) => l), rows: Object.fromEntries(rows.map(([, ref], i) => [i, { qualifiedName: `P::Run::«${ref}»`, props: { kind: "transition", isUsage: true } }])) },
      ],
    }],
  });
  const A: [string, string] = ["a \u2192 b: one", "transition0.a"], B: [string, string] = ["b \u2192 c: two", "transition1.b"], C: [string, string] = ["c \u2192 a: three", "transition2.c"];
  const redraw = async (w: Webview, rows: [string, string][], generation: number) => { await w.send({ type: "render", viewModel: states(rows), generation }); await w.page.waitForTimeout(150); };
  it("a transition without a name: only its description can be edited, and it stays selected when it changes or is undone", async () => {
    const w = await open();
    await redraw(w, [A, B, C], 2);
    await click(w, await textAt(w, "two"));
    expect(await sel(w)).toBe("P::Run::«transition1.b»");
    for (const f of ["name", "shortName", "type", "multiplicity"]) expect(await w.page.locator(`#prop-${f}`).isDisabled(), f).toBe(true);
    expect(await w.page.locator("#prop-documentation").isDisabled()).toBe(false);
    await redraw(w, [A, [B[0], "transition1.b2"], C], 3);
    expect(await sel(w)).toBe("P::Run::«transition1.b2»");
    await redraw(w, [A, B, C], 4);
    expect(await sel(w)).toBe("P::Run::«transition1.b»");
  });
  it("another transition that takes the place of the selected one is not selected in its stead", async () => {
    const w = await open();
    await redraw(w, [A, B, C], 2);
    await click(w, await textAt(w, "two"));
    // One went, one came: as many lines as before.
    await redraw(w, [A, [C[0], "transition1.c"], ["a \u2192 c: four", "transition2.d"]], 3);
    expect(await w.page.locator("[data-row-sel]").count()).toBe(0);
    expect(await prop(w, "name")).toBe("Run");
    expect((await selections(w)).at(-1)).toEqual({ type: "selection", ids: ["n1"] });
  });
  it("a row without a name is announced with its text, not with its address", async () => {
    const w = await open();
    await redraw(w, [A, B, C], 2);
    const heard = () => w.page.evaluate(() => [...document.querySelectorAll("[aria-live]")].map((e) => e.textContent).join(" "));
    await click(w, await textAt(w, "two"));
    await expect.poll(heard).toContain("transition b to c: two");
    await click(w, await textAt(w, "boot"));
    await expect.poll(heard).toContain("entry boot");
    expect(await heard()).not.toContain("«");
  });
});
