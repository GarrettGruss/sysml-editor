import { describe, expect, it } from "vitest";
import { diffDiagnostics, diffTree, formatPass, summarize, type CompareDiag } from "./compare.js";

const d = (line: number, message: string, extra: Partial<CompareDiag> = {}): CompareDiag => ({ line, column: 2, endLine: line, endColumn: 5, severity: "error", message, ...extra });

describe("compare diagnostics", () => {
  it("reports nothing for equal lists in any order", () => {
    expect(diffDiagnostics("u", [d(1, "a"), d(2, "b")], [d(2, "b"), d(1, "a")], false)).toEqual([]);
  });
  it("lists each side's extras, counting duplicates", () => {
    const out = diffDiagnostics("u", [d(1, "a"), d(1, "a"), d(3, "t")], [d(1, "a"), d(4, "r")], false);
    expect(out.map((x) => x.detail)).toEqual(["TypeScript only at 2:3: a", "TypeScript only at 4:3: t", "Rust only at 5:3: r"]);
  });
  it("compares only the presence of syntax errors", () => {
    expect(diffDiagnostics("u", [d(0, "mismatched input")], [d(0, "other words", { code: "syntax-error" })], true)).toEqual([]);
    expect(diffDiagnostics("u", [], [d(0, "x", { code: "syntax-error" })], false)).toHaveLength(1);
    expect(diffDiagnostics("u", [d(0, "x")], [], true)[0]!.detail).toContain("TypeScript reports syntax errors");
  });
  it("distinguishes severity and range", () => {
    expect(diffDiagnostics("u", [d(1, "a")], [d(1, "a", { severity: "warning" })], false)).toHaveLength(2);
  });
});

describe("compare tree", () => {
  it("lists names present on one side only", () => {
    expect(diffTree("u", ["P", "P::A"], ["P", "P::B"]).map((x) => x.detail)).toEqual(["TypeScript only: P::A", "Rust only: P::B"]);
    expect(diffTree("u", ["P"], ["P"])).toEqual([]);
  });
});

describe("compare report", () => {
  it("counts by area and formats lines", () => {
    const diffs = [...diffTree("file:///a.sysml", ["X"], []), ...diffDiagnostics("file:///a.sysml", [d(0, "m")], [], false)];
    const s = summarize(3, diffs);
    expect(s).toEqual({ files: 3, differences: 2, byArea: { diagnostics: 1, tree: 1 } });
    const lines = formatPass(diffs, s);
    expect(lines[0]).toBe("[tree] file:///a.sysml: TypeScript only: X");
    expect(lines.at(-1)).toBe("compare: 3 files, 2 differences (diagnostics 1, tree 1)");
  });
});
