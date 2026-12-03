import { describe, expect, test } from "vitest";
import { ModelIndex, defaultDocumentParser, inheritedMembers } from "../model/index.js";
import { planRedefine } from "./redefine.js";
import { applyEdits, groupByUri } from "./text.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
const DEF = "file:///w/def.sysml";

const TEXT = `package P {
    attribute def Mass;
    part def Vehicle {
        attribute mass : Mass;
        in speed : Mass;
        part engine;
    }
    part v : Vehicle;
    part w : Vehicle {
        attribute mass : Mass;
    }
    part x : Vehicle {
        attribute :>> engine;
    }
}
`;

function setup(text = TEXT) {
  const ix = new ModelIndex();
  ix.setDocument(URI, text);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
}
function inh(ix: ModelIndex, usage: ReturnType<ModelIndex["findByQualifiedName"]>[number], name: string) {
  return inheritedMembers(ix, usage).find((i) => i.member.name === name)!.member;
}
function after(plan: PlanResult, text: string, uri = URI): string {
  expect(plan.ok, JSON.stringify(plan)).toBe(true);
  if (!plan.ok) return "";
  expect([...groupByUri(plan.edits).keys()]).toEqual([uri]);
  const out = applyEdits(text, groupByUri(plan.edits).get(uri) ?? []);
  expect(defaultDocumentParser(uri, out).errors).toEqual([]);
  return out;
}
const reason = (p: PlanResult) => (p.ok ? "" : p.reason);

describe("planRedefine", () => {
  test("creates a body and keeps the definition text unchanged", () => {
    const { ix, q } = setup();
    const v = q("P::v");
    const out = after(planRedefine(ix, v, inh(ix, v, "mass")), TEXT);
    expect(out).toContain("part v : Vehicle {");
    expect(out).toContain("attribute :>> mass;");
    expect(out.slice(out.indexOf("part def Vehicle"), out.indexOf("part v ")))
      .toBe(TEXT.slice(TEXT.indexOf("part def Vehicle"), TEXT.indexOf("part v ")));
  });

  test("the redefinition resolves and hides the inherited member", () => {
    const { ix, q } = setup();
    const v = q("P::v");
    const mass = inh(ix, v, "mass");
    const out = after(planRedefine(ix, v, mass), TEXT);
    ix.setDocument(URI, out);
    const v2 = ix.findByQualifiedName("P::v")[0]!;
    const own = v2.members.find((m) => m.redefines.includes("mass"))!;
    expect(own).toBeDefined();
    expect(own.redefines).toEqual(["mass"]);
    expect(own.name).toBe("mass");
    expect(inheritedMembers(ix, v2).some((i) => i.member.name === "mass")).toBe(false);
    expect(inheritedMembers(ix, v2).some((i) => i.member.name === "speed")).toBe(true);
  });

  test("copies the direction and adds type, multiplicity and value", () => {
    const { ix, q } = setup();
    const v = q("P::v");
    const out = after(planRedefine(ix, v, inh(ix, v, "speed"), { type: q("P::Mass"), multiplicity: "0..1", value: "5" }), TEXT);
    expect(out).toContain("in ref :>> speed : Mass[0..1] = 5;");
  });

  test("inserts into an existing body", () => {
    const { ix, q } = setup(TEXT.replace("part w : Vehicle {\n        attribute mass : Mass;\n    }", "part w : Vehicle {\n        part z;\n    }"));
    const w = q("P::w");
    const out = after(planRedefine(ix, w, inh(ix, w, "engine")), ix.getDocument(URI)!.text);
    expect(out).toMatch(/part z;\s+part :>> engine;/);
  });

  test("never edits the file that declares the definition", () => {
    const ix = new ModelIndex();
    ix.setDocument(DEF, "package D { attribute def Mass; part def Vehicle { attribute mass : Mass; } }");
    const use = "package U { part v : D::Vehicle; }";
    ix.setDocument(URI, use);
    const v = ix.findByQualifiedName("U::v")[0]!;
    const out = after(planRedefine(ix, v, inheritedMembers(ix, v)[0]!.member), use);
    expect(out).toContain("attribute :>> mass;");
  });

  test("refuses a definition", () => {
    const { ix, q } = setup();
    const vehicle = q("P::Vehicle");
    expect(reason(planRedefine(ix, vehicle, vehicle.members[0]!))).toContain("only be redefined in a usage");
  });

  test("refuses a feature that is already redefined", () => {
    const { ix, q } = setup();
    const x = q("P::x");
    expect(reason(planRedefine(ix, x, q("P::Vehicle::engine")))).toContain("already redefines");
  });

  test("refuses a feature that is not inherited", () => {
    const { ix, q } = setup();
    expect(reason(planRedefine(ix, q("P::w"), q("P::Vehicle::mass")))).toContain("not inherited");
    expect(reason(planRedefine(ix, q("P::v"), q("P::Mass")))).toContain("not inherited");
  });

  test("refuses a library member", () => {
    const ix = new ModelIndex();
    const lib = "sysml-library:/D.sysml";
    ix.setDocument(lib, "package D { part def Vehicle { attribute mass; } }");
    ix.setDocument(URI, "package U { part v : D::Vehicle; }");
    const v = ix.findByQualifiedName("U::v")[0]!;
    const m = ix.findByQualifiedName("D::Vehicle::mass")[0]!;
    expect(reason(planRedefine(ix, v, m))).toContain("library");
  });

  test("refuses a file with a syntax error", () => {
    const { ix, q } = setup();
    const v = q("P::v");
    const mass = inh(ix, v, "mass");
    ix.setDocument(URI, TEXT + "}");
    expect(planRedefine(ix, v, mass).ok).toBe(false);
  });

  test("refuses an invalid multiplicity or value", () => {
    const { ix, q } = setup();
    const v = q("P::v");
    const mass = inh(ix, v, "mass");
    expect(reason(planRedefine(ix, v, mass, { multiplicity: "[a;b]" }))).toContain("multiplicity");
    expect(reason(planRedefine(ix, v, mass, { value: "1; part x" }))).toContain("value");
  });
});
