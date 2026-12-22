import { describe, expect, it } from "vitest";
import { Origins } from "./origins.js";
import type { Origin } from "./inside.js";

const o = (uri: string, parent?: Origin): Origin => ({ uri, nodeId: "n1", ...(parent ? { parent } : {}) });

describe("Origins (D185)", () => {
  it("is kept per group and diagram, and a later Open Inside replaces it", () => {
    const m = new Origins();
    m.set("1", "d", o("a"));
    expect(m.get("1", "d")?.uri).toBe("a");
    expect(m.get("2", "d")).toBeUndefined();
    m.set("1", "d", o("b"));
    expect(m.get("1", "d")?.uri).toBe("b");
  });
  it("is dropped when asked and when the tab is gone", () => {
    const m = new Origins();
    m.set("1", "d", o("a"));
    m.set("1", "e", o("a"));
    m.drop("1", "d");
    expect(m.get("1", "d")).toBeUndefined();
    m.retain([["2", "e"]]);
    expect(m.get("1", "e")).toBeUndefined();
  });
  it("Go Up gives the parent diagram its own origin back and clears the one it left", () => {
    const m = new Origins();
    const outer = o("top");
    const mid = o("mid", outer);
    m.set("1", "mid", outer);
    m.set("1", "inner", mid);
    m.goUp("1", "inner", "mid", m.get("1", "inner"));
    expect(m.get("1", "inner")).toBeUndefined();
    expect(m.get("1", "mid")).toBe(outer);
    m.goUp("1", "mid", "top", outer);
    expect(m.get("1", "mid")).toBeUndefined();
    expect(m.get("1", "top")).toBeUndefined();
  });
});

describe("Origins.goUp along the chain", () => {
  it("a level two steps up takes the origin that diagram had", () => {
    const m = new Origins();
    const top = o("x");
    const mid = o("top", top);
    const inner = o("mid", mid);
    m.set("1", "deep", inner);
    m.goUp("1", "deep", "top", inner);
    expect(m.get("1", "top")).toBe(top);
    expect(m.get("1", "deep")).toBeUndefined();
  });
});
