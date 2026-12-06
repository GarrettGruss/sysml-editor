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
