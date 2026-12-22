/** Variant and portion lines and compartments (add-action-swimlanes D227, D228, #865). Same models as crates/sysml-core/tests/variant_portion_lines.rs. */
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";
import { describeDiagram } from "./describe.js";
import { type DiagramDocument } from "../shared/diagram-format.js";
import { savedCrossings } from "./agent/diagram-tools.js";
import { applyEdgeLayout } from "./edits.js";
import { arialMeasure } from "../webview/diagram/arial-measure.js";
import ELK from "elkjs/lib/elk.bundled.js";
import { layoutDiagram } from "../webview/diagram/layout.js";
import { buildSvg, LIGHT_PALETTE } from "../webview/diagram/svg.js";

const MODEL = `package P {
  variation part def Engine { variant part four : Four; variant part six : Six; }
  part def Four; part def Six;
  individual part def Car { timeslice drive { snapshot stop; } timeslice part park : Four; }
  individual part car : Car { snapshot part now; }
  variation part kit { variant part winter : Four; }
  part plain;
}`;

async function vm(nodes: string[], extra: Partial<DiagramDocument> = {}) {
  const ix = await modelOf({ "file:///ws/m.sysml": MODEL });
  const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: nodes.map((ref, i) => ({ id: `n${i}`, ref })), edges: [], ...extra };
  const m = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lines = m.edges.filter((e) => e.style === "variant" || e.style === "portion").map((e) => [e.style, nodes[+e.source.slice(1)], nodes[+e.target.slice(1)]]).sort();
  return { m, lines, doc };
}


describe("variant and portion lines", () => {
  it("a variation with two variants", async () => {
    const { m, lines } = await vm(["P::Engine", "P::Engine::four", "P::Engine::six"]);
    expect(lines).toEqual([["variant", "P::Engine::four", "P::Engine"], ["variant", "P::Engine::six", "P::Engine"]]);
    expect(m.edges.every((e) => e.derived)).toBe(true);
    expect(m.edges.some((e) => e.style === "composition")).toBe(false);
  });
  it("an individual with a time slice that has a snapshot", async () => {
    const { lines } = await vm(["P::Car", "P::Car::drive", "P::Car::drive::stop"]);
    expect(lines).toEqual([["portion", "P::Car::drive", "P::Car"], ["portion", "P::Car::drive::stop", "P::Car::drive"]]);
  });
  it("nothing is drawn when the owner is not a node, and a plain part has no such line", async () => {
    expect((await vm(["P::Engine::four", "P::Car::drive", "P::plain"])).lines).toEqual([]);
  });
  it("lists the variants, time slices and snapshots that are not nodes in compartments", async () => {
    const e = (await vm(["P::Engine"])).m.nodes[0]!;
    expect(e.compartments!.find((c) => c.title === "variants")!.lines).toEqual(["four : Four", "six : Six"]);
    const d = (await vm(["P::Car"])).m.nodes;
    expect(d[0]!.compartments!.find((c) => c.title === "timeslices")!.lines).toEqual(["drive", "park : Four"]);
    // A usage lists its own ones too.
    const u = (await vm(["P::kit", "P::car"])).m.nodes.map((n) => (n.compartments ?? []).map((c) => [c.title, c.lines]));
    expect(u[0]).toEqual([["variants", ["winter : Four"]]]);
    expect(u[1]).toContainEqual(["snapshots", ["now"]]);
    expect(u[1]).toContainEqual(["timeslices", ["drive", "park : Four"]]);
  });
  it("a portion that is a part, and the portions of a usage", async () => {
    const { m, lines } = await vm(["P::Car", "P::Car::park", "P::car", "P::car::now"]);
    expect(lines).toEqual([["portion", "P::Car::park", "P::Car"], ["portion", "P::car::now", "P::car"]]);
    expect(m.nodes[1]).toMatchObject({ keyword: "«timeslice part»", dashed: true });
  });
  it("no composition leads to the type of an undrawn variant or time slice", async () => {
    expect((await vm(["P::Engine", "P::Car", "P::Four"])).m.edges).toEqual([]);
  });
  it("the saved route of the former composition is neither drawn nor counted, and is dropped with the next route", async () => {
    const at = (a: number, b: number) => ({ points: [{ x: 0, y: a }, { x: 90, y: b }] });
    const derivedEdges = { "d:composition:n0:n1": at(0, 90), "d:composition:n0:n2": at(90, 0), "d:variant:n1:n0": at(40, 50) };
    const { m, doc } = await vm(["P::Engine", "P::Engine::four", "P::Engine::six"], { derivedEdges });
    expect(m.edges.map((e) => e.id)).toEqual(["d:variant:n1:n0", "d:variant:n2:n0"]);
    expect(savedCrossings(doc, m.edges.map((e) => e.id)).count).toBe(0);
    expect(Object.keys(applyEdgeLayout(doc, [{ id: "d:variant:n2:n0", ...at(1, 2) }], m)!.derivedEdges!)).toEqual(["d:variant:n1:n0", "d:variant:n2:n0"]);
  });
  it("is laid out with the owner first, as a composition is", async () => {
    const { m } = await vm(["P::Engine::four", "P::Engine", "P::Engine::six"]);
    const { boxes } = await layoutDiagram(m, new ELK() as never, arialMeasure);
    expect(boxes.get("n1")!.x + boxes.get("n1")!.w).toBeLessThan(Math.min(boxes.get("n0")!.x, boxes.get("n2")!.x));
  });
  it("draws the symbols of the standard at the owner's end: a circled plus, and a disc whose notch opens toward the line", async () => {
    const draw = (style: string) => buildSvg({ kind: "general", root: "P", nodes: [{ id: "a", shape: "usage", label: "a", resolved: true }, { id: "b", shape: "usage", label: "b", resolved: true }], edges: [{ id: "e", source: "a", target: "b", style, derived: true, resolved: true }] } as never,
      new Map([["a", { x: 200, y: 0, w: 60, h: 40 }], ["b", { x: 0, y: 0, w: 60, h: 40 }]]), arialMeasure, { palette: LIGHT_PALETTE }).content;
    // The line ends at (60, 20) and comes from the right; the centre is 7 inside it.
    expect(draw("variant")).toMatch(/<circle cx="67" cy="20" r="7"[^>]*\/><polyline points="74,20 60,20"[^>]*\/><polyline points="67,27 67,13"/);
    expect(draw("portion")).toContain('d="M 71.11,25.66 A 7 7 0 1 1 71.11,14.34 L 67,20 Z"');
  });
});

describe("sequence context is selectable (#833)", () => {
  const SEQ = "package P { part def Flow { part a; part b; message m of Msg from a to b; } item def Msg; }";
  it("the view model keeps the root node's id as the context; the tools mark that node", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": SEQ });
    const doc: DiagramDocument = { version: 1, kind: "sequence", root: "P::Flow", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Flow" }, { id: "n2", ref: "P::Flow::a", parent: "n1" }, { id: "n3", ref: "P::Flow::b", parent: "n1" }], edges: [] };
    const m = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(m.context).toMatchObject({ id: "n1", qualifiedName: "P::Flow", props: { kind: "part def", name: "Flow" } });
    expect(m.nodes.map((n) => n.id)).not.toContain("n1");
    expect(describeDiagram(doc, ix).nodes.find((n) => n.id === "n1")).toMatchObject({ context: true });
    expect(describeDiagram({ ...doc, style: { sequenceContext: false } }, ix).nodes.find((n) => n.id === "n1")!.context).toBeUndefined();
  });
});

describe("sequence context drawing (#833)", () => {
  it("is outlined when selected, and has no pointer area in its drawing", async () => {
    const { layoutSequence } = await import("../webview/diagram/sequence-layout.js");
    const { buildSvg, LIGHT_PALETTE } = await import("../webview/diagram/svg.js");
    const { arialMeasure } = await import("../webview/diagram/arial-measure.js");
    const life = (id: string) => ({ id, shape: "lifeline", label: id, resolved: true });
    const vm = { kind: "sequence", root: "P::Flow", nodes: [life("a"), life("b")], edges: [], context: { id: "n1", keyword: "«part def»", label: "Flow", qualifiedName: "P::Flow" } } as never;
    const lay = layoutSequence(vm, arialMeasure);
    const draw = (selected: string[]) => buildSvg(vm, lay.boxes, arialMeasure, { palette: LIGHT_PALETTE }, { routes: lay.routes, selected: new Set(selected) }).content;
    expect(draw([])).toContain('data-context="n1"');
    expect(draw([])).not.toContain("pointer-events"); // nothing that only takes the pointer ends up in an image
    expect(draw([])).not.toContain("data-selected");
    expect(draw(["n1"])).toContain('data-context="n1" data-selected="true"');
  });
});
