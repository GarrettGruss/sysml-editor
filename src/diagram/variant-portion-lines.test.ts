/** Variant and portion lines and compartments (add-action-swimlanes D227, D228, #865). Same models as crates/sysml-core/tests/variant_portion_lines.rs. */
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";
import { describeDiagram } from "./describe.js";
import { type DiagramDocument } from "../shared/diagram-format.js";

const MODEL = `package P {
  variation part def Engine { variant part four : Four; variant part six : Six; }
  part def Four; part def Six;
  individual part def Car { timeslice drive { snapshot stop; } }
  part plain;
}`;

async function vm(nodes: string[]) {
  const ix = await modelOf({ "file:///ws/m.sysml": MODEL });
  const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: nodes.map((ref, i) => ({ id: `n${i}`, ref })), edges: [] };
  const m = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lines = m.edges.filter((e) => e.style === "variant" || e.style === "portion").map((e) => [e.style, nodes[+e.source.slice(1)], nodes[+e.target.slice(1)]]).sort();
  return { m, lines };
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
    expect(d[0]!.compartments!.find((c) => c.title === "timeslices")!.lines).toEqual(["drive"]);
  });
});

describe("sequence context is selectable (#833)", () => {
  const SEQ = "package P { part def Flow { part a; part b; message m of Msg from a to b; } item def Msg; }";
  it("the view model keeps the root node's id as the context; the tools mark that node", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": SEQ });
    const doc: DiagramDocument = { version: 1, kind: "sequence", root: "P::Flow", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Flow" }, { id: "n2", ref: "P::Flow::a", parent: "n1" }, { id: "n3", ref: "P::Flow::b", parent: "n1" }], edges: [] };
    const m = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(m.context).toMatchObject({ id: "n1", qualifiedName: "P::Flow" });
    expect(m.nodes.map((n) => n.id)).not.toContain("n1");
    expect(describeDiagram(doc, ix).nodes.find((n) => n.id === "n1")).toMatchObject({ context: true });
    expect(describeDiagram({ ...doc, style: { sequenceContext: false } }, ix).nodes.find((n) => n.id === "n1")!.context).toBeUndefined();
  });
});

describe("sequence context drawing (#833)", () => {
  it("has a hit band in the header only, and is outlined when selected", async () => {
    const { layoutSequence } = await import("../webview/diagram/sequence-layout.js");
    const { buildSvg, LIGHT_PALETTE } = await import("../webview/diagram/svg.js");
    const { arialMeasure } = await import("../webview/diagram/arial-measure.js");
    const life = (id: string) => ({ id, shape: "lifeline", label: id, resolved: true });
    const vm = { kind: "sequence", root: "P::Flow", nodes: [life("a"), life("b")], edges: [], context: { id: "n1", keyword: "«part def»", label: "Flow", qualifiedName: "P::Flow" } } as never;
    const lay = layoutSequence(vm, arialMeasure);
    const draw = (selected: string[]) => buildSvg(vm, lay.boxes, arialMeasure, { palette: LIGHT_PALETTE }, { routes: lay.routes, selected: new Set(selected) }).content;
    expect(draw([])).toContain('data-context-hit="n1"');
    expect(draw([])).not.toContain("data-selected");
    expect(draw(["n1"])).toContain('data-context="n1" data-selected="true"');
  });
});
