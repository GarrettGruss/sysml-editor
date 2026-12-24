import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildOutline } from "./outline.js";
import { edgeName } from "./spoken.js";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { reconcile } from "./reconcile.js";
import { resolveDiagram } from "./resolve.js";
import { DiagramState, applyLayout, decideSave, followRename, hashViewModel, noteExternalChange, refresh, validBox } from "./session.js";
import { buildViewModel } from "./view-model.js";
import { idResolverFromSidecar } from "./allocation-lines.js";

const dir = new URL("../../test/fixtures/workspace-basic/", import.meta.url);
const read = (n: string) => readFileSync(new URL(n, dir), "utf8");
async function fixtureIndex(): Promise<ServerIndex> {
  return modelOf({ "file:///ws/ports.sysml": read("ports.sysml") });
}
async function vmOf(file: string, ix?: ServerIndex) {
  ix ??= await fixtureIndex();
  const r = parseDiagram(read(file));
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
}

describe("fixture diagrams", () => {
  it("are canonical, so open and save is byte-identical", () => {
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".sysmld") && n !== "invalid.sysmld")) {
      const r = parseDiagram(read(f));
      expect(r.ok, f).toBe(true);
      if (r.ok) expect(serializeDiagram(r.doc), f).toBe(read(f));
    }
  });
  it("invalid.sysmld does not parse", () => {
    expect(parseDiagram(read("invalid.sysmld")).ok).toBe(false);
  });
});

describe("view model: general view", async () => {
  const vm = await vmOf("ports-general.sysmld");
  const node = (id: string) => vm.nodes.find((n) => n.id === id)!;

  it("shapes, keywords and labels", () => {
    expect(node("n2")).toMatchObject({ shape: "definition", keyword: "«part def»", label: "Battery", resolved: true });
    expect(node("n5")).toMatchObject({ shape: "usage", keyword: "«part»", label: "battery : Battery" });
    expect(node("n2").geometry).toEqual({ x: 40, y: 260 });
  });
  it("compartments list members that are not shown as nodes", () => {
    expect(node("n4").compartments).toEqual([
      { title: "parts", lines: ["motor : Motor"], rows: { 0: expect.objectContaining({ qualifiedName: expect.stringContaining("motor") }) } },
      { title: "ports", lines: ["supply : Power"], rows: { 0: expect.objectContaining({ qualifiedName: expect.stringContaining("supply") }) } },
    ]);
    expect(node("n2").compartments).toEqual([{ title: "ports", lines: ["output : Power"], rows: { 0: expect.objectContaining({ qualifiedName: expect.stringContaining("output") }) } }]);
  });
  it("derives composition and typing edges that are not stored", () => {
    const keys = vm.edges.map((e) => `${e.style} ${e.source}->${e.target}`).sort();
    expect(keys).toEqual(["composition n4->n3", "composition n4->n5", "typing n5->n2"]);
    expect(vm.edges.every((e) => e.derived)).toBe(true);
  });
});

describe("view model: directed ports", () => {
  it("lists a directed port under ports and a directed attribute under parameters (#889)", async () => {
    const ix = await modelOf({ "file:///ws/d.sysml": "package D { port def P; part def U { in port feed : P; out port drain : P; in attribute level : Real; } }" });
    const doc = { version: 1, kind: "general", root: "D", sources: ["d.sysml"], nodes: [{ id: "n1", ref: "D::U", x: 0, y: 0 }], edges: [] } as unknown as DiagramDocument;
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const titles = vm.nodes[0]!.compartments!.map((c) => c.title);
    expect(titles).toContain("ports");
    expect(titles).toContain("parameters");
    expect(vm.nodes[0]!.compartments!.find((c) => c.title === "ports")!.lines).toEqual(["in feed : P", "out drain : P"]);
    expect(vm.nodes[0]!.compartments!.find((c) => c.title === "parameters")!.lines).toEqual(["in level : Real"]);
  });
});

describe("view model: specialization and unresolved", () => {
  it("derives specialization between shown definitions and marks unresolved items", async () => {
    const ix = await modelOf({ ["file:///ws/m.sysml"]: "package P { part def A; part def B :> A; }" });
    const doc: DiagramDocument = {
      version: 1, kind: "general", root: "P", sources: ["m.sysml"],
      nodes: [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::B" }, { id: "n3", ref: "P::Gone" }],
      edges: [],
    };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.map((e) => `${e.style} ${e.source}->${e.target}`)).toEqual(["specialization n2->n1"]);
    expect(vm.nodes[2]).toMatchObject({ shape: "unresolved", resolved: false, unresolvedRef: "P::Gone", label: "Gone" });
  });
  it("requirements show <short> name and documentation", async () => {
    const ix = await modelOf({ ["file:///ws/m.sysml"]: "package P { requirement def <R1> MaxMass { doc /* Mass shall be low */ } }" });
    const doc: DiagramDocument = { version: 1, kind: "requirements", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::MaxMass" }], edges: [] };
    const n = buildViewModel(doc, resolveDiagram(doc, ix), ix).nodes[0]!;
    expect(n).toMatchObject({ shape: "requirement", label: "<R1> MaxMass", keyword: "«requirement def»" });
    expect(n.doc).toContain("Mass shall be low");
  });
});

describe("view model: descriptions (D35)", () => {
  const text = "package P { part def Engine { doc /* Burns *\\/ fuel */ } part engine : Engine; }";
  const build = async (style?: Record<string, unknown>) => {
    const ix = await modelOf({ ["file:///ws/m.sysml"]: text });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Engine" }, { id: "n2", ref: "P::engine" }], edges: [], ...(style ? { style } : {}) };
    return buildViewModel(doc, resolveDiagram(doc, ix), ix);
  };
  it("shows the first doc of any node, with the star-slash convention undone", async () => {
    const vm = await build();
    expect(vm.descriptions).toBe(true);
    expect(vm.nodes[0]!.doc).toBe("Burns */ fuel");
    expect(vm.nodes[0]!.props?.documentation).toBe("Burns */ fuel");
    expect(vm.nodes[1]!.doc).toBeUndefined();
  });
  it("hides them when the diagram style says so, the element keeps its documentation", async () => {
    const vm = await build({ descriptions: false });
    expect(vm.descriptions).toBe(false);
    expect(vm.nodes[0]!.doc).toBeUndefined();
    expect(vm.nodes[0]!.props?.documentation).toBe("Burns */ fuel");
  });
});

describe("view model: interconnection view", async () => {
  const vm = await vmOf("drivetrain-interconnection.sysmld");
  it("ports attach to their owner and the connection ends on the port nodes", () => {
    const port = vm.nodes.find((n) => n.id === "n3")!;
    expect(port).toMatchObject({ shape: "port", attachedTo: "n1" });
    expect(port.parent).toBeUndefined();
    expect(vm.nodes.find((n) => n.id === "n1")).toMatchObject({ shape: "usage", parent: "n0" });
    expect(vm.edges).toEqual([expect.objectContaining({ id: "e1", style: "connection", source: "n3", target: "n4", derived: false })]);
  });
  it("a connection end falls back to the part node when its port is not shown", async () => {
    const r = parseDiagram(read("drivetrain-interconnection.sysmld"));
    if (!r.ok) throw new Error();
    const doc = { ...r.doc, nodes: r.doc.nodes.filter((n) => n.id !== "n3" && n.id !== "n4"), edges: r.doc.edges.map((e) => ({ ...e, source: "n1", target: "n2" })) };
    const ix = await fixtureIndex();
    const e = buildViewModel(doc, resolveDiagram(doc, ix), ix).edges[0]!;
    expect([e.source, e.target]).toEqual(["n1", "n2"]);
  });
});

describe("ports without an owner on the diagram", () => {
  it("are labelled boxes, not bare port rectangles", async () => {
    const r = parseDiagram(read("drivetrain-interconnection.sysmld"));
    if (!r.ok) throw new Error("fixture");
    const doc = { ...r.doc, nodes: r.doc.nodes.filter((n) => n.id !== "n1") };
    const ix = await fixtureIndex();
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const n3 = vm.nodes.find((n) => n.id === "n3")!;
    expect(n3.shape).not.toBe("port");
    expect(n3.attachedTo).toBeUndefined();
    expect(n3.label).toContain("output");
    expect(n3.label).toContain(":");
  });
});

describe("session", () => {
  it("tracks dirty state, undo and redo", () => {
    const s = new DiagramState(read("ports-general-auto.sysmld"));
    expect(s.dirty).toBe(false);
    const edit = s.apply(applyLayout(s.doc!, [{ id: "n1", x: 1, y: 2, w: 3, h: 4 }])!);
    expect(s.dirty).toBe(true);
    edit.undo();
    expect(s.dirty).toBe(false);
    edit.redo();
    expect(s.dirty).toBe(true);
    s.markSaved();
    expect(s.dirty).toBe(false);
  });
  it("a file that does not parse keeps its text and is never rewritten", () => {
    const s = new DiagramState(read("invalid.sysmld"));
    expect(s.doc).toBeUndefined();
    expect(s.problems?.length).toBeGreaterThan(0);
    expect(s.text()).toBe(read("invalid.sysmld"));
  });
  it("layout fills only nodes without positions", () => {
    const s = new DiagramState(read("ports-general.sysmld"));
    const next = applyLayout(s.doc!, [{ id: "n1", x: 999, y: 999, w: 10, h: 10 }]);
    expect(next).toBeUndefined();
    const auto = new DiagramState(read("ports-general-auto.sysmld"));
    const placed = applyLayout(auto.doc!, [{ id: "n1", x: 5, y: 6, w: 7, h: 8 }])!;
    expect(placed.nodes.find((n) => n.id === "n1")).toMatchObject({ x: 5, y: 6, w: 7, h: 8 });
  });
  it("a rename typed in the text editor becomes one proposed edit, using the kept snapshot", async () => {
    let ix = await modelOf({ "file:///ws/ports.sysml": read("ports.sysml") });
    const s = new DiagramState(read("ports-general.sysmld"));
    expect(refresh(s, ix)!.renamed).toBeUndefined();
    ix = await renamed();
    const r = refresh(s, ix)!;
    expect(r.renamed?.nodes.find((n) => n.id === "n2")?.ref).toBe("Ports::Accumulator");
    expect(r.viewModel.nodes.find((n) => n.id === "n2")?.label).toBe("Accumulator");
    expect(reconcile(r.renamed!, ix).unresolved).toEqual([]);
  });

  const renamed = () => modelOf({ "file:///ws/ports.sysml": read("ports.sysml").replace("part def Battery", "part def Accumulator") });

  it("undo and redo do nothing after a reload, and the dirty state stays correct", () => {
    const s = new DiagramState(read("ports-general-auto.sysmld"));
    const edit = s.apply(applyLayout(s.doc!, [{ id: "n1", x: 1, y: 2, w: 3, h: 4 }])!);
    expect(s.dirty).toBe(true);
    s.load(read("ports-general.sysmld"));
    const before = s.doc;
    expect(s.dirty).toBe(false);
    expect(edit.undo()).toBe(false);
    expect(edit.redo()).toBe(false);
    expect(s.doc).toBe(before);
    expect(s.dirty).toBe(false);
  });
  it("layout merges in memory without dirtying or creating an undo entry", () => {
    const s = new DiagramState(read("ports-general-auto.sysmld"));
    expect(s.mergeLayout([{ id: "n1", x: 5, y: 6, w: 7, h: 8 }])).toBe(true);
    expect(s.dirty).toBe(false);
    expect(s.doc!.nodes.find((n) => n.id === "n1")).toMatchObject({ x: 5, y: 6 });
    expect(s.disk).toBe(read("ports-general-auto.sysmld"));
  });
  it("the drawn routes of a first layout fill only lines without one: a user's route stays, nothing is dirty and undo still works (issue 873)", () => {
    const hand = [{ x: 1.25, y: 2 }, { x: 1.25, y: 40.5 }], drawn = [{ x: 9, y: 9 }, { x: 9, y: 30 }];
    const doc = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::B" }], edges: [{ id: "e1", ref: "P::x", source: "n1", target: "n2", points: hand }, { id: "e2", ref: "P::y", source: "n1", target: "n2" }] };
    const text = JSON.stringify(doc, null, 2) + "\n", s = new DiagramState(text);
    expect(s.mergeLayout([], [{ id: "e1", points: drawn }, { id: "e2", points: drawn }])).toBe(true);
    expect(s.doc!.edges.map((e) => e.points)).toEqual([hand, drawn]);
    expect(s.dirty).toBe(false);
    expect(s.disk).toBe(text);
    const edit = s.apply({ ...s.doc!, edges: s.doc!.edges.map(({ points: _p, ...e }) => e) });
    expect(edit.undo()).toBe(true);
    expect(s.doc!.edges.map((e) => e.points)).toEqual([hand, drawn]);
    expect(s.dirty).toBe(false);
  });
  it("rename follow writes only the reference change to disk; memory keeps pending layout; dirty is unchanged", async () => {
    let ix = await fixtureIndex();
    const s = new DiagramState(read("ports-general-auto.sysmld"));
    refresh(s, ix);
    s.mergeLayout([{ id: "n1", x: 5, y: 6, w: 7, h: 8 }]);
    ix = await renamed();
    const r = refresh(s, ix)!;
    const f = followRename(s, r.updates!, s.disk);
    expect(f.kind).toBe("write");
    if (f.kind !== "write") return;
    const onDisk = parseDiagram(f.text);
    if (!onDisk.ok) throw new Error("disk text");
    expect(onDisk.doc.nodes.find((n) => n.id === "n2")?.ref).toBe("Ports::Accumulator");
    expect(onDisk.doc.nodes.every((n) => n.x === undefined)).toBe(true);
    expect(s.doc!.nodes.find((n) => n.id === "n2")?.ref).toBe("Ports::Accumulator");
    expect(s.doc!.nodes.find((n) => n.id === "n1")).toMatchObject({ x: 5, y: 6 });
    expect(s.dirty).toBe(false);
    expect(s.disk).toBe(f.text);
    expect(noteExternalChange(s, f.text)).toBe("ignore");
  });
  it("rename follow applies to the file as it is on disk after an external change", async () => {
    let ix = await fixtureIndex();
    const s = new DiagramState(read("ports-general.sysmld"));
    refresh(s, ix);
    ix = await renamed();
    const r = refresh(s, ix)!;
    const external = read("ports-general-auto.sysmld");
    // clean document: reload and detect again
    expect(followRename(s, r.updates!, external).kind).toBe("reloaded");
    expect(s.disk).toBe(external);
    // dirty document: the references join the unsaved changes in memory; nothing is written and the save decides about the external change
    const d = new DiagramState(read("ports-general.sysmld"));
    refresh(d, ix);
    d.apply({ ...d.doc!, nodes: d.doc!.nodes.map((n) => (n.id === "n1" ? { ...n, x: 9 } : n)) });
    let ix2 = await fixtureIndex();
    refresh(d, ix2);
    ix2 = await renamed();
    const r2 = refresh(d, ix2)!;
    const f = followRename(d, r2.updates!, external);
    expect(f.kind).toBe("none");
    expect(d.dirty).toBe(true);
    expect(d.doc!.nodes.find((n) => n.id === "n2")?.ref).toBe("Ports::Accumulator");
    expect(d.disk).toBe(read("ports-general.sysmld"));
  });
  it("rename follow leaves the file of an unsaved diagram untouched and keeps the new references in memory", async () => {
    let ix = await fixtureIndex();
    const s = new DiagramState(read("ports-general-auto.sysmld"));
    refresh(s, ix);
    s.apply({ ...s.doc!, nodes: s.doc!.nodes.map((n) => (n.id === "n1" ? { ...n, x: 9 } : n)) });
    ix = await renamed();
    const r = refresh(s, ix)!;
    const f = followRename(s, r.updates!, s.disk);
    expect(f.kind).toBe("none");
    expect(s.disk).toBe(read("ports-general-auto.sysmld"));
    expect(s.dirty).toBe(true);
    expect(s.doc!.nodes.find((n) => n.id === "n2")?.ref).toBe("Ports::Accumulator");
    expect(s.doc!.nodes.find((n) => n.id === "n1")).toMatchObject({ x: 9 });
  });
  it("external changes: reload when clean, conflict once when dirty", () => {
    const s = new DiagramState(read("ports-general.sysmld"));
    expect(noteExternalChange(s, read("ports-general.sysmld"))).toBe("ignore");
    expect(noteExternalChange(s, read("ports-general-auto.sysmld"))).toBe("reload");
    expect(s.disk).toBe(read("ports-general-auto.sysmld"));
    s.apply({ ...s.doc!, nodes: s.doc!.nodes.map((n) => (n.id === "n1" ? { ...n, x: 9 } : n)) });
    expect(noteExternalChange(s, read("ports-general.sysmld"))).toBe("conflict");
    expect(noteExternalChange(s, read("drivetrain-interconnection.sysmld"))).toBe("ignore");
    expect(s.dirty).toBe(true);
  });
  it("save decisions: conflict when the disk changed, unparsed never writes, missing file writes", () => {
    const s = new DiagramState(read("ports-general.sysmld"));
    expect(decideSave(s, read("ports-general.sysmld"))).toBe("write");
    expect(decideSave(s, read("ports-general-auto.sysmld"))).toBe("conflict");
    expect(decideSave(s, undefined)).toBe("write");
    s.markSaved();
    expect(s.conflicted).toBe(false);
    const bad = new DiagramState("");
    bad.loadDirty("{ not json", read("ports-general.sysmld"));
    expect(bad.dirty).toBe(true);
    expect(decideSave(bad, read("ports-general.sysmld"))).toBe("unparsed");
    expect(new DiagramState(read("invalid.sysmld")).doc).toBeUndefined();
  });
  it("validates boxes from the webview", () => {
    const ok = { id: "n1", x: 1, y: 2, w: 3, h: 4 };
    expect(validBox(ok)).toBe(true);
    for (const bad of [{ ...ok, x: NaN }, { ...ok, y: Infinity }, { ...ok, w: 0 }, { ...ok, h: -1 }, { ...ok, x: 1e12 }, { ...ok, w: "3" as never }]) expect(validBox(bad)).toBe(false);
    const s = new DiagramState(read("ports-general-auto.sysmld"));
    expect(s.mergeLayout([{ id: "zzz", x: 1, y: 2, w: 3, h: 4 }, { ...ok, w: 0 }, { ...ok, x: NaN }])).toBe(false);
    expect(s.doc!.nodes.find((n) => n.id === "n1")!.x).toBeUndefined();
  });
  it("hashes view models stably", async () => {
    expect(hashViewModel(await vmOf("ports-general.sysmld"))).toBe(hashViewModel(await vmOf("ports-general.sysmld")));
    expect(hashViewModel(await vmOf("ports-general.sysmld"))).not.toBe(hashViewModel(await vmOf("ports-general-auto.sysmld")));
  });
});

describe("view model: diagram style (D49)", () => {
  const r = parseDiagram(read("ports-general.sysmld"));
  if (!r.ok) throw new Error("fixture");
  const doc = r.doc;
  const build = async (d: DiagramDocument) => { const ix = await fixtureIndex(); return buildViewModel(d, resolveDiagram(d, ix), ix); };
  const withStyle = (id: string, hidden: string[]) => ({ ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, style: { hiddenCompartments: hidden } } : n)) });
  it("offers each compartment of a node and drops the hidden ones, without changing the model", async () => {
    const base = (await build(doc)).nodes.find((n) => n.compartments?.length)!;
    expect(base.compartmentTitles).toEqual(base.compartments!.map((c) => c.title));
    const title = base.compartmentTitles![0]!;
    const hidden = (await build(withStyle(base.id, [title]))).nodes.find((n) => n.id === base.id)!;
    expect(hidden.compartments?.some((c) => c.title === title) ?? false).toBe(false);
    expect(hidden.hiddenCompartments).toEqual([title]);
    expect(hidden.compartmentTitles).toEqual(base.compartmentTitles);
  });
  it("reports the legend only when the style asks for it", async () => {
    expect((await build(doc)).legend).toBeUndefined();
    expect((await build({ ...doc, style: { legend: true } })).legend).toBe(true);
  });
  it("an applied aspect leaves out the other nodes and the lines that lose an end", async () => {
    const all = await build(doc);
    const keep = all.nodes.slice(0, 2).map((n) => n.id);
    const vm = await build({ ...doc, style: { aspects: { Few: keep }, activeAspect: "Few" } });
    expect(vm.nodes.map((n) => n.id)).toEqual(keep);
    for (const e of vm.edges) expect(keep.includes(e.source) && keep.includes(e.target)).toBe(true);
    expect((await build({ ...doc, style: { aspects: { Few: keep } } })).nodes).toHaveLength(all.nodes.length);
  });
});

describe("view model: derived edges (D72, D73)", () => {
  const ixOf = async (t: string) => { const ix = await modelOf({ "file:///ws/m.sysml": t }); return ix; };
  const vmFor = (ix: ServerIndex, d: DiagramDocument) => buildViewModel(d, resolveDiagram(d, ix), ix);
  it("D72: two use cases share one actor definition node when the usage is not shown", async () => {
    const ix = await ixOf("package P { part def Operator; use case def StartJob { actor operator : Operator; } use case def StopJob { actor operator : Operator; } }");
    const d: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::StartJob" }, { id: "n2", ref: "P::StopJob" }, { id: "n3", ref: "P::Operator" }], edges: [] };
    const vm = vmFor(ix, d);
    expect(vm.nodes.filter((n) => n.label === "Operator")).toHaveLength(1);
    expect(vm.edges.filter((e) => e.style === "association").map((e) => `${e.source}->${e.target}`).sort()).toEqual(["n1->n3", "n2->n3"]);
  });
  const text = "package P { requirement def A; requirement def B; requirement top { requirement x : A; requirement y : B; } }";
  const reqDoc = (style?: Record<string, unknown>, nested = false): DiagramDocument => ({
    version: 1, kind: "requirements", root: "P", sources: ["m.sysml"],
    nodes: [{ id: "n1", ref: "P::top" }, { id: "n2", ref: "P::top::x" }, { id: "n3", ref: "P::top::y" }].map((n, i) => (nested && i > 0 ? { ...n, parent: "n1" } : n)),
    edges: [], ...(style ? { style } : {}),
  });
  it("#675: a derived edge carries its stored route; a stale entry is ignored", async () => {
    const ix = await ixOf(text);
    const route = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }];
    const plain = vmFor(ix, reqDoc({ containment: true }));
    const id = plain.edges.find((e) => e.derived)!.id;
    expect(plain.edges.find((e) => e.id === id)!.points).toBeUndefined();
    const vm = vmFor(ix, { ...reqDoc({ containment: true }), derivedEdges: { [id]: { points: route }, "d:stale:n1:n9": { points: route } } });
    expect(vm.edges.find((e) => e.id === id)!.points).toEqual(route);
    expect(vm.edges.some((e) => e.id === "d:stale:n1:n9")).toBe(false);
  });
  it("D73: containment edges only with style.containment and separate nodes", async () => {
    const ix = await ixOf(text);
    const comp = (d: DiagramDocument) => vmFor(ix, d).edges.filter((e) => e.style === "composition");
    expect(comp(reqDoc({ containment: true }))).toHaveLength(2);
    expect(comp(reqDoc())).toHaveLength(0);
    expect(comp(reqDoc({ containment: true }, true))).toHaveLength(0);
  });
});

describe("view model: requirement parts (D117)", () => {
  const text = "package P { part def U; part u : U; requirement def R { require constraint c1 { true } assume constraint a1 { } stakeholder s1 ::> u; frame concern fc; } }";
  it("a requirement lists its parts in compartments", async () => {
    const ix = await modelOf({ ["file:///ws/m.sysml"]: text });
    const doc: DiagramDocument = { version: 1, kind: "requirements", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::R" }], edges: [] };
    const n = buildViewModel(doc, resolveDiagram(doc, ix), ix).nodes[0]!;
    expect(n.compartments!.map((c) => [c.title, c.lines])).toEqual([["require", ["c1"]], ["assume", ["a1"]], ["stakeholders", ["s1 ::> u"]], ["frames", ["fc"]]]);
  });
});

describe("view model: occurrences and variability (D113, D116)", () => {
  const text = "package P { part def Car { timeslice t1; snapshot s1 : Car; } variation part def Choices { variant part a; } part plain; }";
  const vm = async () => {
    const ix = await modelOf({ ["file:///ws/m.sysml"]: text });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: ["P::Car", "P::Car::t1", "P::Car::s1", "P::Choices", "P::Choices::a", "P::plain"].map((ref, i) => ({ id: `n${i + 1}`, ref })), edges: [] };
    return buildViewModel(doc, resolveDiagram(doc, ix), ix);
  };
  it("draws a timeslice and a snapshot dashed with their keyword, and nothing else dashed", async () => {
    const nodes = (await vm()).nodes;
    expect(nodes.filter((n) => n.dashed).map((n) => n.keyword)).toEqual(["«timeslice»", "«snapshot»"]);
  });
  it("shows variation and variant in the keyword", async () => {
    const nodes = (await vm()).nodes;
    expect(nodes.find((n) => n.label === "Choices")!.keyword).toBe("«variation part def»");
    expect(nodes.find((n) => n.label.startsWith("a"))!.keyword).toBe("«variant part»");
    expect(nodes.find((n) => n.label.startsWith("plain"))!.keyword).toBe("«part»");
  });
});

describe("connector edge styles (D113)", async () => {
  const ix = await modelOf({ ["file:///m.sysml"]: `package P {
  part def Hub { port a; port b; attribute x; attribute y; part base; part kid :> base; part mod :>> base; bind x = y; interface a to b; allocate base to kid; }
}` });
  it("draws an interface usage, a binding, an allocation, a subsetting and a redefinition each with its own style", () => {
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [
      { id: "n1", ref: "P::Hub" }, { id: "n2", ref: "P::Hub::a", parent: "n1" }, { id: "n3", ref: "P::Hub::b", parent: "n1" }, { id: "n4", ref: "P::Hub::x", parent: "n1" }, { id: "n5", ref: "P::Hub::y", parent: "n1" },
      { id: "n6", ref: "P::Hub::base", parent: "n1" }, { id: "n7", ref: "P::Hub::kid", parent: "n1" }, { id: "n8", ref: "P::Hub::mod", parent: "n1" },
    ], edges: [
      { id: "e1", locator: { owner: "P::Hub", kind: "bind", ends: ["x", "y"] }, source: "n4", target: "n5" },
      { id: "e2", locator: { owner: "P::Hub", kind: "interface", ends: ["a", "b"] }, source: "n2", target: "n3" },
      { id: "e3", locator: { owner: "P::Hub", kind: "allocation", ends: ["base", "kid"] }, source: "n6", target: "n7" },
    ] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const style = (id: string) => vm.edges.find((e) => e.id === id)?.style;
    expect(style("e1")).toBe("binding");
    expect(style("e2")).toBe("interface");
    expect(style("e3")).toBe("allocation");
    expect(vm.edges.find((e) => e.id === "e3")?.label).toBe("«allocate»");
    const derived = vm.edges.filter((e) => e.derived).map((e) => `${e.style} ${e.source}->${e.target}`);
    expect(derived).toEqual(expect.arrayContaining(["subsetting n7->n6", "redefinition n8->n6"]));
  });
});

describe("derived allocation and subsetting edges (#449)", async () => {
  const ix = await modelOf({ ["file:///a.sysml"]: `package P {
  action def Fn; part def Sys; part def Hub { part base; part kid :> base; }
  allocate Fn to Sys;
}` });
  it("draws an allocate statement as an allocation line on a general diagram", () => {
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["a.sysml"], nodes: [{ id: "n1", ref: "P::Fn" }, { id: "n2", ref: "P::Sys" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.filter((e) => e.style === "allocation").map((e) => `${e.source}->${e.target}`)).toEqual(["n1->n2"]);
  });
  it("draws subsetting between usages on an interconnection diagram", () => {
    const doc: DiagramDocument = { version: 1, kind: "interconnection", root: "P::Hub", sources: ["a.sysml"], nodes: [{ id: "n1", ref: "P::Hub" }, { id: "n2", ref: "P::Hub::base", parent: "n1" }, { id: "n3", ref: "P::Hub::kid", parent: "n1" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges.filter((e) => e.style === "subsetting").map((e) => `${e.source}->${e.target}`)).toEqual(["n3->n2"]);
  });
  it("draws an allocate statement that sits in a separate allocations package", async () => {
    const ix2 = await modelOf({ ["file:///b.sysml"]: "package Fns { action def Fn; } package Sys { part def S; } package Allocs { allocate Fns::Fn to Sys::S; }" });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "Fns", sources: ["b.sysml"], nodes: [{ id: "n1", ref: "Fns::Fn" }, { id: "n2", ref: "Sys::S" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix2), ix2);
    expect(vm.edges.filter((e) => e.style === "allocation").map((e) => `${e.source}->${e.target}`)).toEqual(["n1->n2"]);
  });
  it("draws a line from a top-level function to a nested part", async () => {
    const ix2 = await modelOf({ ["file:///c.sysml"]: "package P { action def Fn; part def Sys { part ctrl; } allocate Fn to Sys::ctrl; }" });
    const doc: DiagramDocument = { version: 1, kind: "general", root: "P", sources: ["c.sysml"], nodes: [{ id: "n1", ref: "P::Fn" }, { id: "n2", ref: "P::Sys" }, { id: "n3", ref: "P::Sys::ctrl", parent: "n2" }], edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix2), ix2);
    expect(vm.edges.filter((e) => e.style === "allocation").map((e) => `${e.source}->${e.target}`)).toEqual(["n1->n3"]);
  });
});


describe("derived allocation lines from @Allocation records (#731)", () => {
  const sidecar = JSON.stringify({ version: 1, elements: {
    e_fn: { path: ["e_l", "Fn"] }, e_l: { path: ["L"] }, e_ph: { path: ["Ph"] },
    e_m1: { path: ["e_ph", "m1"] }, e_m2: { path: ["e_ph", "m2"] }, e_m3: { path: ["e_ph", "m3"] },
  } });
  const model = async (alloc: string): Promise<ServerIndex> => {
    const ix = await modelOf({ ["file:///m.sysml"]: `package L { part def Fn; }
package Ph { part m1 { @CodeRef { path = "src/a/x.rs"; } } part m2 { @CodeRef { path = "src/a/y.rs"; } } part m3 { @CodeRef { path = "lib/z.rs"; } } }
package A { ${alloc} }` });
    return ix;
  };
  const lines = async (alloc: string, refs: string[]): Promise<string[]> => {
    const ix = await model(alloc);
    const doc: DiagramDocument = { version: 1, kind: "general", root: "L", sources: ["m.sysml"], nodes: refs.map((ref, i) => ({ id: `n${i}`, ref })), edges: [] };
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix, undefined, idResolverFromSidecar(sidecar, ix));
    return vm.edges.filter((e) => e.style === "allocation").map((e) => `${e.source}->${e.target}${e.derived ? "" : " stored"} ${e.label}`);
  };
  const rec = (tail: string, n = "a1") => `allocation ${n} { @Allocation { source = "e_fn"; ${tail} } }`;
  it("single target", async () => {
    expect(await lines(rec('target = "e_m1";'), ["L::Fn", "Ph::m1"])).toEqual(["n0->n1 «allocate»"]);
  });
  it("several targets", async () => {
    expect(await lines(rec('target = "e_m1";') + rec('target = "e_m2";', "a2"), ["L::Fn", "Ph::m1", "Ph::m2"])).toEqual(["n0->n1 «allocate»", "n0->n2 «allocate»"]);
  });
  it("glob: each drawn part whose CodeRef path matches", async () => {
    expect(await lines(rec('targetGlob = "src/**";'), ["L::Fn", "Ph::m1", "Ph::m2", "Ph::m3"])).toEqual(["n0->n1 «allocate»", "n0->n2 «allocate»"]);
  });
  it("only one end drawn gives no line", async () => {
    expect(await lines(rec('target = "e_m1";'), ["L::Fn"])).toEqual([]);
    expect(await lines(rec('targetGlob = "src/**";'), ["L::Fn", "Ph::m3"])).toEqual([]);
  });
});

describe("idResolverFromSidecar (#731)", () => {
  it("follows the whole owner chain", async () => {
    const ix = await modelOf({ ["file:///n.sysml"]: "package A { package B { part def C; } }" });
    const sc = JSON.stringify({ elements: { e_a: { path: ["A"] }, e_b: { path: ["e_a", "B"] }, e_c: { path: ["e_b", "C"] } } });
    expect(idResolverFromSidecar(sc, ix)("e_c")?.name).toBe("C");
    expect(idResolverFromSidecar(sc, ix)("e_x")).toBeUndefined();
  });

  it("does not resolve a deleted element, which keeps its line with deletedAt (#1055)", async () => {
    const ix = await modelOf({ ["file:///n.sysml"]: "package A { part def C; }" });
    const sc = JSON.stringify({ elements: { e_a: { path: ["A"] }, e_old: { path: ["e_a", "C"], deletedAt: 86400 }, e_c: { path: ["e_a", "C"] } } });
    expect(idResolverFromSidecar(sc, ix)("e_old")).toBeUndefined();
    expect(idResolverFromSidecar(sc, ix)("e_c")?.name).toBe("C");
  });
});

describe("names of lines (4.1.2)", () => {
  it("a named connection is said with its name, which the drawing leaves out", async () => {
    const ix = await modelOf({ "file:///ws/r.sysml": "package R { part def Net { part centre; part units; connection radioLink connect centre to units; } }" });
    const doc = { version: 1, kind: "interconnection", root: "R::Net", sources: ["r.sysml"], nodes: [{ id: "n1", ref: "R::Net::centre" }, { id: "n2", ref: "R::Net::units" }], edges: [{ id: "e1", ref: "R::Net::radioLink", source: "n1", target: "n2" }] } as unknown as Parameters<typeof buildViewModel>[0];
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(vm.edges[0]!.label).toBeUndefined();
    expect(edgeName(vm.edges[0]!, vm.nodes)).toBe("connection radioLink from centre to units");
    expect(buildOutline(vm)[0]!.children[0]!.label).toBe("connection radioLink to units");
  });
});
