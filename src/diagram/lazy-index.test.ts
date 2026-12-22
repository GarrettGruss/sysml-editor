import { describe, expect, it } from "vitest";
import { createDiagram } from "./create.js";
import { DiagramFileIndex } from "./diagram-index.js";
import { makeSourceMapper } from "./resolve.js";

describe("DiagramFileIndex.entries with lazily stored files", () => {
  it("includes a file stored with setLazy and not parsed yet", () => {
    const ix = new DiagramFileIndex();
    ix.setLazy("file:///w/a.sysmld", JSON.stringify({ version: 1, kind: "general", root: "P", sources: [], nodes: [], edges: [] }));
    expect(ix.pendingCount).toBe(1);
    const e = ix.entries(() => makeSourceMapper("file:///w"));
    expect(e).toHaveLength(1);
    expect(e[0]!.key).toBe("file:///w/a.sysmld");
    expect(ix.pendingCount).toBe(0);
  });
});

const text = (i: number) => JSON.stringify({ version: 1, kind: "general", root: `P${i}`, sources: [], nodes: [{ id: "n1", ref: `P${i}::A`, x: 0, y: 0 }], edges: [] });

describe("a workspace of 2,000 diagrams (SR-PERF-02)", () => {
  it("is listed without parsing any file, and a file is parsed when its content is needed", () => {
    const ix = new DiagramFileIndex();
    const t0 = performance.now();
    for (let i = 0; i < 2000; i++) ix.setLazy(`file:///w/d${String(i).padStart(4, "0")}.sysmld`, text(i));
    const listed = ix.allUris();
    const ms = performance.now() - t0;
    expect(listed).toHaveLength(2000);
    expect(ix.pendingCount).toBe(2000);
    console.log(`2000 diagrams stored and listed in ${ms.toFixed(1)} ms without parsing`);
    expect(ms).toBeLessThan(500);
    expect(ix.get("file:///w/d0007.sysmld")?.root).toBe("P7");
    expect(ix.pendingCount).toBe(1999);
    ix.setLazy("file:///w/bad.sysmld", "{ not json");
    expect(ix.isUnparsed("file:///w/bad.sysmld")).toBe(true);
    ix.delete("file:///w/d0008.sysmld");
    expect(ix.allUris()).toHaveLength(2000);
  });
  it("parsing everything on demand stays fast", () => {
    const ix = new DiagramFileIndex();
    for (let i = 0; i < 2000; i++) ix.setLazy(`file:///w/d${i}.sysmld`, text(i));
    const t0 = performance.now();
    expect(ix.uris()).toHaveLength(2000);
    const ms = performance.now() - t0;
    console.log(`2000 diagrams parsed on demand in ${ms.toFixed(1)} ms`);
    expect(ms).toBeLessThan(5000);
  });
});

describe("DiagramFileIndex.rootedAt (D182)", () => {
  const model = async () => (await import("../../test/support/model.js")).modelOf({ "file:///w/m.sysml": "package P { part def A { part x; } package Q { part def A; } }" });
  const doc = (root: string, kind = "general", sources = ["m.sysml"]) => ({ version: 1, kind, root, sources, nodes: [], edges: [] });
  const sourceOf = () => makeSourceMapper("file:///w");

  it("finds the diagram of an element, and not that of another element with the same last name", async () => {
    const ix = await model();
    const idx = new DiagramFileIndex();
    idx.setLazy("file:///w/a.sysmld", JSON.stringify(doc("P::A")));
    expect(idx.rootedAt(ix.findByQualifiedName("P::A")[0]!, ix, sourceOf)).toEqual([{ uri: "file:///w/a.sysmld", kind: "general" }]);
    expect(idx.rootedAt(ix.findByQualifiedName("P::Q::A")[0]!, ix, sourceOf)).toEqual([]);
  });
  it("tells two files that declare the same qualified name apart: by the diagram's sources, else by the nearest folder (#349)", async () => {
    const ix = await (await import("../../test/support/model.js")).modelOf({
      "file:///w/one/m.sysml": "package Model { part def A { part x; } }",
      "file:///w/two/m.sysml": "package Model { part def A { part y; } }",
    });
    const [one, two] = ["one", "two"].map((d) => ix.findByQualifiedName("Model::A").find((e) => e.uri === `file:///w/${d}/m.sysml`)!);
    const idx = new DiagramFileIndex();
    idx.setLazy("file:///w/s1.sysmld", JSON.stringify(doc("Model::A", "general", ["one/m.sysml"])));
    idx.setLazy("file:///w/s2.sysmld", JSON.stringify(doc("Model::A", "general", ["two/m.sysml"])));
    idx.setLazy("file:///w/two/near.sysmld", JSON.stringify(doc("Model::A", "general", [])));
    expect(idx.rootedAt(one!, ix, sourceOf).map((h) => h.uri)).toEqual(["file:///w/s1.sysmld"]);
    expect(idx.rootedAt(two!, ix, sourceOf).map((h) => h.uri)).toEqual(["file:///w/s2.sysmld", "file:///w/two/near.sysmld"]);
    // A new diagram of the second one is rooted at it, not at the first declaration of the name.
    const made = createDiagram(ix, two!, "general", { sourceOf: sourceOf() });
    expect(made.sources).toEqual(["two/m.sysml"]);
    expect(made.nodes.map((n) => n.ref)).toEqual(["Model::A", "Model::A::y"]);
  });
  it("follows a file that changes its root or is deleted, and finds a quoted name", async () => {
    const ix = await (await import("../../test/support/model.js")).modelOf({ "file:///w/m.sysml": "package P { part def 'it\\'s A'; part def B; }" });
    const quoted = ix.findByQualifiedName("P")[0]!.members[0]!, b = ix.findByQualifiedName("P::B")[0]!;
    const idx = new DiagramFileIndex();
    idx.setLazy("file:///w/a.sysmld", JSON.stringify(doc(quoted.qualifiedName!)));
    expect(idx.rootedAt(quoted, ix, sourceOf)).toHaveLength(1);
    idx.setLazy("file:///w/a.sysmld", JSON.stringify(doc("P::B")));
    expect([idx.rootedAt(quoted, ix, sourceOf).length, idx.rootedAt(b, ix, sourceOf).length]).toEqual([0, 1]);
    idx.delete("file:///w/a.sysmld");
    expect(idx.rootedAt(b, ix, sourceOf)).toEqual([]);
  });
  it("counts an unsaved open diagram, and lets an open document replace the file", async () => {
    const ix = await model();
    const idx = new DiagramFileIndex();
    idx.setLazy("file:///w/a.sysmld", JSON.stringify(doc("P::A")));
    const a = ix.findByQualifiedName("P::A")[0]!;
    const over = new Map([
      ["file:///w/a.sysmld", doc("P::Q") as never],
      ["untitled:/w/new.sysmld", doc("P::A", "interconnection") as never],
    ]);
    expect(idx.rootedAt(a, ix, sourceOf, over)).toEqual([{ uri: "untitled:/w/new.sysmld", kind: "interconnection" }]);
  });
  it("ignores a file that does not parse", async () => {
    const ix = await model();
    const idx = new DiagramFileIndex();
    idx.setLazy("file:///w/bad.sysmld", "{ not json");
    expect(idx.rootedAt(ix.findByQualifiedName("P::A")[0]!, ix, sourceOf)).toEqual([]);
  });
});
