import { describe, expect, it } from "vitest";
import { cleanBefore, editedUris, saveRenamed } from "./rename-save.js";

describe("rename save (#746)", () => {
  it("lists the files of a workspace edit", () => {
    expect(editedUris({ changes: { "file:///a.sysml": [] }, documentChanges: [{ textDocument: { uri: "file:///b.sysml" } }] }).sort()).toEqual(["file:///a.sysml", "file:///b.sysml"]);
    expect(editedUris(null)).toEqual([]);
  });
  it("saves the files the rename changed and leaves files with earlier unsaved edits", async () => {
    const dirty = new Set(["file:///user.sysml"]);
    const uris = ["file:///a.sysml", "file:///user.sysml"];
    const clean = cleanBefore(uris, { isDirty: (u) => dirty.has(u) });
    expect(clean).toEqual(["file:///a.sysml"]);
    dirty.add("file:///a.sysml"); // the rename applied
    const saved: string[] = [];
    const out = await saveRenamed(clean, { isDirty: (u) => dirty.has(u), save: async (u) => { dirty.delete(u); saved.push(u); } });
    expect(out).toEqual(["file:///a.sysml"]);
    expect(dirty.has("file:///user.sysml")).toBe(true);
  });
  it("skips a clean file", async () => {
    expect(await saveRenamed(["file:///x.sysml"], { isDirty: () => false, save: async () => { throw new Error("no"); } })).toEqual([]);
  });
});
