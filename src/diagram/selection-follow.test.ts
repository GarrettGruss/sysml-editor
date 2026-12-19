import { describe, expect, it, test } from "vitest";
import { DiagramDrivenGuard, ignoreRestoredSelection, PendingFollow, selectionForOpenDiagrams, shouldFollowInTree } from "./selection-follow.js";

describe("PendingFollow", () => {
  it("ends after its window from the first miss; a later miss of the same node does not extend it", () => {
    let t = 0;
    const p = new PendingFollow(() => t, 2000, 5);
    p.missed("a");
    t = 1500;
    p.missed("a");
    expect(p.pending).toBe("a");
    t = 2000;
    expect(p.pending).toBeUndefined();
    expect(p.retry("a")).toBe(false);
  });
  it("allows a fixed number of retries, then ends", () => {
    const p = new PendingFollow(() => 0, 2000, 2);
    p.missed("a");
    expect(p.retry("a")).toBe(true);
    p.missed("a");
    expect(p.retry("a")).toBe(true);
    expect(p.retry("a")).toBe(false);
    expect(p.pending).toBeUndefined();
  });
  it("a different node or clear ends it", () => {
    const p = new PendingFollow(() => 0);
    p.missed("a");
    expect(p.retry("b")).toBe(false);
    p.clear();
    expect(p.pending).toBeUndefined();
  });
});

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
  it("several reveals in flight: each echo is ignored once, in any order, and a later selection of the node follows", () => {
    const g = new DiagramDrivenGuard(() => 0, 1500);
    g.mark("a"); // Shift+Tab
    g.mark("b"); // Ctrl+A, last node
    expect(g.consume([{ id: "b" }])).toBe(true);
    expect(g.consume([{ id: "a" }])).toBe(true); // the late echo of the earlier reveal
    expect(g.consume([{ id: "a" }])).toBe(false);
    g.mark(undefined);
    expect(g.isEcho([{ id: "b" }])).toBe(false);
  });
  it("a slow reveal: its echo is still ignored while it runs; after it settles only a short grace remains", () => {
    let t = 0;
    const g = new DiagramDrivenGuard(() => t, 1500);
    g.mark("a");
    t = 1400;
    expect(g.isEcho([{ id: "a" }])).toBe(true);
    g.settled("a");
    t = 1500;
    expect(g.consume([{ id: "a" }])).toBe(true);
    g.mark("b");
    t = 1600;
    g.settled("b"); // no echo came (already selected)
    t = 1900;
    expect(g.consume([{ id: "b" }])).toBe(false); // the user's later selection of the same node follows
  });
  it("a different tree selection inside the window still follows", () => {
    const g = new DiagramDrivenGuard(() => 0, 1500);
    g.mark("a");
    expect(g.consume([{ id: "vehicle" }])).toBe(false);
    expect(g.isEcho([{ id: "a" }])).toBe(true);
  });
});

describe("tree selection races (regression from #843)", () => {
  it("a restore echo is ignored only for a node the open diagrams were already following", () => {
    const vehicle = [{ id: "vehicle" }];
    // The user (or a reveal) selected Vehicle, it found nothing to follow yet, a refresh dropped it and the restore re-selected it.
    expect(ignoreRestoredSelection({ restoredEcho: true, selection: vehicle, followedId: undefined })).toBe(false);
    // The diagrams followed another node since: Vehicle was never shown in them, so it follows.
    expect(ignoreRestoredSelection({ restoredEcho: true, selection: vehicle, followedId: "engine" })).toBe(false);
    // The diagrams already follow Vehicle: re-following it could only undo a diagram selection made since.
    expect(ignoreRestoredSelection({ restoredEcho: true, selection: vehicle, followedId: "vehicle" })).toBe(true);
    expect(ignoreRestoredSelection({ restoredEcho: false, selection: vehicle, followedId: "vehicle" })).toBe(false);
  });
  it("a tree selection made while a restore of the same node is in flight still follows when that node was never followed", () => {
    let t = 0;
    const restored = new DiagramDrivenGuard(() => t, 1500);
    restored.mark("vehicle"); // the restore's reveal starts, VS Code drops it (#776)
    t = 100;
    const sel = [{ id: "vehicle" }]; // the user's selection arrives within the window
    expect(ignoreRestoredSelection({ restoredEcho: restored.consume(sel), selection: sel, followedId: undefined })).toBe(false);
  });
  it("a reveal that settles with its node already selected leaves no entry behind", () => {
    let t = 0;
    const g = new DiagramDrivenGuard(() => t, 1500);
    g.mark("a");
    g.settled("a", 200, true); // the echo was delivered with the selection, or never comes
    expect(g.consume([{ id: "a" }])).toBe(false); // a later selection of the node is the user's
    g.mark("b");
    t = 100;
    g.settled("b", 200, false); // not selected yet: the echo may still be on its way
    expect(g.consume([{ id: "b" }])).toBe(true);
  });
});

describe("DiagramDrivenGuard: the same node revealed twice (Tab, Tab, Shift+Tab, then Ctrl+A)", () => {
  it("both echoes are ignored even when the first reveal settles with the node selected before the second echo arrives", () => {
    const g = new DiagramDrivenGuard(() => 0, 1500);
    g.mark("drivetrain"); // Tab
    g.mark("power"); // Tab
    g.mark("drivetrain"); // Shift+Tab, before either echo
    g.mark("battery"); // Ctrl+A follows the last selected node
    // The echoes and answers arrive late, in this order (CI trace, run 50553236676):
    expect(g.consume([{ id: "drivetrain" }])).toBe(true);
    g.settled("drivetrain", 200, true);
    expect(g.consume([{ id: "power" }])).toBe(true);
    g.settled("power", 200, true);
    expect(g.consume([{ id: "drivetrain" }])).toBe(true); // the second reveal's echo: must not re-select one node
    g.settled("drivetrain", 200, true);
    expect(g.consume([{ id: "battery" }])).toBe(true);
    g.settled("battery", 200, true);
    // Nothing left: the user's next selection of any of them follows.
    expect(g.consume([{ id: "drivetrain" }])).toBe(false);
    expect(g.consume([{ id: "battery" }])).toBe(false);
  });
  it("an entry ends with the window even when a reveal never settles", () => {
    let t = 0;
    const g = new DiagramDrivenGuard(() => t, 1500);
    g.mark("a");
    g.mark("a");
    t = 1500;
    expect(g.consume([{ id: "a" }])).toBe(false);
  });
});
