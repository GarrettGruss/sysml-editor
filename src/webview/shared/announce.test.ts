import { describe, expect, test } from "vitest";
import { Announcer, REPEAT_MS, SETTLE_MS, type Timers } from "./announce.js";

function setup() {
  let t = 1000;
  const q: { at: number; fn: () => void; id: number }[] = [];
  let n = 0;
  const timers: Timers = {
    now: () => t,
    setTimeout: (fn, ms) => { const id = ++n; q.push({ at: t + ms, fn, id }); return id; },
    clearTimeout: (id) => { const i = q.findIndex((x) => x.id === id); if (i >= 0) q.splice(i, 1); },
  };
  const region = { textContent: "" as string | null };
  const a = new Announcer(region, timers);
  const said: string[] = [];
  a.onSaid((x) => said.push(x));
  const advance = (ms: number) => { t += ms; for (const x of q.filter((y) => y.at <= t).sort((p, r) => p.at - r.at)) { q.splice(q.indexOf(x), 1); x.fn(); } };
  return { a, region, said, advance };
}

describe("Announcer", () => {
  test("says a text and keeps the last one", () => {
    const { a, region } = setup();
    a.say("Part engine, 1 of 3, 2 lines");
    expect(region.textContent).toBe("Part engine, 1 of 3, 2 lines");
    expect(a.last).toBe("Part engine, 1 of 3, 2 lines");
  });
  test("ignores empty text", () => {
    const { a, said } = setup();
    a.say("  ");
    expect(said).toEqual([]);
  });
  test("drops a repeat within the window, as a held key or a drag makes", () => {
    const { a, said, advance } = setup();
    a.say("Refused");
    advance(100);
    a.say("Refused");
    expect(said).toEqual(["Refused"]);
    advance(REPEAT_MS);
    a.say("Refused");
    expect(said).toEqual(["Refused", "Refused"]);
  });
  test("makes a later identical text distinct so it is announced again", () => {
    const { a, region, advance } = setup();
    a.say("Refused");
    const first = region.textContent;
    advance(REPEAT_MS + 1);
    a.say("Refused");
    expect(region.textContent).not.toBe(first);
    expect(region.textContent?.trim()).toBe("Refused");
    advance(REPEAT_MS + 1);
    a.say("Refused");
    expect(region.textContent).toBe("Refused");
  });
  test("force repeats at once", () => {
    const { a, said } = setup();
    a.say("x");
    a.say("x", true);
    expect(said).toEqual(["x", "x"]);
  });
  test("settle says only the last text of a burst", () => {
    const { a, said, advance } = setup();
    a.settle("one");
    advance(50);
    a.settle("two");
    advance(50);
    a.settle("three");
    advance(SETTLE_MS + 1);
    expect(said).toEqual(["three"]);
  });
  test("a result that arrives while a selection waits is said with it", () => {
    const { a, said, advance } = setup();
    a.settle("part units, 2 of 3, 1 line");
    a.say("part centre moved");
    advance(SETTLE_MS + 1);
    expect(said).toEqual(["part centre moved. part units, 2 of 3, 1 line"]);
  });
  test("a weak text gives way to anything said, and never replaces a waiting selection", () => {
    const { a, said, advance } = setup();
    a.settle("part centre was not moved", 400, true);
    a.say("The file is read-only.");
    advance(500);
    a.settle("part units");
    a.settle("part centre is now part hub", 700, true);
    advance(1000);
    expect(said).toEqual(["The file is read-only.", "part units"]);
  });
});
