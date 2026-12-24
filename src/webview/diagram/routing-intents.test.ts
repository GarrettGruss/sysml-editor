import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { CLOSE_GAP, ROUTE_INTENTS, SETBACK, boxGap, setbackShortfall } from "./routing-intents.js";
import { routeIntentFailures, routeOrthogonal } from "./routing.js";
import { STUB_MAX } from "./route-edit.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const box = (x: number, y: number, w = 100, h = 60) => ({ x, y, w, h });
const P = (x: number, y: number) => ({ x, y });

describe("routing intents (#682)", () => {
  it("is an ordered table with the end setback after straying and before bends", () => {
    const ids = ROUTE_INTENTS.map((i) => i.id);
    expect(ROUTE_INTENTS.map((i) => i.priority)).toEqual(ROUTE_INTENTS.map((_, i) => i + 1));
    expect(ids.indexOf("end-setback")).toBe(ids.indexOf("no-straying") + 1);
    expect(ids.indexOf("end-setback")).toBe(ids.indexOf("few-bends") - 1);
  });
  it("uses one 16 px setback constant for the router and the route editor", () => {
    expect(SETBACK).toBe(16);
    expect(STUB_MAX).toBe(SETBACK);
    expect(CLOSE_GAP).toBe(32);
  });
  it("measures the shortfall of the first and last run in px", () => {
    expect(setbackShortfall([P(0, 0), P(4, 0), P(4, 50), P(100, 50)])).toBe(12);
    expect(setbackShortfall([P(0, 0), P(4, 0), P(4, 50), P(95, 50), P(95, 80)])).toBe(12);
    expect(setbackShortfall([P(0, 0), P(20, 0), P(20, 50), P(100, 50)])).toBe(0);
  });
  it("meets the setback when the nodes are far enough apart", () => {
    const a = box(0, 0), b = box(200, 100);
    const r = routeOrthogonal(a, b, "R", "L", [box(100, 40, 40, 40)]);
    expect(routeIntentFailures(r, a, b, [box(100, 40, 40, 40)])).toEqual([]);
  });
  it("relaxes the setback for nodes closer than the threshold, without a failure", () => {
    const a = box(0, 0), b = box(115, 70);
    expect(boxGap(a, b)).toBeLessThan(CLOSE_GAP);
    const r = [P(100, 30), P(110, 30), P(110, 100), P(115, 100)];
    expect(routeIntentFailures(r, a, b)).toEqual([]);
  });
  it("reports the setback above the threshold, with the shortfall in px", () => {
    const a = box(0, 0), b = box(300, 100);
    const r = [P(100, 30), P(104, 30), P(104, 130), P(300, 130)];
    expect(routeIntentFailures(r, a, b)).toEqual([{ intent: "end-setback", shortfall: 12 }]);
  });
});

describe("auto layout routes go through the intents (#682)", () => {
  const node = (id: string, label: string): VmNode => ({ id, shape: "usage", label, resolved: true } as unknown as VmNode);
  const edge: VmEdge = { id: "e", source: "a", target: "b", style: "flow", label: "x", derived: false, resolved: true } as unknown as VmEdge;
  const vm = { kind: "general", root: "R", nodes: [node("a", "A"), node("b", "B")], edges: [edge] } as unknown as ViewModel;
  const rel = new Map([["a", box(0, 0, 100, 60)], ["b", box(300, 100, 100, 60)]]);
  it("re-routes an auto-layout route that runs 3 px out of a node, and reports nothing", () => {
    const elk = new Map([["e", [P(100, 30), P(103, 30), P(103, 130), P(300, 130)]]]);
    const r = buildSvg(vm, rel, measure, { palette: LIGHT_PALETTE }, { routes: elk });
    expect(setbackShortfall(r.routes.get("e")!)).toBe(0);
    expect(r.intentFailures).toEqual([]);
  });
  it("does not check a route the user stored", () => {
    const stored = { ...edge, points: [P(100, 30), P(103, 30), P(103, 130), P(300, 130)] } as unknown as VmEdge;
    const r = buildSvg({ ...vm, edges: [stored] } as ViewModel, rel, measure, { palette: LIGHT_PALETTE });
    expect(r.intentFailures).toEqual([]);
  });
});
