import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Supervisor, type ServerHandle } from "./supervisor.js";

function setup(startImpl: () => Promise<void> = () => Promise.resolve()) {
  const handles: { h: ServerHandle; closed: () => void; disposed: boolean }[] = [];
  const gaveUp: number[] = [];
  const sup = new Supervisor({
    create: (closed) => {
      const rec = { closed, disposed: false } as { h: ServerHandle; closed: () => void; disposed: boolean };
      rec.h = { start: startImpl, stop: () => Promise.resolve(), dispose: () => void (rec.disposed = true) };
      handles.push(rec);
      return rec.h;
    },
    onState: () => undefined,
    onGiveUp: (n) => gaveUp.push(n),
    log: () => undefined,
    now: () => Date.now(),
  });
  return { sup, handles, gaveUp };
}
const live = (hs: { disposed: boolean }[]): number => hs.filter((h) => !h.disposed).length;

describe("Supervisor", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("a failed start counts one crash and schedules one timer", async () => {
    const { sup, handles } = setup(() => Promise.reject(new Error("boom")));
    sup.start();
    await vi.advanceTimersByTimeAsync(0);
    handles[0]!.closed(); // a late close event from the same failed client
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(500);
    expect(handles.length).toBe(2);
    expect(sup.restarts).toBe(1);
  });

  it("restarts do not accumulate live handles (watchers)", async () => {
    const { sup, handles } = setup();
    sup.start();
    await vi.advanceTimersByTimeAsync(0);
    for (let i = 0; i < 3; i++) {
      handles.at(-1)!.closed();
      await vi.advanceTimersByTimeAsync(5000);
    }
    expect(handles.length).toBe(4);
    expect(live(handles)).toBe(1);
  });

  it("restart() while running leaves exactly one client", async () => {
    const { sup, handles } = setup();
    sup.start();
    await vi.advanceTimersByTimeAsync(0);
    sup.restart();
    sup.restart();
    await vi.advanceTimersByTimeAsync(0);
    expect(live(handles)).toBe(1);
    expect(sup.state).toBe("running");
  });

  it("gives up on the fourth crash", async () => {
    const { sup, handles, gaveUp } = setup();
    sup.start();
    await vi.advanceTimersByTimeAsync(0);
    for (let i = 0; i < 4; i++) {
      handles.at(-1)!.closed();
      await vi.advanceTimersByTimeAsync(3000);
    }
    expect(gaveUp).toEqual([4]);
    expect(sup.state).toBe("failed");
    expect(live(handles)).toBe(0);
  });
});
