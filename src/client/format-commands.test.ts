import { describe, expect, it } from "vitest";
import { chooseRoot, formatProject, listUnformatted, summaryMessage, type FormatHost, type FormatReply } from "./format-commands.js";

const reply: FormatReply = {
  checked: 5,
  files: [
    { uri: "file:///a.sysml", file: "a.sysml", dirty: false, version: null, edits: [] },
    { uri: "file:///b.sysml", file: "b.sysml", dirty: true, version: 3, edits: [] },
    { uri: "file:///c.sysml", file: "c.sysml", dirty: false, version: 7, edits: [] },
  ],
  skipped: [{ uri: "file:///d.sysml", file: "d.sysml", error: "1:1 syntax error" }],
};

function host(versions: Record<string, number>, refuse: string[] = []) {
  const calls: string[] = [];
  const h: FormatHost = {
    request: async () => reply,
    versionOf: (u) => versions[u],
    isDirty: (u) => u === "file:///b.sysml",
    apply: async (u) => (calls.push(`apply ${u}`), !refuse.includes(u)),
    save: async (u) => void calls.push(`save ${u}`),
  };
  return { h, calls };
}

describe("formatProject", () => {
  it("saves clean files, leaves files with earlier unsaved edits unsaved, refuses stale versions", async () => {
    const { h, calls } = host({ "file:///b.sysml": 3, "file:///c.sysml": 8 });
    const s = await formatProject("/p", h);
    expect(calls).toEqual(["apply file:///a.sysml", "save file:///a.sysml", "apply file:///b.sysml"]);
    expect(s.changed).toEqual(["a.sysml", "b.sysml"]);
    expect(s.unsaved).toEqual(["b.sysml"]);
    expect(s.skipped.map((k) => k.file)).toEqual(["d.sysml", "c.sysml"]);
    expect(s.unchanged).toBe(1);
    expect(summaryMessage(s)).toContain("Formatted 2 of 5 files");
  });
  it("refuses a closed file that has been opened since", async () => {
    const { h, calls } = host({ "file:///a.sysml": 1, "file:///b.sysml": 3, "file:///c.sysml": 7 });
    const s = await formatProject("/p", h);
    expect(calls).not.toContain("apply file:///a.sysml");
    expect(s.skipped.some((k) => k.file === "a.sysml")).toBe(true);
  });
  it("counts the files already formatted and the ones the editor refused", async () => {
    const { h } = host({ "file:///b.sysml": 3, "file:///c.sysml": 7 }, ["file:///c.sysml"]);
    const s = await formatProject("/p", h);
    expect(s.unchanged).toBe(5 - 2 - 2);
    expect(summaryMessage(s)).toMatch(/1 already formatted.*2 skipped/);
  });
});

describe("listUnformatted and chooseRoot", () => {
  it("lists without applying", async () => {
    const r = await listUnformatted("/p", { request: async () => reply });
    expect(r.files.map((f) => f.file)).toEqual(["a.sysml", "b.sysml", "c.sysml"]);
    expect(r.skipped).toHaveLength(1);
  });
  it("picks the deepest root of the active file, else the only root", () => {
    expect(chooseRoot(["/w", "/w/sub"], "/w/sub/x.sysml")).toBe("/w/sub");
    expect(chooseRoot(["/w", "/o"], "/w/x.sysml")).toBe("/w");
    expect(chooseRoot(["/w"], undefined)).toBe("/w");
    expect(chooseRoot(["/w", "/o"], undefined)).toBeUndefined();
  });
});
