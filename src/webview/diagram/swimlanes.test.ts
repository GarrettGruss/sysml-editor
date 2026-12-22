/** Swimlanes of an Action Flow view (add-action-swimlanes D222 to D224, #791). Models are real SysML; layout is the lane layout itself. */
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel, type ViewModel } from "../../diagram/view-model.js";
import type { DiagramDocument } from "../../shared/diagram-format.js";
import { arialMeasure } from "./arial-measure.js";
import { absoluteBoxes, type Box } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { laneFrames, lanesSummary, planLanes } from "./swimlanes.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const measure = arialMeasure;

const MODEL = `package P {
  action def Act;
  part def Sys {
    part host : Host { perform action run : Act; perform action show : Act; }
    part fe : Fe { perform action parse : Act; perform action write : Act; }
    part part0 { part part1 : Fe { perform action deep : Act; } }
    first run then parse;
    first parse then deep;
    first deep then write;
    first write then show;
  }
  part def Host; part def Fe;
  action loose { action solo : Act; perform action x : Act; }
}`;

/** Four actions, two performers: part1 performs the first and last, part2 the second and third. */
const FOUR = `package Q {
  action def Act;
  part def S {
    part part1 { perform action a1 : Act; perform action a4 : Act; }
    part part2 { perform action a2 : Act; perform action a3 : Act; }
    first a1 then a2; first a2 then a3; first a3 then a4;
  }
}`;

async function flow(src: string, owner: string, refs: string[], ends: [string, string][], swimlanes = true, extra: Partial<DiagramDocument> = {}): Promise<ViewModel> {
  const ix = await modelOf({ "file:///ws/m.sysml": src });
  const doc: DiagramDocument = {
    version: 1, kind: "actionFlow", root: refs[0]!, sources: ["m.sysml"],
    nodes: refs.map((ref, i) => ({ id: `n${i}`, ref })),
    edges: ends.map(([a, b], i) => ({ id: `e${i}`, locator: { owner, kind: "succession", ends: [a, b] }, source: `n${refs.findIndex((r) => r.endsWith(`::${a.split(".").pop()!}`))}`, target: `n${refs.findIndex((r) => r.endsWith(`::${b.split(".").pop()!}`))}` })),
    ...(swimlanes ? { style: { swimlanes: true } } : {}),
    ...extra,
  } as DiagramDocument;
  return buildViewModel(doc, resolveDiagram(doc, ix), ix);
}

const BIG = ["P::Sys::host::run", "P::Sys::host::show", "P::Sys::fe::parse", "P::Sys::fe::write", "P::Sys::part0::part1::deep"];
const BIG_ENDS: [string, string][] = [["host.run", "fe.parse"], ["fe.parse", "part0.part1.deep"], ["part0.part1.deep", "fe.write"], ["fe.write", "host.show"]];

const abs = async (vm: ViewModel) => { const r = await layoutDiagram(vm, elk, measure); return { r, abs: absoluteBoxes(vm, r.boxes) }; };
const within = (a: Box, b: Box) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;

describe("lane of each node (D223)", () => {
  it("is off unless the view says so, and the layout is then untouched", async () => {
    const vm = await flow(MODEL, "P::Sys", BIG, BIG_ENDS, false);
    expect(vm.swimlanes).toBeUndefined();
    expect(planLanes(vm)).toBeUndefined();
    expect(laneFrames(vm, new Map(), measure)).toEqual([]);
  });

  it("has one lane per performer, headed with its name and type, in the order of each one's first action", async () => {
    const vm = await flow(MODEL, "P::Sys", BIG, BIG_ENDS);
    expect(vm.swimlanes).toBe(true);
    const plan = planLanes(vm)!;
    expect(plan.lanes.map((l) => l.title)).toEqual(["host : Host", "fe : Fe", "part0.part1 : Fe"]);
    expect(plan.lanes.every((l) => l.keyword === "\u00abperformer\u00bb")).toBe(true);
    expect(lanesSummary(vm)!.map((l) => l.actions.length)).toEqual([2, 2, 1]);
  });

  it("puts an action of a nested performer in a lane headed with the path, not inside another lane", async () => {
    const vm = await flow(MODEL, "P::Sys", BIG, BIG_ENDS);
    const deep = vm.nodes.find((n) => n.label.startsWith("deep"))!;
    expect(deep.performer).toMatchObject({ path: "part0.part1", type: "Fe" });
    expect(planLanes(vm)!.lanes.map((l) => l.id)).toHaveLength(3);
  });

  it("has a first lane, without «performer», for an action that nobody performs", async () => {
    const vm = await flow(MODEL, "P::Sys", ["P::loose::solo", ...BIG], BIG_ENDS);
    const plan = planLanes(vm)!;
    expect(plan.lanes[0]).toMatchObject({ id: "root", title: "solo" });
    expect(plan.lanes[0]!.keyword).toBeUndefined();
    expect(plan.lanes[0]!.nodes).toHaveLength(1);
    expect(plan.lanes).toHaveLength(4);
  });

  it("follows the model: an action moved to another performer is in the other lane", async () => {
    const moved = MODEL.replace("perform action parse : Act; ", "").replace("perform action run : Act;", "perform action run : Act; perform action parse : Act;");
    const vm = await flow(moved, "P::Sys", ["P::Sys::host::run", "P::Sys::host::parse", "P::Sys::host::show"], [["host.run", "host.parse"], ["host.parse", "host.show"]]);
    expect(planLanes(vm)!.lanes).toHaveLength(1);
    expect(planLanes(vm)!.lanes[0]!.nodes).toHaveLength(3);
  });
});

describe("rows and columns (D224)", () => {
  it("four actions of two performers: the first two stand in one row, the last two in the row below", async () => {
    const vm = await flow(FOUR, "Q::S", ["Q::S::part1::a1", "Q::S::part2::a2", "Q::S::part2::a3", "Q::S::part1::a4"], [["part1.a1", "part2.a2"], ["part2.a2", "part2.a3"], ["part2.a3", "part1.a4"]]);
    const { abs: a } = await abs(vm);
    const y = (l: string) => a.get(vm.nodes.find((n) => n.label.startsWith(l))!.id)!.y;
    expect(Math.abs(y("a1") - y("a2"))).toBeLessThan(1);
    expect(Math.abs(y("a3") - y("a4"))).toBeLessThan(1);
    expect(y("a3")).toBeGreaterThan(y("a1") + 40);
  });

  it("every action is inside its lane, and lanes touch and share top and bottom", async () => {
    const vm = await flow(MODEL, "P::Sys", [...BIG, "P::loose::solo"], BIG_ENDS);
    const { abs: a } = await abs(vm);
    const frames = laneFrames(vm, a, measure);
    expect(frames).toHaveLength(4);
    for (const f of frames) for (const id of f.lane.nodes) expect(within(a.get(id)!, f.box)).toBe(true);
    for (let i = 1; i < frames.length; i++) {
      expect(Math.abs(frames[i]!.box.x - (frames[i - 1]!.box.x + frames[i - 1]!.box.w))).toBeLessThan(1);
      expect(frames[i]!.box.y).toBe(frames[0]!.box.y);
      expect(frames[i]!.box.h).toBe(frames[0]!.box.h);
    }
  });

  it("start and done stand left of the lanes", async () => {
    const vm = await flow(FOUR, "Q::S", ["Q::S::part1::a1", "Q::S::part2::a2"], [["part1.a1", "part2.a2"]]);
    const start = { id: "s", shape: "start" as const, label: "", resolved: true, variant: "start" };
    const done = { id: "d", shape: "done" as const, label: "", resolved: true, variant: "done" };
    const lined: ViewModel = { ...vm, nodes: [...vm.nodes, start, done], edges: [...vm.edges, { id: "es", source: "s", target: "n0", style: "succession", derived: false, resolved: true }, { id: "ed", source: "n1", target: "d", style: "succession", derived: false, resolved: true }] };
    const { abs: a } = await abs(lined);
    const frames = laneFrames(lined, a, measure);
    const left = Math.min(...frames.map((f) => f.box.x));
    for (const id of ["s", "d"]) expect(a.get(id)!.x + a.get(id)!.w).toBeLessThanOrEqual(left);
    expect(a.get("s")!.y).toBeCloseTo(a.get("n0")!.y + (a.get("n0")!.h - a.get("s")!.h) / 2, 0);
  });

  it("is the same twice, and keeps a hand-placed node inside its lane", async () => {
    const vm = await flow(MODEL, "P::Sys", BIG, BIG_ENDS);
    const a = await layoutDiagram(vm, elk, measure), b = await layoutDiagram(vm, elk, measure);
    expect([...a.boxes]).toEqual([...b.boxes]);
    const first = vm.nodes[0]!;
    const placed: ViewModel = { ...vm, nodes: vm.nodes.map((n) => (n === first ? { ...n, geometry: { x: 5000, y: 300 } } : n)) };
    const c = await layoutDiagram(placed, elk, measure);
    const frames = laneFrames(placed, absoluteBoxes(placed, a.boxes), measure);
    const lane = frames.find((f) => f.lane.nodes.includes(first.id))!;
    expect(c.boxes.get(first.id)!.y).toBe(300);
    expect(c.boxes.get(first.id)!.x + c.boxes.get(first.id)!.w).toBeLessThanOrEqual(lane.box.x + lane.box.w);
    expect(c.placed.has(first.id)).toBe(false);
  });

  it("lays nothing out when every node has its place", async () => {
    const vm = await flow(MODEL, "P::Sys", BIG, BIG_ENDS);
    const first = await layoutDiagram(vm, elk, measure);
    const stored: ViewModel = { ...vm, nodes: vm.nodes.map((n) => { const b = first.boxes.get(n.id); return b && n.attachedTo === undefined ? { ...n, geometry: { x: b.x, y: b.y, w: b.w, h: b.h } } : n; }) };
    const again = await layoutDiagram(stored, elk, measure);
    expect(again.placed.size).toBe(0);
    expect(laneFrames(stored, absoluteBoxes(stored, again.boxes), measure).map((f) => f.box)).toEqual(laneFrames(vm, absoluteBoxes(vm, first.boxes), measure).map((f) => f.box));
  });

  it("with direction right the lanes are rows, one above the other", async () => {
    const vm = { ...(await flow(MODEL, "P::Sys", BIG, BIG_ENDS)), layoutDirection: "right" as const };
    const { abs: a } = await abs(vm);
    const frames = laneFrames(vm, a, measure);
    for (let i = 1; i < frames.length; i++) {
      expect(Math.abs(frames[i]!.box.y - (frames[i - 1]!.box.y + frames[i - 1]!.box.h))).toBeLessThan(1);
      expect(frames[i]!.box.x).toBe(frames[0]!.box.x);
    }
    for (const f of frames) for (const id of f.lane.nodes) expect(within(a.get(id)!, f.box)).toBe(true);
  });
});

describe("drawing and lines", () => {
  it("draws a dashed lane with its header under the nodes, and routes the lines across lanes", async () => {
    const vm = await flow(MODEL, "P::Sys", BIG, BIG_ENDS);
    const r = await layoutDiagram(vm, elk, measure);
    expect(r.routes.size).toBe(vm.edges.length);
    const svg = buildSvg(vm, r.boxes, measure, { palette: LIGHT_PALETTE }, { routes: r.routes });
    expect((svg.content.match(/data-lane="/g) ?? []).length).toBe(3);
    expect(svg.content).toContain("\u00abperformer\u00bb");
    expect(svg.content).toContain("part0.part1 : Fe");
    const frames = laneFrames(vm, absoluteBoxes(vm, r.boxes), measure);
    for (const p of [...svg.routes.values()].flat()) expect(p.x).toBeGreaterThanOrEqual(frames[0]!.box.x - 20);
  });

  it("draws no lane without the setting", async () => {
    const vm = await flow(MODEL, "P::Sys", BIG, BIG_ENDS, false);
    const r = await layoutDiagram(vm, elk, measure);
    expect(buildSvg(vm, r.boxes, measure, { palette: LIGHT_PALETTE }, { routes: r.routes }).content).not.toContain("data-lane");
  });
});

describe("a root action drawn as a frame", () => {
  const SRC = `package R {
  action def Handle {
    action answer { } action record { } action send { }
    merge again; decide check;
    first start then answer; first answer then again; first again then record; first record then check;
    first check then send; first check then again; first send then done;
  }
}`;
  it("holds the lanes; actions nobody performs are in the lane of the root; start and done stand outside the lanes but inside the frame", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": SRC });
    const names = ["answer", "record", "send"];
    const doc = {
      version: 1, kind: "actionFlow", root: "R::Handle", sources: ["m.sysml"], style: { swimlanes: true },
      nodes: [{ id: "n0", ref: "R::Handle" }, ...names.map((x, i) => ({ id: `n${i + 1}`, ref: `R::Handle::${x}`, parent: "n0" })), { id: "s", locator: { owner: "R::Handle", kind: "start", ends: [] }, parent: "n0" }, { id: "d", locator: { owner: "R::Handle", kind: "done", ends: [] }, parent: "n0" }],
      edges: [],
    } as unknown as DiagramDocument;
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const plan = planLanes(vm)!;
    expect(plan.frame).toBe("n0");
    expect(plan.lanes.map((l) => l.id)).toEqual(["root"]);
    expect(plan.lanes[0]!.title).toBe("Handle");
    const { abs: a } = await abs(vm);
    const [lane] = laneFrames(vm, a, measure);
    for (const id of plan.lanes[0]!.nodes) expect(within(a.get(id)!, lane!.box)).toBe(true);
    for (const id of vm.nodes.map((n) => n.id).filter((id) => id !== "n0")) expect(within(a.get(id)!, a.get("n0")!)).toBe(true);
  });
});
