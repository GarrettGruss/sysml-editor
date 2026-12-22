import { beforeAll, describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { DiagramFileIndex } from "./diagram-index.js";
import { definitionOf, drillContext, hasInside, insideOf, newDiagramKind, originOf, parentOf, pathOf, type PathLevel, type RootedAt } from "./inside.js";
import { makeSourceMapper } from "./resolve.js";

const SRC = `package Top {
  package Sys {
    part def Centre { part console; }
    part centre : Centre;
    part usageNoDef { part inner; }
    part empty;
    part typedEmpty : Centre;
    part sub subsets centre;
    action act { action step1; }
    state st { state s1; }
    item thing { part p; }
    requirement req { doc /* x */ }
    attribute attr1;
    part lib : ScalarValues::Real;
    part def Empty;
  }
}`;

let ix: ServerIndex;
const el = (q: string) => ix.findByQualifiedName(q)[0]!;
const table = (m: Record<string, string[]>): RootedAt => (e) => (m[e.qualifiedName ?? ""] ?? []).map((uri) => ({ uri, kind: "general" as const }));

beforeAll(async () => { ix = await modelOf({ "file:///w/m.sysml": SRC }); });

describe("insideOf (D183)", () => {

  it("the definition of a usage is its first user-defined type, or the type of the feature it subsets", () => {
    expect(definitionOf(ix, el("Top::Sys::centre"))).toBe(el("Top::Sys::Centre"));
    expect(definitionOf(ix, el("Top::Sys::sub"))).toBe(el("Top::Sys::Centre"));
    expect(definitionOf(ix, el("Top::Sys::Centre"))).toBeUndefined();
    expect(definitionOf(ix, el("Top::Sys::lib"))).toBeUndefined();
  });
  it("own diagrams are the candidates and the definition's are not added", () => {
    const r = insideOf(ix, el("Top::Sys::centre"), table({ "Top::Sys::centre": ["a"], "Top::Sys::Centre": ["b"] }));
    expect(r.candidates.map((c) => [c.uri, c.viaDefinition])).toEqual([["a", false]]);
  });
  it("a usage without its own diagram gets the definition's", () => {
    const r = insideOf(ix, el("Top::Sys::centre"), table({ "Top::Sys::Centre": ["b", "c"] }));
    expect(r.candidates.map((c) => [c.uri, c.viaDefinition])).toEqual([["b", true], ["c", true]]);
  });
  it("with no diagram, something inside gives a new diagram of the kind of the element", () => {
    const none = table({});
    expect(insideOf(ix, el("Top::Sys::usageNoDef"), none)).toMatchObject({ candidates: [], newKind: "interconnection", nothing: false });
    expect(insideOf(ix, el("Top::Sys::typedEmpty"), none).newKind).toBe("interconnection");
    expect(insideOf(ix, el("Top::Sys::act"), none).newKind).toBe("actionFlow");
    expect(insideOf(ix, el("Top::Sys::st"), none).newKind).toBe("stateTransition");
    expect(insideOf(ix, el("Top::Sys::thing"), none).newKind).toBe("interconnection");
    expect(newDiagramKind(el("Top::Sys"))).toBe("general");
    expect(newDiagramKind(el("Top::Sys::req"))).toBe("general");
  });
  it("nothing inside: no members of its own, none inherited, or only library ones", () => {
    const none = table({});
    for (const q of ["Top::Sys::empty", "Top::Sys::Empty", "Top::Sys::lib", "Top::Sys::attr1"]) {
      expect(insideOf(ix, el(q), none), q).toMatchObject({ candidates: [], nothing: true });
      expect(hasInside(ix, el(q)), q).toBe(false);
    }
  });
});

describe("elements that redefine, or cannot be a root", () => {
  it("a feature that only redefines another has the inside of that feature's definition", async () => {
    const m = await modelOf({ "file:///w/m.sysml": "package M { part def A { part q; } part def V { part e : A; } part v : V { part :>> e; } part d { doc /* only text */ } }" });
    const e = m.findByQualifiedName("M::v::e")[0]!;
    expect(definitionOf(m, e)).toBe(m.findByQualifiedName("M::A")[0]);
    expect(insideOf(m, e, () => [])).toMatchObject({ newKind: "interconnection", nothing: false });
    expect(insideOf(m, m.findByQualifiedName("M::d")[0]!, () => [])).toEqual({ candidates: [], nothing: true });
  });
});

describe("pathOf and parentOf (D185, D186)", () => {
  const MODEL = `package Top {
  package Sys {
    part def Centre { part console { part screen; } }
    part box { part centre : Centre; }
  }
}`;
  const PKG = "file:///w/pkg.sysmld", DEF = "file:///w/def.sysmld", CONSOLE = "file:///w/console.sysmld";
  const diagram = (root: string, refs: [id: string, ref: string, parent?: string][]): DiagramDocument =>
    ({ version: 1, kind: "general", root, sources: ["m.sysml"], nodes: refs.map(([id, ref, parent]) => ({ id, ref, ...(parent ? { parent } : {}) })), edges: [] });
  const docs = (): Record<string, DiagramDocument> => ({
    [PKG]: diagram("Top::Sys", [["n1", "Top::Sys"], ["n2", "Top::Sys::box", "n1"], ["n3", "Top::Sys::box::centre", "n2"]]),
    [DEF]: diagram("Top::Sys::Centre", [["n1", "Top::Sys::Centre"], ["n2", "Top::Sys::Centre::console", "n1"]]),
    [CONSOLE]: diagram("Top::Sys::Centre::console", [["n1", "Top::Sys::Centre::console"]]),
  });
  const setup = async (d: Record<string, DiagramDocument> = docs(), text = MODEL) => {
    const index = await modelOf({ "file:///w/m.sysml": text });
    const files = new DiagramFileIndex();
    for (const [uri, doc] of Object.entries(d)) files.set(uri, serializeDiagram(doc));
    const ctx = drillContext(files, index, () => makeSourceMapper("file:///w"));
    return { ctx, files, el: (q: string) => index.findByQualifiedName(q)[0] };
  };
  const labels = (p: PathLevel[]) => p.map((l) => l.label);

  it("without an origin: the owners, then the root; a level with one diagram is a button and one with several a chooser", async () => {
    const { ctx, files, el } = await setup();
    const p = pathOf(ctx, el("Top::Sys::Centre"));
    expect(labels(p)).toEqual(["Top", "Sys", "Centre"]);
    expect(p.map((l) => l.uri)).toEqual([undefined, PKG, undefined]);
    files.set("file:///w/pkg2.sysmld", serializeDiagram(docs()[PKG]!));
    expect(pathOf(ctx, el("Top::Sys::Centre"))[1]).toMatchObject({ choose: [{ uri: PKG }, { uri: "file:///w/pkg2.sysmld" }] });
  });
  it("with an origin: its path, the nodes around the opened one, then name : Definition; the origin level selects the opened node", async () => {
    const { ctx, el } = await setup();
    const p = pathOf(ctx, el("Top::Sys::Centre"), originOf(ctx, PKG, "n3"));
    expect(labels(p)).toEqual(["Top", "Sys", "box", "centre : Centre"]);
    expect(p[1]).toMatchObject({ uri: PKG, nodeId: "n3" });
    expect(p.at(-1)!.uri).toBeUndefined();
  });
  it("two levels in: the path and Go Up follow the chain of origins", async () => {
    const { ctx, el } = await setup();
    const first = originOf(ctx, PKG, "n3");
    const second = originOf(ctx, DEF, "n2", first);
    const p = pathOf(ctx, el("Top::Sys::Centre::console"), second);
    expect(labels(p)).toEqual(["Top", "Sys", "box", "centre : Centre", "console"]);
    expect(p[3]).toMatchObject({ uri: DEF, nodeId: "n2" });
    expect(parentOf(ctx, el("Top::Sys::Centre::console"), second)).toEqual({ uri: DEF, nodeId: "n2" });
    expect(parentOf(ctx, el("Top::Sys::Centre"), first)).toEqual({ uri: PKG, nodeId: "n3" });
  });
  it("the opened element was renamed while the user was inside: the node still leads to it, under its new name", async () => {
    const before = await setup();
    const origin = originOf(before.ctx, PKG, "n3");
    const renamed = docs();
    renamed[PKG]!.nodes[2] = { ...renamed[PKG]!.nodes[2]!, ref: "Top::Sys::box::hub" };
    const { ctx, el } = await setup(renamed, MODEL.replace("centre :", "hub :"));
    expect(parentOf(ctx, el("Top::Sys::Centre"), origin)).toEqual({ uri: PKG, nodeId: "n3" });
    expect(labels(pathOf(ctx, el("Top::Sys::Centre"), origin))).toEqual(["Top", "Sys", "box", "hub : Centre"]);
  });
  it("the opened element was deleted: Go Up opens the origin diagram with nothing selected, also when its node id is used again", async () => {
    const before = await setup();
    const origin = originOf(before.ctx, PKG, "n3");
    const text = MODEL.replace("part centre : Centre;", "part other;");
    const stale = await setup(docs(), text);
    expect(parentOf(stale.ctx, stale.el("Top::Sys::Centre"), origin)).toEqual({ uri: PKG });
    expect(labels(pathOf(stale.ctx, stale.el("Top::Sys::Centre"), origin))).toEqual(["Top", "Sys", "Centre"]);
    const reused = docs();
    reused[PKG]!.nodes[2] = { ...reused[PKG]!.nodes[2]!, ref: "Top::Sys::box::other" };
    const again = await setup(reused, text);
    expect(parentOf(again.ctx, again.el("Top::Sys::Centre"), origin)).toEqual({ uri: PKG });
  });
  it("the node was removed and the element added again: the new node is selected", async () => {
    const before = await setup();
    const origin = originOf(before.ctx, PKG, "n3");
    const d = docs();
    d[PKG]!.nodes[2] = { ...d[PKG]!.nodes[2]!, id: "n7" };
    const { ctx, el } = await setup(d);
    expect(parentOf(ctx, el("Top::Sys::Centre"), origin)).toEqual({ uri: PKG, nodeId: "n7" });
  });
  it("without an origin, or when its diagram is gone, Go Up goes to the nearest owner that has a diagram and selects the root there", async () => {
    const { ctx, files, el } = await setup();
    const origin = originOf(ctx, PKG, "n3");
    expect(parentOf(ctx, el("Top::Sys::Centre::console"))).toEqual({ uri: DEF, nodeId: "n2" });
    expect(parentOf(ctx, el("Top::Sys::Centre"))).toEqual({ uri: PKG });
    files.delete(PKG);
    expect(parentOf(ctx, el("Top::Sys::Centre"), origin)).toBeUndefined();
    expect(labels(pathOf(ctx, el("Top::Sys::Centre"), origin))).toEqual(["Top", "Sys", "Centre"]);
    files.set("file:///w/a.sysmld", serializeDiagram(docs()[DEF]!));
    expect(parentOf(ctx, el("Top::Sys::Centre::console"))).toEqual({ choose: [{ uri: "file:///w/a.sysmld", kind: "general", nodeId: "n2" }, { uri: DEF, kind: "general", nodeId: "n2" }] });
  });
});
