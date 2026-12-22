import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { drawnCrossings } from "./crossings.js";
import { routedCrossings } from "./layout-score.js";
import { absoluteBoxes, type Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike, type LayoutResult } from "./layout.js";
import { buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;

const node = (id: string, shape: VmNode["shape"], extra: Partial<VmNode> = {}): VmNode => ({ id, shape, label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, style: VmEdge["style"], label?: string): VmEdge => ({ id, source, target, style, derived: false, resolved: true, ...(label ? { label } : {}) });

/** Crossings of the lines as the renderer draws them (ELK's routes where they fit, else computed ones). */
const crossingsOf = (vm: ViewModel, r: LayoutResult): number => routedCrossings(absoluteBoxes(vm, r.boxes), vm.edges, r.routes);

/** A hub part joined by an interface to each of `n` others, the others joined in a ring by a few connections. */
function hub(n: number): ViewModel {
  const nodes = [node("hub", "usage"), ...Array.from({ length: n }, (_, i) => node(`p${i}`, "usage"))];
  const edges = Array.from({ length: n }, (_, i) => edge(`h${i}`, "hub", `p${i}`, "interface"));
  for (let i = 0; i < n; i++) edges.push(edge(`r${i}`, `p${i}`, `p${(i + 2) % n}`, "connection"));
  for (let i = 0; i < n; i += 2) edges.push(edge(`b${i}`, `p${i}`, `p${(i + n / 2) % n}`, "binding"));
  return { kind: "interconnection", root: "hub", nodes, edges };
}

/** 7 states, 17 transitions between distinct pairs, several of them back edges. */
function machine(): ViewModel {
  const names = ["Off", "Boot", "Idle", "Run", "Pause", "Fault", "Stop"];
  const nodes = [node("start", "start", { variant: "start" }), ...names.map((n) => node(n, "state"))];
  const pairs: [string, string][] = [["Off", "Boot"], ["Boot", "Idle"], ["Idle", "Run"], ["Run", "Pause"], ["Pause", "Run"], ["Run", "Idle"], ["Pause", "Idle"], ["Run", "Fault"], ["Pause", "Fault"], ["Idle", "Fault"], ["Boot", "Fault"], ["Fault", "Stop"], ["Stop", "Off"], ["Fault", "Boot"], ["Idle", "Stop"], ["Run", "Stop"], ["Pause", "Stop"]];
  const edges = [edge("t0", "start", "Off", "transition"), ...pairs.map(([a, b], i) => edge(`t${i + 1}`, a, b, "transition", `e${i}`))];
  return { kind: "stateTransition", root: "Off", nodes, edges };
}

/** A package of 10 parts with a few connections. */
function pkg(): ViewModel {
  const nodes = [node("pkg", "package"), ...Array.from({ length: 10 }, (_, i) => node(`c${i}`, "usage", { parent: "pkg" }))];
  const links: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [3, 7], [7, 8], [8, 9], [1, 6], [2, 8], [0, 9], [3, 5], [4, 9], [6, 8], [1, 7]];
  const edges = links.map(([a, b], i) => edge(`k${i}`, `c${a}`, `c${b}`, "connection"));
  return { kind: "general", root: "pkg", nodes, edges };
}

const columns = (vm: ViewModel, r: LayoutResult, parent: string): number => new Set(vm.nodes.filter((n) => n.parent === parent).map((n) => Math.round(r.boxes.get(n.id)!.x / 20))).size;

/** A chain of ten specialisations in a package: ELK stacks them in one column. */
function chain(): ViewModel {
  const nodes = [node("pkg", "package"), ...Array.from({ length: 10 }, (_, i) => node(`c${i}`, "definition", { parent: "pkg" }))];
  const edges = Array.from({ length: 9 }, (_, i) => edge(`s${i}`, `c${i + 1}`, `c${i}`, "specialization"));
  return { kind: "general", root: "pkg", nodes, edges };
}

describe("auto layout ordering", () => {
  it("lays a hub with many interfaces out with few crossings (#760)", async () => {
    const vm = hub(10);
    const r = await layoutDiagram(vm, elk, measure);
    // As drawn: the hub grew and its lines were routed together (#898), which a count of lines routed one by one does not see.
    const drawn = drawnCrossings(buildSvg(vm, r.boxes, measure, {}, { routes: r.routes }).routes, vm.edges.map((e) => e.id)).length;
    expect(drawn).toBeLessThanOrEqual(20); // 24 with the hub at the size of its text
  });
  it("lays a state machine out with few crossings (#773)", async () => {
    const vm = machine();
    const r = await layoutDiagram(vm, elk, measure);
    expect(crossingsOf(vm, r)).toBeLessThanOrEqual(8); // 29 before
  });
  it("puts the parts of a package in more than one column (#728)", async () => {
    for (const vm of [pkg(), chain()]) {
      const r = await layoutDiagram(vm, elk, measure);
      expect(columns(vm, r, "pkg")).toBeGreaterThan(1);
    }
  });
  it("gives the same layout on every run (the candidates tried depend on size, not time)", async () => {
    for (const vm of [hub(10), hub(20), machine()]) {
      const a = await layoutDiagram(vm, elk, measure), b = await layoutDiagram(vm, elk, measure);
      expect([...b.boxes]).toEqual([...a.boxes]);
    }
  });
});
