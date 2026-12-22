import { describe, expect, it } from "vitest";
import { OpenDocumentSync, type OpenText, type SyncHost } from "./sync-open-documents.js";

const URI = "file:///a/m.sysml";

/** One open document over one file. `watcher` false: VS Code never reloads it. The clock moves with `sleep` and `tick`. */
function fake(initial: string, opts: { dirty?: boolean; watcher?: boolean } = {}) {
  const s = { buffer: initial, dirty: opts.dirty ?? false, disk: initial as string | undefined, now: 100_000, mtime: 1, reads: 0, settles: 0, watcher: opts.watcher ?? true, onSleep: undefined as (() => void) | undefined };
  const doc: OpenText = { uri: URI, path: "/a/m.sysml", get isDirty() { return s.dirty; }, text: () => s.buffer };
  const host: SyncHost = {
    documents: () => [doc],
    stat: async () => (s.disk === undefined ? undefined : { mtimeMs: s.mtime, ctimeMs: s.mtime, size: s.disk.length }),
    readFile: async () => { s.reads++; return s.disk; },
    settle: async () => { s.settles++; },
    sleep: async (ms) => { s.now += ms; s.onSleep?.(); if (s.watcher && !s.dirty && s.disk !== undefined) s.buffer = s.disk.replace(/^\uFEFF/, ""); },
    now: () => s.now,
  };
  return { s, doc, host, sync: new OpenDocumentSync(host) };
}
type S = ReturnType<typeof fake>["s"];
const outside = (s: S, text: string) => { s.disk = text; s.now += 10; s.mtime = s.now; };
const later = (s: S) => { s.now += 60_000; };

describe("OpenDocumentSync", () => {
  it("waits for the reload of a clean document whose file changed, then settles", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    outside(s, "package P;");
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [URI] });
    expect(s.buffer).toBe("package P;");
    expect(s.settles).toBe(1);
  });
  it("refuses, on every call, when VS Code does not reload the file", async () => {
    const { s, doc, sync } = fake("a", { watcher: false });
    await sync.noteOpened(doc);
    outside(s, "b");
    for (let i = 0; i < 2; i++) {
      const r = await sync.sync();
      expect(r.ok ? "" : r.reason).toMatch(/m\.sysml.*did not reload/);
    }
    expect(s.buffer).toBe("a");
  });
  it("makes parallel calls wait for the same reload", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    outside(s, "b");
    const rs = await Promise.all([sync.sync().then((r) => [r.ok, s.buffer]), sync.sync().then((r) => [r.ok, s.buffer])]);
    expect(rs).toEqual([[true, "b"], [true, "b"]]);
  });
  it("follows a file that is written again while it waits", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    outside(s, "b");
    let n = 0;
    s.onSleep = () => { if (n++ === 0) { s.buffer = "b"; outside(s, "c"); s.watcher = false; } else s.watcher = true; };
    expect((await sync.sync()).ok).toBe(true);
    expect(s.buffer).toBe("c");
  });
  it("keeps text typed while it waits and reports the conflict", async () => {
    const { s, doc, sync } = fake("a", { watcher: false });
    await sync.noteOpened(doc);
    outside(s, "b");
    s.onSleep = () => { s.dirty = true; s.buffer = "a typed"; };
    const r = await sync.sync();
    expect(r.ok && r.conflicts).toEqual([{ uri: URI, path: "/a/m.sysml" }]);
    expect(s.buffer).toBe("a typed");
  });
  it("sees a second write with the same size within one clock tick", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    outside(s, "b");
    await sync.sync();
    s.disk = "c"; // same mtime, same size
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [URI] });
    expect(s.buffer).toBe("c");
  });
  it("does not read an unchanged file again", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    later(s);
    await sync.sync();
    const reads = s.reads;
    await sync.sync();
    expect(s.reads).toBe(reads);
  });
  it("detects a document that was already stale when it was noted", async () => {
    const { s, doc, sync } = fake("a");
    outside(s, "b");
    await sync.noteOpened(doc);
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [URI] });
  });

  it("leaves a dirty document alone when the file did not change, or was only touched", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    s.dirty = true; s.buffer = "typing";
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
    outside(s, "a");
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
    expect(s.buffer).toBe("typing");
  });
  it("does not take the user's own save for an outside change, also when typing went on during the save", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    s.buffer = "ab more"; outside(s, "ab");
    await sync.noteSaved(doc);
    s.dirty = true;
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
  });
  it("does not refuse typing on top of a reload VS Code made by itself", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    outside(s, "b"); s.buffer = "b";
    void sync.noteChanged(doc);
    s.dirty = true; s.buffer = "b typed";
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
  });
  it("does not take a keystroke whose dirty flag lags for a reload", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    s.buffer = "ax";
    await sync.noteChanged(doc);
    s.dirty = true;
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
  });
  it("does not refuse while a save is under way", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    s.dirty = true; s.buffer = "saved"; outside(s, "sav");
    s.onSleep = () => { s.disk = "saved"; s.dirty = false; };
    expect((await sync.sync()).ok).toBe(true);
  });
  it("reports a dirty document whose file changed as a conflict, on every call, and keeps its text", async () => {
    const { s, doc, sync } = fake("a");
    await sync.noteOpened(doc);
    s.dirty = true; s.buffer = "typing";
    outside(s, "other");
    for (let i = 0; i < 2; i++) {
      const r = await sync.sync();
      expect(r.ok && r.conflicts).toEqual([{ uri: URI, path: "/a/m.sysml" }]);
    }
    expect(s.buffer).toBe("typing");
  });
  it("still answers when the edit queue is blocked by a prompt", async () => {
    const { s, doc, host, sync } = fake("a");
    host.idle = () => new Promise(() => {});
    await sync.noteOpened(doc);
    s.dirty = true; s.buffer = "typing"; outside(s, "other");
    expect((await sync.sync()).ok && true).toBe(true);
  });
  it("allows a document restored with unsaved text until its file changes", async () => {
    const { s, doc, sync } = fake("a", { dirty: true });
    s.buffer = "restored";
    await sync.noteOpened(doc);
    expect((await sync.sync()).ok).toBe(true);
    outside(s, "other");
    const r = await sync.sync();
    expect(r.ok && r.conflicts?.length).toBe(1);
  });

  it("compares a file that is not UTF-8 by its bytes (#892)", async () => {
    const { s, doc, host, sync } = fake("a");
    let bytes = "h1";
    host.readFile = async () => undefined;
    host.hashFile = async () => bytes;
    await sync.noteOpened(doc);
    s.dirty = true; s.buffer = "typing";
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
    bytes = "h2"; outside(s, "x");
    const r = await sync.sync();
    expect(r.ok && r.conflicts).toEqual([{ uri: URI, path: "/a/m.sysml" }]);
  });
  it("reports a dirty file it cannot compare", async () => {
    const { s, doc, host, sync } = fake("a");
    await sync.noteOpened(doc);
    host.readFile = async () => undefined;
    s.dirty = true; s.buffer = "typing"; outside(s, "x");
    const r = await sync.sync();
    expect(r.ok && r.notComparable).toEqual(["m.sysml"]);
  });

  it("skips a missing file and compares without the BOM and line endings", async () => {
    const { s, doc, sync } = fake("a\r\nb");
    await sync.noteOpened(doc);
    outside(s, "\uFEFFa\nb");
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
    s.disk = undefined;
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
  });
});
