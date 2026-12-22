import { describe, expect, test } from "vitest";
import { freeArea, panToReveal } from "./reveal.js";

const free = { left: 0, top: 0, right: 800, bottom: 600 };
const box = (left: number, top: number, w: number, h: number) => ({ left, top, right: left + w, bottom: top + h });

describe("panToReveal", () => {
  test("an item wholly visible does not move the view", () => {
    expect(panToReveal(box(0, 0, 100, 50), free, 8)).toEqual({ dx: 0, dy: 0 });
    expect(panToReveal(box(700, 550, 100, 50), free, 8)).toEqual({ dx: 0, dy: 0 });
  });
  test("pans the smallest distance, with the margin", () => {
    expect(panToReveal(box(900, 100, 100, 50), free, 8)).toEqual({ dx: -208, dy: 0 });
    expect(panToReveal(box(-200, 100, 100, 50), free, 8)).toEqual({ dx: 208, dy: 0 });
    expect(panToReveal(box(100, 700, 100, 50), free, 8)).toEqual({ dx: 0, dy: -158 });
  });
  test("an item too big shows its top left corner", () => {
    expect(panToReveal(box(-300, -300, 2000, 2000), free, 8)).toEqual({ dx: 308, dy: 308 });
    expect(panToReveal(box(10, 10, 2000, 2000), free, 8)).toEqual({ dx: 0, dy: 0 });
  });
  test("the margin gives way when the item nearly fills the area", () => {
    expect(panToReveal(box(-50, 0, 790, 50), free, 40)).toEqual({ dx: 55, dy: 0 });
  });
});

describe("freeArea", () => {
  const canvas = { left: 0, top: 0, right: 1000, bottom: 700 };
  test("the palette on the left and the properties on the right are left out", () => {
    expect(freeArea(canvas, [box(8, 44, 128, 300), box(742, 8, 250, 400)])).toEqual({ left: 136, top: 0, right: 742, bottom: 700 });
  });
  test("a hidden panel counts for nothing", () => {
    expect(freeArea(canvas, [box(0, 0, 0, 0), undefined])).toEqual(canvas);
  });
  test("panels that leave almost nothing are ignored", () => {
    expect(freeArea({ left: 0, top: 0, right: 300, bottom: 500 }, [box(8, 8, 128, 300), box(100, 8, 250, 400)])).toEqual({ left: 0, top: 0, right: 300, bottom: 500 });
  });
});
