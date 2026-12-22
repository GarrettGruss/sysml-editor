import { describe, expect, it } from "vitest";
import { applyAction, clampZoom, fitView, keyAction, MAX_ZOOM, MIN_ZOOM, pinchView, viewBoxOf, wheelView, zoomAt } from "./view.js";

const canvas = { w: 800, h: 600 };

describe("viewer view maths", () => {
  it("zoomAt keeps the point under the pointer fixed", () => {
    const v = { x: 10, y: 20, k: 1 };
    const z = zoomAt(v, 2, 300, 200);
    expect((300 - z.x) / z.k).toBeCloseTo((300 - v.x) / v.k);
    expect((200 - z.y) / z.k).toBeCloseTo((200 - v.y) / v.k);
  });
  it("clamps zoom", () => {
    expect(clampZoom(100)).toBe(MAX_ZOOM);
    expect(clampZoom(0)).toBe(MIN_ZOOM);
    expect(zoomAt({ x: 0, y: 0, k: MAX_ZOOM }, 2, 0, 0).k).toBe(MAX_ZOOM);
  });
  it("fit shows all content centred and never enlarges", () => {
    const small = fitView({ x: 0, y: 0, w: 100, h: 100 }, canvas);
    expect(small.k).toBe(1);
    const big = fitView({ x: 100, y: 50, w: 4000, h: 1000 }, canvas);
    expect(big.k).toBeLessThan(0.25);
    expect(100 * big.k + big.x).toBeGreaterThanOrEqual(0);
    expect((100 + 4000) * big.k + big.x).toBeLessThanOrEqual(canvas.w);
  });
  it("viewBox is the canvas region seen", () => {
    expect(viewBoxOf({ x: 100, y: 50, k: 2 }, canvas)).toBe("-50 -25 400 300");
  });
  it("keys: arrows pan, + - zoom, 0 fits, others and modified keys do nothing", () => {
    expect(keyAction({ key: "ArrowLeft" })).toMatchObject({ type: "pan", dx: 40, dy: 0 });
    expect(keyAction({ key: "ArrowDown", shiftKey: true })).toMatchObject({ type: "pan", dy: -160 });
    expect(keyAction({ key: "+" })).toMatchObject({ type: "zoom" });
    expect(keyAction({ key: "-" })).toMatchObject({ type: "zoom" });
    expect(keyAction({ key: "0" })).toEqual({ type: "fit" });
    expect(keyAction({ key: "Delete" })).toBeUndefined();
    expect(keyAction({ key: "0", ctrlKey: true })).toBeUndefined();
  });
  it("actions change only the view", () => {
    const v = { x: 0, y: 0, k: 1 };
    expect(applyAction(v, { type: "pan", dx: 5, dy: 6 }, canvas, { x: 0, y: 0, w: 10, h: 10 })).toEqual({ x: 5, y: 6, k: 1 });
    expect(applyAction(v, { type: "zoom", factor: 2 }, canvas, { x: 0, y: 0, w: 10, h: 10 }).k).toBe(2);
  });
  it("wheel in and out by the same delta cancels", () => {
    const v = { x: 3, y: 4, k: 1 };
    const z = wheelView(wheelView(v, -100, 50, 60), 100, 50, 60);
    expect(z.k).toBeCloseTo(1);
    expect(z.x).toBeCloseTo(3);
  });
  it("pinch spreading zooms in and follows the midpoint", () => {
    const z = pinchView({ x: 0, y: 0, k: 1 }, { x1: 100, y1: 100, x2: 200, y2: 100 }, { x1: 50, y1: 100, x2: 250, y2: 100 });
    expect(z.k).toBeCloseTo(2);
    const moved = pinchView({ x: 0, y: 0, k: 1 }, { x1: 100, y1: 100, x2: 200, y2: 100 }, { x1: 110, y1: 120, x2: 210, y2: 120 });
    expect(moved).toMatchObject({ k: 1, x: 10, y: 20 });
  });
});
