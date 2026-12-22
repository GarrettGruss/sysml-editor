import { describe, expect, it } from "vitest";
import type { DiagramEdit } from "../../diagram/protocol.js";
import type { Box } from "./geometry.js";
import { GRID, Interaction, dropFeedbackAt, dropTargetAt, Scene, handleAt, hitTest, describeMove, planMove, planResize, rubberBand, snap, stepTab, tabOrder, type InteractionHost, type PointerInput, type SceneItem } from "./interaction.js";

/** A container (parent) with a child and a port, plus a free node. Absolute origin of the container is (100, 100). */
function scene(): Scene {
  const item = (id: string, rel: Box, abs: Box, extra: Partial<SceneItem> = {}): SceneItem => ({ id, rel, abs, min: { w: 60, h: 40 }, headerH: 30, ...extra });
  return new Scene([
    item("box", { x: 100, y: 100, w: 400, h: 300 }, { x: 100, y: 100, w: 400, h: 300 }, { min: { w: 250, h: 150 } }),
    item("kid", { x: 40, y: 80, w: 120, h: 60 }, { x: 140, y: 180, w: 120, h: 60 }, { parent: "box" }),
    item("free", { x: 600, y: 100, w: 100, h: 60 }, { x: 600, y: 100, w: 100, h: 60 }),
    item("port", { x: 393, y: 100, w: 14, h: 14 }, { x: 493, y: 200, w: 14, h: 14 }, { owner: "box", min: { w: 14, h: 14 } }),
  ]);
}

describe("snap", () => {
  it("rounds to the 8 px grid", () => {
    expect(snap(13)).toBe(16);
    expect(snap(11)).toBe(8);
    expect(snap(-3)).toBe(-0);
    expect(GRID).toBe(8);
  });
});

describe("hit testing", () => {
  it("finds the topmost item, ports first, and nothing on the background", () => {
    const s = scene();
    expect(hitTest(s, { x: 150, y: 200 })).toBe("kid");
    expect(hitTest(s, { x: 450, y: 350 })).toBe("box");
    expect(hitTest(s, { x: 500, y: 206 })).toBe("port");
    expect(hitTest(s, { x: 5, y: 5 })).toBeUndefined();
  });
  it("finds resize handles on the outline", () => {
    expect(handleAt({ x: 100, y: 100, w: 400, h: 300 }, { x: 500, y: 400 })).toBe("se");
    expect(handleAt({ x: 100, y: 100, w: 400, h: 300 }, { x: 300, y: 250 })).toBeUndefined();
  });
});

describe("describeMove", () => {
  it("reports a snapped move", () => {
    expect(describeMove(scene(), ["box"], "box", 13, 11)).toEqual({ requested: { dx: 13, dy: 11 }, applied: { dx: 12, dy: 12 }, snapped: true, clamped: false });
  });
  it("reports an exact grid move as neither snapped nor clamped", () => {
    const r = describeMove(scene(), ["box"], "box", 12, 12)!;
    expect(r).toMatchObject({ applied: { dx: 12, dy: 12 }, snapped: false, clamped: false });
  });
  it("reports a move limited by the parent as clamped", () => {
    const r = describeMove(scene(), ["kid"], "kid", -500, 0)!;
    expect(r.clamped).toBe(true);
    expect(r.requested).toEqual({ dx: -500, dy: 0 });
    expect(r.applied.dx).toBeGreaterThan(-500);
  });
  it("reports a port sliding along the border, clamped at its end", () => {
    const r = describeMove(scene(), ["port"], "port", 0, 5000)!;
    expect(r.clamped).toBe(true);
    expect(r.applied.dy).toBeLessThan(5000);
  });
  it("reports a child that moves with its selected container", () => {
    const r = describeMove(scene(), ["box", "kid"], "kid", 12, 12)!;
    expect(r.applied).toEqual({ dx: 12, dy: 12 });
  });
  it("reports nothing moved below the drag threshold", () => {
    expect(describeMove(scene(), ["box"], "box", 2, 1)).toEqual({ requested: { dx: 2, dy: 1 }, applied: { dx: 0, dy: 0 }, snapped: false, clamped: false });
  });
  it("is undefined for an unknown item", () => {
    expect(describeMove(scene(), ["nope"], "nope", 1, 1)).toBeUndefined();
  });
});

describe("planMove", () => {
  it("moves a container without listing its children (they follow), snapped to the grid", () => {
    const p = planMove(scene(), ["box", "kid", "port"], 13, 11);
    expect([...p.keys()]).toEqual(["box"]);
    expect(p.get("box")).toEqual({ x: 112, y: 112 });
  });
  it("keeps a child inside its container", () => {
    const left = planMove(scene(), ["kid"], -500, -500).get("kid")!;
    expect(left.x).toBe(10);
    expect(left.y).toBe(40); // header 30 + padding 10
    const right = planMove(scene(), ["kid"], 900, 900).get("kid")!;
    // At the right and bottom the container grows to hold the child (issue 728).
    const grown = planMove(scene(), ["kid"], 900, 900).get("box")!;
    expect(right.x + 120).toBeLessThanOrEqual(grown.w! - 10);
    expect(right.y + 60).toBeLessThanOrEqual(grown.h! - 10);
  });
  it("slides a port along its owner's border and flips sides, staying on the border", () => {
    const down = planMove(scene(), ["port"], 0, 40).get("port")!;
    expect(down.x).toBe(400 - 7);
    expect(down.y).toBe(144);
    const left = planMove(scene(), ["port"], -300, 0).get("port")!;
    expect(left.x).toBe(-7);
    const below = planMove(scene(), ["port"], 0, 5000).get("port")!;
    expect(below.y).toBe(300 - 14);
    const above = planMove(scene(), ["port"], 0, -5000).get("port")!;
    expect(above.y).toBe(30);
  });
});

describe("planResize", () => {
  it("resizes by a handle, snapped, and moves ports with the border", () => {
    const p = planResize(scene(), "box", "se", 51, 29);
    expect(p.get("box")).toEqual({ x: 100, y: 100, w: 452, h: 332 });
    expect(p.get("port")).toEqual({ x: 452 - 7, y: 100 });
    expect(p.has("kid")).toBe(false);
  });
  it("never goes below the content size or lets a container shrink under its children", () => {
    const p = planResize(scene(), "box", "se", -1000, -1000).get("box")!;
    expect(p.w!).toBeGreaterThanOrEqual(250);
    expect(p.h!).toBeGreaterThanOrEqual(150);
    expect(p.x + p.w!).toBeGreaterThanOrEqual(100 + 160 + 10 + 0); // kid right edge at rel 160 + padding
    expect(p.h!).toBeGreaterThanOrEqual(80 + 60 + 10);
  });
  it("keeps nested nodes where they are when the top-left corner moves", () => {
    const p = planResize(scene(), "box", "nw", -20, -28);
    expect(p.get("box")).toEqual({ x: 80, y: 72, w: 420, h: 328 });
    expect(p.get("kid")).toEqual({ x: 60, y: 108 });
  });
  it("does not resize a port, and stays inside the parent", () => {
    expect(planResize(scene(), "port", "e", 10, 0).size).toBe(0);
    const grow = planResize(scene(), "kid", "se", 5000, 5000).get("kid")!;
    expect(grow.x + grow.w!).toBeLessThanOrEqual(400 - 10);
    expect(grow.y + grow.h!).toBeLessThanOrEqual(300 - 10);
  });
});

describe("rubber band and tab order", () => {
  it("selects what lies completely inside", () => {
    expect(rubberBand(scene(), { x: 90, y: 90, w: 430, h: 330 }).sort()).toEqual(["box", "kid", "port"]);
    expect(rubberBand(scene(), { x: 130, y: 170, w: 140, h: 80 })).toEqual(["kid"]);
  });
  it("orders by reading position, with the ports and the inside of a node right after it", () => {
    expect(tabOrder(scene())).toEqual(["box", "port", "kid", "free"]);
  });
  it("puts each line after its source, ordered by where it ends", () => {
    const lines = [{ id: "l2", source: "box", target: "kid" }, { id: "l1", source: "box", target: "free" }, { id: "l3", source: "kid", target: "port" }];
    // `free` lies above `kid`, so the line to it comes first.
    expect(tabOrder(scene(), lines)).toEqual(["box", "l1", "l2", "port", "kid", "l3", "free"]);
  });
  it("keeps a line whose source is not drawn reachable, at the end", () => {
    expect(tabOrder(scene(), [{ id: "z", source: "gone", target: "box" }, { id: "a", source: "gone", target: "box" }])).toEqual(["box", "port", "kid", "free", "a", "z"]);
  });
  it("steps through the order and leaves it at both ends", () => {
    const o = ["a", "b", "c"];
    expect(stepTab(o, "a", 1)).toBe("b");
    expect(stepTab(o, "c", 1)).toBeUndefined();
    expect(stepTab(o, "a", -1)).toBeUndefined();
    expect(stepTab(o, undefined, 1)).toBe("a");
    expect(stepTab(o, undefined, -1)).toBe("c");
  });
});

import { planAlign, planDistribute } from "./align.js";

function setup() {
  const edits: DiagramEdit[] = [];
  const selections: string[][] = [];
  const previews: (Map<string, Box> | undefined)[] = [];
  const pans: [number, number][] = [];
  const timers: { fn: () => void; ms: number; id: number }[] = [];
  let tid = 0;
  const menus: string[] = [];
  const host: InteractionHost = {
    onSelection: (ids) => selections.push(ids),
    onPreview: (b) => previews.push(b),
    onEdit: (e) => edits.push(e),
    onPan: (dx, dy) => pans.push([dx, dy]),
    onPanEnd: () => {},
    onMenu: (id) => menus.push(id),
    zoom: () => 1,
    setTimer: (fn, ms) => { const t = { fn, ms, id: ++tid }; timers.push(t); return t.id; },
    clearTimer: (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
  };
  const ia = new Interaction(host);
  ia.setScene(scene());
  const ptr = (x: number, y: number, o: Partial<PointerInput> = {}): PointerInput => ({ x, y, sx: x, sy: y, button: 0, shift: false, mod: false, space: false, ...o });
  return { ia, edits, selections, previews, pans, timers, menus, ptr };
}

describe("Ctrl and Shift press (D140, D144)", () => {
  it("a Ctrl drag moves the node and pins it; a plain drag does not pin", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(600, 120, { mod: true })); t.ia.pointerMove(t.ptr(680, 200, { mod: true })); t.ia.pointerUp(t.ptr(680, 200));
    expect(t.edits.length).toBe(1);
    expect(t.edits[0]).toMatchObject({ kind: "layout", label: "Move", pin: ["free"] }); // one edit, so one undo step
    const u = setup();
    u.ia.pointerDown(u.ptr(600, 120)); u.ia.pointerMove(u.ptr(680, 200)); u.ia.pointerUp(u.ptr(680, 200));
    expect(u.edits.length).toBe(1);
    expect(u.edits[0]).not.toHaveProperty("pin");
  });
  it("a Ctrl click toggles a node in and out of the selection, and a Ctrl drag of a selected node keeps the selection", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(600, 120)); t.ia.pointerUp(t.ptr(600, 120));
    t.ia.pointerDown(t.ptr(150, 200, { mod: true })); t.ia.pointerUp(t.ptr(150, 200));
    expect(t.ia.selection.sort()).toEqual(["free", "kid"]);
    t.ia.pointerDown(t.ptr(150, 200, { mod: true })); t.ia.pointerUp(t.ptr(150, 200));
    expect(t.ia.selection).toEqual(["free"]);
    t.ia.pointerDown(t.ptr(600, 120, { mod: true })); t.ia.pointerMove(t.ptr(640, 160, { mod: true })); t.ia.pointerUp(t.ptr(640, 160));
    expect(t.ia.selection).toEqual(["free"]);
  });
});

describe("Interaction", () => {
  it("selects on click, multi-selects with shift and clears with Escape", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(600, 120)); t.ia.pointerUp(t.ptr(600, 120));
    expect(t.ia.selection).toEqual(["free"]);
    t.ia.pointerDown(t.ptr(150, 200, { shift: true })); t.ia.pointerUp(t.ptr(150, 200));
    expect(t.ia.selection.sort()).toEqual(["free", "kid"]);
    t.ia.pointerDown(t.ptr(600, 120, { shift: true })); t.ia.pointerUp(t.ptr(600, 120));
    expect(t.ia.selection).toEqual(["kid"]);
    expect(t.ia.keyDown({ key: "Escape", shift: false, mod: false })).toBe(true);
    expect(t.ia.selection).toEqual([]);
    expect(t.edits).toEqual([]);
  });

  it("a plain click on a node of a multi-selection selects only that node", () => {
    const t = setup();
    t.ia.setSelection(["free", "kid"], false);
    t.ia.pointerDown(t.ptr(600, 120)); t.ia.pointerUp(t.ptr(600, 120));
    expect(t.ia.selection).toEqual(["free"]);
  });

  it("align and distribute post one layout edit with every moved box, so one undo step", () => {
    const t = setup();
    t.ia.setSelection(["box", "free", "kid"], false);
    t.edits.length = 0;
    t.ia.arrange((sc, ids) => planAlign(sc, ids, "left"));
    expect(t.edits).toHaveLength(1);
    expect(t.edits[0]).toMatchObject({ kind: "layout", label: "Align" });
    const e1 = t.edits[0] as { boxes: unknown[] };
    expect(e1.boxes.length).toBeGreaterThanOrEqual(1);
    t.edits.length = 0;
    t.ia.arrange((sc, ids) => planDistribute(sc, ids, "vertical"));
    expect(t.edits.length).toBeLessThanOrEqual(1);
  });

  it("posts exactly one edit for a drag, however many moves it has", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(600, 120));
    for (let i = 1; i <= 20; i++) t.ia.pointerMove(t.ptr(600 + i * 3, 120 + i));
    expect(t.edits).toEqual([]);
    t.ia.pointerUp(t.ptr(660, 140));
    expect(t.edits).toEqual([{ kind: "layout", label: "Move", boxes: [{ id: "free", x: 664, y: 120 }], placed: ["free"] }]);
  });

  it("does not move on a click, and a drag of a child outside its container is held at the edge", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(150, 200)); t.ia.pointerUp(t.ptr(150, 200));
    expect(t.edits).toEqual([]);
    t.ia.pointerDown(t.ptr(150, 200)); t.ia.pointerMove(t.ptr(-900, 200)); t.ia.pointerUp(t.ptr(-900, 200));
    const e = t.edits[0] as Extract<DiagramEdit, { kind: "layout" }>;
    expect(e.boxes[0]).toEqual({ id: "kid", x: 10, y: 80 });
  });

  it("names the nodes the user placed, not the container that grew round one (D217)", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(150, 200)); t.ia.pointerMove(t.ptr(900, 900)); t.ia.pointerUp(t.ptr(900, 900));
    const e = t.edits[0] as Extract<DiagramEdit, { kind: "layout" }>;
    expect(e.boxes.map((b) => b.id).sort()).toEqual(["box", "kid"]);
    expect(e.placed).toEqual(["kid"]);
  });

  it("resizes through a handle with one edit", () => {
    const t = setup();
    t.ia.setSelection(["free"]);
    t.ia.pointerDown(t.ptr(700, 160)); // se handle
    t.ia.pointerMove(t.ptr(740, 190)); t.ia.pointerMove(t.ptr(752, 200));
    t.ia.pointerUp(t.ptr(752, 200));
    expect(t.edits).toEqual([{ kind: "layout", label: "Resize", boxes: [{ id: "free", x: 600, y: 100, w: 152, h: 100 }], placed: ["free"] }]);
  });

  it("rubber-bands with shift on the background and pans without it", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(90, 90, { shift: true })); t.ia.pointerMove(t.ptr(520, 420, { shift: true })); t.ia.pointerUp(t.ptr(520, 420, { shift: true }));
    expect(t.ia.selection.sort()).toEqual(["box", "kid", "port"]);
    t.ia.pointerDown(t.ptr(800, 600)); t.ia.pointerMove(t.ptr(790, 590)); t.ia.pointerUp(t.ptr(790, 590));
    expect(t.pans).toEqual([[-10, -10]]);
    expect(t.ia.selection.length).toBe(3); // a pan does not clear the selection
    t.ia.pointerDown(t.ptr(800, 600)); t.ia.pointerUp(t.ptr(800, 600));
    expect(t.ia.selection).toEqual([]);
  });

  it("the arrow keys do not take a node out of its lane either (add-action-swimlanes D225)", () => {
    const t = setup();
    const free = t.ia.scene.get("free")!.abs;
    t.ia.lanes = { of: new Map([["free", { x: free.x - 10, y: free.y - 10, w: free.w + 20, h: 900 }]]), down: true };
    t.ia.setSelection(["free"]);
    for (let i = 0; i < 40; i++) t.ia.keyDown({ key: "ArrowRight", shift: true, mod: false });
    t.ia.keyDown({ key: "ArrowDown", shift: true, mod: false });
    t.ia.flushNudge();
    expect(t.edits).toMatchObject([{ kind: "layout", label: "Nudge", boxes: [{ id: "free", x: free.x }] }]);
  });

  it("pans with space-drag even over a node", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(600, 120, { space: true })); t.ia.pointerMove(t.ptr(620, 120, { space: true })); t.ia.pointerUp(t.ptr(620, 120));
    expect(t.pans).toEqual([[20, 0]]);
    expect(t.edits).toEqual([]);
  });

  it("nudges by one grid step per press and coalesces presses within 500 ms into one edit", () => {
    const t = setup();
    t.ia.setSelection(["free"]);
    t.ia.keyDown({ key: "ArrowRight", shift: false, mod: false });
    t.ia.keyDown({ key: "ArrowRight", shift: false, mod: false });
    t.ia.keyDown({ key: "ArrowDown", shift: false, mod: false });
    expect(t.edits).toEqual([]);
    expect(t.timers).toHaveLength(1);
    expect(t.timers[0]!.ms).toBe(500);
    t.timers[0]!.fn();
    expect(t.edits).toEqual([{ kind: "layout", label: "Nudge", boxes: [{ id: "free", x: 616, y: 108 }], placed: ["free"] }]);
  });

  it("flushes a pending nudge before the next action", () => {
    const t = setup();
    t.ia.setSelection(["free"]);
    t.ia.keyDown({ key: "ArrowLeft", shift: false, mod: false });
    t.ia.pointerDown(t.ptr(5, 5)); t.ia.pointerUp(t.ptr(5, 5));
    expect(t.edits).toEqual([{ kind: "layout", label: "Nudge", boxes: [{ id: "free", x: 592, y: 100 }], placed: ["free"] }]);
  });

  it("Delete removes the selection in one edit and Backspace does nothing; Ctrl+A selects all; Tab walks the nodes", () => {
    const t = setup();
    expect(t.ia.keyDown({ key: "Delete", shift: false, mod: false })).toBe(false);
    t.ia.keyDown({ key: "a", shift: false, mod: true });
    expect(t.ia.selection.sort()).toEqual(["box", "free", "kid", "port"]);
    t.ia.setSelection(["kid"]);
    expect(t.ia.keyDown({ key: "Backspace", shift: false, mod: false })).toBe(false);
    expect(t.edits).toEqual([]);
    t.ia.keyDown({ key: "Delete", shift: false, mod: false });
    expect(t.edits).toEqual([{ kind: "remove", ids: ["kid"] }]);
    t.ia.setScene(scene());
    t.ia.setSelection([]);
    t.ia.keyDown({ key: "Tab", shift: false, mod: false });
    expect(t.ia.selection).toEqual(["box"]);
    t.ia.keyDown({ key: "Tab", shift: false, mod: false });
    expect(t.ia.selection).toEqual(["port"]);
    t.ia.keyDown({ key: "Tab", shift: true, mod: false });
    expect(t.ia.selection).toEqual(["box"]);
    expect(t.ia.keyDown({ key: "Tab", shift: true, mod: false })).toBe(false);
  });

  it("drops selected ids that no longer exist when the scene changes", () => {
    const t = setup();
    t.ia.setSelection(["kid", "free"]);
    t.ia.setScene(new Scene(scene().items.filter((i) => i.id !== "kid")));
    expect(t.ia.selection).toEqual(["free"]);
  });
});

describe("nesting by dropping", () => {
  const item = (id: string, abs: Box, extra: Partial<SceneItem> = {}): SceneItem => ({ id, rel: abs, abs, min: { w: 60, h: 40 }, headerH: 30, ...extra });
  const states = () =>
    new Scene([
      item("big", { x: 100, y: 100, w: 300, h: 200 }, { nest: "state", movable: true }),
      item("inner", { x: 120, y: 140, w: 80, h: 40 }, { parent: "big", nest: "state", movable: true }),
      item("test", { x: 500, y: 100, w: 80, h: 40 }, { nest: "state", movable: true }),
      item("part", { x: 500, y: 300, w: 80, h: 40 }, { nest: "part", movable: true }),
      item("inh", { x: 500, y: 400, w: 80, h: 40 }, { nest: "state", movable: false }),
    ]);
  it("targets a node of the same family with the pointer well inside it", () => {
    expect(dropTargetAt(states(), "test", { x: 300, y: 250 })).toEqual({ id: "big" });
  });
  it("does not nest when the pointer is within 12 px of the target's border (a sibling overlap)", () => {
    expect(dropTargetAt(states(), "test", { x: 105, y: 250 })).toBeUndefined();
    expect(dropTargetAt(states(), "test", { x: 300, y: 295 })).toBeUndefined();
  });
  it("does not target another family, the owner it already has, or itself", () => {
    const s = states();
    expect(dropTargetAt(s, "part", { x: 300, y: 250 })).toBeUndefined();
    expect(dropTargetAt(s, "inner", { x: 300, y: 250 })).toBeUndefined();
    expect(dropTargetAt(s, "test", { x: 540, y: 120 })).toBeUndefined();
  });
  it("moves out only when the whole dragged box is outside its parent; an overshoot stays a layout move", () => {
    const s = states();
    expect(dropTargetAt(s, "inner", { x: 700, y: 600 }, { x: 40, y: 0 })).toBeUndefined(); // box still overlaps big
    expect(dropTargetAt(s, "inner", { x: 700, y: 600 }, { x: 400, y: 0 })).toEqual({});
    expect(dropTargetAt(s, "test", { x: 700, y: 600 }, { x: 400, y: 0 })).toBeUndefined();
  });
  it("does not move inherited nodes", () => {
    expect(dropTargetAt(states(), "inh", { x: 300, y: 250 })).toBeUndefined();
  });
  function drag(dwell: boolean) {
    const nests: [string, string | undefined][] = [];
    const edits: DiagramEdit[] = [];
    const targets: (string | undefined)[] = [];
    const timers: (() => void)[] = [];
    const ia = new Interaction({
      onSelection: () => {}, onPreview: () => {}, onEdit: (e) => edits.push(e), onPan: () => {}, onPanEnd: () => {}, onMenu: () => {}, zoom: () => 1,
      setTimer: (fn) => timers.push(fn), clearTimer: () => {},
      onDropTarget: (t) => targets.push(t?.id), onNest: (id, t) => nests.push([id, t]),
    });
    ia.setScene(states());
    const p = (x: number, y: number): PointerInput => ({ x, y, sx: x, sy: y, button: 0, shift: false, mod: false, space: false });
    ia.pointerDown(p(540, 120));
    ia.pointerMove(p(300, 250));
    if (dwell) for (const t of timers) t();
    ia.pointerUp(p(300, 250));
    return { nests, edits, targets };
  }
  it("shows the highlight and nests only after the target stayed the candidate for the dwell time", () => {
    const r = drag(true);
    expect(r.targets).toContain("big");
    expect(r.nests).toEqual([["test", "big"]]);
    expect(r.edits).toEqual([]);
  });
  it("a release before the dwell time is a layout move, not a nest, and shows no highlight", () => {
    const r = drag(false);
    expect(r.targets.filter((t) => t !== undefined)).toEqual([]);
    expect(r.nests).toEqual([]);
    expect(r.edits).toHaveLength(1);
  });
});

describe("drop feedback while dragging (D111)", () => {
  const item = (id: string, abs: Box, extra: Partial<SceneItem> = {}): SceneItem => ({ id, rel: abs, abs, min: { w: 60, h: 40 }, headerH: 30, ...extra });
  const world = () =>
    new Scene([
      item("big", { x: 100, y: 100, w: 300, h: 200 }, { nest: "state", movable: true }),
      item("inner", { x: 120, y: 140, w: 80, h: 40 }, { parent: "big", nest: "state", movable: true }),
      item("test", { x: 500, y: 100, w: 80, h: 40 }, { nest: "state", movable: true }),
      item("pkg", { x: 500, y: 300, w: 200, h: 150 }, { nest: "package", movable: true }),
      item("part", { x: 100, y: 400, w: 200, h: 100 }, { nest: "part", movable: true }),
      item("req", { x: 800, y: 100, w: 80, h: 40 }),
    ]);
  it("lists containers of its family and packages as valid, other containers as invalid; the owner and itself are left alone", () => {
    const f = dropFeedbackAt(world(), "test", { x: 540, y: 120 })!;
    expect(f.valid.sort()).toEqual(["big", "inner", "pkg"]);
    expect(f.invalid).toEqual(["part"]);
    const inner = dropFeedbackAt(world(), "inner", { x: 150, y: 150 })!;
    expect(inner.valid.sort()).toEqual(["pkg", "test"]);
    expect(inner.invalid).toEqual(["part"]);
  });
  it("reports what lies under the pointer, only when well inside", () => {
    expect(dropFeedbackAt(world(), "test", { x: 300, y: 250 })!.hover).toBe("valid");
    expect(dropFeedbackAt(world(), "test", { x: 200, y: 450 })!.hover).toBe("invalid");
    expect(dropFeedbackAt(world(), "test", { x: 102, y: 450 })!.hover).toBeUndefined();
    expect(dropFeedbackAt(world(), "inner", { x: 300, y: 250 })!.hover).toBeUndefined(); // its own owner
  });
  it("shows nothing for a node that cannot nest", () => {
    expect(dropFeedbackAt(world(), "req", { x: 300, y: 250 })).toBeUndefined();
  });
  function run(release: { x: number; y: number }, helpers = false) {
    const edits: DiagramEdit[] = [], fb: (string | undefined)[] = [], nests: unknown[] = [], previews: (Map<string, Box> | undefined)[] = [];
    const ia = new Interaction({
      onSelection: () => {}, onPreview: (b) => previews.push(b), onEdit: (e) => edits.push(e), onPan: () => {}, onPanEnd: () => {}, onMenu: () => {}, zoom: () => 1,
      setTimer: () => 0, clearTimer: () => {},
      onDropFeedback: (f) => fb.push(f ? `${f.valid.length}/${f.invalid.length}/${f.hover ?? ""}` : undefined), onNest: (...a) => nests.push(a),
    });
    ia.setScene(world());
    ia.setHelperLines(helpers);
    const p = (x: number, y: number): PointerInput => ({ x, y, sx: x, sy: y, button: 0, shift: false, mod: false, space: false });
    ia.pointerDown(p(540, 120));
    ia.pointerMove(p(release.x, release.y));
    ia.pointerUp(p(release.x, release.y));
    return { edits, fb, nests, previews };
  }
  it("shows feedback during the drag, clears it on release, and a release on an invalid container changes nothing", () => {
    const r = run({ x: 200, y: 450 });
    expect(r.fb[0]).toBe("3/1/invalid");
    expect(r.fb[r.fb.length - 1]).toBeUndefined();
    expect(r.edits).toEqual([]);
    expect(r.nests).toEqual([]);
    expect(r.previews[r.previews.length - 1]).toBeUndefined();
  });
  it("a release on empty canvas is still a layout move", () => {
    const r = run({ x: 900, y: 600 });
    expect(r.edits).toHaveLength(1);
  });
});

describe("snap and helper lines in a move", () => {
  const item = (id: string, abs: Box): SceneItem => ({ id, rel: abs, abs, min: { w: 10, h: 10 }, headerH: 20 });
  function move(snapOn: boolean, helpers: boolean, dx = 197) {
    const edits: DiagramEdit[] = [];
    let guides = 0;
    const ia = new Interaction({
      onSelection: () => {}, onPreview: () => {}, onEdit: (e) => edits.push(e), onPan: () => {}, onPanEnd: () => {}, onMenu: () => {}, zoom: () => 1,
      setTimer: () => 0, clearTimer: () => {}, onGuides: (g) => { guides = g?.length ?? 0; },
    });
    ia.setScene(new Scene([item("a", { x: 0, y: 0, w: 40, h: 40 }), item("b", { x: 203, y: 100, w: 40, h: 40 })]));
    ia.setSnap(snapOn);
    ia.setHelperLines(helpers);
    const p = (x: number, y: number): PointerInput => ({ x, y, sx: x, sy: y, button: 0, shift: false, mod: false, space: false });
    ia.pointerDown(p(20, 20));
    ia.pointerMove(p(20 + dx, 20 + 53));
    const during = guides;
    ia.pointerUp(p(20 + dx, 20 + 53));
    const box = (edits[0] as { boxes: { x: number; y: number }[] }).boxes[0]!;
    return { x: box.x, y: box.y, during, after: guides };
  }
  it("snap on rounds to the 8 px grid, off keeps the exact position", () => {
    expect(move(true, false)).toMatchObject({ x: 200, y: 56 });
    expect(move(false, false)).toMatchObject({ x: 197, y: 53 });
  });
  it("helper lines pull the node onto the neighbour's edge, show a line while dragging and none after", () => {
    const r = move(false, true, 199);
    expect(r.x).toBe(203);
    expect(r.during).toBeGreaterThan(0);
    expect(r.after).toBe(0);
  });
});

describe("parent frame growth (issue 728)", () => {
  it("grows the parent when a child is dragged past its right and bottom edges", () => {
    const plan = planMove(scene(), ["kid"], 400, 300, false);
    const kid = plan.get("kid")!;
    const box = plan.get("box")!;
    expect(box.w).toBeGreaterThanOrEqual(kid.x + 120);
    expect(box.h).toBeGreaterThanOrEqual(kid.y + 60);
    expect(box.w).toBeGreaterThan(400);
  });
  it("commits the grown frame and the moved child as one layout edit, so one undo reverts both", () => {
    const t = setup();
    t.ia.pointerDown(t.ptr(150, 200)); t.ia.pointerMove(t.ptr(550, 500)); t.ia.pointerUp(t.ptr(550, 500));
    expect(t.edits.length).toBe(1);
    const e = t.edits[0] as Extract<DiagramEdit, { kind: "layout" }>;
    expect(e.kind).toBe("layout"); // a layout edit: kept in memory until the diagram is saved, no model change
    expect(e.boxes.map((b) => b.id).sort()).toEqual(["box", "kid"]);
  });
  it("still stops a child at the left and top of its parent", () => {
    const plan = planMove(scene(), ["kid"], -500, -500, false);
    expect(plan.get("kid")!.x).toBeGreaterThanOrEqual(0);
    expect(plan.has("box")).toBe(false);
  });
});

describe("a drop in another lane (add-action-swimlanes D225)", () => {
  it("goes back to its own lane across the flow, inside it", async () => {
    const { keepInLanes, Scene } = await import("./interaction.js");
    const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
    const scene = new Scene([{ id: "a", rel: box(10, 10, 40, 20), abs: box(10, 10, 40, 20), min: { w: 10, h: 10 }, headerH: 10 }]);
    const lanes = { of: new Map([["a", box(0, 0, 100, 200)]]), down: true };
    const inside = keepInLanes(new Map([["a", { x: 30, y: 80 }]]), scene, lanes);
    expect(inside.returned).toBe(false);
    expect(inside.plan.get("a")).toEqual({ x: 30, y: 80 });
    const out = keepInLanes(new Map([["a", { x: 150, y: 80 }]]), scene, lanes);
    expect(out.returned).toBe(true);
    expect(out.plan.get("a")).toEqual({ x: 50, y: 80 });
  });
});
