import { describe, expect, test } from "vitest";
import type { DiagramEdit } from "./protocol.js";
import { MODE_NAMES, commandDone, describeOffset, edgeName, editWords, itemsName, keySays, modeHint, nodeName, propertiesDone, toggleAnnouncement, type ModeKind } from "./spoken.js";
import { lastNames } from "../shared/model/names.js";
import type { ViewModel, VmEdge, VmNode } from "./view-model.js";

const node = (id: string, name: string, more: Partial<VmNode> = {}): VmNode => ({ id, label: `${name} : T`, keyword: "«part»", shape: "usage", resolved: true, props: { kind: "part", name, isUsage: true }, ...more });
const edge: VmEdge = { id: "e1", source: "n1", target: "n2", style: "connection", derived: false, resolved: true };
const vm = { kind: "general", root: "A::B", nodes: [node("n1", "centre"), node("n2", "units"), node("n3", "map")], edges: [edge] } as unknown as ViewModel;
const done = (e: DiagramEdit, sel: string[] = []) => editWords(vm, e, sel).done;

describe("names never show an id or a code name", () => {
  test("shapes without a keyword", () => {
    const bare = (shape: VmNode["shape"], variant?: string) => nodeName({ id: "x", shape, label: "", resolved: true, ...(variant ? { variant } : {}) });
    expect(bare("usecase")).toBe("use case");
    expect(bare("start", "start")).toBe("start node");
    expect(bare("fork", "join")).toBe("join node");
    expect(bare("decision", "merge")).toBe("merge node");
    expect(bare("unresolved")).toBe("missing element");
  });
  test("a line whose end is not drawn or has no name", () => {
    expect(edgeName({ ...edge, source: "gone" }, vm.nodes)).toBe("connection from an element that is not shown to units");
    const start: VmNode = { id: "s", shape: "start", label: "", resolved: true };
    expect(edgeName({ ...edge, source: "s" }, [...vm.nodes, start])).toBe("connection from start node to units");
  });
  test("qualified names are cut to the last name", () => {
    expect(lastNames("Rename A::'B c'::d to X::e")).toBe("Rename d to e");
    expect(lastNames("A::'B c'")).toBe("'B c'");
    expect(lastNames("Move")).toBe("Move");
  });
});

describe("editWords", () => {
  test("one element, several, a line", () => {
    expect(done({ kind: "layout", label: "Nudge", boxes: [{ id: "n1" }, { id: "n3" }] as never }, ["n1"])).toBe("part centre moved");
    expect(done({ kind: "layout", label: "Align", boxes: [] }, ["n1", "n2", "n3"])).toBe("3 elements arranged");
    expect(done({ kind: "remove", ids: ["n1"] })).toBe("part centre removed from the diagram");
    expect(done({ kind: "remove", ids: ["n1", "e1"] })).toBe("1 element and 1 line removed from the diagram");
    expect(done({ kind: "edgeLayout", label: "Route", edges: [{ id: "e1" }] })).toBe("connection from centre to units, route changed");
  });
  test("the layout of the whole diagram is one sentence", () => {
    expect(done({ kind: "autoLayout", boxes: vm.nodes.map((n) => ({ id: n.id, x: 0, y: 0, w: 1, h: 1 })), edges: [] })).toBe("diagram laid out");
  });
  test("a refusal agrees in number", () => {
    expect(editWords(vm, { kind: "layout", label: "Move", boxes: [] }, ["n1"]).refused).toBe("part centre was not moved");
    expect(editWords(vm, { kind: "remove", ids: ["n1", "n2"] }, []).refused).toBe("2 elements were not removed from the diagram");
  });
  test("diagram style", () => {
    expect(done({ kind: "style", layoutDirection: "right" })).toBe("layout direction set to right");
    expect(done({ kind: "style", legend: false })).toBe("legend hidden");
    expect(done({ kind: "frameText", part: "title", text: "" })).toBe("frame title removed");
  });
});

describe("results from the host", () => {
  test("properties", () => {
    expect(propertiesDone("part centre", { name: "hub" })).toBe("part centre renamed to hub");
    expect(propertiesDone("part centre", { type: "Hub" })).toBe("part centre, type changed");
    expect(propertiesDone("part centre", { type: "Hub", multiplicity: "2", visibility: null })).toBe("part centre, type, multiplicity and visibility changed");
  });
  test("commands", () => {
    expect(commandDone("Hide", itemsName(vm, ["n1", "n2"]))).toBe("2 elements hidden");
    expect(commandDone("Node Style", itemsName(vm, ["n1"]))).toBe("part centre, style changed");
    expect(commandDone("Paste", "")).toBe("elements pasted");
    expect(commandDone("Filter: Hide", "part centre")).toBe("matching elements hidden");
  });
});

describe("modeHint", () => {
  test("every mode says its name, which keys work and how to leave", () => {
    for (const k of Object.keys(MODE_NAMES) as ModeKind[]) {
      const h = modeHint(k);
      expect(h.startsWith(MODE_NAMES[k])).toBe(true);
      expect(h).toMatch(/Escape leaves/);
      if (k !== "browse") expect(h).toMatch(/Enter applies/);
    }
  });
});


describe("keyboard texts", () => {
  test("an offset is described in words", () => {
    expect(describeOffset(8, -16)).toBe("8 right, 16 up");
    expect(describeOffset(0, 0)).toBe("no change");
  });
  test("toggling and the segment text", () => {
    expect(toggleAnnouncement("part x", true, 2)).toBe("Added part x, 2 selected");
    expect(keySays.segment(1, 3, true, "Bend.")).toBe("Bend. Segment 2 of 3, horizontal, moves up and down");
    expect(keySays.container("part a", "part a cannot contain part b")).toContain("cannot contain");
  });
  test("a tool says what its keys do and how to leave it", () => {
    for (const t of [keySays.addTool("Part"), keySays.connectTool("Connection"), keySays.naming("part", "part def System"), keySays.connectHint, keySays.connecting("part a"), keySays.chooseSource]) expect(t).toMatch(/Escape cancels/);
    expect(keySays.naming("part")).toMatch(/^New part on the diagram\./);
  });
  test("moving out names the container left, since it goes one level up and not to the top", () => {
    expect(keySays.outOf("part def System")).toBe("Out of part def System, one level up, Enter moves it out");
  });
});
