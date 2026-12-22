/** Text of diagrams (#1011): labels of lines keep off boxes, a parameter is drawn once, a type shows its last name. */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { createDiagram } from "../../diagram/create.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { markTrigger, typeMark, typeNamer } from "../../diagram/type-names.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { describeBox } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";
import { labelsOnNodes, textBoxes, textOnText } from "../../../test/support/text-fit.js";
import { findMatches } from "./find.js";
import type { ViewModel } from "../../diagram/view-model.js";
import type { Box } from "./geometry.js";

const elk = new ELK() as unknown as ElkLike;
const SRC = readFileSync(new URL("../../../test/fixtures/text-1011.sysml", import.meta.url), "utf8");

async function draw(root: string, kind: "actionFlow" | "interconnection", swimlanes = false) {
  const ix = await modelOf({ "file:///ws/m.sysml": SRC });
  let doc = createDiagram(ix as never, root, kind as never, {});
  if (swimlanes) doc = { ...doc, style: { ...(doc.style ?? {}), swimlanes: true } } as never;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix as never), ix as never);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
  return { vm, lay, svg, texts: textBoxes(svg.content, measure) };
}

describe("type names (#1011)", () => {
  const show = (...types: [written: string, resolved?: string][]) => { const t = types.map(([w, r]) => `x : ${typeMark(w, r)}`), short = typeNamer(t); return t.map((s) => short(s).slice(4)); };
  it("writes the last name, with the owner only where two types end alike", () => {
    expect(show(["Fn::Editing::SaveDiagram"])).toEqual(["SaveDiagram"]);
    expect(show(["A::B::C"], ["D::E::C"], ["P::Q"])).toEqual(["B::C", "E::C", "Q"]);
    expect(show(["A::B::C"], ["D::B::C"])).toEqual(["A::B::C", "D::B::C"]);
  });
  it("tells types apart by the element, not by the text", () => {
    // One type, written in two ways.
    expect(show(["C", "A::B::C"], ["A::B::C", "A::B::C"])).toEqual(["C", "C"]);
    // Two types, one of them written by its last name alone.
    expect(show(["C", "A::B::C"], ["D::C", "D::C"])).toEqual(["C", "D::C"]);
    // An element that is not known is the one that ends as it does; an alias keeps its name.
    expect(show(["C"], ["D::C", "D::C"])).toEqual(["C", "C"]);
    expect(show(["Alias", "A::B::C"], ["D::C", "D::C"])).toEqual(["Alias", "C"]);
  });
  it("keeps quoted names whole, the ~ of a conjugated port, and the rest of a feature chain", () => {
    expect(show(["Pkg::'a::b'"])).toEqual(["'a::b'"]);
    expect(show(["'a::b'"])).toEqual(["'a::b'"]);
    expect(show(["~Pkg::P"])).toEqual(["~P"]);
    expect(show(["Pkg::a.b.c"])).toEqual(["a.b.c"]);
  });
  it("changes no text that is not a type", () => {
    const short = typeNamer([typeMark("A::B::C")]);
    for (const s of ["a::b", "[mode == Mode::auto]", "/ Pkg::act", "\"A::B::C\""]) expect(short(s)).toBe(s);
  });
  it("shortens the type of a trigger, not the names of an expression", () => {
    const show1 = (s: string) => { const t = markTrigger(s, () => undefined); return typeNamer([t])(t); };
    expect(show1("s : Pkg::Sig")).toBe("s : Sig");
    expect(show1("Pkg::Sig via p")).toBe("Sig via p");
    expect(show1("when Pkg::x > Pkg::limit")).toBe("when Pkg::x > Pkg::limit");
  });
});

describe("text of an action flow with lanes (#1011)", () => {
  it("shows last names, keeps the model's in props and tooltip, and a collision with the owner", async () => {
    const { vm } = await draw("TextFix::Flow1", "actionFlow", true);
    const labels = vm.nodes.map((n) => n.label);
    expect(labels).toContain("press : Editing::SaveDiagram");
    expect(labels).toContain("same : Other::SaveDiagram");
    expect(labels.some((l) => l.includes("Fn::"))).toBe(false);
    expect(vm.nodes.find((n) => n.label.startsWith("press"))?.props?.type).toBe("Fn::Editing::SaveDiagram");
  });
  it("draws no keyword on a succession flow, and keeps every label off every node and text", async () => {
    const { svg, vm, lay, texts } = await draw("TextFix::Flow1", "actionFlow", true);
    expect(svg.content).not.toContain("«succession flow»");
    expect(labelsOnNodes(vm, lay.boxes, texts, measure)).toEqual([]);
    expect(textOnText(texts).map(([a, b]) => `${a.text} / ${b.text}`)).toEqual([]);
  });
});

describe("parameters of an action (#1011)", () => {
  it("are pins, not a list as well, and no pin label lies on other text", async () => {
    const { vm, lay, svg, texts } = await draw("TextFix::Flow1", "actionFlow");
    const act = vm.nodes.find((n) => n.label.startsWith("press"))!;
    expect(vm.nodes.filter((n) => n.attachedTo === act.id).map((n) => n.label).sort()).toEqual(["report", "request", "result", "snap"]);
    expect(act.compartments?.some((c) => c.title === "items") ?? false).toBe(false);
    expect(textOnText(texts).map(([a, b]) => `${a.text} / ${b.text}`)).toEqual([]);
    expect(svg.content).not.toContain("in item snapshot");
    expect(lay.boxes.size).toBeGreaterThan(3);
  });
});

describe("description width (#1011)", () => {
  it("uses the width of the box, at most three lines, an ellipsis only when more follows", () => {
    const n = { id: "n", shape: "action", label: "x", doc: "word ".repeat(30).trim(), resolved: true } as never;
    const narrow = describeBox(n, measure).rows.filter((r) => r.kind === "doc");
    const wide = describeBox(n, measure, 700).rows.filter((r) => r.kind === "doc");
    expect(narrow.length).toBeLessThanOrEqual(3);
    expect(wide.length).toBeLessThan(narrow.length);
    expect(wide[0]!.text.endsWith("\u2026")).toBe(false);
    expect(narrow.at(-1)!.text.endsWith("\u2026")).toBe(true);
  });
});

describe("structure with interfaces (#1011)", () => {
  it("keeps labels off nodes and texts off each other", async () => {
    const { vm, lay, texts } = await draw("TextFix::Whole", "interconnection");
    expect(labelsOnNodes(vm, lay.boxes, texts, measure)).toEqual([]);
    expect(textOnText(texts)).toEqual([]);
  });
});

describe("line styles of flows (SysML 2.1 beta 2, page 222)", () => {
  const vm = (...edges: object[]) => ({ kind: "actionFlow", root: "A", nodes: ["a", "b"].map((id) => ({ id, shape: "action", label: id, resolved: true })), edges: edges.map((e, i) => ({ id: `e${i}`, source: "a", target: "b", derived: false, resolved: true, ...e })) }) as unknown as ViewModel;
  const rel = new Map<string, Box>([["a", { x: 0, y: 0, w: 100, h: 60 }], ["b", { x: 300, y: 0, w: 100, h: 60 }]]);
  const line = (v: ViewModel, id: string) => new RegExp(`<g data-edge="${id}".*?</g>`).exec(buildSvg(v, rel, measure).content)![0];
  it("draws a flow solid and a succession flow dashed, both with a filled head", () => {
    const flow = line(vm({ style: "flow", label: "x : X" }), "e0"), sf = line(vm({ style: "succession-flow", label: "x : X" }), "e0");
    expect(flow).not.toContain("stroke-dasharray");
    expect(sf).toContain('stroke-dasharray="6 4"');
    for (const l of [flow, sf]) expect(l).toMatch(/<polygon [^>]*f-edge/);
  });
  it("draws the line that a succession and its item flow share as a succession flow", () => {
    const l = line(vm({ style: "succession" }, { style: "flow", label: "x : X" }), "e0");
    expect(l).toContain("stroke-dasharray");
    expect(l).toMatch(/<polygon [^>]*f-edge/);
    expect(line(vm({ style: "succession" }), "e0")).not.toContain("stroke-dasharray");
  });
});

describe("the ground of a label (#1011)", () => {
  const nodes = [{ id: "f", shape: "action", label: "F", resolved: true }, { id: "a", shape: "action", label: "a", resolved: true, parent: "f" }, { id: "b", shape: "action", label: "b", resolved: true, parent: "f" }];
  const make = (over: object, labelLayout?: object) => ({ kind: "actionFlow", root: "F", nodes: nodes.map((n) => (n.id === "f" ? { ...n, ...over } : n)), edges: [{ id: "e", source: "a", target: "b", style: "flow", label: "x : X", derived: false, resolved: true, ...(labelLayout ? { labelLayout } : {}) }] }) as unknown as ViewModel;
  const rel = new Map<string, Box>([["f", { x: 0, y: 0, w: 500, h: 200 }], ["a", { x: 20, y: 60, w: 100, h: 60 }], ["b", { x: 350, y: 60, w: 100, h: 60 }]]);
  const ground = (vm: ViewModel, palette = true) => /<g data-label-ground="e"[^>]*>(.*?)<\/g>/.exec(buildSvg(vm, rel, measure, palette ? { palette: LIGHT_PALETTE } : {}).content)?.[1];
  it("has the colour of the box behind it: node, inherited over the canvas, or the user's own", () => {
    expect(ground(make({}))).toContain(`fill="${LIGHT_PALETTE.node}"`);
    expect(ground(make({}), false)).toContain('class="f-node s-none"');
    expect(ground(make({ style: { fill: "#ffeecc" } }))).toContain('fill="#ffeecc"');
    expect(ground(make({ inherited: { from: "X" } }))!.match(/fill="[^"]*"/g)).toEqual([`fill="${LIGHT_PALETTE.bg}"`, `fill="${LIGHT_PALETTE.inherited}"`]);
  });
  it("lies over the lines and under the text, and takes no pointer events", () => {
    const c = buildSvg(make({}), rel, measure).content;
    expect(c.indexOf("data-label-ground")).toBeGreaterThan(c.indexOf("data-edge="));
    expect(c.indexOf("data-label-ground")).toBeLessThan(c.indexOf("data-edge-label"));
    expect(c).toMatch(/data-label-ground="e" pointer-events="none"/);
  });
  it("is left out where it would cover the arrow head or a node", () => {
    expect(ground(make({}, { dx: 95, dy: -6 }))).toBeUndefined();
    expect(ground(make({}, { dx: 130, dy: -6 }))).toBeUndefined();
    expect(ground(make({}, { dx: -10, dy: -6 }))).toBeDefined();
  });
});

describe("names that are not types, and what is still found (#1011)", () => {
  it("keeps quoted names, guards and unresolved references; a parameter keeps its multiplicity", async () => {
    const src = `package P { package L { action def T { in item many : L::I [2..*]; } item def I; attribute def M; }
      action def A { action 'x::y' : L::T; action b; decide d; first 'x::y' then d; first d if L::limit > 3 then b; } }`;
    const ix = await modelOf({ "file:///ws/m.sysml": src });
    const doc = createDiagram(ix as never, "P::A", "actionFlow", {}), vm = buildViewModel(doc, resolveDiagram(doc, ix as never), ix as never);
    expect(vm.nodes.map((n) => n.label)).toContain("x::y : T");
    expect(vm.edges.map((e) => e.label).filter(Boolean)).toEqual(["[L::limit > 3]"]);
    const pin = vm.nodes.find((n) => n.pin)!;
    expect(pin.tooltip).toContain("in many : L::I [2..*]");
    expect(pin.pin).toMatchObject({ type: "L::I", shownType: "I" });
    expect(JSON.stringify(vm)).not.toMatch(/\\u000[1-3]/);
  });
  it("finds a node by the whole path of its type and by its qualified name", () => {
    const n = [{ id: "a", label: "save : SaveDiagram", props: { type: "Fn::Editing::SaveDiagram", qualifiedName: "Flows::F::save" } }, { id: "b", label: "other : Q", props: { type: "Q", qualifiedName: "Flows::F::other" } }];
    for (const q of ["save", "SaveDiagram", "Fn::Editing::SaveDiagram", "save : Fn::Editing", "f::SAVE"]) expect(findMatches(n, q), q).toEqual(["a"]);
    expect(findMatches(n, "Flows")).toEqual([]);
  });
});
