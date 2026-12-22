import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ModelReader } from "../shared/model/reader.js";
import { makeSourceMapper, resolveDiagram, resolveReference, shadowedBy } from "./resolve.js";
import { addElement } from "./create.js";
import type { DiagramDocument } from "../shared/diagram-format.js";

const A = "file:///ws/run1/model.sysml";
const B = "file:///ws/run2/model.sysml";
const TEXT = "package Model { part def Engine; }";

// Declared in the order that would make run1 win without any preference.
const two = (): Promise<ModelReader> => modelOf({ [A]: TEXT, [B]: TEXT });
const doc = (sources: string[]): DiagramDocument => ({ version: 1, kind: "general", root: "Model", sources, nodes: [{ id: "n1", ref: "Model::Engine", x: 0, y: 0 }], edges: [] } as unknown as DiagramDocument);

describe("diagram resolution with the same qualified name in several files (#349)", () => {
  it("prefers a file listed in sources", async () => {
    const ix = await two();
    const r = resolveReference({ ref: "Model::Engine" }, doc(["run2/model.sysml"]), ix, { sourceOf: (u) => u.replace("file:///ws/", ""), diagramUri: "file:///ws/run1/d.sysmld" });
    expect(r?.uri).toBe(B);
  });
  it("without sources prefers the copy in the diagram's folder", async () => {
    const ix = await two();
    for (const [dia, want] of [["file:///ws/run2/d.sysmld", B], ["file:///ws/run1/d.sysmld", A]] as const) {
      expect(resolveReference({ ref: "Model::Engine" }, doc([]), ix, { diagramUri: dia })?.uri).toBe(want);
      expect(resolveDiagram(doc([]), ix, { diagramUri: dia }).get("n1")?.uri).toBe(want);
    }
  });
  it("falls back to the nearest ancestor folder", async () => {
    const ix = await two();
    expect(resolveReference({ ref: "Model::Engine" }, doc([]), ix, { diagramUri: "file:///ws/run2/sub/deep/d.sysmld" })?.uri).toBe(B);
  });
});

describe("two project folders (#996)", () => {
  it("makeSourceMapper names a file of another folder by that folder, not by a path of this machine", () => {
    const of = makeSourceMapper("file:///w/app", undefined, [{ uri: "file:///w/lib", name: "lib" }]);
    expect(of("file:///w/app/core.sysml")).toBe("core.sysml");
    expect(of("file:///w/lib/sub/core.sysml")).toBe("lib/sub/core.sysml");
    expect(makeSourceMapper("file:///w/app")("file:///w/lib/core.sysml")).toBe("/w/lib/core.sysml");
  });
  it("refuses to add the dependency's element when the project has its own of that name, naming both", async () => {
    const ix = await two();
    const sourceOf = makeSourceMapper("file:///ws/run1", undefined, [{ uri: "file:///ws/run2", name: "run2" }]);
    const theirs = ix.findByQualifiedName("Model::Engine").find((e) => e.uri === B)!;
    const why = shadowedBy({ sources: ["model.sysml"] }, ix, [theirs], { sourceOf, diagramUri: "file:///ws/run1/d.sysmld" });
    expect(why).toContain("Model::Engine is declared in model.sysml and also in model.sysml");
    const own = ix.findByQualifiedName("Model::Engine").find((e) => e.uri === A)!;
    expect(shadowedBy({ sources: ["model.sysml"] }, ix, [own], { sourceOf, diagramUri: "file:///ws/run1/d.sysmld" })).toBeUndefined();
  });
  it("replaces an absolute path or an empty string of an old file by the dependency's name", async () => {
    const ix = await modelOf({ [A]: "package Model { part def Engine; }", "file:///ws/lib/x.sysml": "package Lib { part def Gear; }" });
    const sourceOf = makeSourceMapper("file:///ws/run1", undefined, [{ uri: "file:///ws/lib", name: "lib" }]);
    const d = { version: 1, kind: "general", root: "Model", sources: ["", "/ws/lib/x.sysml", "model.sysml"], nodes: [], edges: [] } as unknown as DiagramDocument;
    const r = addElement(d, ix, ix.findByQualifiedName("Lib::Gear")[0]!, undefined, { sourceOf });
    expect(r.doc.sources).toEqual(["lib/x.sysml", "model.sysml"]);
  });
});
