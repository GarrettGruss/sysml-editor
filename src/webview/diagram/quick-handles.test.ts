import { describe, expect, test } from "vitest";
import { handlePickerItems } from "../../diagram/palette.js";
import { badConnectIntent } from "../../diagram/intent-check.js";
import type { ModelIntent } from "../../diagram/protocol.js";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";
import { defaultNodeSize, handleBoxesOf, handleKey, handleKeyActs, handleRelation, handleSides, hasHandles, nearestLifeline, pickerKey, sideAt, successorPlacement } from "./connect.js";

const node = (id: string, shape: VmNode["shape"], extra: Partial<VmNode> = {}): VmNode => ({ id, shape, label: id, resolved: true, ...extra });
const vm = (kind: string, nodes: VmNode[]): ViewModel => ({ kind, nodes, edges: [] }) as unknown as ViewModel;
const kinds = (r: { kind: string }[]) => r.map((i) => i.kind);

describe("picker ordering (D150, D153)", () => {
  test("after an action or the start: action, decision, fork, final", () => {
    expect(kinds(handlePickerItems("actionFlow", { shape: "action" }, "D"))).toEqual(["action", "decide", "fork", "done"]);
    expect(kinds(handlePickerItems("actionFlow", { shape: "start" }, "D"))).toEqual(["action", "decide", "fork", "done"]);
  });
  test("after a decision: guarded action, merge, final; after a merge: action, decision, final", () => {
    expect(kinds(handlePickerItems("actionFlow", { shape: "decision", variant: "decide" }, "L"))).toEqual(["action", "merge", "done"]);
    expect(kinds(handlePickerItems("actionFlow", { shape: "decision", variant: "merge" }, "D"))).toEqual(["action", "decide", "done"]);
  });
  test("after a fork: action, join; after a join: action, decision, final", () => {
    expect(kinds(handlePickerItems("actionFlow", { shape: "fork", variant: "fork" }, "D"))).toEqual(["action", "join"]);
    expect(kinds(handlePickerItems("actionFlow", { shape: "fork", variant: "join" }, "D"))).toEqual(["action", "decide", "done"]);
  });
  test("labels are the ones the user sees", () => {
    expect(handlePickerItems("actionFlow", { shape: "action" }).map((i) => i.label)).toEqual(["Action", "Decision", "Fork", "Final"]);
  });
  test("a final node, other kinds of nodes and other diagram kinds get nothing", () => {
    expect(handlePickerItems("actionFlow", { shape: "done" })).toEqual([]);
    expect(handlePickerItems("actionFlow", { shape: "usage" })).toEqual([]);
    expect(handlePickerItems("general", { shape: "action" })).toEqual([]);
    expect(handlePickerItems("sequence", { shape: "lifeline" })).toEqual([]);
  });
  test("a state is followed by a state; a final state by nothing", () => {
    expect(kinds(handlePickerItems("stateTransition", { shape: "state" }))).toEqual(["state"]);
    expect(handlePickerItems("stateTransition", { shape: "done" })).toEqual([]);
  });
});

describe("which nodes and sides have handles (D153, D154)", () => {
  const box = { x: 100, y: 100, w: 80, h: 40 };
  test("a final node has none; start has one; lifelines are covered in a sequence view", () => {
    const af = vm("actionFlow", [node("d", "done"), node("s", "start"), node("m", "decision", { variant: "merge" })]);
    expect(af.nodes.map((n) => hasHandles(af, n))).toEqual([false, true, true]);
    const sq = vm("sequence", [node("l", "lifeline"), node("u", "usage")]);
    expect(sq.nodes.map((n) => hasHandles(sq, n))).toEqual([true, false]);
    expect(handleRelation("sequence")).toBe("message");
  });
  test("start: below only; fork and join: the two long sides; lifeline: bottom and the two sides; others: all four", () => {
    expect(handleSides(node("s", "start"), box)).toEqual(["D"]);
    expect(handleSides(node("f", "fork"), { x: 0, y: 0, w: 80, h: 8 })).toEqual(["U", "D"]);
    expect(handleSides(node("f", "fork"), { x: 0, y: 0, w: 8, h: 80 })).toEqual(["L", "R"]);
    expect(handleSides(node("l", "lifeline"), box)).toEqual(["D", "R", "L"]);
    expect([...handleSides(node("a", "action"), box)].sort()).toEqual(["D", "L", "R", "U"]);
  });
  test("a side without a handle is not hit", () => {
    const hb = handleBoxesOf(box, 10);
    const at = { x: hb.U.x + 5, y: hb.U.y + 5 };
    expect(sideAt(box, at, 10)).toBe("U");
    expect(sideAt(box, at, 10, ["D"])).toBeUndefined();
  });
});

describe("direction to placement (D151)", () => {
  const src = { x: 100, y: 100, w: 80, h: 40 };
  const size = { w: 60, h: 30 };
  test("a successor is centred across the direction and a gap of grid steps away", () => {
    expect(successorPlacement(src, "D", size, 8)).toEqual({ x: 110, y: 172 });
    expect(successorPlacement(src, "U", size, 8)).toEqual({ x: 110, y: 38 });
    expect(successorPlacement(src, "R", size, 8)).toEqual({ x: 212, y: 105 });
    expect(successorPlacement(src, "L", size, 8)).toEqual({ x: 8, y: 105 });
  });
  test("every direction leaves the source box clear", () => {
    for (const side of ["R", "L", "U", "D"] as const) {
      const p = successorPlacement(src, side, size, 8);
      const apart = p.x >= src.x + src.w || p.x + size.w <= src.x || p.y >= src.y + src.h || p.y + size.h <= src.y;
      expect(apart).toBe(true);
    }
  });
  test("default sizes of the created kinds", () => {
    expect(defaultNodeSize("fork").w).toBeGreaterThan(defaultNodeSize("fork").h);
    expect(defaultNodeSize("decide")).toEqual(defaultNodeSize("merge"));
    expect(defaultNodeSize("action").w).toBeGreaterThan(defaultNodeSize("decide").w);
  });
});

describe("keyboard mapping (D152)", () => {
  test("Alt+Arrow creates, Alt+Shift+Arrow opens the picker, on the side of the arrow", () => {
    expect(handleKey({ key: "ArrowDown", alt: true, shift: false })).toEqual({ side: "D", action: "create" });
    expect(handleKey({ key: "ArrowUp", alt: true, shift: false })).toEqual({ side: "U", action: "create" });
    expect(handleKey({ key: "ArrowLeft", alt: true, shift: true })).toEqual({ side: "L", action: "picker" });
    expect(handleKey({ key: "ArrowRight", alt: true, shift: true })).toEqual({ side: "R", action: "picker" });
  });
  test("other keys and other modifiers are not handle keys", () => {
    expect(handleKey({ key: "ArrowDown", alt: false, shift: false })).toBeUndefined();
    expect(handleKey({ key: "ArrowDown", alt: true, shift: false, ctrl: true })).toBeUndefined();
    expect(handleKey({ key: "ArrowDown", alt: true, shift: false, meta: true })).toBeUndefined();
    expect(handleKey({ key: "Enter", alt: true, shift: false })).toBeUndefined();
  });
  test("picker: Up, Down and Tab move with wrapping, Enter chooses, Escape cancels", () => {
    expect(pickerKey("ArrowDown", false, 0, 4)).toEqual({ move: 1 });
    expect(pickerKey("ArrowDown", false, 3, 4)).toEqual({ move: 0 });
    expect(pickerKey("ArrowUp", false, 0, 4)).toEqual({ move: 3 });
    expect(pickerKey("Tab", false, 1, 4)).toEqual({ move: 2 });
    expect(pickerKey("Tab", true, 1, 4)).toEqual({ move: 0 });
    expect(pickerKey("Enter", false, 2, 4)).toBe("choose");
    expect(pickerKey("Escape", false, 2, 4)).toBe("cancel");
    expect(pickerKey("Escape", false, 0, 0)).toBe("cancel");
    expect(pickerKey("a", false, 0, 4)).toBeUndefined();
    expect(pickerKey("Enter", false, 0, 0)).toBeUndefined();
  });
});

describe("sequence handles (D154)", () => {
  const at = (x: number) => ({ x, y: 0, w: 60, h: 30 });
  const ls = [{ id: "a", box: at(0) }, { id: "b", box: at(200) }, { id: "c", box: at(400) }, { id: "d", box: at(100) }];
  test("the nearest lifeline on a side, by horizontal distance", () => {
    expect(nearestLifeline(ls[1]!, ls, "R")).toBe("c");
    expect(nearestLifeline(ls[1]!, ls, "L")).toBe("d");
    expect(nearestLifeline(ls[0]!, ls, "L")).toBeUndefined();
  });
  test("from the bottom handle it looks right first, then left", () => {
    expect(nearestLifeline(ls[1]!, ls, "D")).toBe("c");
    expect(nearestLifeline(ls[2]!, ls, "D")).toBe("b");
    expect(nearestLifeline(ls[0]!, [ls[0]!], "D")).toBeUndefined();
  });
  test("the intent to add a lifeline is checked", () => {
    const bad = (i: unknown) => badConnectIntent(i as ModelIntent);
    expect(bad({ kind: "connectNewLifeline", sourceId: "l1", x: 1, y: 2 })).toBeUndefined();
    expect(bad({ kind: "connectNewLifeline", sourceId: "", x: 1, y: 2 })).toBeDefined();
    expect(bad({ kind: "connectNewLifeline", sourceId: "l1", x: NaN, y: 2 })).toBeDefined();
    // #680: -1 puts the message before the first one; other negatives and fractions are malformed.
    expect(bad({ kind: "connectNewLifeline", sourceId: "l1", x: 1, y: 2, after: -1 })).toBeUndefined();
    expect(bad({ kind: "connectNewLifeline", sourceId: "l1", x: 1, y: 2, after: -2 })).toBeDefined();
    expect(bad({ kind: "connectNewLifeline", sourceId: "l1", x: 1, y: 2, after: 0.5 })).toBeDefined();
  });
});

describe("Alt+Arrow is consumed only when it acts", () => {
  const box = { x: 100, y: 100, w: 80, h: 40 };
  const af = vm("actionFlow", [node("a", "action"), node("s", "start"), node("d", "done"), node("f", "fork")]);
  test("a node with a handle on the side acts; a start node only below", () => {
    expect(handleKeyActs(af, af.nodes[0], box, "L")).toBe(true);
    expect(handleKeyActs(af, af.nodes[1], box, "D")).toBe(true);
    expect(handleKeyActs(af, af.nodes[1], box, "L")).toBe(false);
  });
  test("a final node, a missing node or box, and a fork's short sides do not act", () => {
    expect(handleKeyActs(af, af.nodes[2], box, "D")).toBe(false);
    expect(handleKeyActs(af, undefined, box, "D")).toBe(false);
    expect(handleKeyActs(af, af.nodes[0], undefined, "D")).toBe(false);
    expect(handleKeyActs(af, af.nodes[3], { x: 0, y: 0, w: 80, h: 8 }, "L")).toBe(false);
    expect(handleKeyActs(af, af.nodes[3], { x: 0, y: 0, w: 80, h: 8 }, "D")).toBe(true);
  });
});

describe("connectNew focus", () => {
  const bad = (i: unknown) => badConnectIntent(i as ModelIntent);
  const base = { kind: "connectNew", sourceId: "n1", relation: "succession", paletteKind: "action", x: 1, y: 2 };
  test("is absent or node", () => {
    expect(bad(base)).toBeUndefined();
    expect(bad({ ...base, focus: "node" })).toBeUndefined();
    expect(bad({ ...base, focus: "edge" })).toMatch(/focus/);
  });
});
