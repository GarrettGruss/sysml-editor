import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { modelOf } from "../../test/support/model.js";
import { paletteFor } from "../diagram/palette.js";
import { allowedChildKinds } from "./service.js";
import { confirmationText, deleteImpact, impactFromReport, needsConfirmation, nameProblem, typeCandidates } from "./support.js";

const MODEL_P = `package P {
  part def Engine;
  port def Pw;
  part def Vehicle {
    part engine : Engine;
    part sub { part deep; }
  }
  part car : Vehicle;
  part other { part e2 : Engine; }
}`;
const index = await modelOf({ "file:///w/m.sysml": MODEL_P });
const inherit = await modelOf({
  "file:///w/i.sysml": `package I {
  part def Base { part wheel; }
  part def Car :> Base { part own; }
  part c : Car;
}`,
});
const q = (qn: string) => index.findByQualifiedName(qn)[0]!;

describe("palette", () => {
  it("lists the kinds valid for each diagram kind", () => {
    expect(paletteFor("general").map((i) => i.kind)).toEqual(["part def", "port def", "attribute def", "item def", "action def", "use case def", "part", "port", "in port", "out port", "inout port", "attribute", "item", "action", "use case", "exhibit state", "actor", "include", "timeslice", "snapshot", "specialization", "dependency"]);
    expect(paletteFor("interconnection").map((i) => i.kind)).toEqual(["part", "port", "in port", "out port", "inout port", "attribute", "connection"]);
    expect(paletteFor("requirements").map((i) => i.kind)).toEqual(["requirement def", "requirement", "require constraint", "assume constraint", "frame concern", "satisfy", "verify", "derivation"]);
  });
});

describe("tree and dialog helpers", () => {
  it("offers package, definitions and usages under a package and usages under others", () => {
    expect(allowedChildKinds(q("P"))).toEqual(expect.arrayContaining(["package", "part def", "port def", "attribute def", "item def", "action def", "requirement def", "part", "port", "attribute", "item", "action", "requirement", "verification"]));
    expect(allowedChildKinds(q("P::Vehicle"))).toEqual(["part", "port", "attribute", "item", "action", "state", "requirement", "verification", "use case", "exhibit state", "timeslice", "snapshot"]);
    expect(allowedChildKinds(q("P::Vehicle"))).not.toContain("fork");
    // A timeslice or snapshot goes into an occurrence, item or part (or a portion), not into a port or an attribute.
    expect(allowedChildKinds(q("P::Engine"))).toContain("timeslice");
    expect(allowedChildKinds(q("P::car"))).toContain("snapshot");
    expect(allowedChildKinds(q("P::Pw"))).not.toContain("timeslice");
  });
  it("validates names", () => {
    expect(nameProblem("", q("P"))).toMatch(/Enter a name/);
    expect(nameProblem("a\nb", q("P"))).toMatch(/single line/);
    expect(nameProblem("a\tb", q("P"))).toMatch(/control characters/);
    expect(nameProblem("Engine", q("P"))).toMatch(/already has a member/);
    expect(nameProblem("Engine", q("P"), q("P::Engine"))).toBeUndefined();
    expect(nameProblem("fuel pump", q("P"))).toBeUndefined();
  });
  // TS-planner test (deleteImpact scans with the TypeScript edit helpers): stays on ModelIndex until PR 7.
  it("counts owned members and references elsewhere for the confirmation", () => {
    const tsIndex = new ModelIndex();
    tsIndex.setDocument("file:///w/m.sysml", MODEL_P);
    const q = (qn: string) => tsIndex.findByQualifiedName(qn)[0]!;
    const index = tsIndex;
    const impact = deleteImpact(index, q("P::Engine"));
    expect(impact.ownedMembers).toBe(0);
    expect(impact.references).toBe(2);
    expect(impact.locations.length).toBe(2);
    expect(confirmationText(q("P::Engine"), impact).detail).toMatch(/referenced in 2 places elsewhere \(m\.sysml:\d+, m\.sysml:\d+\)/);
    expect(needsConfirmation(impact)).toBe(true);
    const sub = deleteImpact(index, q("P::Vehicle::sub"));
    expect(sub).toMatchObject({ ownedMembers: 1, references: 0 });
    const { message, detail } = confirmationText(q("P::Vehicle::sub"), sub);
    expect(message).toContain("'sub'");
    expect(detail).toContain("owns 1 element");
    expect(needsConfirmation(deleteImpact(index, q("P::Vehicle::engine")))).toBe(false);
  });
  it("completes types from definitions of the matching kind", () => {
    expect(typeCandidates(index, q("P::Vehicle::engine"), "").map((c) => c.qualifiedName)).toEqual(["P::Engine", "P::Vehicle"]);
    expect(typeCandidates(index, q("P::Vehicle::engine"), "eng").map((c) => c.name)).toEqual(["Engine"]);
    expect(typeCandidates(index, q("P"), "")).toEqual([]);
  });
});

describe("input validation with inherited names", () => {
  const ix = inherit;
  const k = (qn: string) => ix.findByQualifiedName(qn)[0]!;
  it("reports a name the owner inherits while typing, with the declaring definition", () => {
    expect(nameProblem("wheel", k("I::Car"), undefined, ix)).toMatch(/already inherited by .*Car.* from .*Base/);
    expect(nameProblem("wheel", k("I::c"), undefined, ix)).toMatch(/inherited/);
    expect(nameProblem("spare", k("I::Car"), undefined, ix)).toBeUndefined();
    // without the index only own members are known (the old behaviour)
    expect(nameProblem("wheel", k("I::Car"))).toBeUndefined();
  });
  it("renaming to an inherited name is reported too", () => {
    expect(nameProblem("wheel", k("I::Car"), k("I::Car::own"), ix)).toMatch(/inherited/);
  });
});

describe("delete confirmation", () => {
  const dx = new ModelIndex();
  dx.setDocument("file:///w/d.sysml", `package D {
  part def Engine { attribute mass : Real; }
  part car { part e : Engine; attribute total = e.mass + 1; }
  part other { attribute q = mass; }
}`);
  it("states the resolved references (count, first locations) and, separately, how many mentions could not be judged", () => {
    const el = dx.findByQualifiedName("D::Engine")[0]!;
    const impact = deleteImpact(dx, el);
    expect(impact.references).toBeGreaterThan(0);
    expect(impact.unjudged).toBeGreaterThan(0);
    const { detail } = confirmationText(el, impact);
    expect(detail).toMatch(/referenced in \d+ places? elsewhere \(d\.sysml:\d+/);
    expect(detail).toMatch(/\d+ other mentions? of .*could not be checked/);
    expect(needsConfirmation({ ownedMembers: 0, references: 0, unjudged: 2, locations: [] })).toBe(true);
  });
});

describe("impactFromReport", () => {
  it("summarises the server's report without a TypeScript index", () => {
    const el = { name: "a", range: { start: { offset: 0 }, end: { offset: 0 } }, uri: "u" } as never;
    const reader = { getDocument: () => undefined } as never;
    const i = impactFromReport({ target: "a", direct: { ownedMembers: ["P::a::b", "P::a::c"], ownedCount: 3, danglingReferences: 3, locations: [{ uri: "u", line: 1, column: 2 }], unjudged: 1 }, indirect: { diagramNodes: [], relationships: ["connect x to y"], satisfied: [], deletedWith: ["first a then b;"] } }, el, reader);
    expect(i).toEqual({ ownedMembers: 3, references: 3, unjudged: 1, locations: [{ uri: "u", line: 1, column: 2 }], statements: ["first a then b;"] });
    // Relationships that merely touch the element are not deleted with it; an element with only a doc has one owned element.
    const only = impactFromReport({ target: "a", direct: { ownedMembers: [], ownedCount: 1, danglingReferences: 0, locations: [], unjudged: 0 }, indirect: { diagramNodes: [], relationships: ["connect x to y"], satisfied: [] } }, el, reader);
    expect(only.ownedMembers).toBe(1);
    expect(only.statements).toEqual([]);
    expect(needsConfirmation(only)).toBe(true);
  });
});
