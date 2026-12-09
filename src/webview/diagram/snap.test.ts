import { describe, expect, it } from "vitest";
import type { Box, Pt } from "./geometry.js";
import { hasFixedSnaps, middleSnap, nearestSnap, onOutline, onSnap, pickSides, putEnd, snapPointsOf, snapShapeOf } from "./snap.js";
import { keepSnapPoints, moveEndToSnap, snapRouteEnds } from "./route-edit.js";

const box: Box = { x: 100, y: 100, w: 120, h: 80 };
const orth = (pts: readonly Pt[]) => pts.every((p, i) => i === 0 || Math.abs(p.x - pts[i - 1]!.x) < 0.01 || Math.abs(p.y - pts[i - 1]!.y) < 0.01);

describe("snap points per shape (D145)", () => {
  it("a decide or merge diamond has its four vertices", () => {
    const pts = snapPointsOf("decision", { x: 0, y: 0, w: 40, h: 40 });
    expect(pts.map((p) => [p.side, p.at.x, p.at.y])).toEqual([["U", 20, 0], ["R", 40, 20], ["D", 20, 40], ["L", 0, 20]]);
    expect(hasFixedSnaps("decision")).toBe(true);
  });

  it("ellipses and circles have the four quadrant points on the outline", () => {
    for (const shape of ["usecase", "start", "done"]) {
      const pts = snapPointsOf(shape, box);
      expect(pts).toHaveLength(4);
      for (const p of pts) expect(onOutline(shape, box, p.at)).toBe(true);
      expect(middleSnap(shape, box, "R").at).toEqual({ x: 220, y: 140 });
    }
  });

  it("a rectangle has the middle of each side and evenly spaced points on long sides", () => {
    const small = snapPointsOf("action", { x: 0, y: 0, w: 50, h: 50 });
    expect(small).toHaveLength(4);
    const wide = snapPointsOf("action", { x: 0, y: 0, w: 200, h: 50 });
    const top = wide.filter((p) => p.side === "U").map((p) => p.at.x);
    expect(top).toHaveLength(5);
    expect(top[2]).toBe(100);
    expect(top[1]! - top[0]!).toBeCloseTo(top[2]! - top[1]!);
    expect(wide.filter((p) => p.side === "L")).toHaveLength(1);
    expect(snapShapeOf("action")).toBe("rect");
  });

  it("a fork bar has points along its long sides only", () => {
    const pts = snapPointsOf("fork", { x: 0, y: 0, w: 120, h: 8 });
    expect(pts.filter((p) => p.side === "U").length).toBe(4);
    expect(pts.filter((p) => p.side === "D").length).toBe(4);
    expect(pts.filter((p) => p.side === "L" || p.side === "R")).toHaveLength(2);
  });

  it("nearestSnap picks the closest point, within a reach", () => {
    expect(nearestSnap("decision", box, { x: 215, y: 120 })?.side).toBe("R");
    expect(nearestSnap("decision", box, { x: 150, y: 100 }, 3)).toBeUndefined();
    expect(onSnap("decision", box, { x: 160, y: 100 })).toBe(true);
  });
});

describe("choosing sides (D146)", () => {
  const diamond: Box = { x: 200, y: 200, w: 40, h: 40 };
  it("two branches leave opposite vertices, the incoming line a remaining one", () => {
    const sides = pickSides("decision", diamond, [
      { id: "in", outgoing: false, toward: { x: 40, y: 220 } },
      { id: "a", outgoing: true, toward: { x: 400, y: 100 } },
      { id: "b", outgoing: true, toward: { x: 400, y: 340 } },
    ]);
    expect(sides.get("in")).toBe("L");
    expect(sides.get("a")).toBe("U");
    expect(sides.get("b")).toBe("D");
  });

  it("two branches to targets on one side still take opposite vertices", () => {
    const sides = pickSides("decision", diamond, [
      { id: "in", outgoing: false, toward: { x: 220, y: 40 } },
      { id: "a", outgoing: true, toward: { x: 100, y: 400 } },
      { id: "b", outgoing: true, toward: { x: 340, y: 400 } },
    ]);
    expect(sides.get("in")).toBe("U");
    expect(sides.get("a")).toBe("L");
    expect(sides.get("b")).toBe("R");
  });

  it("three branches use distinct vertices before sharing one", () => {
    const sides = pickSides("decision", diamond, [
      { id: "in", outgoing: false, toward: { x: 0, y: 220 } },
      ...[100, 220, 340].map((y, i) => ({ id: `o${i}`, outgoing: true, toward: { x: 500, y } })),
    ]);
    expect(new Set(sides.values()).size).toBe(4);
  });

  it("a merge puts its two incoming alternatives on opposite vertices", () => {
    const sides = pickSides("decision", diamond, [
      { id: "a", outgoing: false, toward: { x: 100, y: 100 } },
      { id: "b", outgoing: false, toward: { x: 100, y: 340 } },
      { id: "out", outgoing: true, toward: { x: 500, y: 220 } },
    ]);
    expect(sides.get("a")).toBe("U");
    expect(sides.get("b")).toBe("D");
    expect(sides.get("out")).toBe("R");
  });

  it("an end with a stored side keeps it", () => {
    const sides = pickSides("decision", diamond, [{ id: "a", outgoing: true, toward: { x: 500, y: 220 }, fixed: "U" }]);
    expect(sides.get("a")).toBe("U");
  });
});

describe("putEnd keeps the route orthogonal", () => {
  it("moves a horizontal end onto the snap point and the neighbour with it", () => {
    const r = putEnd([{ x: 220, y: 120 }, { x: 260, y: 120 }, { x: 260, y: 40 }, { x: 300, y: 40 }], true, { x: 220, y: 140 }, "R");
    expect(r[0]).toEqual({ x: 220, y: 140 });
    expect(orth(r)).toBe(true);
    expect(r.at(-1)).toEqual({ x: 300, y: 40 });
  });

  it("a straight line between two ends gets a jog", () => {
    const r = putEnd([{ x: 220, y: 120 }, { x: 300, y: 120 }], true, { x: 220, y: 140 }, "R");
    expect(r[0]).toEqual({ x: 220, y: 140 });
    expect(orth(r)).toBe(true);
    expect(r.at(-1)).toEqual({ x: 300, y: 120 });
  });

  it("an end that must leave another way gets a stub", () => {
    const r = putEnd([{ x: 160, y: 100 }, { x: 160, y: 40 }, { x: 300, y: 40 }], true, { x: 220, y: 140 }, "R");
    expect(r[0]).toEqual({ x: 220, y: 140 });
    expect(r[1]!.x).toBeGreaterThan(220);
    expect(orth(r)).toBe(true);
  });
});

describe("dragging a line end snaps it (D146)", () => {
  const a: Box = { x: 0, y: 0, w: 200, h: 60 }, b: Box = { x: 300, y: 0, w: 120, h: 60 };
  const route: Pt[] = [{ x: 200, y: 22 }, { x: 300, y: 22 }];

  it("moves an end on a rectangle to the nearest snap point and reports it", () => {
    const r = snapRouteEnds(route, { shape: "action", box: a }, { shape: "action", box: b });
    expect(r.pts[0]).toEqual({ x: 200, y: 30 });
    expect(r.snap.src).toEqual({ side: "R", index: 0 });
    expect(r.snap.tgt?.side).toBe("L");
    expect(orth(r.pts)).toBe(true);
  });

  it("Alt leaves an end on a rectangle free", () => {
    const r = snapRouteEnds(route, { shape: "action", box: a }, { shape: "action", box: b }, true);
    expect(r.pts[0]).toEqual({ x: 200, y: 22 });
    expect(r.snap.src).toBeUndefined();
  });

  it("an end the drag did not move keeps its place", () => {
    const r = snapRouteEnds(route, { shape: "action", box: a }, { shape: "action", box: b }, false, route);
    expect(r.pts).toEqual(route);
    expect(r.snap).toEqual({});
  });

  it("an end on a diamond always snaps to a vertex", () => {
    const d: Box = { x: 160, y: 0, w: 40, h: 40 };
    const r = snapRouteEnds([{ x: 200, y: 5 }, { x: 300, y: 5 }], { shape: "decision", box: d }, { shape: "action", box: b }, true);
    expect(r.pts[0]).toEqual({ x: 200, y: 20 });
  });
});

describe("a moved decide node keeps its lines on its vertices (D146)", () => {
  it("re-snaps an adjusted route to the vertex it was on", () => {
    const was: Box = { x: 100, y: 100, w: 40, h: 40 }, now: Box = { x: 100, y: 180, w: 40, h: 40 };
    const tgt: Box = { x: 300, y: 100, w: 100, h: 50 };
    const old = [{ x: 140, y: 120 }, { x: 220, y: 120 }, { x: 220, y: 125 }, { x: 300, y: 125 }];
    const adjusted = [{ x: 140, y: 130 }, { x: 220, y: 130 }, { x: 220, y: 125 }, { x: 300, y: 125 }];
    const r = keepSnapPoints(old, adjusted, { shape: "decision", box: now, was }, { shape: "action", box: tgt, was: tgt });
    expect(r[0]).toEqual({ x: 140, y: 200 });
    expect(orth(r)).toBe(true);
  });
});

describe("dropping a line end on its own node (UAT)", () => {
  const a: Box = { x: 0, y: 0, w: 200, h: 120 }, b: Box = { x: 300, y: 0, w: 120, h: 120 };
  const route: Pt[] = [{ x: 200, y: 60 }, { x: 300, y: 60 }];

  it("moves the end to the snap point nearest the pointer and reports it", () => {
    const up = moveEndToSnap(route, true, { shape: "action", box: a }, b, { x: 198, y: 10 });
    const down = moveEndToSnap(route, true, { shape: "action", box: a }, b, { x: 198, y: 110 });
    expect(up && down).toBeTruthy();
    expect(up!.pts[0]!.y).toBeLessThan(down!.pts[0]!.y);
    expect(up!.snap.side).toBe("R");
    expect(up!.snap.index).not.toBe(down!.snap.index);
    expect(orth(up!.pts)).toBe(true);
  });

  it("moves a target end, and an end on a diamond", () => {
    const t = moveEndToSnap(route, false, { shape: "action", box: b }, a, { x: 302, y: 10 });
    expect(t, "target").toBeTruthy(); expect(t!.snap.side).toBe("L");
    expect(t!.pts[t!.pts.length - 1]!.x).toBe(300);
    const d = moveEndToSnap([{ x: 100, y: 0 }, { x: 100, y: -50 }, { x: 360, y: -50 }, { x: 360, y: 0 }], true, { shape: "decision", box: a }, b, { x: 200, y: 50 });
    expect(d, "diamond").toBeTruthy();
    expect(d!.snap.side).toBe("R");
  });
});
