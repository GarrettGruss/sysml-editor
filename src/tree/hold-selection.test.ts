import { describe, expect, it } from "vitest";
import { holdSelection } from "./hold-selection";

function sim(opts: { dropFirst: number; refreshUntil: number }) {
  let t = 0;
  let selected = false;
  let drops = opts.dropFirst;
  let reveals = 0;
  let moved = false;
  let cancelled = false;
  let sleeps = 0;
  const deps = {
    cancelled: () => cancelled,
    isSelected: () => selected,
    moved: () => moved,
    canShow: () => true,
    changedAt: () => (t < opts.refreshUntil ? t : opts.refreshUntil),
    reveal: async () => {
      reveals++;
      if (t < opts.refreshUntil || drops-- > 0) return; // dropped: no event, no error
      selected = true;
    },
    now: () => t,
    sleep: async (ms: number) => { sleeps++; t += ms; },
  };
  return { deps, reveals: () => reveals, sleeps: () => sleeps, now: () => t, moveUser: () => { moved = true; }, cancel: () => { cancelled = true; }, selected: () => selected };
}

describe("holdSelection", () => {
  it("does not reveal into a refreshing tree, then applies the reveal once it is quiet", async () => {
    const s = sim({ dropFirst: 0, refreshUntil: 2000 });
    expect(await holdSelection(s.deps)).toBe(true);
    expect(s.reveals()).toBe(1);
  });
  it("reveals again when VS Code silently dropped a reveal", async () => {
    const s = sim({ dropFirst: 2, refreshUntil: 0 });
    expect(await holdSelection(s.deps)).toBe(true);
    expect(s.reveals()).toBe(3);
  });
  it("stops when the user selected something else", async () => {
    const s = sim({ dropFirst: 99, refreshUntil: 0 });
    s.moveUser();
    expect(await holdSelection(s.deps)).toBe(false);
    expect(s.reveals()).toBe(0);
  });
  it("gives up after maxMs", async () => {
    const s = sim({ dropFirst: 999, refreshUntil: 0 });
    expect(await holdSelection({ ...s.deps, maxMs: 2000 })).toBe(false);
  });
  it("waits for a quiet period: no reveal while the tree keeps refreshing", async () => {
    const s = sim({ dropFirst: 0, refreshUntil: 1000 });
    const reveal = s.deps.reveal;
    let firstAt = -1;
    await holdSelection({ ...s.deps, reveal: async () => { if (firstAt < 0) firstAt = s.now(); await reveal(); } });
    expect(firstAt).toBeGreaterThanOrEqual(1300);
  });
  it("stops polling once the selection held through a quiet period", async () => {
    const s = sim({ dropFirst: 0, refreshUntil: 0 });
    expect(await holdSelection(s.deps)).toBe(true);
    const n = s.sleeps();
    expect(n).toBeLessThan(10);
    expect(s.reveals()).toBe(1);
  });
  it("stops when cancelled (a newer reveal superseded it, or the provider was disposed), even while selected", async () => {
    const s = sim({ dropFirst: 99, refreshUntil: 0 });
    let reveals = 0;
    const p = holdSelection({ ...s.deps, reveal: async () => { reveals++; if (reveals === 2) s.cancel(); } });
    expect(await p).toBe(false);
    expect(reveals).toBe(2);
    expect(s.now()).toBeLessThan(2000);
  });
  it("stops when the user selected elsewhere after the hold started", async () => {
    const s = sim({ dropFirst: 99, refreshUntil: 0 });
    let reveals = 0;
    expect(await holdSelection({ ...s.deps, reveal: async () => { if (++reveals === 1) s.moveUser(); } })).toBe(false);
    expect(reveals).toBe(1);
  });
  it("times out without endless reveals", async () => {
    const s = sim({ dropFirst: 999, refreshUntil: 0 });
    expect(await holdSelection(s.deps)).toBe(false);
    expect(s.now()).toBeLessThanOrEqual(10100);
    expect(s.reveals()).toBeLessThanOrEqual(34);
  });
  it("refreshes once when reveals resolve without ever selecting, then reveals again", async () => {
    let t = 0;
    let stale = true;
    let selected = false;
    let recovers = 0;
    const ok = await holdSelection({
      cancelled: () => false, moved: () => false, canShow: () => true, changedAt: () => 0,
      isSelected: () => selected,
      reveal: async () => { if (!stale) selected = true; },
      recover: () => { recovers++; stale = false; },
      now: () => t, sleep: async (ms) => { t += ms; },
    });
    expect(ok).toBe(true);
    expect(recovers).toBe(1);
  });
  it("does not refresh when the selection arrives, and never loops", async () => {
    const a = sim({ dropFirst: 1, refreshUntil: 0 });
    let recovers = 0;
    expect(await holdSelection({ ...a.deps, recover: () => { recovers++; } })).toBe(true);
    expect(recovers).toBe(0);
    const b = sim({ dropFirst: 100000, refreshUntil: 0 });
    expect(await holdSelection({ ...b.deps, recover: () => { recovers++; }, maxMs: 5000 })).toBe(false);
    expect(recovers).toBe(1);
  });
  it("does not refresh after the user moved or the hold was cancelled", async () => {
    const s = sim({ dropFirst: 100000, refreshUntil: 0 });
    let recovers = 0;
    const p = holdSelection({ ...s.deps, recover: () => { recovers++; }, maxMs: 5000 });
    s.moveUser();
    expect(await p).toBe(false);
    expect(recovers).toBe(0);
  });
});
