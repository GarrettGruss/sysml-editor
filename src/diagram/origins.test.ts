import { describe, expect, it } from "vitest";
import { followRenames, originAfterGoUp, Origins } from "./origins.js";
import type { Origin } from "./inside.js";

const o = (uri: string, parent?: Origin): Origin => ({ uri, nodeId: "n1", ...(parent ? { parent } : {}) });

describe("Origins (D185)", () => {
  it("is kept per tab, and a later Open Inside replaces it", () => {
    const m = new Origins();
    const left = {}, right = {};
    m.set(left, o("a"));
    expect(m.get(left)?.uri).toBe("a");
    expect(m.get(right)).toBeUndefined();
    m.set(left, o("b"));
    expect(m.get(left)?.uri).toBe("b");
    m.set(left, undefined);
    expect(m.get(left)).toBeUndefined();
  });
  it("reaches the tab it was opened for, once, and no tab of another group", () => {
    const m = new Origins();
    const other = {}, tab = {}, again = {};
    m.expect("1", "d", o("a"));
    m.arrived(other, "2", "d");
    m.arrived(tab, "1", "d");
    m.arrived(again, "1", "d");
    expect([m.get(other), m.get(tab)?.uri, m.get(again)]).toEqual([undefined, "a", undefined]);
  });
  it("is not given to a tab when a command without an origin opens the diagram", () => {
    const m = new Origins();
    const tab = {};
    m.expect("1", "d", o("a"));
    m.expect("1", "d", undefined);
    m.arrived(tab, "1", "d");
    expect(m.get(tab)).toBeUndefined();
  });
});

describe("originAfterGoUp", () => {
  const top = o("top");
  const mid = o("mid", top);
  it("gives each diagram along the chain the origin it had", () => {
    expect(originAfterGoUp(mid, "mid")).toBe(top);
    expect(originAfterGoUp(mid, "top")).toBeUndefined();
  });
  it("leaves a diagram outside the chain as it is", () => {
    expect(originAfterGoUp(mid, "other")).toBe("keep");
    expect(originAfterGoUp(undefined, "other")).toBe("keep");
  });
  it("ends when a definition contains itself: a, inside b, inside a, then up three times", () => {
    const a1 = undefined, b = o("a", a1), a2 = o("b", b);
    const atB = originAfterGoUp(a2, "b") as Origin;
    expect(atB).toBe(b);
    expect(originAfterGoUp(atB, "a")).toBeUndefined();
  });
});

describe("followRenames", () => {
  it("follows a renamed diagram anywhere in the chain and keeps the object otherwise", () => {
    const chain = o("mid", o("top"));
    expect(followRenames(chain, () => undefined)).toBe(chain);
    expect(followRenames(chain, (u) => (u === "top" ? "new" : undefined))).toEqual(o("mid", o("new")));
  });
});
