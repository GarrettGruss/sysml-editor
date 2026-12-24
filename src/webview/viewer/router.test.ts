import { describe, expect, it } from "vitest";
import type { Manifest } from "./data.js";
import { pushLevel, documentTitle, formatHash, MISMATCH, parseHash, readTheme, resolveTarget, selectItem, THEME_KEY, unknownItemMessage, writeTheme } from "./router.js";

const m: Manifest = { formatVersion: 1, case: "c", diagrams: [{ id: "a/b", title: "B", kind: "general", kindLabel: "General View", root: "P::B" }, { id: "x", title: "X", kind: "interconnection", kindLabel: "Interconnection View", root: "P::X" }] };

describe("addresses", () => {
  it("names the open diagram in the page title", () => {
    expect(documentTitle("c", "OV-1")).toBe("OV-1 - c - SysML diagram viewer");
    expect(documentTitle("c")).toBe("c - SysML diagram viewer");
    expect(documentTitle()).toBe("SysML diagram viewer");
  });
  it("formats and parses each part as one encoded segment", () => {
    const t = { case: "c", diagram: "a/b c", item: "n/1" };
    expect(formatHash(t)).toBe("#/c/a%2Fb%20c/n%2F1");
    expect(parseHash(formatHash(t))).toEqual(t);
    expect(formatHash({ case: "c" })).toBe("#/c");
    expect(formatHash({})).toBe("#/");
  });
  it("opens only the diagram the address names", () => {
    expect(resolveTarget(m, { case: "c" })).toEqual({ kind: "choose" });
    expect(resolveTarget(m, { case: "c", diagram: "x", item: "n" })).toEqual({ kind: "diagram", entry: m.diagrams[1], item: "n" });
    expect(resolveTarget(m, { case: "c", diagram: "x" })).toEqual({ kind: "diagram", entry: m.diagrams[1] });
  });
  it("does not fall back to the first diagram for an unknown one", () => {
    const r = resolveTarget(m, { case: "c", diagram: "gone" });
    expect(r.kind).toBe("mismatch");
    expect(r.kind === "mismatch" && r.reason).toContain(MISMATCH);
    expect(r.kind === "mismatch" && r.reason).toContain("gone");
  });
  it("words an unknown item", () => expect(unknownItemMessage("q")).toContain(MISMATCH));
});

describe("history", () => {
  it("a selection replaces the current step with the address of the item", () => {
    const calls: string[] = [];
    selectItem({ replaceState: (_s, _t, u) => calls.push(u) }, { case: "c", diagram: "x", item: "n1" });
    expect(calls).toEqual(["#/c/x/n1"]);
  });
  it("a selection keeps the state of the step, and opening a level pushes one", () => {
    const seen: unknown[] = [];
    selectItem({ state: { origin: 1 }, replaceState: (s) => seen.push(s) }, { case: "c" });
    expect(seen).toEqual([{ origin: 1 }]);
    const pushed: string[] = [];
    expect(pushLevel({ replaceState() {}, pushState: (_s, _t, u) => pushed.push(u) }, { case: "c", diagram: "x" }, null)).toBe(true);
    expect(pushed).toEqual(["#/c/x"]);
    expect(pushLevel({ replaceState() {}, pushState: () => { throw new Error("no"); } }, { case: "c", diagram: "x" }, null)).toBe(false);
  });
  it("survives a history that throws", () => {
    expect(() => selectItem({ replaceState: () => { throw new Error("SecurityError"); } }, { case: "c" })).not.toThrow();
  });
});

describe("theme storage", () => {
  const throwing = (): never => { throw new Error("blocked"); };
  const store = (v: string | null) => () => ({ getItem: () => v, setItem: () => undefined });
  it("works when every access throws", () => {
    expect(readTheme(throwing)).toBeUndefined();
    expect(() => writeTheme(throwing, "dark")).not.toThrow();
    expect(readTheme(() => ({ getItem: throwing }))).toBeUndefined();
    expect(() => writeTheme(() => ({ setItem: throwing }), "dark")).not.toThrow();
  });
  it("reads a saved choice and ignores anything else", () => {
    expect(readTheme(store("dark"))).toBe("dark");
    expect(readTheme(store("pink"))).toBeUndefined();
    let key = "";
    writeTheme(() => ({ setItem: (k: string) => { key = k; } }), "light");
    expect(key).toBe(THEME_KEY);
  });
});
