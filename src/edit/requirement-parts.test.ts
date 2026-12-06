import { describe, expect, test } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { planAddFramedConcern, planAddRequirementConstraint, planAddStakeholder } from "./requirement-parts.js";
import { planDeleteElement } from "./delete.js";
import { applyEdits, groupByUri } from "./text.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
const TEXT = `package P {
    part def Person;
    part owner : Person;
    attribute weight;
    concern def Safety;
    requirement def Mass { doc /* Light. */ }
    requirement mass : Mass;
    concern c1;
}
`;
const setup = (text = TEXT) => {
  const ix = new ModelIndex();
  ix.setDocument(URI, text);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
};
function after(plan: PlanResult, text = TEXT): string {
  expect(plan.ok, JSON.stringify(plan)).toBe(true);
  if (!plan.ok) return "";
  const out = applyEdits(text, groupByUri(plan.edits).get(URI) ?? []);
  expect(defaultDocumentParser(URI, out).errors).toEqual([]);
  return out;
}
const refusal = (p: PlanResult): string => (p.ok ? "" : p.reason);

describe("require and assume constraints", () => {
  test("writes a named constraint with its expression, or an empty body", () => {
    const { ix, q } = setup();
    expect(after(planAddRequirementConstraint(ix, q("P::Mass"), "require", { expression: "true" }))).toContain("require constraint required { true }");
    expect(after(planAddRequirementConstraint(ix, q("P::mass"), "assume", { name: "dry" }))).toContain("assume constraint dry { }");
  });
  test("a second constraint gets a free name; a clash and a non requirement are refused", () => {
    const { ix, q } = setup();
    const once = after(planAddRequirementConstraint(ix, q("P::Mass"), "require"));
    const ix2 = new ModelIndex();
    ix2.setDocument(URI, once);
    expect(after(planAddRequirementConstraint(ix2, ix2.findByQualifiedName("P::Mass")[0]!, "require"), once)).toContain("required2");
    expect(refusal(planAddRequirementConstraint(ix2, ix2.findByQualifiedName("P::Mass")[0]!, "require", { name: "required" }))).toMatch(/already/);
    expect(refusal(planAddRequirementConstraint(ix, q("P::owner"), "require"))).toMatch(/requirement/);
    expect(refusal(planAddRequirementConstraint(ix, q("P::Mass"), "require", { expression: "a }" }))).not.toBe("");
  });
});

describe("constraint expression injection", () => {
  test("an expression cannot close the constraint and add members", () => {
    const { ix, q } = setup();
    for (const expression of ["true } part injected; constraint z { true", "a }", "{ b", "x \n y", "true */ }", "{ { }"]) {
      expect(planAddRequirementConstraint(ix, q("P::Mass"), "require", { expression }).ok, expression).toBe(false);
    }
    expect(after(planAddRequirementConstraint(ix, q("P::Mass"), "require", { expression: 'x == "}" and { y }' }))).toContain('{ x == "}" and { y } }');
  });
});

describe("stakeholders", () => {
  test("refer to an existing part usage, in a requirement and in a concern", () => {
    const { ix, q } = setup();
    expect(after(planAddStakeholder(ix, q("P::mass"), q("P::owner")))).toContain("stakeholder ownerRole ::> owner;");
    expect(after(planAddStakeholder(ix, q("P::c1"), q("P::owner"), "boss"))).toContain("stakeholder boss ::> owner;");
  });
  test("refuse what is not a part usage, an owner that is not a requirement or concern, and a clash", () => {
    const { ix, q } = setup();
    expect(refusal(planAddStakeholder(ix, q("P::mass"), q("P::Person")))).toMatch(/part usage/);
    expect(refusal(planAddStakeholder(ix, q("P::mass"), q("P::weight")))).toMatch(/part usage/);
    expect(refusal(planAddStakeholder(ix, q("P::owner"), q("P::owner")))).toMatch(/requirement or a concern/);
    const once = after(planAddStakeholder(ix, q("P::mass"), q("P::owner")));
    const ix2 = new ModelIndex();
    ix2.setDocument(URI, once);
    expect(refusal(planAddStakeholder(ix2, ix2.findByQualifiedName("P::mass")[0]!, ix2.findByQualifiedName("P::owner")[0]!, "ownerRole"))).toMatch(/already/);
  });
});

describe("framed concerns", () => {
  test("frame concern, optionally typed by a concern definition", () => {
    const { ix, q } = setup();
    expect(after(planAddFramedConcern(ix, q("P::mass")))).toContain("frame concern framed;");
    expect(after(planAddFramedConcern(ix, q("P::Mass"), { name: "safe", concern: q("P::Safety") }))).toContain("frame concern safe : Safety;");
    expect(refusal(planAddFramedConcern(ix, q("P::mass"), { concern: q("P::owner") }))).toMatch(/concern definition/);
    expect(refusal(planAddFramedConcern(ix, q("P::owner")))).toMatch(/requirement/);
  });
});

describe("removal", () => {
  test("each part is deleted again, leaving the requirement as it was", () => {
    const { ix, q } = setup();
    const withParts = after(planAddRequirementConstraint(ix, q("P::mass"), "require", { name: "r1", expression: "true" }));
    const ix2 = new ModelIndex();
    ix2.setDocument(URI, withParts);
    const plan = planDeleteElement(ix2, ix2.findByQualifiedName("P::mass::r1")[0]!);
    const back = after(plan, withParts);
    expect(back).not.toContain("r1");
    expect(back).toContain("requirement mass : Mass");
  });
  test("library requirements are refused", () => {
    const lib = new ModelIndex();
    lib.setDocument("sysml-library:/r.sysml", "package L { requirement def R; }");
    expect(planAddRequirementConstraint(lib, lib.findByQualifiedName("L::R")[0]!, "require").ok).toBe(false);
  });
});

describe("deleting members whose keyword the model range leaves out (merged declStart)", () => {
  test("variant part, a variant reference, require constraint, assume constraint and frame concern are deleted whole", async () => {
    const { planDeleteElement } = await import("./delete.js");
    const text = "package P {\n  part a;\n  variation part def V {\n    variant part x;\n    variant a;\n  }\n  requirement r {\n    require constraint c { true }\n    assume constraint d { }\n    private frame concern f;\n  }\n}\n";
    for (const qn of ["P::V", "P::r"]) {
      const ix = new ModelIndex();
      ix.setDocument(URI, text);
      for (const el of ix.findByQualifiedName(qn)[0]!.members) {
        const out = after(planDeleteElement(ix, el), text);
        for (const word of ["variant", "require", "assume", "frame"]) expect(out.split(word).length - 1, `${word} after deleting ${el.kind}`).toBeLessThanOrEqual(text.split(word).length - 1);
        expect(out.split("\n").length).toBe(text.split("\n").length - 1);
      }
    }
  });
});
