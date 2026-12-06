import { describe, expect, it } from "vitest";
import { addLoopPoint, lassoSelect, pointInPolygon, polygonIntersectsEllipse, polygonIntersectsPolyline, polygonIntersectsRect, segmentsIntersect } from "./lasso.js";

const sq = (x: number, y: number, s: number) => [{ x, y }, { x: x + s, y }, { x: x + s, y: y + s }, { x, y: y + s }];

describe("lasso hit tests", () => {
  it("point in polygon and segment crossing", () => {
    expect(pointInPolygon({ x: 5, y: 5 }, sq(0, 0, 10))).toBe(true);
    expect(pointInPolygon({ x: 15, y: 5 }, sq(0, 0, 10))).toBe(false);
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toBe(true);
    expect(segmentsIntersect({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 5, y: 0 }, { x: 6, y: 1 })).toBe(false);
  });

  it("a rectangle is selected when the loop overlaps it, contains it, or lies inside it; not when apart", () => {
    const r = { x: 20, y: 20, w: 40, h: 40 };
    expect(polygonIntersectsRect(sq(0, 0, 30), r)).toBe(true); // overlaps a corner
    expect(polygonIntersectsRect(sq(0, 0, 100), r)).toBe(true); // contains it
    expect(polygonIntersectsRect(sq(30, 30, 5), r)).toBe(true); // inside it
    expect(polygonIntersectsRect([{ x: 0, y: 40 }, { x: 100, y: 38 }, { x: 100, y: 42 }], r)).toBe(true); // a thin sliver across it
    expect(polygonIntersectsRect(sq(70, 70, 10), r)).toBe(false);
    expect(polygonIntersectsRect([{ x: 0, y: 0 }, { x: 5, y: 5 }], r)).toBe(false); // not a loop
  });

  it("an ellipse is not reached at the corner of its bounding box", () => {
    const e = { x: 0, y: 0, w: 100, h: 60 };
    expect(polygonIntersectsEllipse(sq(-20, -20, 22), e)).toBe(false); // only the corner of the box
    expect(polygonIntersectsEllipse(sq(40, 20, 10), e)).toBe(true);
    expect(polygonIntersectsEllipse(sq(-10, 20, 15), e)).toBe(true); // touches the left tip
    expect(polygonIntersectsEllipse(sq(-50, -50, 300), e)).toBe(true);
  });

  it("a line is selected when a point or a segment of its route meets the loop", () => {
    const route = [{ x: 0, y: 50 }, { x: 100, y: 50 }];
    expect(polygonIntersectsPolyline(sq(40, 40, 20), route)).toBe(true); // a segment crosses
    expect(polygonIntersectsPolyline(sq(-10, 40, 20), route)).toBe(true); // an end point inside
    expect(polygonIntersectsPolyline(sq(40, 0, 20), route)).toBe(false);
    expect(polygonIntersectsPolyline(sq(40, 40, 20), [])).toBe(false);
  });

  it("lassoSelect returns the touched nodes (by shape) and lines", () => {
    const nodes = [
      { id: "a", box: { x: 0, y: 0, w: 40, h: 40 } },
      { id: "b", box: { x: 200, y: 0, w: 40, h: 40 } },
      { id: "u", box: { x: 0, y: 100, w: 100, h: 60 }, shape: "ellipse" as const },
    ];
    const edges = [{ id: "e1", points: [{ x: 40, y: 20 }, { x: 200, y: 20 }] }, { id: "e2", points: [{ x: 300, y: 0 }, { x: 300, y: 50 }] }];
    expect(lassoSelect(sq(30, -10, 50), nodes, edges)).toEqual({ nodes: ["a"], edges: ["e1"] });
    expect(lassoSelect(sq(-20, 80, 20), nodes, edges)).toEqual({ nodes: [], edges: [] }); // the corner of the ellipse's box
    expect(lassoSelect(sq(-10, -10, 400), nodes, edges).nodes).toEqual(["a", "b", "u"]);
  });

  it("collects loop points at a minimum spacing", () => {
    const loop: { x: number; y: number }[] = [];
    expect(addLoopPoint(loop, { x: 0, y: 0 }, 3)).toBe(true);
    expect(addLoopPoint(loop, { x: 1, y: 1 }, 3)).toBe(false);
    expect(addLoopPoint(loop, { x: 5, y: 0 }, 3)).toBe(true);
    expect(loop).toHaveLength(2);
  });
});
