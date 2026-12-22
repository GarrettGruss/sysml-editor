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
    // a feature that says its type keeps it: `redefines` is not added
    expect(supertypesOf(host.index, q("P::Car::e")).map((e) => e.qualifiedName)).toEqual(["P::Eng"]);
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
