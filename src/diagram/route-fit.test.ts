import { describe, expect, it } from "vitest";
import { routeFits } from "./route-fit.js";

const a = { x: 0, y: 0, w: 100, h: 50 };
const b = { x: 200, y: 0, w: 100, h: 50 };

describe("routeFits", () => {
  it("keeps a route joining both borders and drops one whose end moved or that is not orthogonal", () => {
    const r = [{ x: 100, y: 25 }, { x: 200, y: 25 }];
    expect(routeFits(r, a, b)).toBe(true);
    expect(routeFits(r, a, { ...b, x: 400 })).toBe(false);
    expect(routeFits(undefined, a, b)).toBe(false);
    expect(routeFits([{ x: 100, y: 25 }, { x: 150, y: 40 }, { x: 200, y: 25 }], a, b)).toBe(false);
  });
});
