import { describe, expect, test } from "vitest";
import type { DiagramDocument } from "../shared/diagram-format.js";
import type { DiagramGroup } from "../shared/diagram-groups.js";
import { GROUP_COMMANDS, groupCommand, type GroupChange, type GroupHost } from "./group-commands.js";
import { isLayoutStrategy } from "../shared/diagram-groups.js";
import { STRATEGY_CHOICES, addToGroup, applyGroups, chainOf, groupName, groupSelection, groupSentence, removeFromGroup, renameGroup, setGroupLayout, ungroup, unitsOf } from "./groups.js";
import { commandDone, editWords } from "./spoken.js";
import type { ViewModel } from "./view-model.js";

const ok = (r: ReturnType<typeof groupSelection>): DiagramGroup[] => { if ("error" in r) throw new Error(r.error); return r.groups; };
const g = (id: string, members: string[], more: Partial<DiagramGroup> = {}): DiagramGroup => ({ id, members, ...more });
const doc = (groups?: DiagramGroup[], style?: Record<string, unknown>): DiagramDocument => ({ version: 1, kind: "general", root: "R", sources: [], nodes: ["n1", "n2", "n3", "n4", "n5"].map((id) => ({ id, ref: id, x: 0, y: 0 })) as never, edges: [], ...(groups ? { groups } : {}), ...(style ? { style } : {}) });

describe("make a group", () => {
  test("two nodes become a row in the order selected", () => {
    const r = groupSelection([], ["n3", "n1"], { title: " Core ", algorithm: "row" });
    expect(r).toEqual({ groups: [{ id: "g1", title: "Core", members: ["n3", "n1"], layout: { algorithm: "row" } }], group: "g1" });
  });
  test("the id skips groups and nodes that have it", () => {
    expect(ok(groupSelection([g("g1", ["n9", "n8"])], ["n1", "n2"], { nodeIds: ["g2"] })).map((x) => x.id)).toEqual(["g1", "g3"]);
  });
  test("a different order than the arrangement's default is stored", () => {
    expect(ok(groupSelection([], ["n1", "n2"], { algorithm: "row", order: "auto" }))[0]!.layout).toEqual({ algorithm: "row", order: "auto" });
    expect(ok(groupSelection([], ["n1", "n2"], { algorithm: "layered", order: "auto" }))[0]!.layout).toEqual({ algorithm: "layered" });
  });
  test("one node is refused, and a group chosen whole is not grouped again", () => {
    expect(groupSelection([], ["n1"])).toEqual({ error: "Select two or more nodes to group them for layout." });
    expect(groupSelection([g("a", ["n1", "n2"])], ["n1", "n2"])).toMatchObject({ error: expect.stringContaining("already the group a") });
  });
  test("nodes leave their old group; a group chosen whole nests", () => {
    const groups = [g("a", ["n1", "n2", "n3"]), g("b", ["n4", "n5"])];
    const next = ok(groupSelection(groups, ["n4", "n5", "n1"]));
    expect(next.find((x) => x.id === "a")!.members).toEqual(["n2", "n3"]);
    expect(next.find((x) => x.id === "g1")!.members).toEqual(["b", "n1"]);
    expect(next.find((x) => x.id === "b")!.members).toEqual(["n4", "n5"]);
  });
  test("a group made inside a group stands in it", () => {
    const next = ok(groupSelection([g("a", ["n1", "n2", "n3"])], ["n2", "n3"]));
    expect(next.find((x) => x.id === "a")!.members).toEqual(["n1", "g1"]);
  });
  test("a group chosen whole with another node is nested, not emptied", () => {
    const next = ok(groupSelection([g("a", ["n1", "n2"])], ["n1", "n2", "n3"]));
    expect(next.map((x) => x.id)).toEqual(["a", "g1"]);
    expect(next[1]!.members).toEqual(["a", "n3"]);
  });
  test("a group left with no member by the move is removed", () => {
    expect(ok(groupSelection([g("a", ["n1", "n2", "n3"])], ["n1", "n2"])).map((x) => x.id)).toEqual(["a", "g1"]);
    expect(ok(groupSelection([g("a", ["n1", "n2"]), g("b", ["n3", "n4"])], ["n2", "n3"])).map((x) => x.id)).toEqual(["a", "b", "g1"]);
  });
});

describe("add, remove, ungroup", () => {
  const groups = [g("a", ["n1", "n2"]), g("b", ["n3", "n4"])];
  test("add moves the node and removes it from its group", () => {
    const r = addToGroup(groups, ["n1"], "b");
    expect(r).toMatchObject({ group: "b" });
    expect((r as { groups: DiagramGroup[] }).groups).toEqual([g("a", ["n2"]), g("b", ["n3", "n4", "n1"])]);
  });
  test("add refuses a node already there, a missing group and a group in itself", () => {
    expect(addToGroup(groups, ["n3"], "b")).toMatchObject({ error: expect.stringContaining("Already in") });
    expect(addToGroup(groups, ["n3"], "zz")).toMatchObject({ error: expect.stringContaining("no longer") });
    expect(addToGroup([g("a", ["n1", "b"]), g("b", ["n3", "n4"])], ["n3", "n4"], "b")).toMatchObject({ error: expect.stringContaining("cannot hold") });
  });
  test("adding every node of a group nests it", () => {
    const r = addToGroup(groups, ["n3", "n4"], "a");
    expect((r as { groups: DiagramGroup[] }).groups).toEqual([g("a", ["n1", "n2", "b"]), g("b", ["n3", "n4"])]);
  });
  test("remove takes nodes out; the last member takes the group with it", () => {
    expect((removeFromGroup(groups, ["n1"]) as { groups: DiagramGroup[] }).groups).toEqual([g("a", ["n2"]), g("b", ["n3", "n4"])]);
    expect((removeFromGroup(groups, ["n1", "n2"]) as { groups: DiagramGroup[] }).groups).toEqual([g("b", ["n3", "n4"])]);
    expect(removeFromGroup(groups, ["n5"])).toMatchObject({ error: expect.any(String) });
  });
  test("ungroup puts the members in the group round it, or free", () => {
    const nested = [g("o", ["n5", "a"]), g("a", ["n1", "n2"])];
    expect((ungroup(nested, ["n1"]) as { groups: DiagramGroup[] }).groups).toEqual([g("o", ["n5", "n1", "n2"])]);
    expect((ungroup(groups, ["n1", "n3"]) as { groups: DiagramGroup[] }).groups).toEqual([]);
    expect(ungroup(groups, ["n5"])).toMatchObject({ error: expect.any(String) });
    // A group chosen by its outline: that group only, whatever the ids.
    expect((ungroup(nested, ["n1"], "o") as { groups: DiagramGroup[] }).groups.map((x) => x.id)).toEqual(["a"]);
    expect(ungroup(nested, ["n1"], "zz")).toMatchObject({ error: expect.any(String) });
  });
  test("units, chains and descriptions", () => {
    const nested = [g("o", ["n5", "a"]), g("a", ["n1", "n2"], { title: "Core", layout: { algorithm: "grid", direction: "right" }, hull: "dashed" })];
    expect(unitsOf(nested, ["n1", "n2", "n5"])).toEqual(["o"]);
    expect(unitsOf(nested, ["n1", "n5"])).toEqual(["n1", "n5"]);
    expect(chainOf(nested, "n1").map((x) => x.id)).toEqual(["a", "o"]);
    expect(groupSentence(nested, "n1")).toBe("in group Core");
    // A group without a title and without a drawn outline is not said; one with a drawn outline is, by its name.
    expect(groupSentence([g("o", ["n5", "a"]), g("a", ["n1"], { title: "Core" })], "n1")).toBe("in group Core");
    expect(groupSentence([g("g1", ["n5", "a"], { hull: "dashed" }), g("a", ["n1"], { title: "Core" })], "n1")).toBe("in group Core of Group 1");
    expect(groupSentence([g("g2", ["n1"]), g("g0", ["g2"])], "n1")).toBeUndefined();
    expect(groupSentence(nested, "zz")).toBeUndefined();
  });
});

describe("rename and layout", () => {
  const groups = [g("a", ["n1", "n2"], { title: "Old", layout: { algorithm: "row", direction: "down" } })];
  test("rename sets or removes the title", () => {
    expect((renameGroup(groups, "a", " New ") as { groups: DiagramGroup[] }).groups[0]!.title).toBe("New");
    expect((renameGroup(groups, "a", " ") as { groups: DiagramGroup[] }).groups[0]!.title).toBeUndefined();
  });
  test("layout patches keep the rest and null clears", () => {
    const r1 = (setGroupLayout(groups, "a", { algorithm: "tree", order: "given" }) as { groups: DiagramGroup[] }).groups[0]!;
    expect(r1.layout).toEqual({ algorithm: "tree", direction: "down", order: "given" });
    const r2 = (setGroupLayout([r1], "a", { direction: null, order: null, hull: "dashed" }) as { groups: DiagramGroup[] }).groups[0]!;
    expect(r2.layout).toEqual({ algorithm: "tree" });
    expect(r2.hull).toBe("dashed");
    expect((setGroupLayout([r2], "a", { hull: "none" }) as { groups: DiagramGroup[] }).groups[0]!.hull).toBeUndefined();
    expect(setGroupLayout(groups, "a", { algorithm: "blob" as never })).toMatchObject({ error: expect.any(String) });
  });
});

describe("applyGroups", () => {
  test("stores groups and the strategy; nothing changes when nothing differs", () => {
    const d = applyGroups(doc(), [g("a", ["n1", "n2"])], "hub")!;
    expect(d.groups).toEqual([g("a", ["n1", "n2"])]);
    expect(d.style).toEqual({ layoutStrategy: "hub" });
    expect(applyGroups(d, d.groups!, "hub")).toBeUndefined();
    expect(applyGroups(d, d.groups!)).toBeUndefined();
  });
  test("null removes groups and strategy; an empty style goes", () => {
    const d = applyGroups(doc([g("a", ["n1"])], { layoutStrategy: "hub" }), null, null)!;
    expect(d.groups).toBeUndefined();
    expect(d.style).toBeUndefined();
    expect(applyGroups(doc([g("a", ["n1"])], { icons: true, layoutStrategy: "hub" }), [g("a", ["n1"])], null)!.style).toEqual({ icons: true });
  });
  test("a bad list is refused", () => {
    expect(applyGroups(doc(), [{ id: 3 } as never])).toBeUndefined();
  });
});

describe("the commands", () => {
  const host = (d: DiagramDocument, selected: string[], answers: unknown[]) => {
    const changes: GroupChange[] = [], notes: string[] = [];
    const h: GroupHost = {
      ui: { notify: (m) => void notes.push(m), pick: async (items) => { const a = answers.shift(); return (typeof a === "number" ? items[a] : undefined) as never; }, input: async () => answers.shift() as string | undefined },
      doc: d, selected, now: () => d, apply: (c) => void changes.push(c),
    };
    return { h, changes, notes };
  };
  test("Group for Layout asks nothing: a row in the order selected", async () => {
    const { h, changes } = host(doc(), ["n3", "n1", "n2"], []);
    h.ui.input = h.ui.pick = async () => { throw new Error("asked"); };
    await groupCommand(h, "groupLayout");
    expect(changes).toEqual([{ label: "Group for Layout", groups: [{ id: "g1", members: ["n3", "n1", "n2"], layout: { algorithm: "row" } }], select: ["n3", "n1", "n2"] }]);
    expect(groupName(changes[0]!.groups![0]!)).toBe("Group 1");
  });
  test("a sequence diagram and one with swimlanes say why there are no groups", async () => {
    for (const d of [{ ...doc(), kind: "sequence" as const }, { ...doc(undefined, { swimlanes: true }), kind: "actionFlow" as const }]) {
      const { h, changes, notes } = host(d, ["n1", "n2"], []);
      await groupCommand(h, "groupLayout");
      expect(changes).toEqual([]);
      expect(notes).toHaveLength(1);
    }
  });
  test("a selection that is too small is said, not an error", async () => {
    const { h, changes, notes } = host(doc(), ["n1"], []);
    await groupCommand(h, "groupLayout");
    expect(changes).toEqual([]);
    expect(notes[0]).toMatch(/two or more/);
  });
  test("Add to Group, Remove, Ungroup", async () => {
    const d = doc([g("a", ["n1", "n2"]), g("b", ["n3", "n4"], { title: "B" })]);
    let t = host(d, ["n5"], [1]);
    await groupCommand(t.h, "addToGroup");
    expect(t.changes[0]!.groups).toEqual([g("a", ["n1", "n2"]), g("b", ["n3", "n4", "n5"], { title: "B" })]);
    t = host(d, ["n1"], []);
    await groupCommand(t.h, "removeFromGroup");
    expect(t.changes[0]).toMatchObject({ label: "Remove from Group", groups: [g("a", ["n2"]), expect.anything()] });
    t = host(d, ["n3", "n4"], []);
    await groupCommand(t.h, "ungroup");
    expect(t.changes[0]).toMatchObject({ label: "Ungroup", groups: [g("a", ["n1", "n2"])] });
    t = host(doc(), ["n1", "n2"], []);
    await groupCommand(t.h, "addToGroup");
    expect(t.notes[0]).toMatch(/no group yet/);
  });
  test("Set Group Layout by pick and by value from Properties; Rename; ungrouped selection is said", async () => {
    const d = doc([g("a", ["n1", "n2"], { layout: { algorithm: "row" } })]);
    let t = host(d, ["n1", "n2"], [0, 2]);
    await groupCommand(t.h, "setGroupLayout");
    expect(t.changes[0]!.groups![0]!.layout).toEqual({ algorithm: "grid" });
    t = host(d, ["n1"], []);
    await groupCommand(t.h, "setGroupLayout", { group: "a", hull: "dashed" } as never);
    expect(t.changes[0]!.groups![0]!.hull).toBe("dashed");
    t = host(d, ["n1"], ["Parts"]);
    await groupCommand(t.h, "renameGroup");
    expect(t.changes[0]!.groups![0]!.title).toBe("Parts");
    t = host(d, ["n5"], []);
    await groupCommand(t.h, "renameGroup");
    expect(t.notes[0]).toMatch(/Select nodes of a group/);
  });
  test("Set Layout Strategy stores or clears the strategy, by pick or from Properties", async () => {
    expect(STRATEGY_CHOICES.map((c) => c.value).filter((v) => v !== "auto").every(isLayoutStrategy)).toBe(true);
    let t = host(doc(undefined, { layoutStrategy: "hub" }), [], [0]);
    await groupCommand(t.h, "setLayoutStrategy");
    expect(t.changes).toEqual([{ label: "Set Layout Strategy", groups: null, strategy: null }]);
    t = host(doc(), [], [2]);
    await groupCommand(t.h, "setLayoutStrategy");
    expect(t.changes).toEqual([{ label: "Set Layout Strategy", groups: null, strategy: "tree" }]);
    t = host(doc(), [], []);
    await groupCommand(t.h, "setLayoutStrategy", { strategy: "two-sided" });
    expect(t.changes[0]!.strategy).toBe("two-sided");
  });
  test("groups, pinned nodes and swimlanes refuse a strategy, with the reason; a new group clears it", async () => {
    const pinned = doc(); (pinned.nodes[0] as { style?: object }).style = { pinned: true };
    for (const [d, why] of [[doc([g("a", ["n1", "n2"])]), /ungroup/], [pinned, /unpin/], [{ ...doc(undefined, { swimlanes: true }), kind: "actionFlow" as const }, /swimlanes/]] as const) {
      const t = host(d, [], [2]);
      await groupCommand(t.h, "setLayoutStrategy");
      expect(t.changes).toEqual([]);
      expect(t.notes[0]).toMatch(why);
    }
    const t = host(doc(undefined, { layoutStrategy: "hub" }), ["n1", "n2"], []);
    await groupCommand(t.h, "groupLayout");
    expect(t.changes[0]).toMatchObject({ label: "Group for Layout", strategy: null });
  });
  test("every command name is handled", () => {
    expect(GROUP_COMMANDS).toHaveLength(7);
  });
});

describe("what is said", () => {
  const vm = { kind: "general", root: "R", nodes: [{ id: "n1", label: "a : T", keyword: "«part»", shape: "usage", resolved: true }, { id: "n2", label: "b : T", keyword: "«part»", shape: "usage", resolved: true }], edges: [] } as unknown as ViewModel;
  const edit = (label: GroupChange["label"]) => ({ kind: "groups" as const, label, groups: null, boxes: [], edges: [] });
  test("the edit and the undo label", () => {
    expect(editWords(vm, edit("Group for Layout"), ["n1", "n2"]).done).toBe("2 elements grouped in a row");
    expect(editWords(vm, edit("Ungroup"), []).done).toBe("group dissolved");
    expect(editWords(vm, edit("Set Group Layout"), []).done).toBe("group layout set");
    expect(commandDone("Group for Layout", "part a")).toBe("part a grouped in a row");
    expect(commandDone("Rename Group", "part a")).toBe("group renamed");
  });
});
