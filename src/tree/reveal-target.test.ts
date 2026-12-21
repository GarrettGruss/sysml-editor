import { describe, expect, it } from "vitest";
import { keepIdentity, revealTarget } from "./tree-model.js";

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

describe("keepIdentity", () => {
  it("hands out the same object for an id across fetches, with the new fields", () => {
    const handed = new Map<string, { id: string; label?: string; extra?: number }>();
    const [a] = keepIdentity(handed, [{ id: "a", label: "old", extra: 1 }]);
    const [b] = keepIdentity(handed, [{ id: "a", label: "new" }]);
    expect(b).toBe(a);
    expect(b).toEqual({ id: "a", label: "new" });
    expect(handed.get("a")).toBe(a);
  });
  it("records a new id as it is", () => {
    const handed = new Map<string, { id: string }>();
    const k = { id: "x" };
    expect(keepIdentity(handed, [k])[0]).toBe(k);
    expect(handed.get("x")).toBe(k);
  });
});
