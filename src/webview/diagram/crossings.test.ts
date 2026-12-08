import { describe, expect, it } from "vitest";
import { findCrossings, hopsOf, hoppedPath, segmentCrossing } from "./crossings.js";

const P = (x: number, y: number) => ({ x, y });

describe("crossing detection (D147)", () => {
  it("finds a perpendicular crossing", () => {
    expect(segmentCrossing(P(0, 50), P(100, 50), P(40, 0), P(40, 100))).toEqual({ x: 40, y: 50 });
  });
  it("finds an oblique crossing", () => {
    const at = segmentCrossing(P(0, 0), P(100, 100), P(0, 100), P(100, 0))!;
    expect(at.x).toBeCloseTo(50);
    expect(at.y).toBeCloseTo(50);
  });
  it("ignores lines that overlap along a stretch, or are parallel", () => {
    expect(segmentCrossing(P(0, 0), P(100, 0), P(50, 0), P(150, 0))).toBeUndefined();
    expect(segmentCrossing(P(0, 0), P(100, 0), P(0, 10), P(100, 10))).toBeUndefined();
  });
  it("ignores lines that only touch: at an end, or in a T", () => {
    expect(segmentCrossing(P(0, 0), P(100, 0), P(100, 0), P(100, 50))).toBeUndefined();
    expect(segmentCrossing(P(0, 0), P(100, 0), P(50, 0), P(50, 50))).toBeUndefined();
  });
  it("orders a crossing by draw order: the later line is over", () => {
    const routes = new Map([["h", [P(0, 50), P(100, 50)]], ["v", [P(40, 0), P(40, 100)]]]);
    expect(findCrossings(routes)).toMatchObject([{ under: "h", over: "v" }]);
    expect(findCrossings(routes, ["v", "h"])).toMatchObject([{ under: "v", over: "h" }]);
  });
  it("keeps hops clear of line ends, labels and each other", () => {
    const routes = new Map([["a", [P(0, 50), P(100, 50)]], ["b", [P(40, 0), P(40, 100)]], ["c", [P(98, 47), P(98, 100)]]]);
    const list = findCrossings(routes);
    expect(list).toHaveLength(2);
    expect([...hopsOf(list, routes).keys()]).toEqual(["b"]);
    expect(hopsOf(list, routes, [{ x: 30, y: 40, w: 20, h: 20 }]).size).toBe(0);
  });
  it("draws the hop as an arc on the line that is over", () => {
    const routes = new Map([["h", [P(0, 50), P(100, 50)]], ["v", [P(40, 0), P(40, 100)]]]);
    const hops = hopsOf(findCrossings(routes), routes).get("v")!;
    const d = hoppedPath(routes.get("v")!, hops);
    expect(d).toContain("A3,3");
    expect(d.startsWith("M40,0")).toBe(true);
  });
});
