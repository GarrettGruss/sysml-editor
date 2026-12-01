import { describe, expect, it } from "vitest";
import { fitView, MIN_FIT_ZOOM } from "./geometry.js";

describe("fitView", () => {
  it("fits a small diagram at most at 1:1, centred", () => {
    expect(fitView({ x: 0, y: 0, w: 200, h: 100 }, 800, 600)).toEqual({ k: 1, x: 300, y: 250 });
  });
  it("never zooms out below the minimum for a very wide diagram, and starts at its left edge", () => {
    const v = fitView({ x: 100, y: 0, w: 6000, h: 300 }, 800, 600);
    expect(v.k).toBe(MIN_FIT_ZOOM);
    expect(v.x).toBe(20 - 100 * MIN_FIT_ZOOM);
    expect(v.y).toBe((600 - 300 * MIN_FIT_ZOOM) / 2);
  });
  it("shrinks to fit while that stays readable", () => {
    expect(fitView({ x: 0, y: 0, w: 1200, h: 100 }, 640, 600).k).toBeCloseTo(0.5, 5);
  });
});
