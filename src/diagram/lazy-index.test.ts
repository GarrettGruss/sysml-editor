import { describe, expect, it } from "vitest";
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
