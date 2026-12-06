import { describe, expect, it, vi } from "vitest";
import { SpecCache } from "./spec-cache.js";

const P = [{ line: 0, column: 0, endLine: 0, endColumn: 1, severity: "error" as const, message: "x" }];
describe("SpecCache", () => {
  it("shows the last result only while the text is unchanged", () => {
    const c = new SpecCache();
    c.refresh("u", "a", 1, () => P);
    expect(c.current("u", "a")).toEqual(P);
    expect(c.current("u", "b")).toEqual([]);
  });
  it("does not recompute an unchanged file at the same revision, and does when either moved", () => {
    const c = new SpecCache();
    const f = vi.fn(() => P);
    c.refresh("u", "a", 1, f);
    c.refresh("u", "a", 1, f);
    expect(f).toHaveBeenCalledTimes(1);
    c.refresh("u", "a", 2, f);
    c.refresh("u", "b", 2, f);
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("forgets a removed document", () => {
    const c = new SpecCache();
    c.refresh("u", "a", 1, () => P);
    c.delete("u");
    expect(c.has("u")).toBe(false);
    expect(c.current("u", "a")).toEqual([]);
  });
});
