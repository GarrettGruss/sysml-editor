import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { isClick, itemBox, itemKeyAction, itemOrder, stepItem } from "./select.js";

const vm = { nodes: [{ id: "n1" }, { id: "n2" }], edges: [{ id: "e1", source: "n1", target: "n2" }, { id: "e2", source: "n1", target: "n2", points: [{ x: 5, y: 6 }, { x: 15, y: 26 }] }] } as unknown as ViewModel;
const abs = new Map([["n1", { x: 0, y: 0, w: 10, h: 10 }], ["n2", { x: 100, y: 0, w: 10, h: 10 }]]);

describe("selection", () => {
  it("orders nodes before lines and steps with wrap", () => {
    const o = itemOrder(vm);
    expect(o).toEqual(["n1", "n2", "e1", "e2"]);
    expect(stepItem(o, undefined, 1)).toBe("n1");
    expect(stepItem(o, undefined, -1)).toBe("e2");
    expect(stepItem(o, "e2", 1)).toBe("n1");
    expect(stepItem(o, "n1", -1)).toBe("e2");
    expect(stepItem([], "x", 1)).toBeUndefined();
  });
  it("tells a click from a pan", () => {
    expect(isClick({ x: 0, y: 0 }, { x: 2, y: 2 })).toBe(true);
    expect(isClick({ x: 0, y: 0 }, { x: 20, y: 0 })).toBe(false);
  });
  it("selects on Enter and Space and clears on Escape", () => {
    expect(itemKeyAction({ key: "Enter" })).toBe("select");
    expect(itemKeyAction({ key: " " })).toBe("select");
    expect(itemKeyAction({ key: "Escape" })).toBe("clear");
    expect(itemKeyAction({ key: "Enter", ctrlKey: true })).toBeUndefined();
    expect(itemKeyAction({ key: "Delete" })).toBeUndefined();
  });
  it("finds the box of a node, a routed line, and a line with only its ends", () => {
    expect(itemBox(vm, abs, new Map(), "n2")).toEqual(abs.get("n2"));
    expect(itemBox(vm, abs, new Map([["e1", [{ x: 1, y: 1 }, { x: 3, y: 9 }]]]), "e1")).toEqual({ x: 1, y: 1, w: 2, h: 8 });
    expect(itemBox(vm, abs, new Map(), "e2")).toEqual({ x: 5, y: 6, w: 10, h: 20 });
    expect(itemBox(vm, abs, new Map(), "e1")).toEqual({ x: 0, y: 0, w: 110, h: 10 });
    expect(itemBox(vm, abs, new Map(), "zz")).toBeUndefined();
  });
});
