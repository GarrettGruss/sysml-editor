import { describe, expect, it } from "vitest";
import { holdSelection } from "./hold-selection";

function sim(opts: { dropFirst: number; refreshUntil: number }) {
  let t = 0;
  let selected = false;
  let drops = opts.dropFirst;
  let reveals = 0;
  let moved = false;
  const deps = {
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
    sleep: async (ms: number) => { t += ms; },
  };
  return { deps, reveals: () => reveals, moveUser: () => { moved = true; }, selected: () => selected };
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
});
