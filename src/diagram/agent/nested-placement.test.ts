import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";
import { arialMeasure } from "../../webview/diagram/arial-measure.js";
import { layoutDiagram, type ElkLike } from "../../webview/diagram/layout.js";
import { resolveDiagram } from "../resolve.js";
import { buildViewModel } from "../view-model.js";
import type { DiagramDocument } from "../../shared/diagram-format.js";

/** The extension runs these tools itself; the same model and list as in crates/sysml-core/tests/tool_answers_826_889_896.rs. */
const MODEL = `package P {
  package Q { part def Deep { part a { part b { part c { part d; port q; } } } } }
  part def Sys { part b { part c { port p; } } part d; }
  part u : Sys;
  requirement def R { requirement r1; }
}`;
const LISTED = ["P::Q::Deep::a::b::c::d", "P::Sys::b::c::p", "P::Sys::b", "P::Sys::d", "P::Sys::b", "P::Sys", "P::Q::Deep::a", "P::Q::Deep", "P::Q::Deep::a::b::c::q", "P::u"];

async function setup(model = MODEL) {
  const index = await modelOf({ "file:///w/m.sysml": model });
  const diagrams = new FakeDiagrams();
  const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  const call = async (name: string, input: object) => { const r = await callTool(name, input, ctx); if (r.isError) throw new Error(r.text); return JSON.parse(r.text); };
  return { index, diagrams, call };
}
const docOf = (d: FakeDiagrams, path: string): DiagramDocument => { const v = d.files.get(path); if (!v || v === "invalid") throw new Error(path); return v; };
const places = (d: DiagramDocument) => Object.fromEntries(d.nodes.map((n) => [n.ref, d.nodes.find((x) => x.id === n.parent)?.ref ?? ""]));

describe("placing nested elements with the agent tools (#826, #889)", () => {
  it("creating and adding agree: inside the nearest shown owner, a port on its owner", async () => {
    for (const [root, kind] of [["P", "general"], ["P", "requirements"], ["P::Sys", "interconnection"], ["P::Sys::b", "general"]]) {
      const { diagrams, call } = await setup();
      await call("sysml_create_diagram", { root, kind, path: "a.sysmld", elements: LISTED });
      await call("sysml_create_diagram", { root, kind, path: "b.sysmld", elements: [] });
      await call("sysml_add_to_diagram", { path: "b.sysmld", elements: LISTED });
      const a = places(docOf(diagrams, "a.sysmld"));
      expect(places(docOf(diagrams, "b.sysmld")), `${root} ${kind}`).toEqual(a);
      if (root === "P" && kind === "general")
        expect(a).toEqual({
          "P": "", "P::Q::Deep": "P", "P::Q::Deep::a": "P::Q::Deep", "P::Q::Deep::a::b::c": "P::Q::Deep::a", "P::Q::Deep::a::b::c::d": "P::Q::Deep::a", "P::Q::Deep::a::b::c::q": "P::Q::Deep::a::b::c",
          "P::Sys": "P", "P::Sys::b": "P::Sys", "P::Sys::b::c": "P::Sys::b", "P::Sys::b::c::p": "P::Sys::b::c", "P::Sys::d": "P::Sys", "P::u": "P",
        });
    }
  });
  it("lays a nested element out inside its owner, also when it is added to a diagram with stored positions", async () => {
    const { index, diagrams, call } = await setup();
    await call("sysml_create_diagram", { root: "P", kind: "general", path: "a.sysmld", elements: ["P::Sys"] });
    const placed = docOf(diagrams, "a.sysmld");
    diagrams.files.set("a.sysmld", { ...placed, nodes: placed.nodes.map((n, i) => ({ ...n, x: 20, y: 40, w: i ? 120 : 200, h: i ? 60 : 140 })) });
    await call("sysml_add_to_diagram", { path: "a.sysmld", elements: ["P::Sys::b", "P::Sys::b::c::p"] });
    const doc = docOf(diagrams, "a.sysmld");
    const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
    const { boxes } = await layoutDiagram(vm, new ELK() as unknown as ElkLike, arialMeasure);
    for (const n of vm.nodes.filter((x) => x.parent !== undefined)) {
      const b = boxes.get(n.id)!, p = boxes.get(n.parent!)!;
      expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= p.w && b.y + b.h <= p.h, `${n.label} ${JSON.stringify([b, p])}`).toBe(true);
    }
  });
  it("draws a port on the border of the owner added with it", async () => {
    const { index, diagrams, call } = await setup();
    await call("sysml_create_diagram", { root: "P::Sys", kind: "interconnection", path: "a.sysmld", elements: ["P::Sys::b"] });
    await call("sysml_add_to_diagram", { path: "a.sysmld", elements: ["P::Sys::b::c::p"] });
    const doc = docOf(diagrams, "a.sysmld");
    const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
    const { boxes } = await layoutDiagram(vm, new ELK() as unknown as ElkLike, arialMeasure);
    const port = vm.nodes.find((n) => n.shape === "port")!;
    expect(doc.nodes.find((n) => n.id === port.attachedTo)?.ref).toBe("P::Sys::b::c");
    const p = boxes.get(port.id)!, o = boxes.get(port.attachedTo!)!;
    const x = p.x + p.w / 2, y = p.y + p.h / 2;
    expect(Math.min(Math.abs(x), Math.abs(x - o.w), Math.abs(y), Math.abs(y - o.h)), JSON.stringify([p, o])).toBeLessThanOrEqual(1);
  });
  it("refuses names that match nothing with all of them and the full names they may mean", async () => {
    const { call } = await setup();
    await call("sysml_create_diagram", { root: "P", kind: "general", path: "a.sysmld", elements: [] });
    const bad = Array.from({ length: 12 }, (_, i) => `Nope${i}`);
    const e = await call("sysml_add_to_diagram", { path: "a.sysmld", elements: [...bad, "c.p"] }).then(() => "", (x: Error) => x.message);
    for (const b of bad) expect(e).toContain(b);
    expect(e).toContain("Names start at the root package. Did you mean: P::Sys::b::c::p?");
  });
});

describe("crossings of a diagram the editor has not measured (#896)", () => {
  it("is 0 without lines, not measured without routes, and partly measured with routes for some", async () => {
    const { diagrams, call } = await setup("package P { part def A; part def B :> A; part def C :> A; }");
    await call("sysml_create_diagram", { root: "P", kind: "general", path: "a.sysmld", elements: ["P::A"] });
    expect((await call("sysml_read_diagram", { path: "a.sysmld" })).crossings).toEqual({ count: 0, turns: 0, lines: [], measuredWhileOpen: false, source: "saved routes" });
    await call("sysml_add_to_diagram", { path: "a.sysmld", elements: ["P::B", "P::C"] });
    const r = await call("sysml_read_diagram", { path: "a.sysmld" });
    expect(r.crossings).toMatchObject({ count: null, measured: false });
    const line = r.edges.find((e: { derived?: boolean }) => e.derived).id as string;
    diagrams.files.set("a.sysmld", { ...docOf(diagrams, "a.sysmld"), derivedEdges: { [line]: { points: [{ x: 0, y: 0 }, { x: 9, y: 9 }] } } } as DiagramDocument);
    const some = (await call("sysml_read_diagram", { path: "a.sysmld" })).crossings;
    expect(some.count).toBe(0);
    expect(some.note).toContain("only 1 of 2 lines");
  });
});
