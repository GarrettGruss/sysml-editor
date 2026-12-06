import { describe, expect, it, test } from "vitest";
import { DiagramDrivenGuard, selectionForOpenDiagrams, shouldFollowInTree } from "./selection-follow.js";

describe("shouldFollowInTree", () => {
  const base = { enabled: true, treeVisible: true, selectedNodeId: "a", nodeId: "b" };
  it("follows a selection into a visible tree", () => expect(shouldFollowInTree(base)).toBe(true));
  it("never reveals a hidden tree, which would open its view", () => expect(shouldFollowInTree({ ...base, treeVisible: false })).toBe(false));
  it("does nothing when the setting is off or the node is already selected", () => {
    expect(shouldFollowInTree({ ...base, enabled: false })).toBe(false);
    expect(shouldFollowInTree({ ...base, selectedNodeId: "b" })).toBe(false);
  });
});

describe("selectionForOpenDiagrams", () => {
  const hits = [
    { uri: "file:///a.sysmld", itemId: "n1" },
    { uri: "file:///b.sysmld", itemId: "n7" },
    { uri: "file:///a.sysmld", itemId: "n2" },
  ];

  test("selects the nodes in each open diagram that shows the elements", () => {
    const open = new Map<string, readonly string[]>([["file:///a.sysmld", []], ["file:///b.sysmld", ["n3"]]]);
    expect([...selectionForOpenDiagrams(hits, open)]).toEqual([["file:///a.sysmld", ["n1", "n2"]], ["file:///b.sysmld", ["n7"]]]);
  });

  test("never opens a diagram that is closed", () => {
    expect(selectionForOpenDiagrams(hits, new Map([["file:///b.sysmld", []]])).has("file:///a.sysmld")).toBe(false);
  });

  test("leaves a diagram whose selection already matches", () => {
    expect(selectionForOpenDiagrams(hits, new Map([["file:///b.sysmld", ["n7"]]])).size).toBe(0);
  });
});

describe("DiagramDrivenGuard", () => {
  it("ignores only the node the diagram just revealed, and only within the window", () => {
    let t = 1000;
    const g = new DiagramDrivenGuard(() => t, 1500);
    expect(g.isEcho([{ id: "a" }])).toBe(false);
    g.mark("engine");
    expect(g.isEcho([{ id: "engine" }])).toBe(true);
    expect(g.isEcho([{ id: "vehicle" }])).toBe(false); // another node follows at once
    expect(g.isEcho([{ id: "engine" }, { id: "vehicle" }])).toBe(false);
    expect(g.isEcho([])).toBe(false);
    t += 1501;
    expect(g.isEcho([{ id: "engine" }])).toBe(false);
  });
  it("a newer reveal replaces the older one, and an element without a tree node clears it", () => {
    const g = new DiagramDrivenGuard(() => 0, 1500);
    g.mark("a");
    g.mark("b");
    expect(g.isEcho([{ id: "a" }])).toBe(false);
    expect(g.isEcho([{ id: "b" }])).toBe(true);
    g.mark(undefined);
    expect(g.isEcho([{ id: "b" }])).toBe(false);
  });
});
