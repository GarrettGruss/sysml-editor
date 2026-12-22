import { beforeAll, describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { definitionOf, hasInside, insideOf, newDiagramKind, parentOf, pathOf, type Origin, type RootedAt } from "./inside.js";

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

describe("pathOf and parentOf (D185, D186)", () => {
  const rooted = table({ "Top::Sys": ["pkg"], "Top::Sys::Centre": ["def"] });
  const originPath = [{ label: "Top", qualifiedName: "Top" }, { label: "Sys", qualifiedName: "Top::Sys", uri: "pkg" }];

  it("without an origin: the owners from the outermost package, then the root; a level with a diagram is a button", () => {
    const p = pathOf(ix, el("Top::Sys::Centre"), undefined, rooted);
    expect(p.map((l) => l.label)).toEqual(["Top", "Sys", "Centre"]);
    expect(p.map((l) => l.uri)).toEqual([undefined, "pkg", undefined]);
  });
  it("an ownership level with several diagrams offers a chooser", () => {
    const p = pathOf(ix, el("Top::Sys::Centre"), undefined, table({ "Top::Sys": ["a", "b"] }));
    expect(p[1]!.uri).toBeUndefined();
    expect(p[1]!.choose).toHaveLength(2);
  });
  const mkOrigin = (): Origin => ({ uri: "pkg", path: originPath, containers: [], nodeId: "n4", opened: el("Top::Sys::centre") });
  it("with an origin: its path, then the usage opened, shown as name : Definition when the diagram is the definition's", () => {
    const origin = mkOrigin();
    const p = pathOf(ix, el("Top::Sys::Centre"), origin, rooted);
    expect(p.map((l) => l.label)).toEqual(["Top", "Sys", "centre : Centre"]);
    expect(p[1]!.uri).toBe("pkg");
    expect(pathOf(ix, el("Top::Sys::centre"), origin, rooted).at(-1)!.label).toBe("centre");
  });
  it("the nodes that contain the opened node are levels between the origin and the opened element", () => {
    const o: Origin = { ...mkOrigin(), containers: [el("Top::Sys::usageNoDef")], opened: el("Top::Sys::usageNoDef::inner") };
    expect(pathOf(ix, el("Top::Sys::usageNoDef::inner"), o, rooted).map((l) => l.label)).toEqual(["Top", "Sys", "usageNoDef", "inner"]);
  });
  it("Go Up goes to the origin diagram while it exists, with the node the user came from", () => {
    expect(parentOf(el("Top::Sys::Centre"), mkOrigin(), rooted, () => true)).toEqual({ uri: "pkg", nodeId: "n4", qualifiedName: "Top::Sys::centre" });
  });
  it("without an origin, or when it is gone, Go Up goes to the nearest owner that has a diagram", () => {
    expect(parentOf(el("Top::Sys::Centre"), mkOrigin(), rooted, () => false)).toEqual({ uri: "pkg", qualifiedName: "Top::Sys::Centre" });
    expect(parentOf(el("Top::Sys::Centre"), undefined, table({ "Top": ["t1", "t2"] }), () => true)).toEqual({ choose: [{ uri: "t1", kind: "general" }, { uri: "t2", kind: "general" }], qualifiedName: "Top::Sys::Centre" });
    expect(parentOf(el("Top::Sys::Centre"), undefined, table({}), () => true)).toBeUndefined();
  });
});
