import { describe, expect, it } from "vitest";
import { lastSegment, movedTo } from "./focus.js";

describe("following a requirement that moved", () => {
  const before = new Set(["P::a", "P::b", "P::b::c"]);
  it("finds the new qualified name after a nest, and the old one after it is undone", () => {
    const nested = new Set(["P::a", "P::a::b", "P::a::b::c"]);
    expect(movedTo("P::b", before, nested)).toBe("P::a::b");
    expect(movedTo("P::b::c", before, nested)).toBe("P::a::b::c");
    expect(movedTo("P::a::b", nested, before)).toBe("P::b");
    expect(movedTo("P::a", before, nested)).toBe("P::a");
  });
  it("gives nothing for a deleted or renamed requirement, or when two could be meant", () => {
    expect(movedTo("P::b", before, new Set(["P::a"]))).toBeUndefined();
    expect(movedTo("P::b", before, new Set(["P::a", "P::x"]))).toBeUndefined();
    expect(movedTo("P::b", before, new Set(["P::a", "P::a::b", "P::q::b"]))).toBeUndefined();
  });
  it("reads the last segment of a quoted name", () => {
    expect(lastSegment("P::'a::b c'")).toBe("'a::b c'");
    expect(lastSegment("P")).toBe("P");
  });
});
