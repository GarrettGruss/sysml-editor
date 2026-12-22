import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import { barProblems } from "./bar.js";
import { labelSpots, offsetRoute, routeChannels, type RouterEnd, type Side } from "./channel-router.js";
import { drawnCrossings } from "./crossings.js";
import { absoluteBoxes, describeBox, type Box, type Measure, type Pt } from "./geometry.js";
import { HULL_PAD } from "./layout-groups.js";
import { hullBoxes, routedTogether, unclearLabel } from "./layout-lines.js";
import { layoutDiagram, type ElkLike, type LayoutResult } from "./layout.js";
import { alongBorder } from "./routing.js";
import { buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, extra: Partial<VmEdge> = {}): VmEdge => ({ id, source, target, style: "connection", derived: false, resolved: true, ...extra });
const diagram = (nodes: VmNode[], edges: VmEdge[], groups?: DiagramGroup[]): ViewModel => ({ kind: "general", root: "R", nodes, edges, ...(groups ? { groups } : {}) });

function draw(vm: ViewModel, lay: LayoutResult) {
  const svg = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
  const abs = absoluteBoxes(vm, lay.boxes);
  const crossings = drawnCrossings(svg.routes, vm.edges.map((e) => e.id)).length;
  const unclear = [...svg.labels].filter(([id, l]) => unclearLabel(l, svg.routes.get(id)!, [...svg.routes].filter(([k]) => k !== id).map(([, r]) => r))).map(([id]) => id);
  return { lay, svg, abs, crossings, unclear, bar: barProblems(vm, abs, svg.routes, svg.labels, { maxCrossings: 1e9 }) };
}
const drawn = async (vm: ViewModel) => draw(vm, await layoutDiagram(vm, elk, measure));
const inBox = (r: readonly Pt[], b: Box) => r.every((p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
const extent = (abs: ReadonlyMap<string, Box>): Box => { const l = [...abs.values()], x = Math.min(...l.map((b) => b.x)), y = Math.min(...l.map((b) => b.y)); return { x, y, w: Math.max(...l.map((b) => b.x + b.w)) - x, h: Math.max(...l.map((b) => b.y + b.h)) - y }; };

/** Two groups of six nodes with a line from each node of the first to a node of the second, in a scrambled order. */
function two(hull?: "dashed") {
  const a = Array.from({ length: 6 }, (_, i) => node(`a${i + 1}`)), b = Array.from({ length: 6 }, (_, i) => node(`b${i + 1}`));
  const order = [3, 1, 5, 0, 4, 2];
  const edges = a.map((n, i) => edge(`e${i}`, n.id, b[order[i]!]!.id));
  const groups: DiagramGroup[] = [{ id: "ga", members: a.map((n) => n.id), ...(hull ? { hull } : {}) }, { id: "gb", members: b.map((n) => n.id), ...(hull ? { hull } : {}) }];
  return { nodes: [...a, ...b], edges, groups };
}

/** The state machine of the language server (architecture/diagrams/states/LanguageServerLifecycle), its first states in one group and the others in a second. */
function lifecycle(): ViewModel {
  const s = ["start", "ready", "restarting", "failed", "stopped", "starting", "initialising", "indexing"];
  const t: [string, string, string?][] = [["start", "stopped"], ["stopped", "starting", "StartRequestSignal"], ["starting", "initialising", "VersionCheckedSignal"], ["starting", "failed", "VersionMismatchSignal"], ["starting", "stopped", "ShutdownSignal"],
    ["initialising", "indexing", "InitializeAnsweredSignal"], ["initialising", "restarting", "ServerExitedSignal"], ["initialising", "failed", "CrashLimitSignal"], ["indexing", "ready", "WorkspaceLoadedSignal"], ["indexing", "restarting", "ServerExitedSignal"],
    ["indexing", "failed", "CrashLimitSignal"], ["ready", "restarting", "ServerExitedSignal"], ["ready", "failed", "CrashLimitSignal"], ["ready", "starting", "StartRequestSignal"], ["ready", "stopped", "ShutdownSignal"],
    ["restarting", "starting", "RestartTimerSignal"], ["restarting", "stopped", "ShutdownSignal"], ["failed", "starting", "StartRequestSignal"], ["failed", "stopped", "ShutdownSignal"]];
  const nodes = [node("m", { shape: "definition", label: "Lifecycle", keyword: "\u00abstate def\u00bb" }), ...s.map((id) => node(id, { parent: "m", ...(id === "start" ? { shape: "start", label: "" } : { keyword: "\u00abstate\u00bb" }) }))];
  return { kind: "stateTransition", root: "R", nodes, edges: t.map(([a, b, l], i) => edge(`t${i}`, a, b, { style: "transition", ...(l ? { label: l } : {}) })), groups: [{ id: "g1", members: s.slice(0, 4) }, { id: "g2", members: s.slice(4) }] };
}

describe("lines across groups (D214)", () => {
  it("draws the lines between two groups without a crossing, through no node and inside the drawing", async () => {
    const { nodes, edges, groups } = two();
    const g = await drawn(diagram(nodes, edges, groups));
    expect(g.crossings).toBe(0);
    expect(g.bar.problems).toEqual([]);
    for (const r of g.svg.routes.values()) expect(inBox(r, extent(g.abs))).toBe(true);
  });
  it("keeps the lines of a state machine inside its frame, and each label clearly at one line", async () => {
    const vm = lifecycle(), g = await drawn(vm), m = g.abs.get("m")!, top = m.y + describeBox(vm.nodes[0]!, measure).bodyTop;
    for (const [id, r] of g.svg.routes) expect(inBox(r, { x: m.x + 8, y: top + 8, w: m.w - 16, h: m.y + m.h - top - 16 }), id).toBe(true);
    for (const [id, l] of g.svg.labels) expect(inBox([{ x: l.x, y: l.y }, { x: l.x + l.w, y: l.y + l.h }], m), id).toBe(true);
    expect(g.unclear).toEqual([]);
    expect(g.crossings).toBeLessThanOrEqual(8);
    expect(g.bar.problems).toEqual([]);
  });
  it("gives the same lines twice", async () => {
    const a = await drawn(lifecycle()), b = await drawn(lifecycle());
    expect([...a.svg.routes]).toEqual([...b.svg.routes]);
    expect([...a.lay.boxes]).toEqual([...b.lay.boxes]);
  });
  it("draws a saved diagram with groups as it was laid out", async () => {
    const vm = lifecycle(), a = await drawn(vm);
    const saved: ViewModel = { ...vm, nodes: vm.nodes.map((n) => ({ ...n, geometry: { ...a.lay.boxes.get(n.id)! } })), edges: vm.edges.map((e) => ({ ...e, points: a.svg.routes.get(e.id)! })) };
    const b = await drawn(saved);
    expect([...b.svg.routes]).toEqual([...a.svg.routes]);
    expect([...b.svg.labels]).toEqual([...a.svg.labels]);
    expect([...b.lay.boxes].map(([id, x]) => [id, x])).toEqual([...a.lay.boxes].map(([id, x]) => [id, x]));
  });
  it("leaves nodes placed by hand and lines routed by hand where they are", async () => {
    const { nodes, edges, groups } = two();
    const at = { x: 500, y: 40, w: 90, h: 30 }, by = { x: 900, y: 40, w: 90, h: 30 };
    const pts = [{ x: 520, y: 40 }, { x: 520, y: 4 }, { x: 960, y: 4 }, { x: 960, y: 40 }];
    const vm = diagram(nodes.map((n) => (n.id === "a1" ? { ...n, geometry: at } : n.id === "b4" ? { ...n, geometry: by } : n)), edges.map((e) => (e.id === "e0" ? { ...e, points: pts } : e)), groups);
    const g = await drawn(vm);
    expect(g.abs.get("a1")).toEqual(at);
    expect(g.abs.get("b4")).toEqual(by);
    expect(g.svg.routes.get("e0")).toEqual(pts);
    expect(routedTogether(g.lay.routes.get("e0"))).toBe(false);
  });
  it("does not run a line along a dashed hull", async () => {
    const { nodes, edges, groups } = two("dashed"), vm = diagram(nodes, edges, groups);
    const g = await drawn(vm), hulls = hullBoxes(vm, g.abs);
    expect(hulls).toHaveLength(2);
    expect(hulls[0]!.x).toBe(Math.min(...[1, 2, 3, 4, 5, 6].map((i) => g.abs.get(`a${i}`)!.x)) - HULL_PAD);
    for (const e of edges) for (const h of hulls) expect(alongBorder(g.svg.routes.get(e.id)!, h), `${e.id} along a hull`).toBe(false);
  });
  it("lays out 180 nodes in 12 groups within a few seconds", async () => {
    const nodes = Array.from({ length: 180 }, (_, i) => node(`n${i}`)), edges = Array.from({ length: 220 }, (_, i) => edge(`e${i}`, `n${(i * 7) % 180}`, `n${(i * 13 + 5) % 180}`));
    const t = performance.now();
    const lay = await layoutDiagram(diagram(nodes, edges, Array.from({ length: 12 }, (_, g) => ({ id: `g${g}`, members: nodes.slice(g * 15, g * 15 + 15).map((n) => n.id) }))), elk, measure);
    // Far above the time it takes (2 to 4 s), so that a busy machine does not fail it.
    expect(performance.now() - t).toBeLessThan(30_000);
    expect(edges.filter((e) => e.source !== e.target && !lay.routes.has(e.id))).toEqual([]);
  }, 60_000);
});

describe("the lines of a hub (#898)", () => {
  it("draws 14 partners with a flow each way without a crossing, opposite flows side by side, nothing outside", async () => {
    const n = 14, edges = Array.from({ length: n }, (_, i) => [edge(`o${i}`, "hub", `e${i}`, { style: "flow" }), edge(`i${i}`, `e${i}`, "hub", { style: "flow" })]).flat();
    const vm = diagram([node("hub"), ...Array.from({ length: n }, (_, i) => node(`e${i}`))], edges);
    const g = await drawn(vm);
    expect(g.crossings).toBe(0);
    for (const r of g.svg.routes.values()) expect(inBox(r, extent(g.abs))).toBe(true);
    const ends = edges.map((e) => { const r = g.svg.routes.get(e.id)!; return e.source === "hub" ? r[0]! : r[r.length - 1]!; });
    for (let i = 0; i < n; i++) expect(Math.abs(ends[2 * i]!.x - ends[2 * i + 1]!.x) + Math.abs(ends[2 * i]!.y - ends[2 * i + 1]!.y)).toBe(16);
    for (const [i, p] of ends.entries()) for (const q of ends.slice(i + 1)) expect(Math.abs(p.x - q.x) + Math.abs(p.y - q.y)).toBeGreaterThanOrEqual(16);
  });
});

describe("the router", () => {
  const SIDES: Side[] = ["L", "R", "U", "D"];
  const end = (id: string, b: Box): RouterEnd => ({ id, box: b, sides: SIDES.map((side) => ({ side, ...(side === "L" || side === "R" ? { lo: b.y + 8, hi: b.y + b.h - 8 } : { lo: b.x + 8, hi: b.x + b.w - 8 }) })) });
  const a = { x: 0, y: 100, w: 60, h: 60 }, b = { x: 400, y: 100, w: 60, h: 60 }, extentOf = { x: 0, y: 0, w: 460, h: 260 };
  const route = (fixed: Pt[][], within?: Box, obstacles: Box[] = []) => routeChannels({ obstacles: [a, b, ...obstacles], borders: [], fixed, extent: extentOf, lines: [{ id: "l", src: end("a", a), tgt: end("b", b), free: new Set(), ...(within ? { within } : {}) }] }).get("l");
  it("goes round a line rather than across it", () => {
    const wall = [{ x: 230, y: 60 }, { x: 230, y: 250 }];
    const r = route([wall])!;
    expect(Math.min(...r.map((p) => p.y))).toBeLessThan(60);
    expect(route([])).toHaveLength(2);
  });
  it("never leaves the frame, and finds no way when there is none", () => {
    const within = { x: 0, y: 80, w: 460, h: 100 };
    expect(inBox(route([[{ x: 230, y: 60 }, { x: 230, y: 250 }]], within)!, within)).toBe(true);
    expect(route([], within, [{ x: 200, y: 70, w: 40, h: 120 }])).toBeUndefined();
  });
  it("draws the lines of a bundle side by side round corners", () => {
    expect(offsetRoute([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], 8)).toEqual([{ x: 0, y: 8 }, { x: 92, y: 8 }, { x: 92, y: 100 }]);
    expect(offsetRoute([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 10 }, { x: 0, y: 10 }], 8)).toBeUndefined();
  });
  it("offers places for a label only on stretches that hold it", () => {
    expect(labelSpots([{ x: 0, y: 0 }, { x: 30, y: 0 }], 40, 13)).toEqual([]);
    expect(labelSpots([{ x: 0, y: 0 }, { x: 100, y: 0 }], 40, 13)[0]).toEqual({ x: 30, y: -16, w: 40, h: 13 });
  });
});
