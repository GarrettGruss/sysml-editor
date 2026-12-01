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

describe("unresolved names in expressions", () => {
  const run = (body: string) => {
    const i = new ModelIndex();
    i.setDocument(U, body);
    return computeFileProblems(i, U).problems;
  };
  it("reports guards, values and constraint bodies", () => {
    const ps = run(`package P {
  action def A { action a; action b; first a if tooLow then b; }
  part def Q { attribute v = missingVal + 1; constraint c { missingC > 2 } }
}`);
    const msgs = ps.map((p) => p.message).join("\n");
    expect(msgs).toContain("'tooLow'");
    expect(msgs).toContain("'missingVal'");
    expect(msgs).toContain("'missingC'");
    expect(ps.every((p) => p.severity === "warning")).toBe(true);
  });
  it("accepts declared names", () => {
    expect(run(`package P { part def Q { attribute x = 1; attribute v = x + 1; constraint c { x > 0 } } action def A { attribute ok = true; action a; action b; first a if ok then b; } }`)).toEqual([]);
  });
  it("handles Unicode and quoted names containing // or \"", () => {
    expect(run(`package P { part def Q { attribute 'Größe' = 1; attribute 'a//b' = 2; attribute 'say "hi"' = 3; attribute v = 'Größe' + 'a//b' + 'say "hi"'; } }`)).toEqual([]);
    const ps = run(`package P { part def Q { attribute v = 'Größe2' + 1; } }`);
    expect(ps).toHaveLength(1);
    expect(ps[0]!.endColumn - ps[0]!.column).toBe("'Größe2'".length);
  });
  it("scopes a for-loop variable to its loop", () => {
    const ps = run(`package P { action def A { action a { for v in 1..3 { attribute w = v; } } attribute z = v; } }`);
    expect(ps.map((p) => p.message).join()).toContain("'v'");
    expect(ps).toHaveLength(1);
  });
});
