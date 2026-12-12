import { describe, expect, it } from "vitest";
import { mayIndex } from "./gone-file.js";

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
