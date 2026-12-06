import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { applyEdits, groupByUri } from "./text.js";
import { expressionText, planSetExpression } from "./expression.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
const DOC = `package P {
    part def Car {
        attribute mass = 1000;
        attribute speed;
        attribute limit;
        constraint c { speed < 100 }
        constraint d;
        constraint e {
            doc /* note */
            mass > 1
        }
    }
    action def A {
        attribute mass;
        action a1;
        action a2;
        first a1 if mass > 1 then a2;
        first a2 then a1;
    }
    state def S {
        attribute mass;
        state s1;
        state s2;
        transition t1 first s1 accept go if mass > 2 do a1 then s2;
        transition t2 first s2 then s1;
    }
}
`;
function setup() {
  const ix = new ModelIndex();
  ix.setDocument(URI, DOC);
  const q = (qn: string) => ix.findByQualifiedName(qn)[0]!;
  const find = (kind: string, n = 0) => {
    const out: ReturnType<typeof q>[] = [];
    const walk = (e: ReturnType<typeof q>) => { if (e.kind === kind) out.push(e); e.members.forEach(walk); };
    ix.getDocument(URI)!.model.roots.forEach(walk);
    return out[n]!;
  };
  return { ix, q, find };
}
function apply(plan: PlanResult): string {
  if (!plan.ok) throw new Error(plan.reason);
  return applyEdits(DOC, groupByUri(plan.edits).get(URI) ?? []);
}

describe("expressionText", () => {
  test("reads values, constraint bodies and guards", () => {
    const { ix, q, find } = setup();
    expect(expressionText(ix, q("P::Car::mass"))).toBe("1000");
    expect(expressionText(ix, q("P::Car::speed"))).toBeUndefined();
    expect(expressionText(ix, find("constraint", 0))).toBe("speed < 100");
    expect(expressionText(ix, find("constraint", 2))).toBe("mass > 1");
    expect(expressionText(ix, find("succession", 0))).toBe("mass > 1");
    expect(expressionText(ix, find("succession", 1))).toBeUndefined();
    expect(expressionText(ix, find("transition", 0))).toBe("mass > 2");
  });
});

describe("planSetExpression", () => {
  test("replaces only the value", () => {
    const { ix, q } = setup();
    expect(apply(planSetExpression(ix, q("P::Car::mass"), "2 * 500"))).toBe(DOC.replace("1000", "2 * 500"));
  });
  test("creates a value", () => {
    const { ix, q } = setup();
    expect(apply(planSetExpression(ix, q("P::Car::speed"), "5"))).toBe(DOC.replace("attribute speed;", "attribute speed = 5;"));
  });
  test("replaces and creates a constraint body", () => {
    const { ix, find } = setup();
    expect(apply(planSetExpression(ix, find("constraint", 0), "speed < 50"))).toBe(DOC.replace("speed < 100 }", "speed < 50 }"));
    expect(apply(planSetExpression(ix, find("constraint", 1), "mass > 0"))).toBe(DOC.replace("constraint d;", "constraint d { mass > 0 }"));
  });
  test("keeps a doc comment in a constraint body", () => {
    const { ix, find } = setup();
    const out = apply(planSetExpression(ix, find("constraint", 2), "mass > 2"));
    expect(out).toContain("doc /* note */");
    expect(out).toContain("mass > 2");
    expect(out).not.toContain("mass > 1\n");
  });
  test("replaces, creates and removes a succession guard", () => {
    const { ix, find } = setup();
    expect(apply(planSetExpression(ix, find("succession", 0), "mass > 5"))).toBe(DOC.replace("if mass > 1 then", "if mass > 5 then"));
    expect(apply(planSetExpression(ix, find("succession", 1), "mass > 5"))).toBe(DOC.replace("first a2 then a1;", "first a2 if mass > 5 then a1;"));
    expect(apply(planSetExpression(ix, find("succession", 0), ""))).toBe(DOC.replace("if mass > 1 then", "then"));
  });
  test("replaces a transition guard and keeps trigger and effect", () => {
    const { ix, find } = setup();
    expect(apply(planSetExpression(ix, find("transition", 0), "mass > 9"))).toBe(DOC.replace("if mass > 2 do", "if mass > 9 do"));
    expect(apply(planSetExpression(ix, find("transition", 1), "mass > 9"))).toBe(DOC.replace("transition t2 first s2 then s1;", "transition t2 first s2 if mass > 9 then s1;"));
  });
  test("text that does not parse is refused with a message", () => {
    const { ix, q } = setup();
    for (const bad of ["1 +", "(", "a; b", "x } y"]) {
      const r = planSetExpression(ix, q("P::Car::mass"), bad);
      expect(r.ok, bad).toBe(false);
    }
    const r = planSetExpression(ix, q("P::Car::mass"), "1 +");
    expect(!r.ok && r.reason).toMatch(/syntax error|single expression/);
  });
  test("a name that does not resolve is refused", () => {
    const { ix, q } = setup();
    const r = planSetExpression(ix, q("P::Car::mass"), "nothing_here + 1");
    expect(!r.ok && r.reason).toMatch(/nothing_here/);
  });
  test("elements without an expression are refused", () => {
    const { ix, q } = setup();
    const r = planSetExpression(ix, q("P::Car"), "1");
    expect(r.ok).toBe(false);
  });
  test("an empty value or body is refused; the same text is a no-op refusal", () => {
    const { ix, q } = setup();
    expect(planSetExpression(ix, q("P::Car::mass"), "").ok).toBe(false);
    expect(planSetExpression(ix, q("P::Car::mass"), "1000").ok).toBe(false);
  });
});
