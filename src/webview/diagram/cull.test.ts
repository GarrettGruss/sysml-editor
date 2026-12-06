import { describe, expect, it } from "vitest";
import { culledIds } from "./cull.js";

const grid = new Map(Array.from({ length: 1000 }, (_, i) => [`n${i}`, { x: (i % 40) * 200, y: Math.floor(i / 40) * 150, w: 160, h: 100 }] as const));
describe("culledIds", () => {
  it("hides the nodes outside the view and keeps those in it", () => {
    const c = culledIds(grid, { x: 0, y: 0, k: 1 }, { w: 800, h: 600 }, 0);
    expect(c.has("n0")).toBe(false);
    expect(c.has("n3")).toBe(false);
    expect(c.has("n39")).toBe(true);
    expect(c.size).toBeGreaterThan(900);
  });
  it("follows pan and zoom", () => {
    expect(culledIds(grid, { x: -7800, y: 0, k: 1 }, { w: 800, h: 600 }, 0).has("n39")).toBe(false);
    expect(culledIds(grid, { x: 0, y: 0, k: 0.1 }, { w: 800, h: 600 }, 0).size).toBe(0);
  });
  it("keeps a node partly in view", () => {
    expect(culledIds(new Map([["a", { x: 790, y: 0, w: 100, h: 10 }]]), { x: 0, y: 0, k: 1 }, { w: 800, h: 600 }, 0).size).toBe(0);
  });
});
