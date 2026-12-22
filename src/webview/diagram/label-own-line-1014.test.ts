/** Labels of lines name their own line only (#1014). */
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { labelsNearerToOtherLine } from "../../../test/support/label-near.js";
import { labelsOnNodes, textBoxes, textOnText } from "../../../test/support/text-fit.js";
import { createDiagram } from "../../diagram/create.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { labelOnOwnLine } from "./label-on-line.js";
import { laidOutLabel } from "./labels.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { planSelfLoops } from "./loops.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
const MODEL = `package P { port def Q; interface def I;
  part def Modeler { port a : Q; port b : Q; port c : Q; }
  part def Editor { port a : Q; port b : Q; port c : Q; port d : Q; }
  part def Host { port d : Q; }
  part sys { part modeler : Modeler; part editor : Editor; part vsCode : Host;
    interface modelerWorkbench : I connect modeler.a to editor.a;
    interface modelerCommandLine : I connect modeler.b to editor.b;
    interface modelerExtensionApi : I connect modeler.c to editor.c;
    interface editorHost : I connect editor.d to vsCode.d; } }`;

async function draw() {
  const ix = await modelOf({ "file:///ws/m.sysml": MODEL });
  const doc = createDiagram(ix as never, "P::sys", "interconnection" as never, {});
  const vm = buildViewModel(doc, resolveDiagram(doc, ix as never), ix as never);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
  return { vm, lay, svg };
}

describe("the label of a line (#1014)", () => {
  it("names the line it stands at: no label is nearer to another line, on a node or on a text", async () => {
    const { vm, lay, svg } = await draw();
    expect(vm.edges.filter((e) => e.label).length).toBeGreaterThanOrEqual(4);
    expect(labelsNearerToOtherLine(svg.labels, svg.routes)).toEqual([]);
    const texts = textBoxes(svg.content, measure);
    expect(labelsOnNodes(vm, lay.boxes, texts, measure)).toEqual([]);
    expect(textOnText(texts)).toEqual([]);
  });
  it("the frame holds every route and label", async () => {
    const { svg } = await draw(), b = svg.bounds;
    for (const r of svg.routes.values()) for (const p of r) expect(p.x >= b.x - 0.5 && p.y >= b.y - 0.5 && p.x <= b.x + b.w + 0.5 && p.y <= b.y + b.h + 0.5).toBe(true);
    for (const l of svg.labels.values()) expect(l.x >= b.x - 0.5 && l.y >= b.y - 0.5 && l.x + l.w <= b.x + b.w + 0.5 && l.y + l.h <= b.y + b.h + 0.5).toBe(true);
  });
  it("a gap with several labelled lines is opened as far as their labels need", async () => {
    const { vm, lay } = await draw(), abs = absoluteBoxes(vm, lay.boxes), box = (l: string) => abs.get(vm.nodes.find((n) => n.label.startsWith(l))!.id)!;
    const a = box("modeler"), b = box("editor");
    const gapY = Math.max(b.y - a.y - a.h, a.y - b.y - b.h), gapX = Math.max(b.x - a.x - a.w, a.x - b.x - b.w);
    // One above the other: three rows of 13 px, 5 px between them, 12 px free at each end. Beside each other: the widest label.
    expect(gapY >= 78 || gapX >= measure("modelerExtensionApi", "small") + 24, `${gapX} ${gapY}`).toBe(true);
  });
  it("a place the user gave a label stays, wherever it is", async () => {
    const { vm, lay } = await draw(), id = vm.edges.find((e) => e.label?.startsWith("modelerWorkbench"))!.id;
    const own = { ...vm, edges: vm.edges.map((e) => (e.id === id ? { ...e, labelLayout: { dx: 90, dy: 40 } } : e)) } as typeof vm;
    const r = buildSvg(own, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
    expect(r.laidOut.has(id)).toBe(true);
    expect(r.labels.get(id)).toEqual(laidOutLabel(r.routes.get(id)!, vm.edges.find((e) => e.id === id)!.label!, { dx: 90, dy: 40 } as never, measure).box);
  });
});

describe("labelOnOwnLine", () => {
  const size = [{ w: 100, h: 13, lines: ["a"] }], up = (x: number, len = 60): Pt[] => [{ x, y: 0 }, { x, y: len }];
  const room = { ok: () => true, others: [] as Pt[][], labels: [] as Box[], heads: [] as Box[] };
  it("stands at the middle of the longest stretch", () => {
    expect(labelOnOwnLine([{ x: 0, y: 0 }, { x: 0, y: 40 }, { x: 300, y: 40 }], size, room)).toEqual({ box: { x: 100, y: 33.5, w: 100, h: 13 }, lines: ["a"], cost: 0 });
  });
  it("moves sideways off a line beside it, and still has its own line in it", () => {
    const r = labelOnOwnLine(up(0), size, { ...room, others: [up(16)] })!;
    expect(r.cost).toBe(0);
    expect(r.box.x + r.box.w).toBeLessThan(16);
    expect(r.box.x + r.box.w).toBeGreaterThan(4);
  });
  it("between two lines it covers them, centred on its own", () => {
    const r = labelOnOwnLine(up(0), size, { ...room, others: [up(16), up(-16)] })!;
    expect([r.box.x + 50, r.cost]).toEqual([0, 2]);
  });
  it("stands at another height than a label that is there", () => {
    const r = labelOnOwnLine(up(0, 90), size, { ...room, labels: [{ x: -50, y: 38, w: 100, h: 13 }] })!;
    expect(r.cost).toBe(0);
    expect(r.box.y + 13 <= 36 || r.box.y >= 53).toBe(true);
  });
  it("has a place on a line shorter than the label, none on a node", () => {
    expect(labelOnOwnLine([{ x: 0, y: 0 }, { x: 20, y: 0 }], size, room)?.box.x).toBe(-40);
    expect(labelOnOwnLine(up(0), size, { ...room, ok: () => false })).toBeUndefined();
  });
});

describe("two loops on one side of a node (#1014)", () => {
  it("stand one above the other when each has room for its label, so that no label is nearer to the other loop", () => {
    const plans = planSelfLoops({ x: 0, y: 0, w: 120, h: 100 }, ["first", undefined, "second"], measure, ["R", "L"]);
    const routes = new Map(plans.map((p, i) => [`${i}`, p.pts] as const)), labels = new Map(plans.flatMap((p, i) => (p.label ? [[`${i}`, p.label] as const] : [])));
    expect(labels.size).toBe(2);
    expect(labelsNearerToOtherLine(labels, routes)).toEqual([]);
  });
});

describe("labelsNearerToOtherLine", () => {
  const routes = new Map([["a", [{ x: 0, y: 0 }, { x: 100, y: 0 }]], ["b", [{ x: 0, y: 20 }, { x: 100, y: 20 }]]]);
  it("names a label that stands nearer to another line, not one beside or on its own", () => {
    expect(labelsNearerToOtherLine(new Map([["a", { x: 30, y: 12, w: 40, h: 5 }]]), routes).map((n) => n.other)).toEqual(["b"]);
    expect(labelsNearerToOtherLine(new Map([["a", { x: 30, y: -10, w: 40, h: 5 }]]), routes)).toEqual([]);
    expect(labelsNearerToOtherLine(new Map([["a", { x: 30, y: -6, w: 40, h: 13 }]]), routes)).toEqual([]);
  });
});
