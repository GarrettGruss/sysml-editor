import { describe, expect, test, vi } from "vitest";

vi.mock("vscode", () => ({ workspace: { textDocuments: [] }, Uri: { parse: (s: string) => s } }));

import type { ModelReader } from "../shared/model/reader.js";
import { VsCodeModelHost } from "./vscode-host.js";

describe("VsCodeModelHost.sync with a server reader", () => {
  test("waits for the reader to settle and never touches the TypeScript index", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let settledCalls = 0;
    const reader = { settled: () => (settledCalls++, gate) } as unknown as ModelReader;
    const model = { index: {} } as never;
    const host = new VsCodeModelHost(model, {} as never, {} as never, () => {}, undefined, reader);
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
