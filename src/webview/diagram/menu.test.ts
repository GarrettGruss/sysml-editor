import { describe, expect, it } from "vitest";
import { compartmentLabel, drillItems, placeMenu, relatePair } from "./menu.js";

describe("compartmentLabel", () => {
  it("reads Hide when shown and Show when hidden", () => {
    expect(compartmentLabel("ports", true)).toBe("Hide Ports");
    expect(compartmentLabel("doc", false)).toBe("Show Description");
  });
});

describe("relatePair", () => {
  const all = () => true;
  it("offers Create Relationship only for exactly two resolved selected nodes", () => {
    expect(relatePair(["a", "b"], "b", all)).toEqual({ sourceId: "a", targetId: "b" });
    expect(relatePair(["a"], "a", all)).toBeUndefined();
    expect(relatePair(["a", "b", "c"], "a", all)).toBeUndefined();
    expect(relatePair(["a", "b"], "c", all)).toBeUndefined();
    expect(relatePair(["a", "b"], "a", (x) => x !== "b")).toBeUndefined();
  });
});

describe("placeMenu (D143)", () => {
  it("stays where asked when it fits", () => expect(placeMenu(10, 20, 100, 80, 800, 600)).toEqual({ left: 10, top: 20 }));
  it("opens upward at the bottom edge", () => expect(placeMenu(10, 580, 100, 80, 800, 600)).toEqual({ left: 10, top: 500 }));
  it("shifts left at the right edge", () => expect(placeMenu(790, 20, 100, 80, 800, 600)).toEqual({ left: 700, top: 20 }));
  it("sits at the bottom when it fits neither below nor above", () => expect(placeMenu(10, 300, 100, 450, 800, 600).top).toBe(150));
  it("scrolls inside the view when taller than it", () => expect(placeMenu(10, 300, 100, 900, 800, 600)).toEqual({ left: 10, top: 0, maxHeight: 600 }));
});

describe("drillItems", () => {
  it("starts the node menu with Open Inside (Enter), Go Up (Shift+Enter) and Shown In", () => {
    const items = drillItems(true, true);
    expect(items.map((i) => i.label)).toEqual(["Open Inside", "Go Up", "Shown In\u2026"]);
    expect(items.map((i) => i.key)).toEqual(["Enter", "Shift+Enter", undefined]);
    expect(items.every((i) => !i.disabled)).toBe(true);
  });
  it("disables Open Inside where nothing can be opened (#1033)", () => {
    expect(drillItems(true, true, false).find((i) => i.action === "openInside")!.disabled).toBe(true);
    expect(drillItems(true, true).find((i) => i.action === "openInside")!.disabled).toBe(false);
  });
  it("disables Go Up without a parent and leaves Shown In out of an unresolved node", () => {
    const items = drillItems(false, false);
    expect(items.find((i) => i.action === "goUp")!.disabled).toBe(true);
    expect(items.some((i) => i.action === "shownIn")).toBe(false);
  });
});
