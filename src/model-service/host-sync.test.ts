import { describe, expect, test, vi } from "vitest";

const disk = new Map<string, Uint8Array>();
const docs: { uri: string; isDirty: boolean; isClosed: boolean; getText(): string }[] = [];
vi.mock("vscode", () => ({
  workspace: {
    get textDocuments() {
      return docs;
    },
    fs: {
      readFile: async (u: { toString(): string }) => {
        const b = disk.get(u.toString());
        if (!b) throw new Error("not found");
        return b;
      },
    },
  },
  Uri: { parse: (s: string) => ({ path: s.slice("file://".length), toString: () => s }) },
}));
vi.mock("../uri-key.js", () => ({ uriKey: (u: unknown) => String(u) }));
vi.mock("../diagram/write-uri.js", () => ({ writeExistingDiagramFile: async (u: unknown, b: Uint8Array) => { disk.set(String(u), b); return true; } }));

import type { ModelReader } from "../shared/model/reader.js";
import { VsCodeModelHost } from "./vscode-host.js";

describe("VsCodeModelHost.sync with a server reader", () => {
  test("waits for the reader to settle and never touches the TypeScript index", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let settledCalls = 0;
    const reader = { settled: () => (settledCalls++, gate) } as unknown as ModelReader;
    const host = new VsCodeModelHost({} as never, {} as never, () => {}, undefined, reader);
    let done = false;
    const p = host.sync().then(() => (done = true));
    await Promise.resolve();
    expect(done).toBe(false);
    release();
    await p;
    expect(settledCalls).toBe(1);
    expect(done).toBe(true);
  });
});

describe("VsCodeModelHost and diagrams.toml", () => {
  const uri = "file:///w/sub/diagrams.toml";
  const put = (t: string) => disk.set(uri, new TextEncoder().encode(t));
  const indexed: string[] = [];
  const files = { lists: async () => [uri], index: { set: (u: string) => indexed.push(u), allUris: () => indexed }, ready: Promise.resolve() };
  const host = new VsCodeModelHost({ openDocument: () => undefined } as never, files as never, () => {}, undefined, {} as never);

  test("a write and its undo keep the text exactly, with the list closed or open, and the list is not indexed as a diagram", async () => {
    const before = "\uFEFF# mine\r\nroot = \"A\"";
    const after = before.replace("A", "B");
    put(before);
    expect(await host.diagramLists()).toEqual([{ uri, text: before }]);
    expect(await host.writeClosedDiagram(uri, before, after)).toBe("written");
    // An editor without unsaved changes still holds the old text until VS Code reloads the file.
    docs.push({ uri, isDirty: false, isClosed: false, getText: () => before.slice(1) });
    expect(await host.writeClosedDiagram(uri, after, before)).toBe("written");
    expect(new TextDecoder("utf-8", { ignoreBOM: true }).decode(disk.get(uri))).toBe(before);
    expect(indexed).toEqual([]);
    docs[0]!.isDirty = true;
    expect(await host.writeClosedDiagram(uri, before, after)).toBe("changed");
    docs.length = 0;
  });
});
