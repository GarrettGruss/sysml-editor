/** Text of diagrams (#1011): labels of lines keep off boxes, a parameter is drawn once, a type shows its last name. */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { createDiagram } from "../../diagram/create.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { typeNamer } from "../../diagram/type-names.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { describeBox } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";
import { labelsOnNodes, textBoxes, textOnText } from "./text-fit.js";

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
  const short = typeNamer(["a : A::B::C", "x : D::E::C", "y : P::Q"]);
  it("writes the last name, with the owner only where two types end alike", () => {
    expect(typeNamer([])("saveDiagram : Fn::Editing::SaveDiagram")).toBe("saveDiagram : SaveDiagram");
    expect(short("a : A::B::C")).toBe("a : B::C");
    expect(short("x : D::E::C")).toBe("x : E::C");
    expect(short("y : P::Q")).toBe("y : Q");
  });
  it("keeps a quoted name whole", () => {
    expect(typeNamer([])("p : Pkg::'a::b'")).toBe("p : 'a::b'");
    expect(typeNamer([])("p : 'a::b'")).toBe("p : 'a::b'");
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
    expect(labelsOnNodes(vm, lay.boxes, texts)).toEqual([]);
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
    expect(labelsOnNodes(vm, lay.boxes, texts)).toEqual([]);
    expect(textOnText(texts)).toEqual([]);
  });
});
