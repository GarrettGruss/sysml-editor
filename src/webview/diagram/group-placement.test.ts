import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, countOverlaps, type Box } from "./geometry.js";
import { changedRoots, makeRoom, placeGroups, type Block } from "./group-placement.js";
import type { ElkLike } from "./layout.js";

const elk = new ELK() as unknown as ElkLike;
type Spec = { id: string; x: number; y: number; parent?: string; pinned?: true; placed?: true; w?: number; h?: number };
const rel = (ns: Spec[]) => new Map<string, Box>(ns.map((n) => [n.id, { x: n.x, y: n.y, w: n.w ?? 100, h: n.h ?? 40 }]));
const diagram = (ns: Spec[], lines: [string, string, { x: number; y: number }[]?][], groups?: DiagramGroup[]): ViewModel => ({
  kind: "general", root: "R", ...(groups ? { groups } : {}),
  nodes: ns.map(({ id, parent, pinned, placed }) => ({ id, shape: parent ? "usage" : "definition", label: id, resolved: true, ...(parent ? { parent } : {}), ...(pinned ? { pinned } : {}), ...(placed ? { placed } : {}), geometry: rel(ns).get(id)! })),
  edges: lines.map(([s, t, points]) => ({ id: `${s}-${t}`, source: s, target: t, style: "association", derived: false, resolved: true, ...(points ? { points } : {}) })),
} as unknown as ViewModel);
const row = (id: string, members: string[], more: Partial<DiagramGroup> = {}): DiagramGroup => ({ id, members, layout: { algorithm: "row" }, ...more });
/** Applies the answer: the boxes afterwards. */
async function run(ns: Spec[], lines: Parameters<typeof diagram>[1], before: DiagramGroup[] | undefined, after: DiagramGroup[] | undefined) {
  const vm = diagram(ns, lines, after), r = await placeGroups(before, vm, rel(ns), elk, measure), now = rel(ns);
  for (const { id, ...b } of r.boxes) now.set(id, b);
  expect(countOverlaps(vm, absoluteBoxes(vm, now))).toBe(0);
  return { r, now, moved: r.boxes.map((b) => b.id).sort() };
}
// Arranged by hand: four to group on the left, others far off.
const hand: Spec[] = [{ id: "a", x: 0, y: 0 }, { id: "b", x: 30, y: 200 }, { id: "c", x: 10, y: 400 }, { id: "d", x: 0, y: 600, placed: true }, { id: "far", x: 900, y: 333, placed: true }, { id: "low", x: 700, y: 610, placed: true }];

describe("a group change on a diagram arranged by hand (D217)", () => {
  it("a new group is laid out at its first member; every other node and line stays", async () => {
    const kept = [{ x: 900, y: 353 }, { x: 750, y: 353 }, { x: 750, y: 610 }];
    const { r, now, moved } = await run(hand, [["a", "b"], ["far", "low", kept]], undefined, [row("g1", ["a", "b", "c", "d"])]);
    expect(moved).toEqual(["b", "c", "d"]);
    expect(now.get("a")).toMatchObject({ x: 0, y: 0 });
    const xs = ["a", "b", "c", "d"].map((i) => now.get(i)!);
    expect(new Set(xs.map((b) => b.y)).size).toBe(1);
    expect(xs.every((b, i) => i === 0 || b.x > xs[i - 1]!.x)).toBe(true);
    expect(r.edges.find((e) => e.id === "far-low")!.points).toEqual(kept);
    expect(r.replaced).toEqual(["d"]);
  });
  it("a node in the way moves the shortest way, a pinned one never", async () => {
    const block: Spec = { id: "x", x: 200, y: 25, placed: true };
    const free = await run([...hand, block], [], undefined, [row("g1", ["a", "b", "c", "d"])]);
    expect(free.moved).toEqual(["b", "c", "d", "x"]);
    expect(free.now.get("x")!.x).toBe(200);
    expect(free.now.get("x")!.y).toBeGreaterThan(40);
    const pin = await run([...hand, { ...block, pinned: true }], [], undefined, [row("g1", ["a", "b", "c", "d"])]);
    expect(pin.now.get("x")).toMatchObject({ x: 200, y: 25 });
  });
  it("another arrangement keeps the corner of the group; a title or a dissolved group moves nothing", async () => {
    const ns: Spec[] = [{ id: "a", x: 300, y: 100 }, { id: "b", x: 440, y: 100 }, { id: "far", x: 20, y: 20 }], g = row("g1", ["a", "b"]);
    const col = await run(ns, [], [g], [{ ...g, layout: { algorithm: "column" } }]);
    expect(col.moved).toEqual(["b"]);
    expect(col.now.get("b")!.x).toBe(300);
    expect(col.now.get("b")!.y).toBeGreaterThan(140);
    for (const after of [[{ ...g, title: "T" }], undefined]) expect((await run(ns, [["a", "b"]], [g], after)).r).toEqual({ boxes: [], edges: [], replaced: [], keptRoutes: [], redrawnRoutes: 0 });
  });
  it("inside a container only the group moves, and the container grows and makes room", async () => {
    const ns: Spec[] = [{ id: "p", x: 0, y: 0, w: 200, h: 320 }, { id: "a", x: 40, y: 60, parent: "p" }, { id: "b", x: 40, y: 140, parent: "p" }, { id: "k", x: 40, y: 220, parent: "p" }, { id: "side", x: 230, y: 10 }, { id: "far", x: 900, y: 10 }];
    const { now, moved } = await run(ns, [], undefined, [row("g1", ["a", "b"])]);
    expect(moved).toEqual(["b", "p", "side"]);
    expect(now.get("p")!.w).toBeGreaterThanOrEqual(now.get("b")!.x + 100);
    expect(now.get("k")).toMatchObject({ x: 40, y: 220 });
  });
  it("a changed inner group lays out the groups round it, and another group moves as one", async () => {
    const inner = row("i", ["a", "b"]), outer = row("o", ["i", "c"]);
    const next = [{ ...inner, layout: { algorithm: "column" as const } }, outer];
    expect(changedRoots([inner, outer], next).map((g) => g.id)).toEqual(["o"]);
    expect(changedRoots([inner, outer], [{ ...inner, title: "x" }, outer])).toEqual([]);
    const ns: Spec[] = [{ id: "a", x: 0, y: 0 }, { id: "b", x: 0, y: 100 }, { id: "u", x: 150, y: 10 }, { id: "v", x: 150, y: 90 }], other: DiagramGroup = { id: "v2", members: ["u", "v"], layout: { algorithm: "column" } };
    const { now } = await run(ns, [], [other], [other, row("g1", ["a", "b"])]);
    expect([now.get("v")!.x - now.get("u")!.x, now.get("v")!.y - now.get("u")!.y]).toEqual([0, 80]);
  });
  it("is the same every time, and pushing ends in a crowd", async () => {
    const crowd: Block[] = Array.from({ length: 100 }, (_, i) => ({ ids: [`n${i}`], box: { x: (i % 10) * 105, y: Math.floor(i / 10) * 45, w: 100, h: 40 } })), mover = { ids: ["g"], box: { x: 300, y: 100, w: 400, h: 100 } };
    makeRoom(mover, crowd, ["right", "down", "left", "up"]);
    const all = [mover, ...crowd].map((b) => b.box);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i]!, b = all[j]!; expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false); }
    const once = await run(hand, [], undefined, [row("g1", ["a", "c"])]), twice = await run(hand, [], undefined, [row("g1", ["a", "c"])]);
    expect(once.r).toEqual(twice.r);
  });
});
