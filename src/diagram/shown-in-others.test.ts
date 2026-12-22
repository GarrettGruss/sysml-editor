import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { shownInOthers, type DiagramEntry } from "./shown-in.js";

const ix = await modelOf({ "file:///ws/m.sysml": "package P { part a; part b; }" });
const doc = (ids: [string, string][]) => ({ version: 1, kind: "structure", root: "P", nodes: ids.map(([id, ref]) => ({ id, ref })), edges: [] }) as unknown as DiagramEntry["doc"];
const entry = (key: string, d: DiagramEntry["doc"]): DiagramEntry => ({ key, doc: d, sourceOf: ((u: string) => u) as DiagramEntry["sourceOf"] });

describe("shownInOthers", () => {
  it("leaves out the open diagram and sees a changed diagram", () => {
    const a = ix.findByQualifiedName("P::a")[0]!;
    const d1 = doc([["n1", "P::a"]]);
    const all = [entry("file:///ws/1.sysmld", d1), entry("file:///ws/2.sysmld", doc([["n7", "P::a"]]))];
    expect(shownInOthers(ix, a, all, "file:///ws/1.sysmld")).toEqual([{ kind: "diagram", key: "file:///ws/2.sysmld", itemId: "n7" }]);
    expect(shownInOthers(ix, a, all).map((h) => h.kind === "diagram" && h.key)).toEqual(["file:///ws/1.sysmld", "file:///ws/2.sysmld"]);
    const changed = [entry("file:///ws/2.sysmld", doc([["n7", "P::b"]]))];
    expect(shownInOthers(ix, a, changed)).toEqual([]);
  });

  it("resolves a diagram once, whichever diagram is open, and again only when it changed", () => {
    const a = ix.findByQualifiedName("P::a")[0]!;
    let resolved = 0;
    const counted = (key: string, d: DiagramEntry["doc"]): DiagramEntry => ({ ...entry(key, d), get sourceOf() { resolved++; return ((u: string) => u) as DiagramEntry["sourceOf"]; } });
    const all = [counted("file:///ws/x1.sysmld", doc([["n1", "P::a"]])), counted("file:///ws/x2.sysmld", doc([["n2", "P::a"]]))];
    for (const open of [undefined, all[0]!.key, all[1]!.key, undefined]) shownInOthers(ix, a, all, open);
    expect(resolved).toBe(2);
    shownInOthers(ix, a, [all[0]!, counted(all[1]!.key, doc([["n2", "P::b"]]))]);
    expect(resolved).toBe(3);
  });
});
