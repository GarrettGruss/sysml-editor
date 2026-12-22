import { describe, expect, test } from "vitest";
import { DiskChangeNotice, noticeText, type DiskChoice, type DiskNoticeHost } from "./disk-change-notice.js";
import type { OpenText } from "./sync-open-documents.js";

function make(over: Partial<{ dirty: boolean; conflict: boolean; auto: boolean; sig: string; choice: DiskChoice | undefined }> = {}) {
  const o = { dirty: true, conflict: true, auto: false, sig: "1", choice: undefined as DiskChoice | undefined, ...over };
  const calls: string[] = [];
  const doc: OpenText = { uri: "file:///w/a.sysml", path: "/w/a.sysml", get isDirty() { return o.dirty; }, text: () => "x" };
  const host: DiskNoticeHost = {
    document: () => doc,
    inConflict: async () => o.conflict,
    diskSignature: async () => o.sig,
    autoSaves: () => o.auto,
    show: async (t) => { calls.push("show:" + t); return o.choice; },
    compare: async () => void calls.push("compare"),
    keepMine: async () => void calls.push("keep"),
    useDisk: async () => void calls.push("disk"),
    sleep: async () => undefined,
  };
  return { o, calls, n: new DiskChangeNotice(host), uri: doc.uri };
}

describe("disk change notice (#983)", () => {
  test("names the file once per change", async () => {
    const { o, calls, n, uri } = make();
    await n.changed(uri);
    await n.changed(uri);
    expect(calls).toEqual([`show:${noticeText("a.sysml")}`]);
    o.sig = "2";
    await n.changed(uri);
    expect(calls).toHaveLength(2);
  });
  test("a save or close makes the next change new", async () => {
    const { calls, n, uri } = make();
    await n.changed(uri);
    n.forget(uri);
    await n.changed(uri);
    expect(calls).toHaveLength(2);
  });
  test("nothing for the same content, a clean document, or a file saved automatically", async () => {
    for (const o of [{ conflict: false }, { dirty: false }, { auto: true }]) {
      const { calls, n, uri } = make(o);
      await n.changed(uri);
      expect(calls).toEqual([]);
    }
  });
  test("the three buttons run their actions", async () => {
    for (const [choice, call] of [["compare", "compare"], ["keep-mine", "keep"], ["use-disk", "disk"]] as const) {
      const { calls, n, uri } = make({ choice });
      await n.changed(uri);
      expect(calls.at(-1)).toBe(call);
    }
  });
});
