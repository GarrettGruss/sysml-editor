import { describe, expect, it } from "vitest";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { DiagramState, forceChange } from "./session.js";
import { dropEntriesChange } from "../model-service/diagram-changes.js";
import { referenceKey } from "../shared/reference-key.js";
import { structuralChange } from "./planned-change.js";

const doc = (nodes: DiagramDocument["nodes"], edges: DiagramDocument["edges"] = []): DiagramDocument => ({ version: 1, kind: "general", root: "P", sources: [], nodes, edges });
const ctx = { uri: "file:///d.sysmld", sourceOf: () => undefined } as never;

describe("structuralChange (open diagram follows a planned update)", () => {
  const cur = doc([{ id: "n1", ref: "P::A", x: 5 }, { id: "n2", ref: "P::B" }], [{ id: "e1", ref: "P::A::c", source: "n1", target: "n2" }]);

  it("is undefined when nodes and lines are the same", () => {
    expect(structuralChange(cur, doc([{ id: "n1", ref: "P::A", x: 99 }, { id: "n2", ref: "P::B" }], cur.edges), "u")).toBeUndefined();
  });

  it("adds the nodes the plan placed and keeps the open layout", () => {
    const c = structuralChange(cur, doc([...cur.nodes, { id: "n3", ref: "P::C", x: 7 }], cur.edges), "u")!;
    const next = c.apply(cur, ctx);
    expect(next.nodes.map((n) => n.id)).toEqual(["n1", "n2", "n3"]);
    expect(next.nodes[0]!.x).toBe(5);
    expect(c.apply(next, ctx)).toBe(next); // idempotent
    expect(c.revert(next, ctx).nodes.map((n) => n.id)).toEqual(["n1", "n2"]);
  });

  it("removes the nodes of a deleted element and the lines on them", () => {
    const c = structuralChange(cur, doc([cur.nodes[0]!]), "u")!;
    const next = c.apply(cur, ctx);
    expect(next.nodes.map((n) => n.id)).toEqual(["n1"]);
    expect(next.edges).toEqual([]);
    expect(c.revert(next, ctx).nodes.map((n) => n.id).sort()).toEqual(["n1", "n2"]);
  });

  it("undo of a delete puts the node back in its layout group (D211)", () => {
    const grouped: DiagramDocument = { ...cur, groups: [{ id: "g1", members: ["g2", "n1"] }, { id: "g2", title: "T", members: ["n2"] }] };
    const c = structuralChange(grouped, doc([cur.nodes[0]!]), "u")!;
    const next = c.apply(grouped, ctx);
    expect(next.groups).toEqual([{ id: "g1", members: ["n1"] }]);
    expect(c.revert(next, ctx).groups).toEqual(grouped.groups);
    const d = dropEntriesChange([referenceKey({ ref: "P::B" })], "drop");
    const dropped = d.apply(grouped, ctx);
    expect(dropped.groups).toEqual([{ id: "g1", members: ["n1"] }]);
    expect(d.revert(dropped, ctx).groups).toEqual(grouped.groups);
  });

  it("applies to an open state without making it dirty", () => {
    const st = new DiagramState(JSON.stringify(cur));
    const c = structuralChange(cur, doc([cur.nodes[0]!, { id: "n3", ref: "P::C" }]), "u")!;
    forceChange(st, c, (d) => c.apply(d, ctx), st.disk);
    expect(st.doc!.nodes.map((n) => n.id)).toEqual(["n1", "n3"]);
    expect(st.dirty).toBe(false);
  });
});
