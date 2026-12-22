import { describe, expect, test } from "vitest";
import { inheritedMembers, supertypesOf } from "./inherited.js";
import { FakeHost } from "../../model-service/fake-host.js";
import { parseDiagram, VERSION_2_MESSAGE } from "../diagram-format.js";

const U = "file:///w/m.sysml";
// The same model as `untyped_redefinition_inherits_from_the_redefined_feature` in crates/sysml-core/tests/validate.rs (#909).
const MODEL = "package P { part def Eng { part cyl; part pwr; } part def Car { part e : Eng; } part c1 : Car { part :>> e; } part c2 : Car { part x :>> e; } part c3 : Car { part :>> e { part :>> pwr; } } }";

describe("a redefinition without its own type (#909)", () => {
  test("inherits the members of the redefined feature's type; a member it redefines hides the inherited one", async () => {
    const host = new FakeHost();
    await host.addDocument(U, MODEL);
    const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
    const redef = (qn: string) => q(qn).members.find((m) => m.redefines.length > 0)!;
    const names = (e: Parameters<typeof inheritedMembers>[1]) => inheritedMembers(host.index, e).map((m) => m.member.name);
    expect(names(redef("P::c1"))).toEqual(["cyl", "pwr"]);
    expect(names(redef("P::c2"))).toEqual(["cyl", "pwr"]);
    // a member the usage redefines hides the inherited one
    expect(names(redef("P::c3"))).toEqual(["cyl"]);
    expect(supertypesOf(host.index, q("P::Car::e")).map((e) => e.qualifiedName)).toEqual(["P::Eng"]);
  });
});

describe("a redefinition with its own type or subsetting (#909)", () => {
  // The same model as `redefinition_with_its_own_type_or_subsetting_inherits_too` in crates/sysml-core/tests/validate.rs.
  const TYPED = `package P {
  part def Eng { part cyl; }
  part def Turbo { part fan; }
  part def Car { part e : Eng { part mount; } part f : Turbo; part g : Eng; }
  part c1 : Car { part x : Turbo :>> e; }
  part c2 : Car { part y :>> e :> f; }
  part c3 : Car { part z :>> e, f; }
  part c4 : Car { part w :>> e { part e; } }
}`;
  test("inherits from the redefined feature as well", async () => {
    const host = new FakeHost();
    await host.addDocument(U, TYPED);
    const names = (qn: string) => inheritedMembers(host.index, host.index.findByQualifiedName(qn)[0]!).map((m) => m.member.name);
    expect(names("P::c1::x")).toEqual(["fan", "mount", "cyl"]);
    expect(names("P::c2::y")).toEqual(["mount", "fan", "cyl"]);
    expect(names("P::c3::z")).toEqual(["mount", "cyl", "fan"]);
    expect(names("P::c4::w")).toEqual(["mount", "cyl"]);
  });
});

describe("a version 2 diagram (#912)", () => {
  test("is refused with one message that says how to get back", () => {
    const r = parseDiagram('{"version":2,"kind":"general","root":{"hint":"P"},"sources":[],"nodes":[],"edges":[]}');
    expect(r).toEqual({ ok: false, problems: [{ path: "$.version", message: VERSION_2_MESSAGE }] });
    expect(VERSION_2_MESSAGE).toContain(".v1.bak");
    expect(VERSION_2_MESSAGE).toContain("migrate --to 1");
  });
  test("another unknown version keeps the generic message", () => {
    const r = parseDiagram('{"version":3}');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems[0]!.message).toMatch(/Unsupported version 3/);
  });
});
