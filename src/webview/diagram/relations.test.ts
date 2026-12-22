import { describe, expect, it } from "vitest";
import { renderRelations, rowText } from "./relations.js";

class FakeEl {
  children: FakeEl[] = [];
  attrs = new Map<string, string>();
  listeners = new Map<string, () => void>();
  className = ""; title = ""; type = ""; textContent = "";
  constructor(readonly tag: string) {}
  setAttribute(k: string, v: string) { this.attrs.set(k, v); }
  append(...c: FakeEl[]) { this.children.push(...c); }
  addEventListener(t: string, f: () => void) { this.listeners.set(t, f); }
  all(): FakeEl[] { return [this, ...this.children.flatMap((c) => c.all())]; }
}
(globalThis as { document?: unknown }).document = { createElement: (t: string) => new FakeEl(t) };

const units = { name: "units", qualifiedName: "Net::units", via: "radioLink", outside: true };
const calls = { name: "calls", qualifiedName: "Net::calls", outside: false, id: "n4" };

describe("renderRelations", () => {
  it("says outside this diagram on a row whose other end is not drawn, and names the connector", () => {
    expect(rowText(units)).toBe("units via radioLink (outside this diagram)");
    expect(rowText(calls)).toBe("calls");
  });

  it("draws Inside, then each group with one button per row, and nothing else", () => {
    const clicked: string[] = [];
    const box = renderRelations({ node: "n1", inside: "x.sysmld", groups: [{ kind: "connection", title: "Connected to", rows: [units, calls] }, { kind: "flow", title: "Flows", rows: [calls] }] }, (r) => clicked.push(r.name)) as unknown as FakeEl;
    const all = box.all();
    expect(all.filter((e) => e.tag === "h3").map((e) => e.textContent)).toEqual(["Inside", "Connected to", "Flows"]);
    const buttons = all.filter((e) => e.tag === "button");
    expect(buttons.map((b) => b.textContent)).toEqual(["units via radioLink (outside this diagram)", "calls", "calls"]);
    expect(all.some((e) => e.tag === "svg")).toBe(false);
    buttons[0]!.listeners.get("click")!();
    expect(clicked).toEqual(["units"]);
  });

  it("returns nothing when the host has nothing to say", () => {
    expect(renderRelations({ groups: [] }, () => undefined)).toBeUndefined();
  });
});
