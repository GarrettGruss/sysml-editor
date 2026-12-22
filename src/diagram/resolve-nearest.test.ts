import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ModelReader } from "../shared/model/reader.js";
import { resolveDiagram, resolveReference } from "./resolve.js";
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
