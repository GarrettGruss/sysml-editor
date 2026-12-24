import { describe, expect, it } from "vitest";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { applyAutoLayout, applyBoxPatches, applyEdgeLayout } from "./edits.js";
import { layoutSaid, routesSaid } from "./layout-routes.js";
import type { ViewModel } from "./view-model.js";

const nodes = [{ id: "n1", ref: "P::C", x: 100, y: 100, w: 400, h: 300 }, { id: "n2", ref: "P::C::a", parent: "n1", x: 20, y: 40, w: 100, h: 60 }, { id: "n3", ref: "P::C::b", parent: "n1", x: 260, y: 40, w: 100, h: 60 }];
const route = [{ x: 220, y: 170 }, { x: 360, y: 170 }];
const doc = (extra: object = {}): DiagramDocument => ({ version: 1, kind: "general", root: "P::C", sources: [], nodes, edges: [{ id: "e1", ref: "P::C::l", source: "n2", target: "n3", ...extra }] });
const hand = doc({ points: route, byHand: true });

describe("the mark of a route drawn by hand (#1073)", () => {
  it("is set by a hand edit and not by a patch without it", () => {
    expect(applyEdgeLayout(doc(), [{ id: "e1", points: route, byHand: true }])!.edges[0]!.byHand).toBe(true);
    expect(applyEdgeLayout(doc(), [{ id: "e1", points: route }])!.edges[0]!.byHand).toBeUndefined();
    expect(applyEdgeLayout(doc(), [{ id: "e1", label: { dx: 1, dy: 2 } }])!.edges[0]!.byHand).toBeUndefined();
  });
  it("is removed by Reset Route, and a route that is automatic again", () => {
    const reset = applyEdgeLayout(hand, [{ id: "e1", points: null, label: null, snap: null, byHand: false }])!;
    expect(reset.edges[0]!.points).toBeUndefined();
    expect("byHand" in reset.edges[0]!).toBe(false);
    expect("byHand" in applyEdgeLayout(hand, [{ id: "e1", points: route, byHand: false }])!.edges[0]!).toBe(false);
  });
  it("stays with the line when an end node moves, and goes with the route that is dropped", () => {
    expect(applyBoxPatches(hand, [{ id: "n1", x: 140, y: 124 }])!.edges[0]).toMatchObject({ byHand: true, points: [{ x: 260, y: 194 }, { x: 400, y: 194 }] });
    expect(applyBoxPatches(hand, [{ id: "n3", x: 300, y: 40 }], { routes: [{ id: "e1", points: [{ x: 220, y: 170 }, { x: 400, y: 170 }] }] })!.edges[0]!.byHand).toBe(true);
    const gone = applyBoxPatches(hand, [{ id: "n3", x: 300, y: 40 }], { drop: ["e1"] })!;
    expect(gone.edges[0]!.points).toBeUndefined();
    expect("byHand" in gone.edges[0]!).toBe(false);
  });
  it("is kept by Auto Layout for the lines it kept, and taken from the others", () => {
    const moved = [{ x: 1, y: 1 }, { x: 9, y: 1 }];
    const keptOne = applyAutoLayout(hand, [], [{ id: "e1", points: moved }], [], undefined, ["e1"])!;
    expect(keptOne.edges[0]).toMatchObject({ byHand: true, points: moved });
    const drawnAgain = applyAutoLayout(hand, [], [{ id: "e1", points: moved }])!;
    expect(drawnAgain.edges[0]!.points).toEqual(moved);
    expect("byHand" in drawnAgain.edges[0]!).toBe(false);
    const none = applyAutoLayout(hand, [], [])!;
    expect("byHand" in none.edges[0]! || "points" in none.edges[0]!).toBe(false);
  });
  it("is kept on a derived line the same way", () => {
    const id = "d:specialization:a:b", vm = { edges: [{ id, derived: true }] } as unknown as ViewModel;
    const r = applyEdgeLayout(doc(), [{ id, points: route, byHand: true }], vm)!;
    expect(r.derivedEdges).toEqual({ [id]: { points: route, byHand: true } });
    const moved = [{ x: 1, y: 1 }, { x: 9, y: 1 }];
    expect(applyAutoLayout(r, [], [{ id, points: moved }], [], undefined, [id])!.derivedEdges).toEqual({ [id]: { points: moved, byHand: true } });
    expect(applyAutoLayout(r, [], [{ id, points: moved }])!.derivedEdges).toEqual({ [id]: { points: moved } });
    expect("derivedEdges" in applyEdgeLayout(r, [{ id, points: null, byHand: false }], vm)!).toBe(false);
  });
  it("is written in the file, which stays valid without it and is read back with it", () => {
    const back = parseDiagram(serializeDiagram(hand));
    expect(back.ok && back.doc.edges[0]!.byHand).toBe(true);
    expect(serializeDiagram(doc({ points: route }))).not.toContain("byHand");
    // A reader that does not know the key keeps it with the line it belongs to (the key is an unknown one to it).
    const text = JSON.stringify({ ...hand, edges: [{ ...hand.edges[0], futureKey: 1 }] });
    const again = parseDiagram(text);
    expect(again.ok && serializeDiagram(again.doc)).toContain("futureKey");
  });
});

describe("what a layout says about the lines routed by hand (#1073)", () => {
  it("says nothing when there were none, and counts both when there were", () => {
    expect(routesSaid(undefined)).toBeUndefined();
    expect(routesSaid({ routesKept: 0, routesRedrawn: 0 })).toBeUndefined();
    expect(routesSaid({ routesKept: 2, routesRedrawn: 0 })).toBe("Auto-layout kept 2 lines that you routed by hand.");
    expect(routesSaid({ routesKept: 1, routesRedrawn: 3 })).toContain("kept 1 line that you routed by hand and drew 3 again");
    expect(routesSaid({ routesKept: 0, routesRedrawn: 1 })).toContain("drew 1 line again");
  });
  it("says what the kept lines cost, and how to have them drawn anew", () => {
    const said = routesSaid({ routesKept: 1, routesRedrawn: 0, routesCrossings: 2, routesProblems: 1 })!;
    expect(said).toContain("2 crossings and 1 other problem more than without the kept line");
    expect(said).toContain("Reset Route");
    expect(routesSaid({ routesKept: 1, routesRedrawn: 0, routesCrossings: 0, routesProblems: 0 })).toBe("Auto-layout kept 1 line that you routed by hand.");
  });
  it("tells of the layout of a part only the lines it drew again", () => {
    expect(layoutSaid({ kind: "autoLayout", boxes: [], edges: [], keptRoutes: ["a"], redrawnRoutes: 0 })).toBeUndefined();
    expect(layoutSaid({ kind: "autoLayout", boxes: [], edges: [], keptRoutes: ["a"], redrawnRoutes: 1 })).toContain("drew 1 line again");
  });
});
