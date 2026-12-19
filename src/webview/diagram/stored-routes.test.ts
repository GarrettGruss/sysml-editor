import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import type { Measure } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { edgeRoute, routeThroughBox, runsOnTop, spreadEnds } from "./routing.js";
import { buildSvg } from "./svg.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const ws = new URL("../../../test/fixtures/workspace-basic/", import.meta.url);

describe("a route kept as stored (integration regressions of v0.6.0)", () => {
  it("a stored route of a line with a twin keeps its bends when the twin is fanned beside it", async () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///ws/states.sysml", readFileSync(new URL("states.sysml", ws), "utf8"));
    const r = parseDiagram(readFileSync(new URL("lamp-state-transition.sysmld", ws), "utf8"));
    if (!r.ok) throw new Error("fixture does not parse");
    const vm0 = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
    const lay = await layoutDiagram(vm0, elk, measure);
    const first = buildSvg(vm0, lay.boxes, measure, {}, { routes: lay.routes });
    const turnOn = vm0.edges.find((e) => e.label?.includes("TurnOn"))!;
    const [a, b] = first.routes.get(turnOn.id)!;
    expect(a!.x).toBe(b!.x); // a straight vertical line between the two states
    const mid = (a!.y + b!.y) / 2, x2 = a!.x + 16;
    const user = [a!, { x: a!.x, y: mid }, { x: x2, y: mid }, { x: x2, y: b!.y }];
    const vm = { ...vm0, edges: vm0.edges.map((e) => (e.id === turnOn.id ? { ...e, points: user } : e)) };
    // The nodes are placed, so the layout has no routes of its own (as when the diagram is re-rendered after the edit).
    const again = buildSvg(vm, lay.boxes, measure, {}, { routes: new Map() });
    expect(again.routes.get(turnOn.id)).toEqual(user);
  });

  it("a route stored for a second line between two nodes that only meets the first one's end is not a copy of it", () => {
    const first = [{ x: 256, y: 208 }, { x: 256, y: 394 }];
    const handle = [{ x: 301, y: 185 }, { x: 317, y: 185 }, { x: 317, y: 378 }, { x: 256, y: 378 }, { x: 256, y: 394 }];
    expect(runsOnTop(handle, [first])).toBe(false);
    expect(runsOnTop([{ x: 256, y: 208 }, { x: 256, y: 394 }], [first])).toBe(true);
  });

  it("a straight line between two nodes with headers is not bent into a node that lies between them", () => {
    const a = { x: 380, y: 60, w: 113, h: 84 }, b = { x: 639, y: 40, w: 98, h: 84 }, between = { x: 509, y: 40, w: 90, h: 46 };
    const route = edgeRoute({ box: a, headerH: 30 }, { box: b, headerH: 30 }, undefined, [between]);
    expect(routeThroughBox(route, between)).toBe(false);
  });

  it("spreadEnds still spreads two ends that meet on one side", () => {
    const box = { x: 0, y: 0, w: 100, h: 100 }, far = { x: 300, y: 0, w: 100, h: 100 };
    const items = [60, 62].map((y) => ({ pts: [{ x: 100, y }, { x: 300, y }], src: box, tgt: far, locked: false, ok: () => true }));
    spreadEnds(items);
    expect(Math.abs(items[0]!.pts[0]!.y - items[1]!.pts[0]!.y)).toBeGreaterThanOrEqual(16);
  });
});
