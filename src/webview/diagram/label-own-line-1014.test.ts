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
import { layoutDiagram, type ElkLike } from "./layout.js";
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
    expect(labelsOnNodes(vm, lay.boxes, texts)).toEqual([]);
    expect(textOnText(texts)).toEqual([]);
  });
  it("the frame holds every route and label", async () => {
    const { svg } = await draw(), b = svg.bounds;
    for (const r of svg.routes.values()) for (const p of r) expect(p.x >= b.x - 0.5 && p.y >= b.y - 0.5 && p.x <= b.x + b.w + 0.5 && p.y <= b.y + b.h + 0.5).toBe(true);
    for (const l of svg.labels.values()) expect(l.x >= b.x - 0.5 && l.y >= b.y - 0.5 && l.x + l.w <= b.x + b.w + 0.5 && l.y + l.h <= b.y + b.h + 0.5).toBe(true);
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
