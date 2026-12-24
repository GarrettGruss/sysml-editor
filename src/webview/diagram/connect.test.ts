import { describe, expect, test } from "vitest";
import { quickBarItems } from "../../diagram/palette.js";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";
import { endProblem, freeRoute, facingSide, ghostRoute, handleBoxesOf, lifelineHandle, handleRelation, hasHandles, handleGap, lineRelation, sideAt, sidePoint } from "./connect.js";
import { handleBoxes } from "./interaction.js";
import { isOrthogonal } from "./routing.js";

const node = (id: string, shape: VmNode["shape"], extra: Partial<VmNode> = {}): VmNode => ({ id, shape, label: id, resolved: true, ...extra });
const vm = (kind: string, nodes: VmNode[]): ViewModel => ({ kind, nodes, edges: [] }) as unknown as ViewModel;
const box = { x: 100, y: 100, w: 80, h: 40 };

describe("ghost line", () => {
  test("is orthogonal and leaves from the given side", () => {
    const pts = ghostRoute(box, "R", { x: 400, y: 300 });
    expect(isOrthogonal(pts)).toBe(true);
    expect(pts[0]).toEqual(sidePoint(box, "R"));
    expect(pts[pts.length - 1]).toMatchObject({ x: 400, y: 300 });
  });
  test("snaps to the border of a target", () => {
    const tgt = { x: 300, y: 100, w: 80, h: 40 };
    const pts = ghostRoute(box, undefined, { x: 330, y: 120 }, tgt);
    const last = pts[pts.length - 1]!;
    expect(last.x === tgt.x || last.x === tgt.x + tgt.w || last.y === tgt.y || last.y === tgt.y + tgt.h).toBe(true);
  });
  test("faces the pointer", () => {
    expect(facingSide(box, { x: 500, y: 120 })).toBe("R");
    expect(facingSide(box, { x: 140, y: 400 })).toBe("D");
  });
});

describe("what may be connected", () => {
  test("flows connect features, not control nodes", () => {
    const m = vm("actionFlow", [node("f", "fork"), node("p", "usage")]);
    expect(endProblem(m, "flow", "p", "f")).toMatch(/features, not control nodes/);
    expect(endProblem(m, "flow", "f", "p")).toBeUndefined();
  });
  test("the end of a succession flow moves by the rules of a flow (#1009)", () => {
    const m = vm("actionFlow", [node("a", "action"), node("f", "fork"), node("s", "start")]);
    expect(endProblem(m, lineRelation("succession-flow"), "a", "f")).toMatch(/features, not control nodes/);
    expect(endProblem(m, lineRelation("succession-flow"), "a", "s")).toMatch(/features, not control nodes/);
    expect(endProblem(m, lineRelation("succession-flow"), "f", "a")).toBeUndefined();
    expect(lineRelation("succession")).toBe("succession");
  });
  test("successions accept control nodes and refuse start as a target and themselves", () => {
    const m = vm("actionFlow", [node("a", "action"), node("f", "fork"), node("s", "start")]);
    expect(endProblem(m, "succession", "a", "f")).toBeUndefined();
    expect(endProblem(m, "succession", "a", "s")).toMatch(/start/);
    expect(endProblem(m, "succession", "a", "a")).toMatch(/different/);
  });
  test("transitions connect states", () => {
    const m = vm("stateTransition", [node("a", "state"), node("b", "action")]);
    expect(endProblem(m, "transition", "a", "a")).toBeUndefined();
    expect(endProblem(m, "transition", "a", "b")).toMatch(/states/);
  });
});

describe("quick-connect handles and the quick bar", () => {
  test("handles on states and Action Flow nodes only, never on inherited ones", () => {
    const st = vm("stateTransition", [node("a", "state"), node("i", "state", { props: { locked: "inherited" } as VmNode["props"] })]);
    expect(hasHandles(st, st.nodes[0]!)).toBe(true);
    expect(hasHandles(st, st.nodes[1]!)).toBe(false);
    const af = vm("actionFlow", [node("a", "action"), node("f", "fork"), node("d", "done")]);
    expect(af.nodes.map((n) => hasHandles(af, n))).toEqual([true, true, false]);
    const g = vm("general", [node("a", "usage")]);
    expect(hasHandles(g, g.nodes[0]!)).toBe(false);
    expect(handleRelation("stateTransition")).toBe("transition");
    expect(handleRelation("actionFlow")).toBe("succession");
  });
  test("a handle is found at the middle of a side, outside the border", () => {
    const hb = handleBoxesOf(box, 10);
    expect(sideAt(box, { x: hb.R.x + 5, y: hb.R.y + 5 }, 10)).toBe("R");
    expect(hb.R.x).toBeGreaterThanOrEqual(box.x + box.w);
    expect(sideAt(box, { x: 140, y: 120 }, 10)).toBeUndefined();
  });
  test("the quick bar offers the node kinds valid for the diagram and the line", () => {
    expect(quickBarItems("actionFlow", "succession").map((i) => i.kind)).toEqual(["action", "fork", "join", "decide", "merge"]);
    expect(quickBarItems("stateTransition", "transition").map((i) => i.kind)).toEqual(["state"]);
    expect(quickBarItems("general", "connection")).toEqual([]);
  });
});

describe("free ghost route", () => {
  test("ends exactly at the pointer, in every direction, and is orthogonal", () => {
    for (const to of [{ x: 400, y: 300 }, { x: 20, y: 300 }, { x: 140, y: 20 }, { x: 150, y: 100.5 }]) {
      for (const side of ["R", "L", "U", "D"] as const) {
        const pts = ghostRoute(box, side, to);
        expect(pts[pts.length - 1]).toEqual(to);
        expect(isOrthogonal(pts)).toBe(true);
        expect(pts[0]).toEqual(sidePoint(box, side));
      }
    }
    expect(freeRoute({ x: 0, y: 0 }, "R", { x: 100, y: 50 }).length).toBeGreaterThan(2);
  });
});


describe("quick handle and resize handle (#1036)", () => {
  test("their hit areas stay apart at every zoom", () => {
    const b = { x: 100, y: 100, w: 80, h: 40 };
    for (const k of [0.1, 0.25, 0.5, 1, 2, 4]) {
      const q = handleBoxesOf(b, 10 / k).R;
      const resize = handleBoxes(b, 8 / k + 4).e;
      expect(q.x).toBeGreaterThan(resize.x + resize.w);
      expect(handleGap(10 / k)).toBeGreaterThan(0);
    }
  });
  test("a lifeline's handle stays above the resize handle at the bottom", () => {
    const b = { x: 100, y: 100, w: 20, h: 300 };
    for (const k of [0.25, 1, 2]) {
      const h = lifelineHandle(b, 40, 10_000, 10 / k)!, resize = handleBoxes(b, 8 / k + 4).s;
      expect(h.y + h.h).toBeLessThan(resize.y);
    }
  });
});
