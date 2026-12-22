import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import type { PathLevelState } from "../../diagram/protocol.js";
import { NAV_LABEL, UNSAVED_TEXT, fullPath, renderStrip, visibleLevels } from "./path-strip.js";

class FakeEl {
  children: FakeEl[] = [];
  attrs = new Map<string, string>();
  listeners = new Map<string, () => void>();
  className = ""; title = ""; type = ""; disabled = false; textContent = "";
  constructor(readonly tag: string) {}
  setAttribute(k: string, v: string) { this.attrs.set(k, v); }
  append(...c: FakeEl[]) { this.children.push(...c); }
  replaceChildren(...c: FakeEl[]) { this.children = c; }
  remove() { this.removed = true; }
  removed = false;
  addEventListener(t: string, f: () => void) { this.listeners.set(t, f); }
  all(): FakeEl[] { return [this, ...this.children.flatMap((c) => c.all())]; }
}
(globalThis as { document?: unknown }).document = { createElement: (t: string) => new FakeEl(t) };
afterEach(() => undefined);

const lv = (label: string, button = false): PathLevelState => ({ label, button });
const state = (path: PathLevelState[], o: { canGoUp?: boolean; unsaved?: boolean } = {}) => ({ markers: [], path, canGoUp: o.canGoUp ?? false, unsaved: o.unsaved ?? false });
const calls: string[] = [];
const handlers = { openLevel: (i: number) => calls.push(`level${i}`), goUp: () => calls.push("up"), openInside: () => calls.push("in"), save: () => calls.push("save") };
const render = (s: ReturnType<typeof state>, canOpenInside = true) => { const host = new FakeEl("div"); renderStrip(host as unknown as HTMLElement, { state: s, canOpenInside }, handlers); return host; };

describe("visibleLevels", () => {
  it("keeps short paths whole and shortens long ones in the middle", () => {
    const p = ["a", "b", "c", "d", "e", "f", "g"].map((l) => lv(l));
    expect(visibleLevels(p.slice(0, 5)).shortened).toBe(false);
    const v = visibleLevels(p);
    expect(v.shortened).toBe(true);
    expect(v.items.map((i) => i.level.label)).toEqual(["a", "e", "f", "g"]);
    expect(v.items.map((i) => i.index)).toEqual([0, 4, 5, 6]);
    expect(fullPath(p)).toBe("a / b / c / d / e / f / g");
  });
});

describe("renderStrip", () => {
  it("changes its elements in place: the buttons, the path and the notice are the same ones after a new selection", () => {
    const host = new FakeEl("div"), h = host as unknown as HTMLElement, s = state([lv("A", true), lv("B")], { unsaved: true });
    renderStrip(h, { state: s, canOpenInside: false }, handlers);
    const before = host.all();
    renderStrip(h, { state: { ...s, path: s.path.map((l) => ({ ...l })) }, canOpenInside: true }, handlers);
    expect(host.all().every((e, i) => e === before[i])).toBe(true);
    expect(host.all().filter((e) => e.className === "drill-btn")[1]!.disabled).toBe(false);
    renderStrip(h, { state: { ...s, unsaved: false }, canOpenInside: true }, handlers);
    expect(before.find((e) => e.className === "drill-notice")!.removed).toBe(true);
  });
  it("names the levels it leaves out for a screen reader and shows the keys of the buttons", () => {
    const host = render(state(["a", "b", "c", "d", "e", "f"].map((l) => lv(l))));
    expect(host.all().find((e) => e.className === "drill-sr")!.textContent).toBe("b / c");
    expect(host.all().filter((e) => e.className === "drill-btn").map((e) => e.attrs.get("data-key"))).toEqual(["Shift+Enter", "Enter"]);
  });
  it("names the nav, makes diagram levels buttons, text for the rest, and marks the last as the current page", () => {
    const host = render(state([lv("Fleet"), lv("Vehicle", true), lv("engine")]));
    const nav = host.all().find((e) => e.tag === "nav")!;
    expect(nav.attrs.get("aria-label")).toBe(NAV_LABEL);
    const buttons = host.all().filter((e) => e.className === "drill-level");
    expect(buttons.map((b) => b.textContent)).toEqual(["Vehicle"]);
    expect(buttons[0]!.attrs.get("aria-label")).toBeTruthy();
    expect(host.all().find((e) => e.className === "drill-text")!.textContent).toBe("Fleet");
    const cur = host.all().find((e) => e.attrs.get("aria-current") === "page")!;
    expect(cur.textContent).toBe("engine");
    buttons[0]!.listeners.get("click")!();
    expect(calls.pop()).toBe("level1");
  });
  it("never makes the last level a button", () => {
    const host = render(state([lv("A", true), lv("B", true)]));
    expect(host.all().filter((e) => e.className === "drill-level")).toHaveLength(1);
  });
  it("enables Go Up and Open Inside by state, with names", () => {
    const off = render(state([lv("A")], { canGoUp: false }), false);
    const [up, inside] = off.all().filter((e) => e.className === "drill-btn");
    expect([up!.disabled, inside!.disabled]).toEqual([true, true]);
    const on = render(state([lv("A")], { canGoUp: true }), true);
    const [up2, inside2] = on.all().filter((e) => e.className === "drill-btn");
    expect([up2!.disabled, inside2!.disabled]).toEqual([false, false]);
    expect(up2!.attrs.get("aria-label")).toMatch(/^Go Up/);
    expect(inside2!.attrs.get("aria-keyshortcuts")).toBe("Enter");
    up2!.listeners.get("click")!();
    inside2!.listeners.get("click")!();
    expect(calls.splice(0)).toEqual(["up", "in"]);
  });
  it("shows the unsaved notice with Save only for an unsaved diagram", () => {
    expect(render(state([lv("A")])).all().some((e) => e.className === "drill-notice")).toBe(false);
    const host = render(state([lv("A")], { unsaved: true }));
    const n = host.all().find((e) => e.className === "drill-notice")!;
    expect(n.attrs.get("role")).toBe("status");
    expect(n.all().some((e) => e.textContent === UNSAVED_TEXT)).toBe(true);
    n.all().find((e) => e.textContent === "Save")!.listeners.get("click")!();
    expect(calls.pop()).toBe("save");
  });
  it("Save runs the save of VS Code, which also clears the unsaved mark of the tab", () => {
    const src = readFileSync(new URL("../../diagram/diagram-editor.ts", import.meta.url), "utf8");
    const body = src.slice(src.indexOf('case "saveDiagram":')).split("break;")[0]!;
    expect(body).toContain('executeCommand("workbench.action.files.save")');
    expect(body).not.toMatch(/this\.saveCustomDocument/);
  });
});
