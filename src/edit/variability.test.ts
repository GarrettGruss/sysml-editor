import { describe, expect, test } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { isVariant, isVariation, variantsOf } from "../shared/model/variability.js";
import { planAddVariant, planCreateVariation, planMarkVariant, planSetVariant, planSetVariation } from "./variability.js";
import { planInsertMember } from "./insert.js";
import { applyEdits, groupByUri } from "./text.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
const TEXT = `package P {
    part def Engine;
    part def Vehicle {
        part engine : Engine;
    }
    variation part def Choices :> Engine {
        variant part four;
        variant part six;
    }
    abstract part family : Vehicle {
        variation part :>> engine : Choices;
    }
    part config :> family;
    part chosen :> family {
        part :>> engine = engine::four;
    }
    part plain;
}
`;

function setup(text = TEXT) {
  const ix = new ModelIndex();
  ix.setDocument(URI, text);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
}
function after(plan: PlanResult, text = TEXT): string {
  expect(plan.ok, JSON.stringify(plan)).toBe(true);
  if (!plan.ok) return "";
  expect([...groupByUri(plan.edits).keys()]).toEqual([URI]);
  const out = applyEdits(text, groupByUri(plan.edits).get(URI) ?? []);
  expect(defaultDocumentParser(URI, out).errors).toEqual([]);
  return out;
}
const refusal = (p: PlanResult): string => (p.ok ? "" : p.reason);

describe("timeslice and snapshot members", () => {
  test("planInsertMember writes timeslice and snapshot, typed or not", () => {
    const { ix, q } = setup();
    expect(after(planInsertMember(ix, q("P::Vehicle"), { kind: "timeslice", name: "t1" }))).toContain("timeslice t1;");
    expect(after(planInsertMember(ix, q("P::plain"), { kind: "snapshot", name: "s1", type: q("P::Vehicle") }))).toContain("snapshot s1 : Vehicle;");
  });
});

describe("variation reading", () => {
  test("variation, variant and the variants of a point", () => {
    const { ix, q } = setup();
    expect(isVariation(ix, q("P::Choices"))).toBe(true);
    expect(isVariant(ix, q("P::Choices::four"))).toBe(true);
    expect(isVariation(ix, q("P::plain"))).toBe(false);
    const point = q("P::family::engine");
    expect(isVariation(ix, point)).toBe(true);
    expect(variantsOf(ix, point).map((v) => v.name)).toEqual(["four", "six"]);
  });
});

describe("planCreateVariation", () => {
  test("a variation definition with variants", () => {
    const { ix, q } = setup();
    const out = after(planCreateVariation(ix, q("P"), { kind: "part", definition: true, name: "Colors", variants: [{ name: "red" }, { name: "blue" }] }));
    expect(out).toContain("variation part def Colors {");
    expect(out).toContain("variant part red;");
    expect(out).toContain("variant part blue;");
  });
  test("a variation usage typed by a definition", () => {
    const { ix, q } = setup();
    const out = after(planCreateVariation(ix, q("P::family"), { kind: "part", name: "gearbox", type: q("P::Engine"), variants: [{ name: "manual" }] }));
    expect(out).toContain("variation part gearbox : Engine {");
  });
  test("refuses a clash, a duplicate variant and a variation definition with a type", () => {
    const { ix, q } = setup();
    expect(refusal(planCreateVariation(ix, q("P"), { kind: "part", definition: true, name: "Engine" }))).toMatch(/already/);
    expect(refusal(planCreateVariation(ix, q("P"), { kind: "part", name: "x", variants: [{ name: "a" }, { name: "a" }] }))).toMatch(/same name/);
    expect(refusal(planCreateVariation(ix, q("P"), { kind: "part", definition: true, name: "Z", type: "Engine" }))).toMatch(/no type/);
    expect(refusal(planCreateVariation(ix, q("P"), { kind: "package", name: "Z" }))).toMatch(/cannot be a variation/);
  });
});

describe("planAddVariant and planSetVariation", () => {
  test("adds a variant to a variation, in the variation's own kind", () => {
    const { ix, q } = setup();
    expect(after(planAddVariant(ix, q("P::Choices"), { name: "eight" }))).toContain("variant part eight;");
  });
  test("refuses a variant on an element that is not a variation, a clash and a library file", () => {
    const { ix, q } = setup();
    expect(refusal(planAddVariant(ix, q("P::plain"), { name: "x" }))).toMatch(/not a variation/);
    expect(refusal(planAddVariant(ix, q("P::Choices"), { name: "four" }))).toMatch(/already/);
    const lib = new ModelIndex();
    lib.setDocument("sysml-library:/x.sysml", "package L { variation part def V { variant part a; } }");
    expect(planAddVariant(lib, lib.findByQualifiedName("L::V")[0]!, { name: "b" }).ok).toBe(false);
  });
  test("marks an element a variation and back", () => {
    const { ix, q } = setup();
    const on = after(planSetVariation(ix, q("P::plain"), true));
    expect(on).toContain("variation part plain;");
    const back = new ModelIndex();
    back.setDocument(URI, on);
    expect(after(planSetVariation(back, back.findByQualifiedName("P::plain")[0]!, false), on)).toContain("part plain;");
  });
  test("refuses to remove a variation that still has variants, and to mark one twice", () => {
    const { ix, q } = setup();
    expect(refusal(planSetVariation(ix, q("P::Choices"), false))).toMatch(/variants/);
    expect(refusal(planSetVariation(ix, q("P::Choices"), true))).toMatch(/already/);
  });
  test("marks a member of a variation as a variant", () => {
    const { ix } = setup(`package P { variation part def V { part a; } }`);
    const a = ix.findByQualifiedName("P::V::a")[0]!;
    expect(after(planMarkVariant(ix, a), `package P { variation part def V { part a; } }`)).toContain("variant part a;");
    expect(refusal(planMarkVariant(ix, ix.findByQualifiedName("P::V")[0]!))).toMatch(/not a member of a variation/);
  });
});

describe("planSetVariant", () => {
  test("adds a redefinition that chooses the variant, without touching the declaration of the point", () => {
    const { ix, q } = setup();
    const point = inheritedMembers(ix, q("P::config")).find((i) => i.member.name === "engine")!.member;
    const four = q("P::Choices::four");
    const out = after(planSetVariant(ix, q("P::config"), point, four));
    expect(out).toContain(":>> engine = engine::four");
    expect(out).toContain("variation part :>> engine : Choices;");
  });
  test("changes and clears an existing choice", () => {
    const { ix, q } = setup();
    const point = q("P::family::engine");
    const out = after(planSetVariant(ix, q("P::chosen"), point, q("P::Choices::six")));
    expect(out).toContain(":>> engine = engine::six;");
    expect(out).not.toContain("engine::four");
    const cleared = after(planSetVariant(ix, q("P::chosen"), point, undefined));
    expect(cleared).not.toContain("engine::four");
    expect(cleared).not.toMatch(/part chosen[^}]*:>> engine/);
  });
  test("refuses a definition, a foreign variant and a clear without a choice", () => {
    const { ix, q } = setup();
    const point = inheritedMembers(ix, q("P::config")).find((i) => i.member.name === "engine")!.member;
    expect(refusal(planSetVariant(ix, q("P::Vehicle"), point, q("P::Choices::four")))).toMatch(/usage/);
    expect(refusal(planSetVariant(ix, q("P::config"), point, q("P::plain")))).toMatch(/not a variant/);
    expect(refusal(planSetVariant(ix, q("P::config"), point, undefined))).toMatch(/not chosen/);
  });
});

describe("deleting a variant", () => {
  test("removes the variant keyword with the member, for both forms", async () => {
    const text = "package P {\n  part a;\n  variation part def V {\n    variant part x;\n    variant a;\n  }\n}\n";
    const ix = new ModelIndex();
    ix.setDocument(URI, text);
    const { planDeleteElement } = await import("./delete.js");
    for (const el of ix.findByQualifiedName("P::V")[0]!.members) {
      const out = after(planDeleteElement(ix, el), text);
      expect(out.split("variant").length - 1).toBe(1);
    }
  });
});

describe("turning a variation off", () => {
  test("changes only that element, never the previous one", () => {
    const text = "package P {\n  variation part def A;\n  variation part def B;\n  variation part x;\n  variation part y;\n}\n";
    const ix = new ModelIndex();
    ix.setDocument(URI, text);
    for (const [qn, keep] of [["P::B", "variation part def A;"], ["P::y", "variation part x;"], ["P::A", "variation part def B;"]] as const) {
      const out = after(planSetVariation(ix, ix.findByQualifiedName(qn)[0]!, false), text);
      expect(out).toContain(keep);
      expect(out.split("variation").length - 1).toBe(3);
    }
  });
  test("refuses abstract elements with a message", () => {
    const ix = new ModelIndex();
    ix.setDocument(URI, "package P { abstract part a; }");
    expect(refusal(planSetVariation(ix, ix.findByQualifiedName("P::a")[0]!, true))).toMatch(/abstract/);
  });
});
