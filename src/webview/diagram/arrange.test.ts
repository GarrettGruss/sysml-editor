import { describe, expect, it } from "vitest";
import type { Box } from "./geometry.js";
import { planArrange, planSameSize } from "./arrange.js";
import { Scene, type SceneItem } from "./interaction.js";

const item = (id: string, abs: Box, extra: Partial<SceneItem> = {}): SceneItem => ({ id, rel: abs, abs, min: { w: 40, h: 30 }, headerH: 20, ...extra });
const scene = () => new Scene([
  item("a", { x: 200, y: 50, w: 80, h: 40 }),
  item("b", { x: 40, y: 200, w: 120, h: 60 }),
  item("c", { x: 300, y: 120, w: 60, h: 100 }),
  item("d", { x: 10, y: 400, w: 50, h: 50 }),
]);

describe("planArrange", () => {
  it("row: left to right by current x, tops at the topmost, a gap between", () => {
    const p = planArrange(scene(), ["a", "b", "c"], "row", 10);
    expect(p.get("b")).toEqual({ x: 40, y: 50 });
    expect(p.get("a")).toEqual({ x: 40 + 120 + 10, y: 50 });
    expect(p.get("c")).toEqual({ x: 40 + 120 + 10 + 80 + 10, y: 50 });
  });
  it("column: top to bottom by current y, lefts at the leftmost", () => {
    const p = planArrange(scene(), ["a", "b", "c"], "column", 10);
    expect(p.get("a")).toEqual({ x: 40, y: 50 });
    expect(p.get("c")).toEqual({ x: 40, y: 50 + 40 + 10 });
    expect(p.get("b")).toEqual({ x: 40, y: 50 + 40 + 10 + 100 + 10 });
  });
  it("grid: about square, cells sized by the widest and tallest", () => {
    const p = planArrange(scene(), ["a", "b", "c", "d"], "grid", 10);
    // reading order: a, c, b, d in 2 columns
    expect(p.get("a")).toEqual({ x: 10, y: 50 });
    expect(p.get("c")).toEqual({ x: 10 + 120 + 10, y: 50 });
    expect(p.get("b")).toEqual({ x: 10, y: 50 + 100 + 10 });
    expect(p.get("d")).toEqual({ x: 10 + 120 + 10, y: 50 + 100 + 10 });
  });
  it("needs two nodes, and skips ports and nodes inside a selected parent", () => {
    expect(planArrange(scene(), ["a"], "row").size).toBe(0);
    const s = new Scene([item("p", { x: 0, y: 0, w: 200, h: 200 }), item("k", { x: 20, y: 40, w: 50, h: 30 }, { parent: "p", rel: { x: 20, y: 40, w: 50, h: 30 } }), item("q", { x: 300, y: 0, w: 50, h: 50 }), item("pt", { x: 190, y: 50, w: 20, h: 20 }, { owner: "p" })]);
    expect([...planArrange(s, ["p", "k", "q", "pt"], "row").keys()].sort()).toEqual(["p", "q"]);
  });
});

describe("planSameSize", () => {
  it("gives every node the largest width and height, keeping the corner", () => {
    const p = planSameSize(scene(), ["a", "b", "c"], "both");
    expect(p.get("a")).toEqual({ x: 200, y: 50, w: 120, h: 100 });
    expect(p.get("b")).toEqual({ x: 40, y: 200, w: 120, h: 100 });
    expect(p.get("c")).toEqual({ x: 300, y: 120, w: 120, h: 100 });
  });
  it("width only and height only leave the other side", () => {
    expect(planSameSize(scene(), ["a", "b"], "width").get("a")).toEqual({ x: 200, y: 50, w: 120, h: 40 });
    expect(planSameSize(scene(), ["a", "b"], "height").get("a")).toEqual({ x: 200, y: 50, w: 80, h: 60 });
  });
  it("keeps ports on the new border", () => {
    const s = new Scene([item("a", { x: 0, y: 0, w: 100, h: 60 }), item("b", { x: 200, y: 0, w: 200, h: 60 }), item("p", { x: 90, y: 20, w: 20, h: 20 }, { owner: "a", rel: { x: 90, y: 20, w: 20, h: 20 } })]);
    const p = planSameSize(s, ["a", "b"], "width");
    expect(p.get("a")!.w).toBe(200);
    expect(p.get("p")!.x).toBe(200 - 10);
  });
  it("needs two nodes and changes nothing when sizes already match", () => {
    expect(planSameSize(scene(), ["a"], "both").size).toBe(0);
    expect(planSameSize(new Scene([item("x", { x: 0, y: 0, w: 50, h: 50 }), item("y", { x: 100, y: 0, w: 50, h: 50 })]), ["x", "y"], "both").size).toBe(0);
  });
});
