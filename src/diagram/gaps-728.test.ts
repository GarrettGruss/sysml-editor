import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { resolveDiagram } from "./resolve.js";
import { addElements, createDiagram } from "./create.js";
import { buildViewModel } from "./view-model.js";

const build = async (text: string, doc: DiagramDocument) => {
  const ix = await modelOf({ "file:///w/m.sysml": text });
  return buildViewModel(doc, resolveDiagram(doc, ix), ix);
};
const edges = (vm: Awaited<ReturnType<typeof build>>, style: string) => vm.edges.filter((e) => e.style === style).map((e) => `${e.source}->${e.target}`);

describe("#728 item 3: allocate to a quoted name with spaces", () => {
  it("draws the allocation line", async () => {
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::R" }, { id: "n2", ref: "P::'name with spaces'" }], edges: [] };
    const vm = await build("package P { requirement R; part 'name with spaces'; allocate R to 'name with spaces'; }", doc);
    expect(edges(vm, "allocation")).toEqual(["n1->n2"]);
  });
});

describe("#728 item 1: relationships between nested parts of a typed usage", () => {
  const src = "package P { part def Sys; requirement R; part s : Sys { part c { part w1; part w2; } part d { port p; } interface c.w1 to c.w2; connect c.w1 to d; satisfy R by c.w1; } }";
  it("a connection and a satisfy run between the nested parts, not on the top-level part", async () => {
    const ix = await modelOf({ "file:///w/m.sysml": src });
    const names = ["P::s", "P::s::c", "P::s::c::w1", "P::s::c::w2", "P::s::d", "P::R"].map((q) => ix.findByQualifiedName(q)[0]);
    let doc = createDiagram(ix, "P::s", "general");
    doc = addElements(doc, ix, names.filter((e): e is NonNullable<typeof e> => !!e)).doc;
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const id = (q: string) => doc.nodes.find((n) => "ref" in n && n.ref === q)?.id;
    expect(edges(vm, "interface")).toEqual([`${id("P::s::c::w1")}->${id("P::s::c::w2")}`]);
    expect(edges(vm, "connection")).toEqual([`${id("P::s::c::w1")}->${id("P::s::d")}`]);
    expect(edges(vm, "satisfy")).toEqual([`${id("P::s::c::w1")}->${id("P::R")}`]);
  });
});

describe("#728 item 2: a requirements view rooted at a requirement", () => {
  it("shows what satisfies it, wherever the statement is owned", async () => {
    const ix = await modelOf({ "file:///w/m.sysml": "package P { requirement R; part def D; part s { part a; satisfy R by a; } part t : D { satisfy R by t; } }" });
    const doc = createDiagram(ix, "P::R", "requirements");
    const refs = doc.nodes.map((n) => ("ref" in n ? n.ref : ""));
    expect(refs).toEqual(expect.arrayContaining(["P::s::a", "P::t"]));
    expect(refs.filter((r) => r === "P::t")).toHaveLength(1);
    expect(doc.edges.length).toBe(2);
  });
});
