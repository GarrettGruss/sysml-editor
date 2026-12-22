import { describe, expect, test } from "vitest";
import { DiskChangeNotice, groupText, noticeText, REPEAT_MS, type DiskChoice, type DiskGroupChoice, type DiskNoticeHost } from "./disk-change-notice.js";
import type { OpenText } from "./sync-open-documents.js";

const A = "file:///w/a.sysml";
const tick = () => new Promise<void>((r) => setTimeout(r, 0));

/** `choices` are the answers to the notices in order; "open" leaves one open. */
function make(over: Partial<{ dirty: boolean; conflict: boolean | boolean[]; auto: boolean; sig: string | undefined; choices: (DiskChoice | "open" | undefined)[]; group: DiskGroupChoice }> = {}) {
  const o = { dirty: true, conflict: true as boolean | boolean[], auto: false, sig: "1" as string | undefined, choices: [] as (DiskChoice | "open" | undefined)[], ...over };
  const calls: string[] = [];
  const waits: { ms: number; go: () => void }[] = [];
  const clock = { now: 1000 };
  const answer: { go?: (c: DiskChoice | undefined) => void } = {};
  const host: DiskNoticeHost = {
    document: (uri): OpenText => ({ uri, path: uri.slice("file://".length), get isDirty() { return o.dirty; }, text: () => "x" }),
    inConflict: async () => (Array.isArray(o.conflict) ? o.conflict.shift() ?? false : o.conflict),
    diskSignature: async () => o.sig,
    autoSaves: () => o.auto,
    idle: async () => undefined,
    show: (t, again) => {
      calls.push(`show${again ? " again" : ""}:${t}`);
      const c = o.choices.shift();
      return c === "open" ? new Promise((r) => { answer.go = r; }) : Promise.resolve(c);
    },
    showGroup: async (t) => { calls.push("group:" + t); return o.group; },
    compare: async (d) => void calls.push("compare " + d.path),
    useDisk: async (d) => void calls.push("disk " + d.path),
    sleep: (ms) => (ms > 5000 ? new Promise((go) => { waits.push({ ms, go }); }) : tick()),
    now: () => clock.now,
  };
  const n = new DiskChangeNotice(host);
  return { o, calls, n, waits, clock, answer, changed: async (...uris: string[]) => { await Promise.all((uris.length ? uris : [A]).map((u) => n.changed(u))); await tick(); await tick(); } };
}
const SHOWN = `show:${noticeText("a.sysml")}`;

describe("disk change notice (#983)", () => {
  test("names the file once per change", async () => {
    const { o, calls, changed } = make();
    await changed();
    await changed();
    expect(calls).toEqual([SHOWN]);
    o.sig = "2";
    await changed();
    expect(calls).toEqual([SHOWN, SHOWN]);
  });
  test("a save or close makes the next change new, and so does a file that went back to its old content", async () => {
    const { o, calls, n, changed } = make();
    await changed();
    n.forget(A);
    await changed();
    expect(calls).toHaveLength(2);
    o.conflict = false;
    await changed();
    o.conflict = true;
    await changed();
    expect(calls).toHaveLength(3);
  });
  test("nothing for the same content, a clean document, a file saved automatically, a deleted file, or a save that arrives late", async () => {
    for (const o of [{ conflict: false }, { dirty: false }, { auto: true }, { sig: undefined }, { conflict: [true, false] }]) {
      const { calls, changed } = make(o);
      await changed();
      expect(calls).toEqual([]);
    }
  });
  test("files changed together share one notice; Review shows them one after the other", async () => {
    const uris = Array.from({ length: 30 }, (_, i) => `file:///w/f${i}.sysml`);
    const { calls, changed } = make();
    await changed(...uris);
    expect(calls).toEqual(["group:30 files were changed on disk and have unsaved edits here: f0.sysml, f1.sysml, f2.sysml and 27 more."]);
    await changed(...uris);
    expect(calls).toHaveLength(1);
    const two = make({ group: "review", choices: ["use-disk", "keep-mine"] });
    await two.changed(A, "file:///w/b.sysml");
    expect(two.calls).toEqual([`group:${groupText(["a.sysml", "b.sysml"])}`, `show again:${noticeText("a.sysml")}`, "disk /w/a.sysml", `show again:${noticeText("b.sysml")}`]);
  });
  test("Compare offers the choice again; Keep Mine does nothing and a second change is told", async () => {
    const { o, calls, changed } = make({ choices: ["compare", "keep-mine"] });
    await changed();
    expect(calls).toEqual([SHOWN, "compare /w/a.sysml", `show again:${noticeText("a.sysml")}`]);
    o.sig = "2";
    await changed();
    expect(calls).toHaveLength(4);
  });
  test("while a notice is open another file is still told, and the same file only after a while", async () => {
    const { o, calls, changed, waits, clock } = make({ choices: ["open"] });
    await changed();
    await changed("file:///w/b.sysml");
    expect(calls).toEqual([SHOWN, `show:${noticeText("b.sysml")}`]);
    o.sig = "2";
    await changed();
    expect(calls).toHaveLength(2);
    expect(waits.map((w) => w.ms)).toEqual([REPEAT_MS]);
    clock.now += REPEAT_MS;
    waits[0]!.go();
    for (let i = 0; i < 6; i++) await tick();
    expect(calls).toHaveLength(3);
  });
  test("a choice made after the file was saved or reverted does nothing", async () => {
    const { o, calls, changed, answer } = make({ choices: ["open"] });
    await changed();
    o.dirty = false;
    answer.go!("use-disk");
    await tick();
    expect(calls).toEqual([SHOWN]);
  });
});
