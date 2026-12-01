import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { computeFileProblems } from "./problems.js";

const U = "file:///w/a.sysml";
describe("computeFileProblems", () => {
  it("reports an unresolved type as a warning on the name", () => {
    const i = new ModelIndex();
    i.setDocument(U, "package P {\n  part x : Missing;\n}");
    const { problems } = computeFileProblems(i, U);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ severity: "warning", line: 1, endLine: 1 });
    expect(problems[0]!.endColumn - problems[0]!.column).toBe("Missing".length);
  });
  it("reports syntax errors and clears when fixed", () => {
    const i = new ModelIndex();
    i.setDocument(U, "package P { part def ; ");
    expect(computeFileProblems(i, U).problems.some((p) => p.severity === "error")).toBe(true);
    i.setDocument(U, "package P { part def A; }");
    expect(computeFileProblems(i, U).problems).toEqual([]);
  });
  it("is empty for an unknown file", () => {
    expect(computeFileProblems(new ModelIndex(), U).problems).toEqual([]);
  });
});
