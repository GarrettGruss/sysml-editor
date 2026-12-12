import { describe, expect, it } from "vitest";
import { mayIndex, stillPresent } from "./gone-file.js";

describe("stillPresent", () => {
  it("drops scanned files whose folder was deleted while the batch was read", () => {
    const entries: [string, string][] = [["file:///w/keep.sysml", "a"], ["file:///w/gone/x.sysml", "b"]];
    expect(stillPresent(entries, (k) => !k.includes("/gone/"))).toEqual([["file:///w/keep.sysml", "a"]]);
  });
});

describe("mayIndex", () => {
  it("keeps a file that is still on disk", () => {
    expect(mayIndex({ scheme: "file", dirtyOpen: false, exists: () => true })).toBe(true);
  });
  it("drops a read that lands after the file (or its folder) was deleted", () => {
    expect(mayIndex({ scheme: "file", dirtyOpen: false, exists: () => false })).toBe(false);
  });
  it("keeps unsaved editor text of a deleted file", () => {
    expect(mayIndex({ scheme: "file", dirtyOpen: true, exists: () => false })).toBe(true);
  });
  it("does not check the disk for other schemes", () => {
    let asked = false;
    expect(mayIndex({ scheme: "untitled", dirtyOpen: false, exists: () => (asked = true) })).toBe(true);
    expect(asked).toBe(false);
  });
});
