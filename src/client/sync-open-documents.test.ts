import { describe, expect, it } from "vitest";
import { OpenDocumentSync, type SyncHost } from "./sync-open-documents.js";

function fake(initial: string, dirty = false) {
  const s = { buffer: initial, dirty, disk: initial as string | undefined, mtime: 1, reloads: 0, settles: 0, autoReload: true };
  const host: SyncHost = {
    documents: () => [{ uri: "file:///a/m.sysml", path: "/a/m.sysml", isDirty: s.dirty, text: () => s.buffer }],
    stat: async () => (s.disk === undefined ? undefined : { mtimeMs: s.mtime, size: s.disk.length }),
    readFile: async () => s.disk,
    reload: async () => { s.reloads++; s.buffer = (s.disk ?? "").replace(/^\uFEFF/, ""); },
    settle: async () => { s.settles++; },
    sleep: async () => { if (s.autoReload && !s.dirty && s.disk !== undefined) s.buffer = s.disk.replace(/^\uFEFF/, ""); },
  };
  return { s, host };
}
const outside = (s: ReturnType<typeof fake>["s"], text: string) => { s.disk = text; s.mtime++; };

describe("OpenDocumentSync", () => {
  it("waits for the reload of a clean document whose file changed, then settles", async () => {
    const { s, host } = fake("a");
    const sync = new OpenDocumentSync(host);
    await sync.noteSaved("file:///a/m.sysml", "/a/m.sysml");
    outside(s, "package P;");
    const r = await sync.sync();
    expect(r).toEqual({ ok: true, reloaded: ["file:///a/m.sysml"] });
    expect(s.buffer).toBe("package P;");
    expect(s.settles).toBe(1);
    expect(s.reloads).toBe(0);
  });
  it("asks VS Code to reload when its own reload does not come", async () => {
    const { s, host } = fake("a");
    s.autoReload = false;
    const sync = new OpenDocumentSync(host);
    await sync.noteSaved("file:///a/m.sysml", "/a/m.sysml");
    outside(s, "b");
    expect((await sync.sync()).ok).toBe(true);
    expect(s.reloads).toBe(1);
  });
  it("leaves a dirty document alone when the file did not change", async () => {
    const { s, host } = fake("a");
    const sync = new OpenDocumentSync(host);
    await sync.noteSaved("file:///a/m.sysml", "/a/m.sysml");
    s.dirty = true; s.buffer = "typing";
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
    expect(s.buffer).toBe("typing");
  });
  it("refuses a dirty document whose file changed, naming the file and the way out", async () => {
    const { s, host } = fake("a");
    const sync = new OpenDocumentSync(host);
    await sync.noteSaved("file:///a/m.sysml", "/a/m.sysml");
    s.dirty = true; s.buffer = "typing";
    outside(s, "other");
    const r = await sync.sync();
    expect(r.ok).toBe(false);
    expect(r.ok ? "" : r.reason).toMatch(/m\.sysml.*unsaved changes.*changed on disk.*nothing was changed.*Revert/s);
    expect(s.buffer).toBe("typing");
  });
  it("skips a missing file and ignores a different mtime with the same text", async () => {
    const { s, host } = fake("a");
    const sync = new OpenDocumentSync(host);
    await sync.noteSaved("file:///a/m.sysml", "/a/m.sysml");
    outside(s, "a");
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
    s.disk = undefined;
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
  });
  it("compares without the BOM and with the document's line endings", async () => {
    const { s, host } = fake("a\r\nb");
    const sync = new OpenDocumentSync(host);
    await sync.noteSaved("file:///a/m.sysml", "/a/m.sysml");
    outside(s, "\uFEFFa\nb");
    expect(await sync.sync()).toEqual({ ok: true, reloaded: [] });
    expect(s.reloads).toBe(0);
  });
});
