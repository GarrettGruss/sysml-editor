import { describe, expect, it } from "vitest";
import { treeHandlesOf } from "./protocol.js";

describe("a drop from the Model tree onto a diagram", () => {
  it("reads the row handles VS Code gives a webview, and nothing from other text", () => {
    const row = "1/file:///w/lib/core.sysml|package:Core:0/part%20def:Leg:0";
    expect(treeHandlesOf(JSON.stringify({ id: "sysmlModel", itemHandles: [row] }))).toEqual([row]);
    for (const bad of ["", "x", "null", "{}", JSON.stringify({ itemHandles: "a" })]) expect(treeHandlesOf(bad)).toEqual([]);
    expect(treeHandlesOf(JSON.stringify({ itemHandles: [1, "a"] }))).toEqual(["a"]);
  });
});
