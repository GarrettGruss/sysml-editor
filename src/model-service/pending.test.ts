import { describe, expect, test } from "vitest";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";

describe("ModelService.pendingOperations", () => {
  test("names the queued and running operations by their method, and is empty once they finish", async () => {
    const host = new FakeHost();
    await host.addDocument("file:///w/m.sysml", "package P { part def A; }");
    const svc = new ModelService(host);
    expect(svc.pendingOperations()).toEqual([]);
    const a = host.index.findByQualifiedName("P::A")[0]!;
    const run = svc.rename({ element: a }, "B");
    const queued = svc.pendingOperations();
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatch(/^rename \(\d+ ms\)$/);
    await run;
    // The entry is dropped after the queue moves on.
    await Promise.resolve();
    await Promise.resolve();
    expect(svc.pendingOperations()).toEqual([]);
  });
});
