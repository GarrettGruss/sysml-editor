import { describe, expect, it } from "vitest";
import type { Box } from "./geometry.js";
import { applyGuides } from "./guides.js";
import { Scene, type SceneItem } from "./interaction.js";

const item = (id: string, abs: Box, extra: Partial<SceneItem> = {}): SceneItem => ({ id, rel: abs, abs, min: { w: 10, h: 10 }, headerH: 20, ...extra });
const scene = () => new Scene([item("m", { x: 0, y: 0, w: 80, h: 40 }), item("n", { x: 200, y: 100, w: 60, h: 60 })]);

describe("applyGuides", () => {
  it("snaps a near edge onto a neighbour's and reports the line", () => {
    const r = applyGuides(scene(), ["m"], new Map([["m", { x: 197, y: 150 }]]));
    expect(r.plan.get("m")).toEqual({ x: 200, y: 150 });
    expect(r.guides.some((g) => g.axis === "x" && g.at === 200)).toBe(true);
  });
  it("aligns bottoms and centres in y too, and draws nothing when nothing is near", () => {
    const r = applyGuides(scene(), ["m"], new Map([["m", { x: 150, y: 118 }]]));
    expect(r.plan.get("m")).toEqual({ x: 150, y: 120 });
    expect(r.guides.some((g) => g.axis === "y" && g.at === 160)).toBe(true);
    const far = applyGuides(scene(), ["m"], new Map([["m", { x: 500, y: 500 }]]));
    expect(far.guides).toEqual([]);
    expect(far.plan.get("m")).toEqual({ x: 500, y: 500 });
  });
  it("ignores the moved nodes themselves and what is inside them", () => {
    const s = new Scene([item("p", { x: 0, y: 0, w: 100, h: 100 }), item("k", { x: 50, y: 50, w: 20, h: 20 }, { parent: "p" })]);
    const r = applyGuides(s, ["p"], new Map([["p", { x: 52, y: 0 }]]));
    expect(r.guides).toEqual([]);
  });
});
