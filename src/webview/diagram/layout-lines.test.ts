import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import { barProblems } from "./bar.js";
import { drawnCrossings } from "./crossings.js";
import { absoluteBoxes, type Box, type Measure, type Pt } from "./geometry.js";
import { groupOfNodes, hullBoxes, HULL_PAD } from "./group-lines.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { alongBorder, crossingsWith, mazeRoute } from "./routing.js";
import { buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const node = (id: string): VmNode => ({ id, shape: "usage", label: id, resolved: true });
const edge = (id: string, source: string, target: string): VmEdge => ({ id, source, target, style: "connection", derived: false, resolved: true });
const diagram = (nodes: VmNode[], edges: VmEdge[], groups?: DiagramGroup[]): ViewModel => ({ kind: "general", root: "R", nodes, edges, ...(groups ? { groups } : {}) });

async function drawn(vm: ViewModel) {
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
  const abs = absoluteBoxes(vm, lay.boxes);
  const crossings = drawnCrossings(svg.routes, vm.edges.map((e) => e.id)).length;
  const bar = barProblems(vm, abs, svg.routes, svg.labels, { maxCrossings: 1e9 });
  return { lay, svg, abs, crossings, bar };
}

/** Two groups of six nodes with a line from each node of the first to a node of the second, in a scrambled order. */
function two(hull?: "dashed") {
  const a = Array.from({ length: 6 }, (_, i) => node(`a${i + 1}`)), b = Array.from({ length: 6 }, (_, i) => node(`b${i + 1}`));
  const order = [3, 1, 5, 0, 4, 2];
  const edges = a.map((n, i) => edge(`e${i}`, n.id, b[order[i]!]!.id));
  const groups: DiagramGroup[] = [{ id: "ga", members: a.map((n) => n.id), ...(hull ? { hull } : {}) }, { id: "gb", members: b.map((n) => n.id), ...(hull ? { hull } : {}) }];
  return { nodes: [...a, ...b], edges, groups };
}

describe("lines across groups (D214)", () => {
  it("finds the group of every node, nested groups and containers included", () => {
    const vm = diagram([node("p"), { ...node("c"), parent: "p" }, node("x")], [], [{ id: "g1", members: ["p"] }]);
    expect([...groupOfNodes(vm)]).toEqual([["p", "g1"], ["c", "g1"]]);
  });
  it("draws the lines between two groups with no more crossings than the same diagram without groups, and through no node", async () => {
    const { nodes, edges, groups } = two();
    const plain = await drawn(diagram(nodes, edges));
    const grouped = await drawn(diagram(nodes, edges, groups));
    expect(grouped.crossings).toBeLessThanOrEqual(Math.max(plain.crossings, 2));
    expect(grouped.bar.problems.filter((p) => p.code === "line-through-node" || p.code === "node-overlap")).toEqual([]);
  });
  it("keeps lines of different node pairs between the same two groups apart", async () => {
    const { nodes, edges, groups } = two();
    const g = await drawn(diagram(nodes, edges, groups));
    const runs = (r: readonly Pt[]) => r.slice(1).map((q, i) => [r[i]!, q] as const).filter(([p, q]) => (p.x === q.x) !== (p.y === q.y));
    for (const [i, e1] of edges.entries()) for (const e2 of edges.slice(i + 1)) {
      for (const [p, q] of runs(g.svg.routes.get(e1.id)!)) for (const [r, t] of runs(g.svg.routes.get(e2.id)!)) {
        const same = p.x === q.x && r.x === t.x && Math.abs(p.x - r.x) < 1, flat = p.y === q.y && r.y === t.y && Math.abs(p.y - r.y) < 1;
        if (!same && !flat) continue;
        const lo = same ? Math.max(Math.min(p.y, q.y), Math.min(r.y, t.y)) : Math.max(Math.min(p.x, q.x), Math.min(r.x, t.x));
        const hi = same ? Math.min(Math.max(p.y, q.y), Math.max(r.y, t.y)) : Math.min(Math.max(p.x, q.x), Math.max(r.x, t.x));
        expect(hi - lo, `${e1.id} and ${e2.id} share a run`).toBeLessThanOrEqual(2);
      }
    }
  });
  it("does not run a line along a dashed hull", async () => {
    const { nodes, edges, groups } = two("dashed");
    const g = await drawn(diagram(nodes, edges, groups));
    const hulls = hullBoxes(diagram(nodes, edges, groups), g.abs);
    expect(hulls).toHaveLength(2);
    // The hull is its members grown by the padding.
    const a = [1, 2, 3, 4, 5, 6].map((i) => g.abs.get(`a${i}`)!);
    expect(hulls[0]!.x).toBe(Math.min(...a.map((b) => b.x)) - HULL_PAD);
    for (const e of edges) for (const h of hulls) expect(alongBorder(g.svg.routes.get(e.id)!, h), `${e.id} along a hull`).toBe(false);
  });
});

describe("the maze router counts crossings", () => {
  const box = (x: number, y: number, w = 40, h = 40): Box => ({ x, y, w, h });
  it("prefers a longer way that crosses no line to a short one that crosses one", () => {
    const a = box(0, 100), b = box(300, 100);
    // A wall of one line between a and b, open at the top.
    const wall: Pt[][] = [[{ x: 150, y: 60 }, { x: 150, y: 220 }]];
    const bound = { x: -20, y: -60, w: 400, h: 400 };
    const plain = mazeRoute(a, b, "R", "L", [], bound, wall, [])!;
    const careful = mazeRoute(a, b, "R", "L", [], bound, wall, [], true)!;
    expect(crossingsWith(plain, wall)).toBe(1);
    expect(crossingsWith(careful, wall)).toBe(0);
  });
});
