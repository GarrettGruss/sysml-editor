import { describe, expect, test } from "vitest";
import { acrossStep, arrowStep, firstFreeSpot, movedSegment, pickStep, placeSpot, toggled } from "./key-modes.js";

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
    expect(at).toEqual({ x: 112, y: 0 });
  });
  test("nothing when nothing is free", () => {
    expect(firstFreeSpot([{ x: 0, y: 0, w: 300, h: 200 }], { x: 0, y: 0, w: 300, h: 200 }, size)).toBeUndefined();
  });
});

describe("placeSpot", () => {
  const size = { w: 40, h: 24 }, area = { x: 0, y: 0, w: 400, h: 200 };
  test("the part of a container that is on screen comes first", () => {
    expect(placeSpot([], area, { x: 200, y: 96, w: 500, h: 500 }, size)).toEqual({ x: 200, y: 96 });
  });
  test("then the rest of it", () => {
    expect(placeSpot([{ x: 200, y: 0, w: 200, h: 200 }], area, { x: 200, y: 0, w: 500, h: 500 }, size)).toEqual({ x: 0, y: 0 });
  });
  test("a full container takes it under its content, never on top", () => {
    expect(placeSpot([{ x: 0, y: 0, w: 400, h: 200 }], area, area, size)).toEqual({ x: 0, y: 208 });
  });
  test("a container too small for it takes it at its start", () => {
    expect(placeSpot([], { x: 16, y: 40, w: 20, h: 0 }, { x: 0, y: 0, w: 900, h: 600 }, size)).toEqual({ x: 16, y: 40 });
  });
});

describe("movedSegment", () => {
  const base = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 80 }, { x: 100, y: 80 }];
  test("the same segment before it moves", () => {
    expect(movedSegment(base, 1, 0, 0, undefined)).toEqual([{ x: 50, y: 0 }, { x: 50, y: 80 }]);
  });
  test("found again when the route got corners before it", () => {
    const out = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 16 }, { x: 50, y: 16 }, { x: 50, y: 80 }, { x: 100, y: 80 }];
    expect(movedSegment(base, 0, 0, 16, out)).toEqual([{ x: 20, y: 16 }, { x: 50, y: 16 }]);
  });
});

describe("toggled", () => {
  test("adds, then removes", () => {
    expect(toggled(["a"], "b")).toEqual({ list: ["a", "b"], added: true });
    expect(toggled(["a", "b"], "a")).toEqual({ list: ["b"], added: false });
  });
  test("a segment held by its end is not taken for one at the far end of the line", () => {
    const out = [{ x: 0, y: 0 }, { x: 24, y: 0 }, { x: 24, y: 90 }, { x: 200, y: 90 }, { x: 200, y: 1 }, { x: 224, y: 1 }];
    expect(movedSegment(out, 0, 0, 16, out)).toEqual([{ x: 0, y: 0 }, { x: 24, y: 0 }]);
  });
});
