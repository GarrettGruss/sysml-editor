import { describe, expect, test } from "vitest";
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import { edgeName } from "../../diagram/spoken.js";
import { itemAnnouncement, lineCount, selectionAnnouncement, selectionChange } from "./names.js";

const node = (id: string, label: string, keyword = "part"): VmNode => ({ id, label, keyword, shape: "part", resolved: true, props: { name: label } }) as unknown as VmNode;
const edge = (id: string, source: string, target: string, label?: string): VmEdge => ({ id, source, target, style: "connection", derived: false, resolved: true, ...(label ? { label } : {}) });
const vm = { kind: "general", root: "", nodes: [node("a", "centre"), node("b", "units")], edges: [edge("e1", "a", "b", "radioLink")] } as unknown as ViewModel;
const order = ["a", "e1", "b"];

describe("names", () => {
  test("a line says its kind, label, source and target", () => {
    const n = edgeName(vm.edges[0]!, vm.nodes);
    for (const w of ["connection", "radioLink", "centre", "units"]) expect(n).toContain(w);
    expect(n).toBe("connection radioLink from centre to units");
  });
  test("a generic line uses its element kind", () => {
    expect(edgeName({ ...edge("x", "a", "b"), style: "generic", elementKind: "dependency" }, vm.nodes)).toBe("dependency from centre to units");
    expect(edgeName({ ...edge("x", "a", "b"), style: "generic" }, vm.nodes)).toBe("relationship from centre to units");
  });
  test("a node says kind, name, position and lines", () => {
    expect(itemAnnouncement(vm, order, "a")).toBe("part centre, 1 of 3, 1 line");
    expect(lineCount(vm, "b")).toBe(1);
  });
  test("a node without lines", () => {
    const lone = { ...vm, edges: [] } as ViewModel;
    expect(itemAnnouncement(lone, ["a", "b"], "b")).toBe("part units, 2 of 2, no lines");
  });
  test("a sequence's owner box is named, and a redraw does not say it is gone", () => {
    const seq = (label: string) => ({ ...vm, kind: "sequence", context: { id: "root", keyword: "«part def»", label } }) as unknown as ViewModel;
    expect(selectionAnnouncement(seq("Flow"), order, ["root"])).toBe("part def Flow, the owner of this sequence");
    expect(selectionChange(seq("Flow"), seq("Flow"), ["root"])).toBe("");
    expect(selectionChange(seq("Flow"), seq("Session"), ["root"])).toBe("part def Flow is now part def Session");
  });
  test("a line says its position", () => {
    expect(itemAnnouncement(vm, order, "e1")).toBe("connection radioLink from centre to units, 2 of 3");
  });
  test("several are counted, none say nothing", () => {
    expect(selectionAnnouncement(vm, order, ["a", "b"])).toBe("2 elements selected");
    expect(selectionAnnouncement(vm, order, ["a", "b", "e1"])).toBe("2 elements and 1 line selected");
    expect(selectionAnnouncement(vm, order, [])).toBe("");
  });
});

describe("selectionChange: a redraw the user did not cause", () => {
  const without = (id: string) => ({ ...vm, nodes: vm.nodes.filter((n) => n.id !== id), edges: [] }) as ViewModel;
  test("says the selected item that went away, and nothing when others did", () => {
    expect(selectionChange(vm, without("a"), ["a"])).toBe("part centre is no longer on the diagram");
    expect(selectionChange(vm, without("a"), ["b"])).toBe("");
    expect(selectionChange(vm, { ...vm, nodes: [], edges: [] } as ViewModel, ["a", "b"])).toBe("2 elements are no longer on the diagram");
  });
  test("says the new name of the one selected item", () => {
    const now = { ...vm, nodes: [node("a", "hub"), vm.nodes[1]!] } as ViewModel;
    expect(selectionChange(vm, now, ["a"])).toBe("part centre is now part hub");
    expect(selectionChange(vm, now, ["b"])).toBe("");
    expect(selectionChange(vm, vm, ["a"])).toBe("");
  });
});

describe("lanes", () => {
  test("a node is said with the lane it stands in, start and done without one", () => {
    const act = (id: string, performer?: object) => ({ id, shape: "action", label: id, keyword: "«perform»", resolved: true, ...(performer ? { performer } : {}) });
    const flow = { kind: "actionFlow", root: "P::Flow", swimlanes: true, edges: [], nodes: [{ id: "s", shape: "start", label: "", resolved: true }, act("a", { id: "P::Flow::host", path: "host", type: "Host" }), act("b")] } as unknown as ViewModel;
    expect(itemAnnouncement(flow, ["s", "a", "b"], "a")).toBe("perform a in lane performer host : Host, 2 of 3, no lines");
    expect(itemAnnouncement(flow, ["s", "a", "b"], "b")).toBe("perform b in lane Flow, 3 of 3, no lines");
    expect(itemAnnouncement(flow, ["s", "a", "b"], "s")).toBe("start node, 1 of 3, no lines");
    expect(itemAnnouncement({ ...flow, swimlanes: undefined } as unknown as ViewModel, ["s", "a", "b"], "a")).toBe("perform a, 2 of 3, no lines");
  });
});
