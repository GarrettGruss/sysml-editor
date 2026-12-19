import { describe, expect, it } from "vitest";
import { revealTarget } from "./tree-model.js";

describe("revealTarget", () => {
  it("reveals the object the view was last handed, not an equal one built afresh", () => {
    const handed = { id: "f|package:P:0/part%20def:Vehicle:0", uri: "f" };
    const fresh = { id: handed.id, uri: "f" };
    expect(revealTarget(new Map([[handed.id, handed]]), fresh)).toBe(handed);
  });
  it("falls back to the node itself when the view was never handed its id", () => {
    const fresh = { id: "x", uri: "f" };
    expect(revealTarget(new Map(), fresh)).toBe(fresh);
  });
});
