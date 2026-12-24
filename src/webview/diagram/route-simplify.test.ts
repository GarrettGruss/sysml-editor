/** Fewer turns after a layout (issue 1037): each rule of the pass, and the router's comparison of a first route that has no fault. */
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { isBetter, wholeLayout } from "./auto-layout.js";
import type { BarResult } from "./bar.js";
import type { Box, Pt } from "./geometry.js";
import type { ElkLike } from "./layout.js";
import { routeOrthogonal, segmentThroughBox } from "./routing.js";
import { HARD_FAULT, labelFaults, nearParallel, simplifyRoutes, turnsOf } from "./route-simplify.js";
import { loopSpace } from "./loops.js";

const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: object = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra }) as unknown as VmNode;
const edge = (id: string, source: string, target: string, extra: object = {}): VmEdge => ({ id, source, target, style: "association", resolved: true, ...extra }) as unknown as VmEdge;
const pts = (...p: [number, number][]): Pt[] => p.map(([x, y]) => ({ x, y }));

/** Boxes, lines and their routes as a layout leaves them; every other box is an obstacle of a line. */
function run(boxes: Record<string, Box>, lines: { e: VmEdge; route: Pt[]; label?: Box }[], extra: Partial<ViewModel> = {}, kind = "general") {
  const vm = { kind, root: "R", nodes: Object.keys(boxes).map((id) => node(id)), edges: lines.map((l) => l.e), ...extra } as unknown as ViewModel;
  const context = new Map(lines.map((l) => [l.e.id, { obstacles: Object.entries(boxes).filter(([id]) => id !== l.e.source && id !== l.e.target).map(([, b]) => b), frames: [] as Box[] }]));
  const labels = new Map(lines.flatMap((l) => (l.label ? [[l.e.id, l.label] as const] : [])));
  const out = simplifyRoutes({ vm, abs: new Map(Object.entries(boxes)), routes: new Map(lines.map((l) => [l.e.id, l.route])), labels, context, merged: new Map(), measure });
  return out;
}
const A: Box = { x: 0, y: 0, w: 120, h: 40 }, B: Box = { x: 20, y: 200, w: 120, h: 40 };

describe("a line with fewer turns replaces the layout's route", () => {
  it("a Z between boxes that face each other becomes straight", () => {
    const out = run({ a: A, b: B }, [{ e: edge("e", "a", "b"), route: pts([30, 40], [30, 120], [100, 120], [100, 200]) }]);
    const r = out.get("e")!;
    expect(r).toBeDefined();
    expect(turnsOf(r)).toBe(0);
    expect(r[0]!.y).toBe(40);
    expect(r[1]!.y).toBe(200);
    expect(r[0]!.x).toBe(r[1]!.x);
  });
  it("a line that is straight already, or has one turn that cannot go, stays", () => {
    expect(run({ a: A, b: B }, [{ e: edge("e", "a", "b"), route: pts([60, 40], [60, 200]) }]).size).toBe(0);
    const c: Box = { x: 300, y: 300, w: 100, h: 40 };
    const out = run({ a: A, c }, [{ e: edge("e", "a", "c"), route: pts([120, 20], [350, 20], [350, 300]) }]);
    expect(out.size).toBe(0);
  });
  it("a route through a box does not win, even with fewer turns", () => {
    const wall: Box = { x: 0, y: 90, w: 300, h: 30 };
    const out = run({ a: A, b: B, wall }, [{ e: edge("e", "a", "b"), route: pts([120, 20], [330, 20], [330, 220], [140, 220]) }]);
    // Any route it takes keeps off the wall.
    for (const r of out.values()) expect(r.some((p, i) => i > 0 && p.y > 80 && p.y < 130 && r[i - 1]!.y > 80 && r[i - 1]!.y < 130 && p.x < 300)).toBe(false);
    const straight = out.get("e");
    if (straight) expect(straight.length === 2 && straight[0]!.x < 300).toBe(false);
  });
  it("adds no crossing: a line that the straight route would cross keeps its route", () => {
    const other = pts([-60, 120], [200, 120]);
    const mid: Box = { x: -80, y: 110, w: 10, h: 20 }, far: Box = { x: 200, y: 110, w: 10, h: 20 };
    const out = run({ a: A, b: B, m: mid, f: far }, [
      { e: edge("e", "a", "b"), route: pts([120, 20], [250, 20], [250, 220], [140, 220]) },
      { e: edge("o", "m", "f"), route: other },
    ]);
    // Every straight or one-turn route between the boxes crosses the other line; the line that has none stays.
    expect(out.has("e")).toBe(false);
  });
  it("keeps 8 px from a parallel line", () => {
    const wall = pts([66, 40], [66, 200]);
    const out = run({ a: A, b: B, p: { x: 400, y: 0, w: 10, h: 10 }, q: { x: 400, y: 300, w: 10, h: 10 } }, [
      { e: edge("e", "a", "b"), route: pts([30, 40], [30, 120], [100, 120], [100, 200]) },
      { e: edge("o", "p", "q"), route: wall },
    ]);
    const r = out.get("e");
    expect(r).toBeDefined();
    expect(nearParallel(r!, [wall])).toBe(0);
  });
  it("keeps the 16 px out of its ends: an L with a short first run does not win", () => {
    // From a's right side across to b's top: the corner would sit 10 px from a.
    const a: Box = { x: 0, y: 0, w: 100, h: 40 }, b: Box = { x: 110, y: 120, w: 100, h: 40 };
    const out = run({ a, b }, [{ e: edge("e", "a", "b"), route: pts([100, 20], [140, 20], [140, 60], [160, 60], [160, 120]) }]);
    for (const r of out.values()) {
      const first = Math.abs(r[0]!.x - r[1]!.x) + Math.abs(r[0]!.y - r[1]!.y), last = Math.abs(r.at(-1)!.x - r.at(-2)!.x) + Math.abs(r.at(-1)!.y - r.at(-2)!.y);
      expect(first).toBeGreaterThanOrEqual(16);
      expect(last).toBeGreaterThanOrEqual(16);
    }
  });
  it("leaves room for a label that is longer than the straight part", () => {
    const a: Box = { x: 0, y: 0, w: 100, h: 40 }, b: Box = { x: 0, y: 300, w: 100, h: 40 };
    // Two columns of boxes leave a channel 40 px wide between a and b: a label of 140 px fits nowhere along it.
    const left: Box = { x: -400, y: 50, w: 430, h: 240 }, right: Box = { x: 70, y: 50, w: 400, h: 240 };
    const detour = pts([100, 20], [500, 20], [500, 320], [100, 320]);
    const label: Box = { x: 200, y: 5, w: 140, h: 14 };
    const boxes = { a, b, l: left, r: right };
    const withLabel = run(boxes, [{ e: edge("e", "a", "b", { label: "a very long name of a line" }), route: detour, label }]);
    expect(withLabel.get("e")?.length === 2).toBe(false);
    // Without a label the channel is fine, and the same line goes straight.
    const without = run(boxes, [{ e: edge("e", "a", "b"), route: detour }]);
    expect(without.get("e")?.length).toBe(2);
  });
});

describe("what the pass leaves alone", () => {
  it("self loops and a message", () => {
    const loop = pts([120, 10], [140, 10], [140, 30], [120, 30]);
    expect(run({ a: A }, [{ e: edge("l", "a", "a"), route: loop }]).size).toBe(0);
    expect(run({ a: A, b: B }, [{ e: edge("m", "a", "b", { fixed: true }), route: pts([30, 40], [30, 120], [100, 120], [100, 200]) }], {}, "sequence").size).toBe(0);
  });
  it("a tree of composition lines that share a stem keeps its stem", () => {
    const whole: Box = { x: 100, y: 0, w: 120, h: 40 };
    const kids: Record<string, Box> = { k1: { x: 0, y: 200, w: 100, h: 40 }, k2: { x: 130, y: 200, w: 100, h: 40 }, k3: { x: 260, y: 200, w: 100, h: 40 } };
    const lines = [
      { e: edge("c1", "w", "k1", { style: "composition" }), route: pts([160, 40], [160, 120], [50, 120], [50, 200]) },
      { e: edge("c2", "w", "k2", { style: "composition" }), route: pts([160, 40], [160, 120], [180, 120], [180, 200]) },
      { e: edge("c3", "w", "k3", { style: "composition" }), route: pts([160, 40], [160, 120], [310, 120], [310, 200]) },
    ];
    expect(run({ w: whole, ...kids }, lines).size).toBe(0);
  });
  it("a port keeps its end and its side", () => {
    const owner: Box = { x: 0, y: 0, w: 200, h: 100 }, port: Box = { x: 193, y: 40, w: 14, h: 14 }, far: Box = { x: 300, y: 200, w: 100, h: 40 };
    const vm = { kind: "general", root: "R", nodes: [node("o"), node("p", { shape: "port", attachedTo: "o" }), node("f")], edges: [edge("e", "p", "f")] } as unknown as ViewModel;
    const route = pts([207, 47], [260, 47], [260, 220], [300, 220]);
    const r = simplifyRoutes({ vm, abs: new Map([["o", owner], ["p", port], ["f", far]]), routes: new Map([["e", route]]), labels: new Map(), context: new Map([["e", { obstacles: [owner], frames: [] }]]), merged: new Map(), measure });
    const n = r.get("e");
    if (n) { expect(n[0]).toEqual({ x: 207, y: 47 }); expect(n[1]!.y).toBe(47); }
  });
  it("two lines between the same boxes run side by side, 16 px apart", () => {
    const out = run({ a: A, b: B }, [
      { e: edge("e1", "a", "b"), route: pts([30, 40], [30, 120], [100, 120], [100, 200]) },
      { e: edge("e2", "b", "a"), route: pts([110, 200], [110, 130], [20, 130], [20, 40]) },
    ]);
    const r1 = out.get("e1"), r2 = out.get("e2");
    expect(r1 && r2).toBeTruthy();
    expect(turnsOf(r1!) + turnsOf(r2!)).toBe(0);
    expect(Math.abs(r1![0]!.x - r2![0]!.x)).toBeGreaterThanOrEqual(16);
  });
  it("gives the same answer for the same input", () => {
    const lines = [{ e: edge("e", "a", "b"), route: pts([30, 40], [30, 120], [100, 120], [100, 200]) }];
    expect(JSON.stringify([...run({ a: A, b: B }, lines)])).toBe(JSON.stringify([...run({ a: A, b: B }, lines)]));
  });
});

const bar = (over: Partial<BarResult>): BarResult => ({ meetsBar: true, problems: [], crossings: 3, turns: 40, crossingItems: [], width: 1000, height: 1000, ...over });
describe("choosing between two layouts by turns", () => {
  it("of two that meet the bar with about the same crossings, clearly fewer turns win over a slightly smaller drawing", () => {
    expect(isBetter(bar({ turns: 20, width: 1100 }), bar({ turns: 40 }))).toBe(true);
    expect(isBetter(bar({ turns: 40 }), bar({ turns: 20, width: 1100 }))).toBe(false);
  });
  it("a few turns do not decide, and crossings come first, but not at any price", () => {
    expect(isBetter(bar({ turns: 38, width: 1100 }), bar({ turns: 40 }))).toBe(false);
    expect(isBetter(bar({ turns: 20, crossings: 9 }), bar({ turns: 40, crossings: 3 }))).toBe(false);
    expect(isBetter(bar({ turns: 40, crossings: 3 }), bar({ turns: 20, crossings: 9 }))).toBe(true);
    // Six crossings less for 30 turns more.
    expect(isBetter(bar({ turns: 10, crossings: 9 }), bar({ turns: 40, crossings: 3 }))).toBe(true);
    expect(isBetter(bar({ turns: 40, crossings: 3 }), bar({ turns: 10, crossings: 9 }))).toBe(false);
  });
});

describe("the router compares turns when its first route has no fault", () => {
  it("boxes that face each other with a common range get a straight line, not a Z", () => {
    const a: Box = { x: 0, y: 0, w: 100, h: 40 }, b: Box = { x: 40, y: 200, w: 100, h: 40 };
    const r = routeOrthogonal(a, b, undefined, undefined, [{ x: 400, y: 100, w: 20, h: 20 }], [], []);
    expect(r).toHaveLength(2);
    expect(r[0]!.x).toBe(r[1]!.x);
  });
});

describe("Auto Layout", () => {
  const diagram = (extra: Partial<ViewModel> = {}): ViewModel => {
    const ids = ["a", "b", "c", "d", "e", "f"];
    return { kind: "general", root: "R", nodes: ids.map((id) => node(id)), edges: [edge("ab", "a", "b"), edge("ac", "a", "c"), edge("bd", "b", "d"), edge("ce", "c", "e"), edge("df", "d", "f"), edge("ef", "e", "f"), edge("af", "a", "f"), edge("self", "c", "c")], ...extra } as unknown as ViewModel;
  };
  it("never gives more turns, crossings or problems than the layout engine's routes, and is the same on every run", async () => {
    const vm = diagram();
    const before = await wholeLayout(vm, new Map(), new Set(), elk, measure, { fewerTurns: false });
    const after = await wholeLayout(vm, new Map(), new Set(), elk, measure);
    expect(after.bar.turns).toBeLessThanOrEqual(before.bar.turns);
    expect(after.bar.crossings).toBeLessThanOrEqual(before.bar.crossings);
    expect(after.bar.problems.length).toBeLessThanOrEqual(before.bar.problems.length);
    expect(JSON.stringify(await wholeLayout(vm, new Map(), new Set(), elk, measure))).toBe(JSON.stringify(after));
  });
  it("lanes: an action flow with swimlanes", async () => {
    const vm = { kind: "actionFlow", root: "R", swimlanes: true, nodes: ["a1", "a2", "a3", "a4"].map((id, i) => node(id, { shape: "action", performer: i % 2 ? "p2" : "p1" })), edges: ["a1:a2", "a2:a3", "a3:a4", "a1:a3", "a1:a4"].map((s) => { const [x, y] = s.split(":") as [string, string]; return edge(`${x}${y}`, x, y, { style: "succession" }); }) } as unknown as ViewModel;
    const before = await wholeLayout(vm, new Map(), new Set(), elk, measure, { fewerTurns: false });
    const after = await wholeLayout(vm, new Map(), new Set(), elk, measure);
    expect(after.bar.turns).toBeLessThanOrEqual(before.bar.turns);
    expect(after.bar.crossings).toBeLessThanOrEqual(before.bar.crossings);
    expect(after.bar.problems.map((p) => p.code)).not.toContain("line-through-node");
  }, 60000);
  it("layout groups: the lines of the groups are no worse", async () => {
    const vm = diagram({ groups: [{ id: "g1", members: ["a", "b", "d"] } as never] });
    const before = await wholeLayout(vm, new Map(), new Set(), elk, measure, { fewerTurns: false });
    const after = await wholeLayout(vm, new Map(), new Set(), elk, measure);
    expect(after.bar.turns).toBeLessThanOrEqual(before.bar.turns);
    expect(after.bar.crossings).toBeLessThanOrEqual(before.bar.crossings);
    expect(after.bar.problems.map((p) => p.code)).toEqual(before.bar.problems.map((p) => p.code));
  }, 60000);
  it("a diagram of 100 lines takes about as long with the pass as without", async () => {
    const n = 40, nodes = Array.from({ length: n }, (_, i) => node(`n${i}`));
    const edges: VmEdge[] = [];
    for (let i = 0; i < 100; i++) edges.push(edge(`e${i}`, `n${i % n}`, `n${(i * 7 + 3) % n === i % n ? (i + 1) % n : (i * 7 + 3) % n}`));
    const vm = { kind: "general", root: "R", nodes, edges } as unknown as ViewModel;
    const t0 = performance.now();
    const before = await wholeLayout(vm, new Map(), new Set(), elk, measure, { fewerTurns: false, max: 1 });
    const t1 = performance.now();
    const after = await wholeLayout(vm, new Map(), new Set(), elk, measure, { max: 1 });
    const t2 = performance.now();
    console.log(`100 lines: ${Math.round(t1 - t0)} ms without, ${Math.round(t2 - t1)} ms with; turns ${before.bar.turns} -> ${after.bar.turns}`);
    expect(after.bar.turns).toBeLessThanOrEqual(before.bar.turns);
    expect(t2 - t1).toBeLessThan(2 * (t1 - t0) + 3000);
  }, 120000);
});

describe("found in the review of #1061", () => {
  const S1: Box = { x: 200, y: 0, w: 200, h: 80 }, S2: Box = { x: 0, y: 300, w: 200, h: 100 };
  const loop = pts([200, 306], [224, 306], [224, 394], [200, 394]);

  it("a line does not end inside the self loop of its node, and stays when that is the only simpler way", () => {
    const line = { e: edge("e", "a", "b"), route: pts([300, 80], [300, 200], [100, 200], [100, 300]) };
    const free = run({ a: S1, b: S2 }, [line]), looped = run({ a: S1, b: S2 }, [line, { e: edge("l", "b", "b"), route: loop }]);
    expect(turnsOf(free.get("e") ?? line.route)).toBeLessThan(2);
    for (const r of [looped.get("e") ?? line.route]) for (let i = 1; i < r.length; i++) expect(segmentThroughBox(r[i - 1]!, r[i]!, loopSpace(loop))).toBe(false);
  });

  it("ends on one side of a node keep the distance at which the drawing leaves them alone", () => {
    const boxes = { a: { x: 0, y: 0, w: 200, h: 60 }, b: { x: 0, y: 300, w: 80, h: 60 }, c: { x: 120, y: 300, w: 80, h: 60 } };
    const out = run(boxes, [{ e: edge("p", "a", "b"), route: pts([90, 60], [90, 150], [40, 150], [40, 300]) }, { e: edge("q", "a", "c"), route: pts([110, 60], [110, 180], [160, 180], [160, 300]) }]);
    expect(Math.abs(out.get("p")![0]!.x - out.get("q")![0]!.x)).toBeGreaterThanOrEqual(18);
  });

  it("labels: beside the line is no fault, on it a small one, on another line a hard one", () => {
    const boxes = new Map<string, Box>([["a", { x: 0, y: 0, w: 40, h: 40 }], ["b", { x: 0, y: 200, w: 40, h: 40 }]]);
    const vm = { nodes: [node("a"), node("b")], edges: [edge("e", "a", "b"), edge("f", "a", "b")] } as unknown as ViewModel;
    const routes = new Map([["e", pts([10, 40], [10, 200])], ["f", pts([35, 40], [35, 200])]]);
    const at = (x: number): number | undefined => labelFaults(vm, boxes, routes, new Map([["e", { x, y: 100, w: 20, h: 10 }]]), new Map()).get("e");
    expect(at(-15)).toBeUndefined();
    expect(at(0)).toBe(1);
    expect(at(20)).toBeGreaterThanOrEqual(HARD_FAULT);
  });

  it("a second Auto Layout gives the same drawing, and a node that stays keeps its place", async () => {
    const vm = { kind: "stateTransition", root: "R", nodes: ["a", "b", "c", "d"].map((id) => node(id, { shape: "state" })), edges: [edge("1", "a", "b"), edge("2", "b", "a"), edge("3", "a", "c"), edge("4", "c", "d"), edge("5", "a", "d"), edge("6", "c", "c", { label: "again" })] } as unknown as ViewModel;
    const one = await wholeLayout(vm, new Map(), new Set(), elk, measure);
    const rel = new Map(one.boxes.map((b) => [b.id, { x: b.x, y: b.y, w: b.w, h: b.h }]));
    const byId = new Map(one.edges.map((e) => [e.id, e.points]));
    const saved = { ...vm, nodes: vm.nodes.map((n) => ({ ...n, geometry: rel.get(n.id)! })), edges: vm.edges.map((e) => ({ ...e, points: byId.get(e.id)! })) } as unknown as ViewModel;
    const two = await wholeLayout(saved, rel, new Set(), elk, measure);
    expect(two.boxes).toEqual(one.boxes);
    expect(two.edges).toEqual(one.edges);
    const moved = new Map([...rel, ["b", { ...rel.get("b")!, x: rel.get("b")!.x + 60 }]]);
    const kept = await wholeLayout(saved, moved, new Set(["b"]), elk, measure);
    expect(kept.boxes.find((b) => b.id === "b")!.x).toBe(moved.get("b")!.x);
  });
});
