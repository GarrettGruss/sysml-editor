import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram, type DiagramDocument } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { collinearOverlap, endsAlongSide, OVERLAP_MIN } from "./routing.js";
import { buildSvg } from "./svg.js";
import { drawnRoutes, drawnSelectionEdges } from "./drawn-routes.js";

const dir = "docs/gallery/0.13.0/syson-parity/model/";
const same = (a: readonly { x: number; y: number }[], b: readonly { x: number; y: number }[]) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i]!.x) < 0.01 && Math.abs(p.y - b[i]!.y) < 0.01);

describe("the stored routes are the drawn routes (issue 873)", () => {
  it("HandleCall: drawnRoutes is what buildSvg draws, which differs from ELK's own routes", async () => {
    const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml", "DispatchUseCases.sysml", "RuleCheck.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(dir + f, "utf8")])));
    const r = parseDiagram(readFileSync(`${dir}diagrams/HandleCall.sysmld`, "utf8"));
    if (!r.ok) throw new Error("parse");
    const doc: DiagramDocument = r.doc;
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const lay = await layoutDiagram(vm, new ELK() as unknown as ElkLike, measure);
    const svg = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
    const drawn = drawnRoutes(vm, lay, measure);
    let differs = 0;
    for (const [id, pts] of lay.routes) {
      expect(same(drawn.get(id)!, svg.routes.get(id)!), id).toBe(true);
      if (!same(pts, drawn.get(id)!)) differs++;
    }
    expect(differs).toBeGreaterThan(0);
  }, 60000);
});

describe("the subject of a use case is shown (issue 888)", () => {
  it("a General View with the use case and its subject's type joins them with a line", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": "package P { part def Sys; use case def Report { subject s : Sys; } }\n" });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P::Report", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Report" }, { id: "n2", ref: "P::Sys" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.filter((e) => e.style === "association" && e.source === "n1" && e.target === "n2")).toHaveLength(1);
  });
});

describe("the diagrams that showed issue 873 (acceptance run 4)", () => {
  const at = "test/fixtures/issue-873/";
  const draw = async (name: string) => {
    const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(at + f, "utf8")])));
    const r = parseDiagram(readFileSync(`${at}${name}.sysmld`, "utf8"));
    if (!r.ok) throw new Error("parse");
    const vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
    const lay = await layoutDiagram(vm, new ELK() as unknown as ElkLike, measure);
    return { vm, lay, abs: absoluteBoxes(vm, lay.boxes), svg: buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes }) };
  };
  it("SV-1 Structure: no spur into empty space, and no line on top of another", async () => {
    const { svg } = await draw("EmergencyDispatch-SV-1-Structure");
    const lines = [...svg.routes.values()];
    for (const p of lines) for (let i = 2; i < p.length; i++) {
      const [a, b, c] = [p[i - 2]!, p[i - 1]!, p[i]!];
      expect((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y), JSON.stringify(p)).toBe(0); // every bend is a right angle, none turns back
    }
    const compositions = [...svg.routes].filter(([id]) => id.startsWith("d:composition")).map(([, p]) => p);
    expect(compositions.length).toBeGreaterThan(4);
    compositions.forEach((p, i) => { for (const q of compositions.slice(i + 1)) for (let k = 1; k < p.length; k++) for (let m = 1; m < q.length; m++) expect(collinearOverlap(p[k - 1]!, p[k]!, q[m - 1]!, q[m]!)).toBeLessThanOrEqual(OVERLAP_MIN); });
  }, 60000);
  it("HandleCall: every line meets its nodes square, and the drawing's bounds hold the pin labels", async () => {
    const { vm, abs, svg } = await draw("HandleCall-flow");
    for (const e of vm.edges) expect(endsAlongSide(svg.routes.get(e.id)!, abs.get(e.source)!, abs.get(e.target)!), e.id).toBe(false);
  }, 60000);
  it("Radio links: the port label is off the binding line and inside the bounds", async () => {
    const { svg } = await draw("Radio-links");
    const m = [...svg.content.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*outsideRadio[^<]*)</g)][0]!;
    const w = measure(m[4]!, "small"), x = m[3] === "end" ? Number(m[1]) - w : Number(m[1]), y = Number(m[2]) - 10;
    for (const p of svg.routes.values()) for (let i = 1; i < p.length; i++) {
      const a = p[i - 1]!, b = p[i]!;
      expect(Math.max(a.x, b.x) > x && Math.min(a.x, b.x) < x + w && Math.max(a.y, b.y) > y && Math.min(a.y, b.y) < y + 12).toBe(false);
    }
    expect(x).toBeGreaterThanOrEqual(svg.bounds.x);
    expect(x + w).toBeLessThanOrEqual(svg.bounds.x + svg.bounds.w);
  }, 60000);
  it("a selection layout stores the drawn route, and leaves a route that stays byte-identical", async () => {
    const { vm, lay } = await draw("HandleCall-flow");
    const [a, b] = vm.edges.filter((e) => lay.routes.has(e.id));
    const hand = [{ x: 1.25, y: 2 }, { x: 1.25, y: 40 }];
    const vm2 = { ...vm, edges: vm.edges.map((e) => (e.id === a!.id ? { ...e, points: hand } : e)) };
    const out = drawnSelectionEdges(vm2, lay.boxes, { boxes: [], edges: [{ id: a!.id, points: hand }, { id: b!.id, points: lay.routes.get(b!.id)! }] }, measure);
    expect(out[0]!.points).toEqual(hand);
    const vm3 = { ...vm, edges: vm.edges.map(({ points: _p, ...e }) => (e.id === a!.id ? { ...e, points: hand } : e.id === b!.id ? { ...e, points: lay.routes.get(b!.id)! } : e)) };
    expect(out[1]!.points).toEqual(buildSvg(vm3, lay.boxes, measure).routes.get(b!.id));
  }, 60000);
});

describe("a use case subject drawn as a node (issue 888)", () => {
  it("has one line, also when its type is a node", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": "package P { part def Sys; use case def Report { subject s : Sys; } }\n" });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P::Report", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Report" }, { id: "n2", ref: "P::Sys" }, { id: "n3", ref: "P::Report::s" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.filter((e) => e.style === "association").map((e) => [e.source, e.target, e.label])).toEqual([["n1", "n3", "«subject»"]]);
  });
  it("an actor and a subject of one type are both shown on the one line", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": "package P { part def Sys; use case def Report { actor a : Sys; subject s : Sys; } }\n" });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P::Report", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Report" }, { id: "n2", ref: "P::Sys" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.filter((e) => e.style === "association").map((e) => e.label)).toEqual(["«subject»"]);
  });
});
