import { describe, expect, test } from "vitest";
import { reportSelection } from "./selection.js";

describe("reportSelection", () => {
  test("posts on a new selection and says it changed", () => {
    const sent: string[] = [];
    expect(reportSelection("A", "B", (q) => sent.push(q))).toBe(true);
    expect(sent).toEqual(["B"]);
  });
  test("posts again when the row is already selected, with no change", () => {
    const sent: string[] = [];
    expect(reportSelection("A", "A", (q) => sent.push(q))).toBe(false);
    expect(sent).toEqual(["A"]);
  });
});
