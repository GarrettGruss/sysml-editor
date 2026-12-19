import { describe, expect, it } from "vitest";
import { serialTrigger } from "./serial.js";

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

describe("serialTrigger (Markdown preview draw passes)", () => {
  it("never starts a pass beside a running one; a trigger during a pass runs one more after it", async () => {
    const log: string[] = [];
    let release: (() => void) | undefined;
    let n = 0;
    const trigger = serialTrigger(async () => {
      const id = ++n;
      log.push(`start${id}`);
      if (id === 1) await new Promise<void>((r) => { release = r; });
      log.push(`end${id}`);
    });
    trigger();
    await tick();
    expect(log).toEqual(["start1"]);
    // The window's load event and a body change arrive while the first pass is laying out.
    trigger(); trigger();
    await tick();
    expect(log).toEqual(["start1"]);
    release!();
    await tick(); await tick();
    expect(log).toEqual(["start1", "end1", "start2", "end2"]);
  });

  it("coalesces triggers before a pass starts and survives a failing pass", async () => {
    let runs = 0;
    const trigger = serialTrigger(async () => { runs++; throw new Error("draw failed"); });
    trigger(); trigger(); trigger();
    await tick(); await tick();
    expect(runs).toBe(1);
    trigger();
    await tick(); await tick();
    expect(runs).toBe(2);
  });
});
