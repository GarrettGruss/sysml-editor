import { describe, expect, it } from "vitest";
import type { Manifest } from "./data.js";
import { insideChoices, markedNodes, originFor, originOf, parentsOf, pathOf } from "./levels.js";

const d = (id: string, levels: NonNullable<Manifest["diagrams"][number]["levels"]>) => ({ id, title: id, kind: "general", kindLabel: "General View", root: id, levels });
const m: Manifest = {
  formatVersion: 1, case: "c",
  diagrams: [
    d("top", { inside: { n1: { to: ["a"] }, n2: { to: ["a", "b"] }, n3: { to: ["a"], viaDefinition: true } }, path: [{ label: "Sys" }], parent: [] }),
    d("a", { inside: {}, path: [{ label: "Sys", to: ["top"] }, { label: "A" }], parent: [{ diagram: "top", node: "n1" }] }),
    d("b", { inside: {}, path: [{ label: "Sys", to: ["top"] }, { label: "B" }], parent: [{ diagram: "top" }] }),
  ],
};

describe("levels", () => {
  it("marks the nodes with a diagram inside and offers one or several", () => {
    expect(markedNodes(m.diagrams[0]!)).toEqual(["n1", "n2", "n3"]);
    expect(insideChoices(m, "top", "n1").map((c) => c.entry.id)).toEqual(["a"]);
    expect(insideChoices(m, "top", "n2").map((c) => c.entry.id)).toEqual(["a", "b"]);
    expect(insideChoices(m, "top", "n3")[0]!.viaDefinition).toBe(true);
    expect(insideChoices(m, "top", "nope")).toEqual([]);
  });
  it("shows the owners of the root for a link opened directly, and Go Up leads to the nearest owner", () => {
    expect(pathOf(m, "a").map((l) => [l.label, l.button])).toEqual([["Sys", true], ["A", false]]);
    expect(parentsOf(m, "a")).toEqual([{ diagram: "top", node: "n1" }]);
    expect(parentsOf(m, "top")).toEqual([]);
  });
  it("shows the way the reader came, and the usage for a definition's diagram", () => {
    const o = originFor({ diagram: "top", node: "n3", name: "front", viaDefinition: true });
    const path = pathOf(m, "a", o);
    expect(path.map((l) => l.label)).toEqual(["Sys", "front : A"]);
    expect(path[0]).toMatchObject({ button: true, to: ["top"], node: "n3" });
    expect(parentsOf(m, "a", o)).toEqual([{ diagram: "top", node: "n3" }]);
    const deeper = pathOf(m, "b", originFor({ diagram: "a", node: "x", name: "X", viaDefinition: false, origin: o }));
    expect(deeper.map((l) => l.label)).toEqual(["Sys", "front : A", "X"]);
    expect(deeper[1]).toMatchObject({ button: true, to: ["a"], node: "x" });
  });
  it("falls back to the owners when the origin diagram is not in the case", () => {
    expect(pathOf(m, "a", { diagram: "gone", node: "n", name: "N" }).map((l) => l.label)).toEqual(["Sys", "A"]);
    expect(parentsOf(m, "a", { diagram: "gone", node: "n", name: "N" })).toEqual([{ diagram: "top", node: "n1" }]);
  });
  it("reads only a well formed history state", () => {
    expect(originOf(null)).toBeUndefined();
    expect(originOf({ origin: { diagram: 1 } })).toBeUndefined();
    expect(originOf({ origin: { diagram: "a", node: "n", name: "N", parent: { diagram: "b", node: "m", name: "M" } } })?.parent?.name).toBe("M");
  });
  it("copes with data made before levels", () => {
    const old: Manifest = { formatVersion: 1, case: "c", diagrams: [{ id: "x", title: "X", kind: "general", kindLabel: "General View", root: "X" }] };
    expect(markedNodes(old.diagrams[0]!)).toEqual([]);
    expect(pathOf(old, "x").map((l) => l.label)).toEqual(["X"]);
    expect(parentsOf(old, "x")).toEqual([]);
  });
});
