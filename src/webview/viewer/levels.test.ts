import { describe, expect, it } from "vitest";
import type { Manifest } from "./data.js";
import { insideChoices, markedNodes, originAfter, originOf, parentsOf, pathOf, placeChooser } from "./levels.js";

const d = (id: string, levels: NonNullable<Manifest["diagrams"][number]["levels"]>) => ({ id, title: id, kind: "general", kindLabel: "General View", root: id, levels });
const m: Manifest = {
  formatVersion: 1, case: "c",
  diagrams: [
    d("top", {
      inside: {
        n1: { to: ["a"], path: [{ label: "A", qualifiedName: "Sys::A" }] },
        n2: { to: ["a", "b"], path: [{ label: "box", qualifiedName: "Sys::box" }, { label: "group", qualifiedName: "Sys::box::group", to: ["b"] }, { label: "A", qualifiedName: "Sys::A" }] },
        n3: { to: ["a"], viaDefinition: true, path: [{ label: "front : A", qualifiedName: "Sys::front" }] },
      },
      path: [{ label: "Sys", qualifiedName: "Sys" }], parent: [],
    }),
    d("a", { inside: { x: { to: ["b"], path: [{ label: "X" }] } }, path: [{ label: "Sys", to: ["top"] }, { label: "A", qualifiedName: "Sys::A" }], parent: [{ diagram: "top", node: "n1" }] }),
    d("b", { inside: {}, path: [{ label: "Sys", to: ["top", "gone"] }, { label: "B" }], parent: [{ diagram: "top" }, { diagram: "gone" }] }),
  ],
};

describe("levels", () => {
  it("marks the nodes with a diagram inside and offers one or several", () => {
    expect(markedNodes(m.diagrams[0]!)).toEqual(["n1", "n2", "n3"]);
    expect(insideChoices(m, "top", "n1").map((c) => c.id)).toEqual(["a"]);
    expect(insideChoices(m, "top", "n2").map((c) => c.id)).toEqual(["a", "b"]);
    expect(insideChoices(m, "top", "nope")).toEqual([]);
    expect(insideChoices(m, "top", "constructor")).toEqual([]);
  });
  it("shows the owners of the root for a link opened directly, and Go Up leads to the nearest owner", () => {
    expect(pathOf(m, "a").map((l) => [l.label, l.button])).toEqual([["Sys", true], ["A", false]]);
    expect(parentsOf(m, "a")).toEqual([{ diagram: "top", node: "n1" }]);
    expect(parentsOf(m, "top")).toEqual([]);
  });
  it("selects the element of the next level in a diagram the reader did not come through", () => {
    expect(pathOf(m, "a")[0]).toMatchObject({ to: ["top"], showing: "Sys::A" });
  });
  it("leaves out diagrams the release does not have", () => {
    expect(pathOf(m, "b")[0]).toMatchObject({ to: ["top"] });
    expect(parentsOf(m, "b")).toEqual([{ diagram: "top" }]);
  });
  it("shows the way the reader came, and the usage for a definition's diagram", () => {
    const o = { diagram: "top", node: "n3" };
    const path = pathOf(m, "a", o);
    expect(path.map((l) => l.label)).toEqual(["Sys", "front : A"]);
    expect(path[0]).toMatchObject({ button: true, to: ["top"], node: "n3" });
    expect(parentsOf(m, "a", o)).toEqual([{ diagram: "top", node: "n3" }]);
    const deeper = pathOf(m, "b", { diagram: "a", node: "x", parent: o });
    expect(deeper.map((l) => l.label)).toEqual(["Sys", "front : A", "X"]);
    expect(deeper[1]).toMatchObject({ button: true, to: ["a"], node: "x" });
  });
  it("shows the nodes that contain the opened one, as the editor does", () => {
    const path = pathOf(m, "a", { diagram: "top", node: "n2" });
    expect(path.map((l) => [l.label, l.button])).toEqual([["Sys", true], ["box", false], ["group", true], ["A", false]]);
    expect(path[2]).toMatchObject({ to: ["b"], showing: "Sys::A" });
  });
  it("falls back to the owners when the origin does not lead here", () => {
    for (const o of [{ diagram: "gone", node: "n" }, { diagram: "top", node: "gone" }, { diagram: "top", node: "constructor" }]) {
      expect(pathOf(m, "a", o).map((l) => l.label)).toEqual(["Sys", "A"]);
      expect(parentsOf(m, "a", o)).toEqual([{ diagram: "top", node: "n1" }]);
    }
  });
  it("gives a diagram above the origin it had", () => {
    const o = { diagram: "a", node: "x", parent: { diagram: "top", node: "n3" } };
    expect(originAfter(o, "a")).toEqual({ diagram: "top", node: "n3" });
    expect(originAfter(o, "top")).toBeUndefined();
    expect(originAfter(o, "b")).toBeUndefined();
  });
  it("reads only a well formed history state, and at most 50 steps of it", () => {
    expect(originOf(null)).toBeUndefined();
    expect(originOf({ origin: { diagram: 1 } })).toBeUndefined();
    expect(originOf({ origin: { diagram: "a", node: "n", parent: { diagram: "b", node: "m" } } })?.parent?.node).toBe("m");
    let o: object = { diagram: "a", node: "n" };
    for (let i = 0; i < 500; i++) o = { diagram: "a", node: "n", parent: o };
    let n = 0;
    for (let x = originOf({ origin: o }); x; x = x.parent) n++;
    expect(n).toBeLessThanOrEqual(51);
  });
  it("places the chooser beside the part, else below it, inside the window", () => {
    const win = { w: 1000, h: 600 }, size = { w: 300, h: 200 };
    expect(placeChooser({ left: 100, top: 50, right: 200, bottom: 100 }, size, win)).toEqual({ left: 208, top: 50 });
    expect(placeChooser({ left: 800, top: 550, right: 900, bottom: 590 }, size, win)).toEqual({ left: 492, top: 392 });
    expect(placeChooser({ left: 100, top: 50, right: 900, bottom: 100 }, size, win)).toEqual({ left: 100, top: 108 });
    expect(placeChooser({ left: 0, top: 0, right: 390, bottom: 800 }, { w: 380, h: 900 }, { w: 390, h: 800 })).toEqual({ left: 8, top: 8 });
  });
  it("copes with data made before levels", () => {
    const old: Manifest = { formatVersion: 1, case: "c", diagrams: [{ id: "x", title: "X", kind: "general", kindLabel: "General View", root: "X" }] };
    expect(markedNodes(old.diagrams[0]!)).toEqual([]);
    expect(pathOf(old, "x").map((l) => l.label)).toEqual(["X"]);
    expect(parentsOf(old, "x")).toEqual([]);
  });
});

describe("the title of the open diagram (#1032)", () => {
  // As the editor's `pathOf` gives it for the same cases (src/diagram/inside.test.ts): an element with two diagrams lists both, the open one is the last level.
  const two: Manifest = {
    formatVersion: 1, case: "c",
    diagrams: [
      d("up", { inside: { n1: { to: ["m1"], path: [{ label: "Modeler", qualifiedName: "C::Modeler" }] } }, path: [{ label: "C", qualifiedName: "C" }], parent: [] }),
      d("cli", { inside: {}, path: [{ label: "C", to: ["up"] }, { label: "SurfaceCli" }], parent: [] }),
      d("m1", { inside: { c1: { to: ["cli"], path: [{ label: "SurfaceCli", qualifiedName: "C::Modeler::cli" }] } }, path: [{ label: "C", to: ["up"] }, { label: "Modeler", qualifiedName: "C::Modeler", to: ["m1", "m2"] }, { label: "Map: the interfaces", title: true }], parent: [{ diagram: "up" }] }),
      d("m2", { inside: {}, path: [{ label: "C", to: ["up"] }, { label: "Modeler", qualifiedName: "C::Modeler", to: ["m1", "m2"] }, { label: "Map: the behaviour", title: true }], parent: [{ diagram: "up" }] }),
    ],
  };
  it("ends with the title as the current page, and the element before it lists its diagrams, the open one included", () => {
    const p = pathOf(two, "m1");
    expect(p.map((l) => [l.label, l.button])).toEqual([["C", true], ["Modeler", true], ["Map: the interfaces", false]]);
    expect(p[1]!.to).toEqual(["m1", "m2"]);
    expect(pathOf(two, "m2").at(-1)!.label).toBe("Map: the behaviour");
  });
  it("Open Inside into one of them ends with that diagram's own title", () => {
    const p = pathOf(two, "m2", { diagram: "up", node: "n1" });
    expect(p.map((l) => [l.label, l.button])).toEqual([["C", true], ["Modeler", true], ["Map: the behaviour", false]]);
    expect(p[1]!.to).toEqual(["m1", "m2"]);
  });
  it("Open Inside from such a diagram keeps the title, which opens exactly that diagram", () => {
    const p = pathOf(two, "cli", { diagram: "m1", node: "c1", parent: { diagram: "up", node: "n1" } });
    expect(p.map((l) => l.label)).toEqual(["C", "Modeler", "Map: the interfaces", "SurfaceCli"]);
    expect(p[2]).toMatchObject({ button: true, to: ["m1"], node: "c1" });
  });
});
