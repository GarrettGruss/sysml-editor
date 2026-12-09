import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RestartPolicy, versionMatches } from "./restart-policy.js";

describe("RestartPolicy", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("backs off exponentially and gives up on the fourth crash in 60 s", () => {
    const p = new RestartPolicy();
    const d: unknown[] = [];
    for (let i = 0; i < 4; i++) {
      d.push(p.onCrash(Date.now()));
      vi.advanceTimersByTime(1000);
    }
    expect(d).toEqual([
      { action: "restart", delayMs: 500, attempt: 1 },
      { action: "restart", delayMs: 1000, attempt: 2 },
      { action: "restart", delayMs: 2000, attempt: 3 },
      { action: "giveUp", crashes: 4 },
    ]);
  });

  it("forgets crashes older than the window", () => {
    const p = new RestartPolicy();
    for (let i = 0; i < 3; i++) p.onCrash(Date.now());
    vi.advanceTimersByTime(60_001);
    expect(p.onCrash(Date.now())).toEqual({ action: "restart", delayMs: 500, attempt: 1 });
  });

  it("reset clears the count", () => {
    const p = new RestartPolicy();
    for (let i = 0; i < 3; i++) p.onCrash(Date.now());
    p.reset();
    expect(p.onCrash(Date.now()).action).toBe("restart");
  });
});

describe("versionMatches", () => {
  it("compares the last word", () => {
    expect(versionMatches("sysml 0.9.0\n", "0.9.0")).toBe(true);
    expect(versionMatches("sysml 0.8.1", "0.9.0")).toBe(false);
  });
});
