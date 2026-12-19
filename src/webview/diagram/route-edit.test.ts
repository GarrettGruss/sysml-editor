import { describe, expect, it } from "vitest";
import { adjustRoute, staleRoute, repairRoute, addBend, dragBend, dragSegment, isSimple, simplify, routeHandleAt, routeHandles, segmentAt } from "./route-edit.js";
import { isOrthogonal, routeFits } from "./routing.js";

const A = { x: 0, y: 0, w: 100, h: 60 };
const B = { x: 300, y: 100, w: 100, h: 60 };
// A's right border at y=30 -> right 150 -> down to y=130 -> B's left border.
const Z = [{ x: 100, y: 30 }, { x: 200, y: 30 }, { x: 200, y: 130 }, { x: 300, y: 130 }];

describe("dragSegment", () => {
  it("moves a middle segment sideways and stretches its neighbours", () => {
    const r = dragSegment(Z, 1, 40, A, B);
    expect(r).toEqual([{ x: 100, y: 30 }, { x: 240, y: 30 }, { x: 240, y: 130 }, { x: 300, y: 130 }]);
    expect(isOrthogonal(r)).toBe(true);
    expect(routeFits(r, A, B)).toBe(true);
  });
  it("moves an end segment along the border while it stays on it", () => {
    const r = dragSegment(Z, 0, 20, A, B);
    expect(r[0]).toEqual({ x: 100, y: 50 });
    expect(routeFits(r, A, B)).toBe(true);
  });
  it("goes around the node when an end segment is dragged past its edge", () => {
    const r = dragSegment(Z, 0, -60, A, B);
    expect(r[0]).toEqual({ x: 100, y: 30 });
    expect(r.length).toBeGreaterThan(Z.length);
    expect(isOrthogonal(r)).toBe(true);
    expect(routeFits(r, A, B)).toBe(true);
    expect(r.some((p) => p.y === -30)).toBe(true);
    // it leaves the border horizontally first
    expect(r[1]!.y).toBe(30);
    expect(r[1]!.x).toBeGreaterThan(100);
  });
  it("does the same at the target end", () => {
    const r = dragSegment(Z, 2, 100, A, B);
    expect(r[r.length - 1]).toEqual({ x: 300, y: 130 });
    expect(isOrthogonal(r)).toBe(true);
    expect(routeFits(r, A, B)).toBe(true);
    expect(r.some((p) => p.y === 230)).toBe(true);
  });
  it("removes bends that become collinear", () => {
    // dragging the middle segment back in line with the end segments: 2 bends vanish
    const r = dragSegment(Z, 1, 0, A, B);
    expect(r).toEqual(Z);
    const straight = [{ x: 100, y: 30 }, { x: 200, y: 30 }, { x: 200, y: 50 }, { x: 300, y: 50 }];
    const B2 = { x: 300, y: 20, w: 100, h: 60 };
    expect(dragSegment(straight, 2, -20, A, B2)).toEqual([{ x: 100, y: 30 }, { x: 300, y: 30 }]);
  });
  it("moves a single-segment route and adds stubs at both ends when it leaves the borders", () => {
    const line = [{ x: 100, y: 30 }, { x: 300, y: 30 }];
    const B3 = { x: 300, y: 0, w: 100, h: 60 };
    const r = dragSegment(line, 0, -80, A, B3);
    expect(isOrthogonal(r)).toBe(true);
    expect(routeFits(r, A, B3)).toBe(true);
    expect(r).toHaveLength(6);
  });
});

describe("dragBend", () => {
  it("moves a corner in both directions", () => {
    const r = dragBend(Z, 1, 30, 10, A, B);
    expect(isOrthogonal(r)).toBe(true);
    expect(r).toEqual([{ x: 100, y: 40 }, { x: 230, y: 40 }, { x: 230, y: 130 }, { x: 300, y: 130 }]);
  });
});

describe("addBend", () => {
  it("steps the rest of a straight segment aside, orthogonally", () => {
    const line = [{ x: 100, y: 30 }, { x: 300, y: 30 }];
    const B3 = { x: 300, y: 0, w: 100, h: 60 };
    const r = addBend(line, { x: 200, y: 32 }, A, B3)!;
    expect(r).toEqual([{ x: 100, y: 30 }, { x: 200, y: 30 }, { x: 200, y: 46 }, { x: 300, y: 46 }]);
    expect(isOrthogonal(r)).toBe(true);
  });
  it("adds to the middle of a long inner segment", () => {
    const r = addBend(Z, { x: 200, y: 80 }, A, B)!;
    expect(r.length).toBe(Z.length + 2);
    expect(isOrthogonal(r)).toBe(true);
  });
});

describe("handles", () => {
  it("has a bend handle per inner point and a handle in the middle of every segment", () => {
    const h = routeHandles(Z);
    expect(h.filter((x) => x.kind === "bend")).toHaveLength(2);
    expect(h.filter((x) => x.kind === "segment").map((x) => x.at)).toEqual([{ x: 150, y: 30 }, { x: 200, y: 80 }, { x: 250, y: 130 }]);
    expect(routeHandleAt(Z, { x: 201, y: 31 }, 6)?.kind).toBe("bend");
    expect(routeHandleAt(Z, { x: 151, y: 31 }, 6)).toMatchObject({ kind: "segment", index: 0 });
    expect(routeHandleAt(Z, { x: 0, y: 0 }, 6)).toBeUndefined();
  });
  it("finds the segment nearest a point", () => {
    expect(segmentAt(Z, { x: 202, y: 90 }, 5)?.index).toBe(1);
    expect(segmentAt(Z, { x: 500, y: 500 }, 5)).toBeUndefined();
  });
});

describe("repairRoute", () => {
  const A2 = { x: 0, y: 0, w: 100, h: 60 };
  const B2 = { x: 300, y: 100, w: 100, h: 60 };
  it("keeps interior bends and slides the end along the border", () => {
    const moved = { ...B2, y: 120 };
    const r = repairRoute(Z, A2, moved)!;
    expect(r).toBeDefined();
    expect(r.slice(0, 3)).toEqual(Z.slice(0, 3));
    expect(r[r.length - 1]).toEqual({ x: 300, y: 130 });
    expect(isOrthogonal(r)).toBe(true);
  });
  it("adds a bend when the end segment's line no longer meets the node", () => {
    const moved = { ...B2, y: 300 };
    const r = repairRoute(Z, A2, moved)!;
    expect(r).toBeDefined();
    expect(r.length).toBeGreaterThan(Z.length);
    expect(isOrthogonal(r)).toBe(true);
    expect(routeFits(r, A2, moved)).toBe(true);
    expect(r[1]).toEqual(Z[1]);
  });
  it("gives up when the route would cross an end node", () => {
    expect(repairRoute(Z, A2, { x: 120, y: 0, w: 200, h: 300 })).toBeUndefined();
    expect(repairRoute(Z.slice(0, 2), A2, B2)).toBeUndefined();
  });
});

describe("robustness", () => {
  const A3 = { x: 0, y: 0, w: 100, h: 60 };
  const B3 = { x: 300, y: 100, w: 100, h: 60 };
  it("leaves a zero-length segment alone", () => {
    const r = dragSegment([{ x: 100, y: 30 }, { x: 100, y: 30 }, { x: 200, y: 30 }, { x: 200, y: 130 }, { x: 300, y: 130 }], 0, 20, A3, B3);
    expect(isOrthogonal(r)).toBe(true);
  });
  it("gives a full stub when the end segment has no length", () => {
    const r = dragSegment([{ x: 100, y: 30 }, { x: 100.5, y: 30 }, { x: 100.5, y: 130 }, { x: 300, y: 130 }], 0, -90, A3, B3);
    expect(isOrthogonal(r)).toBe(true);
    expect(routeFits(r, A3, B3)).toBe(true);
  });
  it("repairs a route whose first bend lies over the moved node", () => {
    const route = [{ x: 100, y: 30 }, { x: 200, y: 30 }, { x: 200, y: 130 }, { x: 300, y: 130 }];
    const moved = { x: 150, y: -40, w: 100, h: 60 }; // now covers the first bend's column from above
    const r = repairRoute(route, moved, B3)!;
    expect(r).toBeDefined();
    expect(isOrthogonal(r)).toBe(true);
    expect(routeFits(r, moved, B3)).toBe(true);
  });
  it("adjustRoute translates when both ends moved alike and otherwise repairs or gives up", () => {
    const route = [{ x: 100, y: 30 }, { x: 200, y: 30 }, { x: 200, y: 130 }, { x: 300, y: 130 }];
    const t = adjustRoute(route, A3, B3, { ...A3, x: 10, y: 20 }, { ...B3, x: 310, y: 120 })!;
    expect(t[0]).toEqual({ x: 110, y: 50 });
    expect(adjustRoute(route, A3, B3, A3, { x: 120, y: 0, w: 200, h: 300 })).toBeUndefined();
    expect(adjustRoute(route, A3, B3, A3, B3)).toEqual(route);
  });
});

describe("drag around nodes (test to Packaged)", () => {
  // `test` sits left of `Packaged`; the route leaves test's right side, runs down and enters Packaged's left side.
  const T = { x: 0, y: 0, w: 120, h: 80 };
  const P = { x: 320, y: 140, w: 140, h: 80 };
  const R = [{ x: 120, y: 40 }, { x: 220, y: 40 }, { x: 220, y: 180 }, { x: 320, y: 180 }];
  it("routes around the side of test when a vertical segment is dragged back past it", () => {
    const r = dragSegment(R, 1, -300, T, P);
    expect(routeFits(r, T, P)).toBe(true);
    expect(isSimple(r)).toBe(true);
    expect(r).not.toEqual(R);
    expect(r[0]!.x).toBe(0);
  });
  it("routes around when the horizontal end segment is dragged below test", () => {
    const r = dragSegment(R, 0, 120, T, P);
    expect(routeFits(r, T, P)).toBe(true);
    expect(isSimple(r)).toBe(true);
    expect(r).not.toEqual(R);
  });
  it("flips the corner without extra segments when it is dragged beside the end node", () => {
    for (const [dx, dy] of [[-150, 90], [-180, 130], [-120, 60], [-100, 200]] as const) {
      const r = dragBend(R, 2, dx, dy, T, P);
      expect(routeFits(r, T, P)).toBe(true);
      expect(isSimple(r)).toBe(true);
      expect(r.length).toBeLessThanOrEqual(6);
    }
    const r = dragBend(R, 1, -150, 90, T, P);
    expect(routeFits(r, T, P)).toBe(true);
    expect(isSimple(r)).toBe(true);
    expect(r.length).toBeLessThanOrEqual(5);
  });
  it("simplify cuts loops and spikes", () => {
    const loop = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 50, y: 50 }, { x: 50, y: -50 }, { x: 200, y: -50 }];
    const s = simplify(loop);
    expect(isSimple(s)).toBe(true);
    expect(s.length).toBeLessThan(loop.length);
  });
});

describe("exact routes", () => {
  const T = { x: 0, y: 0, w: 120, h: 80 };
  const P = { x: 320, y: 140, w: 140, h: 80 };
  const R = [{ x: 120, y: 40 }, { x: 220, y: 40 }, { x: 220, y: 180 }, { x: 320, y: 180 }];
  it("segment dragged past the node: leaves its left side and runs around", () => {
    expect(dragSegment(R, 1, -300, T, P)).toEqual([{ x: 0, y: 40 }, { x: -80, y: 40 }, { x: -80, y: 180 }, { x: 320, y: 180 }]);
  });
  it("bend dragged beside the node: leaves through the bottom, three points", () => {
    expect(dragBend(R, 1, -150, 90, T, P)).toEqual([{ x: 70, y: 80 }, { x: 70, y: 180 }, { x: 320, y: 180 }]);
  });
  it("a loop is cut at its crossing", () => {
    const loop = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 50, y: 50 }, { x: 50, y: -50 }, { x: 200, y: -50 }];
    expect(simplify(loop)).toEqual([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: -50 }, { x: 200, y: -50 }]);
  });
  it("a route running back over itself is not simple and is simplified", () => {
    const ov = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 10 }, { x: 50, y: 10 }, { x: 50, y: 0 }, { x: 150, y: 0 }];
    expect(isSimple(ov)).toBe(false);
    expect(simplify(ov)).toEqual([{ x: 0, y: 0 }, { x: 150, y: 0 }]);
    expect(isSimple([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 10 }, { x: 50, y: 10 }])).toBe(true);
  });
});

describe("staleRoute (#770)", () => {
  const vm = { nodes: [{ id: "f", shape: "frame" }, { id: "a", shape: "state", parent: "f" }, { id: "b", shape: "state", parent: "f" }, { id: "c", shape: "state", parent: "f" }] } as never;
  const boxes = new Map([["f", { x: 0, y: 0, w: 500, h: 300 }], ["a", { x: 20, y: 20, w: 80, h: 40 }], ["b", { x: 300, y: 200, w: 80, h: 40 }], ["c", { x: 150, y: 100, w: 80, h: 40 }]]);
  const e = { source: "a", target: "b" };
  it("keeps a route inside the frame that touches no other node", () => {
    expect(staleRoute(vm, e, [{ x: 100, y: 40 }, { x: 340, y: 40 }, { x: 340, y: 200 }], boxes)).toBe(false);
  });
  it("is stale when it leaves the frame", () => {
    expect(staleRoute(vm, e, [{ x: 100, y: 40 }, { x: 560, y: 40 }, { x: 560, y: 220 }, { x: 380, y: 220 }], boxes)).toBe(true);
  });
  it("is stale when it runs through another node", () => {
    expect(staleRoute(vm, e, [{ x: 100, y: 40 }, { x: 190, y: 40 }, { x: 190, y: 220 }, { x: 300, y: 220 }], boxes)).toBe(true);
  });
});
