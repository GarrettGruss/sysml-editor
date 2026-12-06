import { describe, expect, it } from "vitest";
import { tableRows, type MatrixRow } from "./matrix-shape.js";

const row = (qn: string, kind: "section" | "requirement", depth: number): MatrixRow => ({ kind, number: "1", depth, qn, id: "", name: qn, satisfiedBy: [], methods: [], verifiedBy: [], editable: true });
const rows = [row("S", "section", 0), row("S::a", "requirement", 1), row("S::a::b", "requirement", 2)];

describe("tableRows", () => {
  it("keeps everything in the hierarchy", () => {
    expect(tableRows(rows, { hidden: new Set(), hierarchy: true })).toEqual(rows);
  });
  it("drops removed rows only, not the rows nested in them, which move up to the removed row's depth", () => {
    expect(tableRows(rows, { hidden: new Set(["S::a"]), hierarchy: true }).map((r) => [r.qn, r.depth])).toEqual([["S", 0], ["S::a::b", 1]]);
    expect(tableRows(rows, { hidden: new Set(["S::a", "S::a::b"]), hierarchy: true }).map((r) => r.qn)).toEqual(["S"]);
  });
  it("flattens: no sections, no indent", () => {
    expect(tableRows(rows, { hidden: new Set(), hierarchy: false }).map((r) => [r.qn, r.depth])).toEqual([["S::a", 0], ["S::a::b", 0]]);
  });
});
