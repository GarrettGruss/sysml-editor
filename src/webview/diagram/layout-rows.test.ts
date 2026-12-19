/** #473 (D149): composition lines run from the rows of a definition to blocks stacked in the order of those rows. */
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../../model/index.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { drawnCrossings, setHopsEnabled } from "./crossings.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;

async function crossingsOf(src: string, root: string, refs: string[]) {
  const ix = new ModelIndex();
  ix.setDocument("file:///ws/m.sysml", src);
  const r = parseDiagram(JSON.stringify({ version: 1, kind: "general", root, sources: ["m.sysml"], nodes: refs.map((ref, i) => ({ id: `n${i}`, ref })), edges: [] }));
  if (!r.ok) throw new Error("diagram does not parse");
  const vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
  return { vm, svg, crossings: drawnCrossings(svg.routes, vm.edges.map((e) => e.id)) };
}

describe("row-ordered layout (#473)", () => {
  it.each([["part", "part"], ["part", "ref part"]])("lays a part def whose rows (%s, %s) fan out to seven types, declared in shuffled order, out without crossings", async (k0, k1) => {
    const rows = ["T4", "T1", "T6", "T2", "T7", "T3", "T5"];
    const declared = ["T5", "T2", "T7", "T1", "T4", "T3", "T6"];
    const src = `package P { part def Owner { ${rows.map((t, i) => `${i % 2 ? k1 : k0} p${i} : ${t};`).join(" ")} } ${declared.map((t) => `part def ${t};`).join(" ")} }`;
    const r = await crossingsOf(src, "P", ["P::Owner", ...declared.map((t) => `P::${t}`)]);
    expect(r.vm.edges.filter((e) => e.style === "composition" || e.style === "association")).toHaveLength(7);
    expect(r.crossings.map((c) => `${c.under} x ${c.over}`)).toEqual([]);
  });
});

describe("hops in a drawn diagram (#472)", () => {
  it("draws one hop, on the line drawn later, where two lines cross", async () => {
    const src = "package P { part def A { ref part b : B; } part def B; part def C { ref part d : D; } part def D; }";
    const ix = new ModelIndex();
    ix.setDocument("file:///ws/m.sysml", src);
    const at = (ref: string, i: number, x: number, y: number) => ({ id: `n${i}`, ref, x, y, w: 120, h: 50 });
    const r = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [at("P::A", 0, 40, 40), at("P::B", 1, 400, 300), at("P::C", 2, 400, 40), at("P::D", 3, 40, 300)], edges: [] }));
    if (!r.ok) throw new Error("diagram does not parse");
    const vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
    const lay = await layoutDiagram(vm, elk, measure);
    const on = buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes });
    const list = drawnCrossings(on.routes, vm.edges.map((e) => e.id));
    expect(list.length).toBeGreaterThanOrEqual(1);
    const hops = [...on.content.matchAll(/<g data-edge="([^"]+)"[^>]*><path data-hops="(\d+)"/g)];
    expect(hops.length).toBe(1);
    expect(hops[0]![1]).toBe(list[0]!.over);
    setHopsEnabled(false);
    try { expect(buildSvg(vm, lay.boxes, measure, {}, { routes: lay.routes }).content).not.toContain("data-hops"); } finally { setHopsEnabled(true); }
  });
});

describe("stored positions stay put when rows order the rest (#473)", () => {
  it("keeps a block with a stored position where it is", async () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///ws/m.sysml", "package P { part def Owner { part a : T3; part b : T1; part c : T2; } part def T1; part def T2; part def T3; }");
    const nodes = ["P::Owner", "P::T1", "P::T2", "P::T3"].map((ref, i) => ({ id: `n${i}`, ref, ...(ref === "P::T2" ? { x: 700, y: 500, w: 120, h: 50 } : {}) }));
    const r = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes, edges: [] }));
    if (!r.ok) throw new Error("diagram does not parse");
    const vm = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
    const lay = await layoutDiagram(vm, elk, measure);
    expect(lay.boxes.get("n2")).toMatchObject({ x: 700, y: 500 });
    expect(lay.placed.has("n2")).toBe(false);
  });
});
