import { describe, expect, it } from "vitest";
import { compartmentLabel, relatePair } from "./menu.js";

describe("compartmentLabel", () => {
  it("reads Hide when shown and Show when hidden", () => {
    expect(compartmentLabel("ports", true)).toBe("Hide Ports");
    expect(compartmentLabel("doc", false)).toBe("Show Description");
  });
});

describe("relatePair", () => {
  const all = () => true;
  it("offers Create Relationship only for exactly two resolved selected nodes", () => {
    expect(relatePair(["a", "b"], "b", all)).toEqual({ sourceId: "a", targetId: "b" });
    expect(relatePair(["a"], "a", all)).toBeUndefined();
    expect(relatePair(["a", "b", "c"], "a", all)).toBeUndefined();
    expect(relatePair(["a", "b"], "c", all)).toBeUndefined();
    expect(relatePair(["a", "b"], "a", (x) => x !== "b")).toBeUndefined();
  });
});
