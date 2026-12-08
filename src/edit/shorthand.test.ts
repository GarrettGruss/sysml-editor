import { describe, expect, test } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { parseShorthand, planSetRedefinition, planSetSubsetting } from "./shorthand.js";
import { planSetVisibility } from "./props.js";
import { applyEdits, groupByUri } from "./text.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
const value = (s: string) => {
  const r = parseShorthand(s);
  expect(r.ok, JSON.stringify(r)).toBe(true);
  return r.ok ? r.value : {};
};
const bad = (s: string) => {
  const r = parseShorthand(s);
  expect(r.ok).toBe(false);
  return r.ok ? { token: "", offset: 0, reason: "" } : r;
};

describe("parseShorthand", () => {
  test("name, short name, subsetting, type and multiplicity", () => {
    expect(value("wheel <w1> :> parts : Wheel [0..*]")).toEqual({ name: "wheel", shortName: "w1", subsets: ["parts"], type: "Wheel", multiplicity: "[0..*]" });
  });
  test("redefinition and a name alone", () => {
    expect(value("x :>> engine.power, mass")).toEqual({ name: "x", redefines: ["engine.power", "mass"] });
    expect(value("  speed ")).toEqual({ name: "speed" });
    expect(value("<s> n : P::T[1]")).toEqual({ shortName: "s", name: "n", type: "P::T", multiplicity: "[1]" });
    expect(value("'my part' : T")).toEqual({ name: "my part", type: "T" });
  });
  test("a part without a name sets only that part", () => {
    expect(value(": Wheel [4]")).toEqual({ type: "Wheel", multiplicity: "[4]" });
  });
  test("reports the offending token and where", () => {
    expect(bad("a : ")).toMatchObject({ token: "" });
    expect(bad("a : T [x]")).toMatchObject({ token: "[x]" });
    expect(bad("a : T ; b")).toMatchObject({ token: ";" , offset: 6 });
    expect(bad("a : T : U")).toMatchObject({ token: ":" });
    expect(bad("a :> ").reason).toContain("feature name");
    expect(bad("a <b").reason).toContain("`>`");
    expect(bad("").reason).toContain("Enter");
  });
});

const TEXT = `package P {
    part def T;
    part def Base { part parts; part mass; }
    part p : Base;
    part a : T :> parts = 1;
    part b;
    part c : T [1] { attribute z; }
    private part v;
    part w;
}
`;
function setup() {
  const ix = new ModelIndex();
  ix.setDocument(URI, TEXT);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
}
function run(plan: PlanResult): string {
  expect(plan.ok, JSON.stringify(plan)).toBe(true);
  if (!plan.ok) return "";
  const out = applyEdits(TEXT, groupByUri(plan.edits).get(URI) ?? []);
  expect(defaultDocumentParser(URI, out).errors).toEqual([]);
  return out;
}

describe("subsetting and redefinition planners", () => {
  test("adds :> before a value, after the type", () => {
    const { ix, q } = setup();
    expect(run(planSetSubsetting(ix, q("P::p"), ["parts"]))).toContain("part p : Base :> parts;");
    expect(run(planSetRedefinition(ix, q("P::c"), ["mass"]))).toContain("part c : T [1] :>> mass {");
  });
  test("replaces the current list", () => {
    const { ix, q } = setup();
    expect(run(planSetSubsetting(ix, q("P::a"), ["mass"]))).toContain("part a : T :> mass = 1;");
    expect(run(planSetSubsetting(ix, q("P::a"), ["mass", "parts"]))).toContain("part a : T :> mass, parts = 1;");
  });
  test("refuses a definition and an empty list", () => {
    const { ix, q } = setup();
    expect(planSetSubsetting(ix, q("P::T"), ["x"]).ok).toBe(false);
    expect(planSetRedefinition(ix, q("P::b"), []).ok).toBe(false);
  });
});

describe("planSetVisibility", () => {
  test("adds, changes and removes the keyword", () => {
    const { ix, q } = setup();
    expect(run(planSetVisibility(ix, q("P::w"), "protected"))).toContain("    protected part w;");
    expect(run(planSetVisibility(ix, q("P::v"), "public"))).toContain("    public part v;");
    const removed = run(planSetVisibility(ix, q("P::v"), undefined));
    expect(removed).toContain("    part v;");
    expect(removed).not.toContain("private");
  });
  test("refuses the same value, a bad value and a top-level element", () => {
    const { ix, q } = setup();
    expect(planSetVisibility(ix, q("P::v"), "private").ok).toBe(false);
    expect(planSetVisibility(ix, q("P::w"), "secret" as never).ok).toBe(false);
    expect(planSetVisibility(ix, q("P"), "private").ok).toBe(false);
  });
});
