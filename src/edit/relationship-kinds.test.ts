import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { relationshipKinds } from "./relationship-kinds.js";
import { applyEdits, groupByUri } from "./text.js";

const URI = "file:///w/m.sysml";
const TEXT = `package P {
    part def Ship;
    part def Frigate;
    item def Cargo;
    requirement def R;
    requirement r1 : R;
    requirement r2 : R;
    verification def V;
    part sys : Ship {
        part a : Ship;
        part b : Ship;
    }
    action def Run {
        action s1;
        action s2;
    }
    state def M {
        state idle;
        state busy;
    }
}
`;
function setup() {
  const ix = new ModelIndex();
  ix.setDocument(URI, TEXT);
  const q = (qn: string) => ix.findByQualifiedName(qn)[0]!;
  const valid = (a: string, b: string) => relationshipKinds(ix, q(a), q(b)).filter((k) => k.valid).map((k) => k.kind);
  return { ix, q, valid };
}

describe("relationshipKinds", () => {
  test("requirement to part offers satisfy and not the kinds needing other types", () => {
    const { valid } = setup();
    const v = valid("P::r1", "P::sys");
    expect(v).toContain("satisfy");
    expect(v).not.toContain("derivation");
    expect(v).not.toContain("succession");
    expect(v).not.toContain("specialization");
  });
  test("two definitions of one kind offer specialization", () => {
    const { valid } = setup();
    expect(valid("P::Frigate", "P::Ship")).toContain("specialization");
    expect(valid("P::Frigate", "P::Cargo")).not.toContain("specialization");
  });
  test("two requirement usages offer derivation, a requirement and a verification case verify", () => {
    const { valid } = setup();
    expect(valid("P::r1", "P::r2")).toContain("derivation");
    expect(valid("P::r1", "P::V")).toContain("verify");
  });
  test("sibling parts offer connect and flow; actions succession; states transition", () => {
    const { valid } = setup();
    expect(valid("P::sys::a", "P::sys::b")).toEqual(expect.arrayContaining(["connection", "flow", "dependency", "allocate"]));
    expect(valid("P::Run::s1", "P::Run::s2")).toContain("succession");
    expect(valid("P::M::idle", "P::M::busy")).toContain("transition");
    expect(valid("P::Run::s1", "P::Run::s2")).not.toContain("transition");
  });
  test("refusals carry the D96 text with a reason", () => {
    const { ix, q } = setup();
    const sat = relationshipKinds(ix, q("P::Ship"), q("P::Cargo")).find((k) => k.kind === "satisfy")!;
    expect(sat.valid).toBe(false);
    expect(sat.reason).toBe("A satisfy cannot go from P::Ship to P::Cargo: one end must be a requirement and the other the element that satisfies it");
  });
  test("the same element twice has no valid kind", () => {
    const { ix, q } = setup();
    expect(relationshipKinds(ix, q("P::Ship"), q("P::Ship")).every((k) => !k.valid && k.reason?.includes("the same"))).toBe(true);
  });
  test("a valid kind's planner writes the relationship", () => {
    const { ix, q } = setup();
    const e = relationshipKinds(ix, q("P::r1"), q("P::sys")).find((k) => k.kind === "satisfy")!;
    const p = e.plan!();
    expect(p.ok).toBe(true);
    if (p.ok) expect(applyEdits(TEXT, groupByUri(p.edits).get(URI) ?? [])).toContain("satisfy r1 by sys;");
  });
});
