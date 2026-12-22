import { describe, expect, it } from "vitest";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "./diagram-format.js";
import { groupsWithout, readGroups, resolveGroups, withGroupMembers, withoutGroupMembers, type DiagramGroup } from "./diagram-groups.js";
import { removeItems } from "../diagram/edits.js";

const nodes = [{ id: "a" }, { id: "b" }, { id: "c", parent: "b" }, { id: "d" }];
const codes = (groups: unknown, style?: unknown) => resolveGroups(groups, nodes, style).problems.map((p) => p.code);
const base = (extra: Record<string, unknown>) => JSON.stringify({ version: 1, kind: "general", root: "R", sources: [], nodes: nodes.map((n) => ({ ...n, ref: `R::${n.id}` })), edges: [], ...extra });

describe("groups: format", () => {
  it("a valid file has no problems", () => {
    const g = [{ id: "g1", members: ["a", "g2"], layout: { algorithm: "columns", direction: "down" }, hull: "dashed" }, { id: "g2", members: ["b", "d"] }];
    expect(codes(g)).toEqual([]);
    expect(codes(undefined)).toEqual([]);
    expect(resolveGroups(g, nodes).groups.map((x) => x.id)).toEqual(["g1", "g2"]);
  });

  it("names invalid entries and leaves unknown values out of the group", () => {
    const g = [{ id: "g1", members: ["a"], layout: { algorithm: "force" }, hull: "solid" }, { members: ["b"] }, { id: "g3" }, { id: "g1", members: ["d"] }];
    expect(codes(g)).toEqual(["group-invalid", "group-invalid", "group-invalid", "group-invalid", "group-invalid"]);
    expect(readGroups(g)[0]).toEqual({ id: "g1", members: ["a"] });
    expect(codes([{ id: "g1", members: ["a"], layout: { algorithm: "row", order: "best" } }, { id: "", members: ["b"] }, { id: "g2", members: ["d"], layout: { algorithm: "column", order: "auto" } }])).toEqual(["group-invalid", "group-invalid"]);
    expect(codes("x")).toEqual(["group-invalid"]);
    expect(codes(undefined, { layoutStrategy: 3 })).toEqual(["group-invalid"]);
  });

  it("warns about overlap, cycles, redundant and unknown members (D212)", () => {
    expect(codes([{ id: "g1", members: ["a"] }, { id: "g2", members: ["a", "d"] }])).toEqual(["group-overlap"]);
    expect(codes([{ id: "g1", members: ["g2"] }, { id: "g2", members: ["g1", "a"] }])).toEqual(["group-cycle", "group-cycle"]);
    expect(codes([{ id: "g1", members: ["b", "c"] }])).toEqual(["group-redundant-member"]);
    expect(codes([{ id: "g1", members: ["zz"] }])).toEqual(["group-unknown-member"]);
    const r = resolveGroups([{ id: "g1", members: ["a"] }, { id: "g2", members: ["a", "d"] }, { id: "g3", members: ["g2", "b"] }], nodes);
    expect(r.groups.map((g) => [g.id, g.members])).toEqual([["g1", ["a"]], ["g3", ["b"]]]);
    expect(r.ignored).toEqual([{ group: "g2", code: "group-overlap" }]);
  });

  it("a removed node leaves its group; an empty group goes, also from its parent group (D211)", () => {
    const g = [{ id: "g1", members: ["a", "g2"] }, { id: "g2", members: ["b", "d"] }];
    expect(groupsWithout(g, new Set(["a"]))![0]!.members).toEqual(["g2"]);
    expect(groupsWithout(g, new Set(["a", "b", "d"]))).toBeUndefined();
    expect(groupsWithout(g, new Set(["zz"]))).toBe(g);
    // Removing another node leaves a group that was empty already, and an invalid entry, alone.
    expect(groupsWithout([{ id: "g0", members: [] }, { id: "g1", members: ["a", "d"] }, "x"] as never, new Set(["a"]))).toEqual([{ id: "g0", members: [] }, { id: "g1", members: ["d"] }, "x"]);
    expect(groupsWithout("x" as never, new Set(["a"]))).toBe("x");
  });

  it("undo puts the nodes back in their old place, also in a group that went with them", () => {
    const before: DiagramGroup[] = [{ id: "g1", members: ["a", "g2", "e"] }, { id: "g2", title: "T", members: ["b", "d"] }];
    for (const gone of [["b"], ["b", "d"], ["a", "b", "d", "e"], ["a"], ["e", "d"]]) {
      const after = withoutGroupMembers({ groups: before }, new Set(gone));
      expect(withGroupMembers(after, before, new Set(gone)).groups, gone.join()).toEqual(before);
    }
    // What the user did since then stays: d is in another group now.
    expect(withGroupMembers({ groups: [{ id: "g9", members: ["d"] }] }, before, new Set(["b", "d"])).groups).toEqual([{ id: "g1", members: ["g2"] }, { id: "g2", title: "T", members: ["b"] }, { id: "g9", members: ["d"] }]);
  });
});

describe("groups: file", () => {
  const groups = [{ id: "g1", title: "Core", members: ["a", "d"], layout: { algorithm: "columns", direction: "right" }, hull: "dashed" }];
  const doc = () => { const r = parseDiagram(base({ groups, style: { layoutStrategy: "hub" } })); if (!r.ok) throw new Error(JSON.stringify(r.problems)); return r.doc; };

  it("is read, written in a fixed key order and read back", () => {
    const text = serializeDiagram(doc());
    expect(text).toContain('"groups": [\n    {\n      "id": "g1",\n      "title": "Core",\n      "members": [');
    expect(text.indexOf('"edges"')).toBeLessThan(text.indexOf('"groups"'));
    const again = parseDiagram(text);
    expect(again.ok && again.doc.groups).toEqual(groups);
    expect(again.ok && again.doc.style).toEqual({ layoutStrategy: "hub" });
    expect(serializeDiagram((again as { doc: DiagramDocument }).doc)).toBe(text);
  });

  it("is kept when a reader that does not know groups edits and saves (unknown keys)", () => {
    const d = doc();
    // An older reader sees `groups` as an unknown top-level key and writes it back sorted.
    const edited = { ...d, banner: "SECRET" } as DiagramDocument;
    expect(parseDiagram(serializeDiagram(edited)).ok).toBe(true);
    expect(serializeDiagram(edited)).toContain('"hull": "dashed"');
  });

  it("removing a node from the diagram updates the group; a rename does not touch it", () => {
    const d = doc();
    const next = removeItems(d, ["d"]);
    expect(next.groups).toEqual([{ ...groups[0], members: ["a"] }]);
    expect(removeItems(d, ["a", "d"]).groups).toBeUndefined();
    expect(removeItems(d, ["c"]).groups).toBe(d.groups);
  });
});
