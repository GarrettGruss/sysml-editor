import { describe, expect, it } from "vitest";
import { hashText } from "../shared/edit/hash.js";
import { chooseRoot, formatProject, listUnformatted, NO_FILES, summaryMessage, type FormatHost, type FormatReply, type FormatSummary } from "./format-commands.js";

const uri = (n: string) => `file:///${n}.sysml`;
const reply: FormatReply = {
  checked: 5,
  files: ["a", "b", "c"].map((n) => ({ uri: uri(n), file: `${n}.sysml`, hash: hashText(`text\n${n}`), edits: [] })),
  skipped: [{ uri: uri("d"), file: "d.sysml", error: "1:1: syntax error" }],
};

function host(o: { texts?: Record<string, string | undefined>; readOnly?: string; refuse?: boolean; saveFails?: string } = {}) {
  const calls: string[] = [];
  const h: FormatHost = {
    request: async () => reply,
    text: async (u) => (o.texts && u in o.texts ? o.texts[u] : `text\r\n${u.slice(8, 9)}`),
    writable: async (u) => u !== o.readOnly,
    isDirty: (u) => u === uri("b"),
    apply: async (fs) => (calls.push(`apply ${fs.map((f) => f.uri.slice(8, 9)).join(" ")}`), !o.refuse),
    save: async (u) => (calls.push(`save ${u.slice(8, 9)}`), u !== o.saveFails),
  };
  return { h, calls };
}

describe("formatProject", () => {
  it("applies one edit for all files, then saves the ones without earlier unsaved edits", async () => {
    const { h, calls } = host();
    const s = await formatProject("/p", h);
    expect(calls).toEqual(["apply a b c", "save a", "save c"]);
    expect(s).toMatchObject({ changed: ["a.sysml", "b.sysml", "c.sysml"], unsaved: ["b.sysml"], unchanged: 1, saveFailed: [] });
    expect(summaryMessage(s)).toBe("Formatted 3 of 5 files; 1 already formatted. Not saved, because of earlier unsaved edits: b.sysml. Skipped 1 file: d.sysml (1:1: syntax error).");
  });
  it("skips a changed, a read-only and a missing file and still formats the others", async () => {
    const changed = host({ texts: { [uri("a")]: "typed on", [uri("b")]: undefined }, readOnly: uri("c") });
    const none = await formatProject("/p", changed.h);
    expect(changed.calls).toEqual([]);
    expect(none.skipped.map((k) => [k.file, k.reason])).toEqual([
      ["d.sysml", "1:1: syntax error"],
      ["b.sysml", "the file could not be opened"],
      ["c.sysml", "the file is read-only"],
      ["a.sysml", "the file changed while formatting"],
    ]);
    const { h, calls } = host({ readOnly: uri("a") });
    expect((await formatProject("/p", h)).changed).toEqual(["b.sysml", "c.sysml"]);
    expect(calls).toEqual(["apply b c", "save c"]);
  });
  it("saves nothing and says so when the editor refuses the edit", async () => {
    const { h, calls } = host({ refuse: true });
    await expect(formatProject("/p", h)).rejects.toThrow("no file was changed");
    expect(calls).toEqual(["apply a b c"]);
  });
  it("goes on after a save that fails", async () => {
    const { h, calls } = host({ saveFails: uri("a") });
    const s = await formatProject("/p", h);
    expect(calls).toContain("save c");
    expect(summaryMessage(s)).toContain("Could not be saved: a.sysml.");
  });
});

describe("summaryMessage", () => {
  const s: FormatSummary = { checked: 12, changed: [], unchanged: 12, skipped: [], unsaved: [], saveFailed: [] };
  it("has words for nothing to do and stays short with many skipped files", () => {
    expect(summaryMessage(s)).toBe("All 12 files are already formatted.");
    expect(summaryMessage({ ...s, checked: 0, unchanged: 0 })).toBe(NO_FILES);
    expect(summaryMessage({ ...s, changed: ["a", "b", "c"], unchanged: 9 })).toBe("Formatted 3 of 12 files; 9 already formatted.");
    const many = Array.from({ length: 12 }, (_, i) => ({ file: `f${i}`, reason: "x" }));
    expect(summaryMessage({ ...s, unchanged: 0, skipped: many })).toBe("Formatted 0 of 12 files. Skipped 12 files: f0 (x); f1 (x); f2 (x); and 9 more.");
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
