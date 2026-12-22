import { describe, expect, test } from "vitest";
import { acrossStep, arrowStep, firstFreeSpot, pickStep, toggled } from "./key-modes.js";

describe("pickStep", () => {
  test("starts at the first or last and wraps", () => {
    expect(pickStep(3, -1, 1)).toBe(0);
    expect(pickStep(3, -1, -1)).toBe(2);
    expect(pickStep(3, 2, 1)).toBe(0);
    expect(pickStep(3, 0, -1)).toBe(2);
    expect(pickStep(0, -1, 1)).toBe(-1);
  });
});

describe("arrows", () => {
  test("a step is one grid step, four with Shift", () => {
    expect(arrowStep("ArrowLeft", false)).toEqual({ x: -8, y: 0 });
    expect(arrowStep("ArrowDown", true)).toEqual({ x: 0, y: 32 });
    expect(arrowStep("a", false)).toBeUndefined();
  });
  test("a segment moves across its direction only", () => {
    expect(acrossStep(true, { x: 8, y: 0 })).toBeUndefined();
    expect(acrossStep(true, { x: 0, y: -8 })).toBe(-8);
    expect(acrossStep(false, { x: 8, y: 0 })).toBe(8);
    expect(acrossStep(false, { x: 0, y: 8 })).toBeUndefined();
  });
});

describe("firstFreeSpot", () => {
  const size = { w: 40, h: 24 };
  test("the corner of an empty area, on the grid", () => {
    expect(firstFreeSpot([], { x: 3, y: 5, w: 300, h: 200 }, size)).toEqual({ x: 8, y: 8 });
  });
  test("clear of what is there, with a margin", () => {
    const at = firstFreeSpot([{ x: 0, y: 0, w: 100, h: 60 }], { x: 0, y: 0, w: 300, h: 200 }, size);
    expect(at.x >= 108 || at.y >= 68).toBe(true);
    expect(at).toEqual({ x: 112, y: 0 });
  });
  test("the corner when nothing is free", () => {
    expect(firstFreeSpot([{ x: 0, y: 0, w: 300, h: 200 }], { x: 0, y: 0, w: 300, h: 200 }, size)).toEqual({ x: 0, y: 0 });
  });
});

describe("toggled", () => {
  test("adds, then removes", () => {
    expect(toggled(["a"], "b")).toEqual({ list: ["a", "b"], added: true });
    expect(toggled(["a", "b"], "a")).toEqual({ list: ["b"], added: false });
  });
});
