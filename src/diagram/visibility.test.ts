import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";
import { withoutLayout, applyContent, applyFilterAction, applyViewOptions, clearExpose, displayPaths, exposePackage, kindsDrawn, matchNodes, setNodeFlag, showAllHidden } from "./visibility.js";

const MODEL = `package M {
  part def Vehicle { attribute mass = 5; attribute size; part engine; }
  part def Wheel;
  package Sub { part def Deep; }
  package Top { part def Car; package In { part def Truck; } }
  part v1 : Vehicle;
  connection def Link;
  connect v1 to v1;
}`;
const ix = await modelOf({ ["file:///w/m.sysml"]: MODEL });
const doc: DiagramDocument = {
  version: 1, kind: "general", root: "M", sources: ["m.sysml"],
  nodes: [{ id: "n1", ref: "M::Vehicle", x: 0, y: 0 }, { id: "n2", ref: "M::Wheel", x: 200, y: 0 }, { id: "n3", ref: "M::v1" }],
  edges: [],
};
const vmOf = (d: DiagramDocument) => buildViewModel(d, resolveDiagram(d, ix), ix);

describe("hide, fade and pin", () => {
  it("are per-node flags kept in the node style and removed when cleared", () => {
    const hidden = setNodeFlag(doc, ["n2"], "hidden", true)!;
    expect(hidden.nodes[1]!.style).toEqual({ hidden: true });
    expect(setNodeFlag(hidden, ["n2"], "hidden", true)).toBeUndefined();
    expect("style" in setNodeFlag(hidden, ["n2"], "hidden", false)!.nodes[1]!).toBe(false);
    expect(showAllHidden(hidden)!.nodes[1]!.style).toBeUndefined();
  });
  it("a hidden node is not drawn and is counted; faded and pinned nodes say so", () => {
    let d = setNodeFlag(doc, ["n2"], "hidden", true)!;
    d = setNodeFlag(d, ["n1"], "faded", true)!;
    d = setNodeFlag(d, ["n1"], "pinned", true)!;
    const vm = vmOf(d);
    expect(vm.nodes.map((n) => n.id)).toEqual(["n1", "n3"]);
    expect(vm.hiddenCount).toBe(1);
    expect(vm.nodes[0]).toMatchObject({ faded: true, pinned: true });
  });
  it("fading a container fades the nodes nested in it", () => {
    const d: DiagramDocument = { ...doc, nodes: [{ id: "n1", ref: "M::Vehicle" }, { id: "n2", ref: "M::Vehicle::engine", parent: "n1" }, { id: "n3", ref: "M::Wheel" }] };
    const vm = vmOf(setNodeFlag(d, ["n1"], "faded", true)!);
    expect(vm.nodes.map((n) => !!n.faded)).toEqual([true, true, false]);
  });
  it("round trips through the diagram file", () => {
    const d = setNodeFlag(doc, ["n1"], "pinned", true)!;
    const back = parseDiagram(serializeDiagram(d));
    expect(back.ok && back.doc.nodes[0]!.style).toEqual({ pinned: true });
  });
});

describe("view options", () => {
  it("icons and inherited members are stored in the diagram style", () => {
    const d = applyViewOptions(doc, { icons: true, inherited: false })!;
    expect(d.style).toEqual({ icons: true, hideInherited: true });
    const vm = vmOf(d);
    expect(vm).toMatchObject({ icons: true, hideInherited: true });
    expect(applyViewOptions(d, { icons: true })).toBeUndefined();
    expect(applyViewOptions(d, { icons: false, inherited: true })!.style).toBeUndefined();
  });
  it("hiding inherited members drops the inherited nodes and compartment lines", () => {
    const d: DiagramDocument = { ...doc, kind: "interconnection", root: "M::v1", nodes: [{ id: "n1", ref: "M::v1" }, { id: "n2", ref: "M::Vehicle::engine", parent: "n1" }], style: { hideInherited: true } };
    expect(vmOf(d).nodes.map((n) => n.id)).toEqual(["n1"]);
    expect(vmOf({ ...d, style: {} }).nodes.map((n) => n.id)).toEqual(["n1", "n2"]);
  });
});

describe("content and filter", () => {
  it("hide all, show valued and reset content", () => {
    const vm = vmOf(doc);
    const v = vm.nodes[0]!;
    expect(v.compartmentTitles?.length).toBeGreaterThan(0);
    const all = applyContent(doc, v, "hideAll")!;
    expect(all.nodes[0]!.style!.hiddenCompartments).toEqual([...v.compartmentTitles!].sort());
    const valued = applyContent(doc, v, "showValued")!;
    expect(vmOf(valued).nodes[0]!.compartments!.map((c) => c.title)).toEqual(["attributes"]);
    expect(applyContent(all, v, "reset")!.nodes[0]!.style).toBeUndefined();
  });
  it("selects by kind or state and applies the filter actions", () => {
    const vm = vmOf(doc);
    expect(kindsDrawn(vm)).toContain("part def");
    expect(matchNodes(doc, vm, { kind: "part def" })).toEqual(["n1", "n2"]);
    const faded = applyFilterAction(doc, vm, ["n1", "n2"], "fade")!;
    expect(matchNodes(faded, vmOf(faded), { state: "faded" })).toEqual(["n1", "n2"]);
    const hid = applyFilterAction(faded, vm, ["n2"], "hide")!;
    expect(matchNodes(hid, vmOf(hid), { state: "hidden" })).toEqual(["n2"]);
    const collapsed = applyFilterAction(doc, vm, ["n1"], "collapse")!;
    expect(matchNodes(collapsed, vmOf(collapsed), { state: "collapsed" })).toEqual(["n1"]);
    expect(applyFilterAction(collapsed, vmOf(collapsed), ["n1"], "expand")!.nodes[0]!.style).toBeUndefined();
  });
});

describe("expose", () => {
  it("draws the members of a package, and with recursive those of nested packages", () => {
    const empty: DiagramDocument = { ...doc, root: "M::Top", nodes: [], edges: [] };
    const direct = exposePackage(empty, ix, "M::Top", false);
    expect(direct.doc.nodes.map((n) => n.ref)).toEqual(["M::Top::Car", "M::Top::In"]);
    expect(direct.doc.style).toEqual({ expose: "M::Top" });
    const rec = exposePackage(empty, ix, "M::Top", true);
    expect(rec.doc.nodes.map((n) => n.ref)).toEqual(["M::Top::Car", "M::Top::In", "M::Top::In::Truck"]);
    expect(rec.doc.style).toEqual({ expose: "M::Top", recursive: true });
    expect(vmOf(rec.doc).expose).toEqual({ package: "M::Top", recursive: true });
    expect(clearExpose(rec.doc)!.style).toBeUndefined();
    expect(exposePackage(empty, ix, "M::Vehicle", false).problem).toContain("No package");
  });
});

describe("display paths", () => {
  it("adds nothing when nothing relates the selected nodes", () => {
    expect(displayPaths(doc, ix, ["n1", "n2"]).added).toBe(0);
  });
});

describe("the layout of a closed diagram", () => {
  it("drops every box and route except a pinned node's", () => {
    const d: DiagramDocument = { ...doc, nodes: [{ ...doc.nodes[0]!, w: 100, h: 50, style: { pinned: true } }, { ...doc.nodes[1]!, w: 90, h: 40 }, doc.nodes[2]!], edges: [{ id: "e1", ref: "M::r", source: "n1", target: "n2", points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] }] };
    const out = withoutLayout(d);
    expect(out.nodes[0]).toMatchObject({ x: 0, y: 0, w: 100, h: 50 });
    expect(out.nodes[1]).toEqual({ id: "n2", ref: "M::Wheel" });
    expect(out.edges[0]!.points).toBeUndefined();
  });
});

describe("nodes placed by hand (D217)", () => {
  const placed: DiagramDocument = { ...doc, nodes: [{ ...doc.nodes[0]!, x: 5, y: 6, w: 100, h: 50, style: { placed: true } }, { ...doc.nodes[1]!, x: 1, y: 2, w: 90, h: 40 }, doc.nodes[2]!], edges: [] };
  it("a file with no marks keeps only its pinned nodes", () => {
    const out = withoutLayout({ ...placed, nodes: placed.nodes.map((n) => ({ ...n, style: undefined })).map(({ style: _s, ...n }) => n) });
    expect(out.nodes[0]).toEqual({ id: "n1", ref: doc.nodes[0]!.ref });
    expect(out.nodes[1]).toEqual({ id: "n2", ref: "M::Wheel" });
  });
  it("a placed node keeps its box, and replacePlaced lays it out and removes the mark", () => {
    expect(withoutLayout(placed).nodes[0]).toMatchObject({ x: 5, y: 6, w: 100, h: 50, style: { placed: true } });
    expect(withoutLayout(placed).nodes[1]).toEqual({ id: "n2", ref: "M::Wheel" });
    const out = withoutLayout(placed, placed, true);
    expect(out.nodes[0]).toEqual({ id: "n1", ref: doc.nodes[0]!.ref });
  });
  it("a pinned node stays even with replacePlaced", () => {
    const both = { ...placed, nodes: [{ ...placed.nodes[0]!, style: { placed: true, pinned: true } }, ...placed.nodes.slice(1)] };
    expect(withoutLayout(both, both, true).nodes[0]).toMatchObject({ x: 5, y: 6 });
  });
});
