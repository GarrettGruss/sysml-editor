import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { type Element } from "../shared/model/types.js";
import { applyEdits, groupByUri, planConnect, planSetDirection, planSubset, relationshipKinds, type PlanResult } from "./index.js";

const URI = "file:///w/m.sysml";
const TEXT = `package P {
  port def Pw;
  part def Hub {
    port a : Pw;
    port b : Pw;
    in item feed;
    attribute x;
    attribute y;
    part base;
    part kid :> base;
    part other;
    action act;
  }
}
`;
function setup(text = TEXT) {
  const ix = new ModelIndex();
  ix.setDocument(URI, text);
  expect(ix.getDocument(URI)!.errors).toEqual([]);
  return { ix, q: (qn: string): Element => ix.findByQualifiedName(qn)[0]!, text };
}
function apply(p: PlanResult, text: string): string {
  expect(p.ok, JSON.stringify(p)).toBe(true);
  return p.ok ? applyEdits(text, groupByUri(p.edits).get(URI) ?? []) : "";
}
const reparse = (t: string) => setup(t);

describe("connector forms", () => {
  test("interface and bind are written as their own statements; `connect a = b` is never written", () => {
    const { ix, q, text } = setup();
    const hub = q("P::Hub");
    const i = apply(planConnect(ix, hub, q("P::Hub::a"), q("P::Hub::b"), "interface"), text);
    expect(i).toContain("interface a to b;");
    const b = apply(planConnect(ix, hub, q("P::Hub::x"), q("P::Hub::y"), "bind"), text);
    expect(b).toContain("bind x = y;");
    expect(b).not.toMatch(/connect x = y/);
    const c = apply(planConnect(ix, hub, q("P::Hub::a"), q("P::Hub::b")), text);
    expect(c).toContain("connect a to b;");
    reparse(i);
    reparse(b);
  });
});

describe("subsetting", () => {
  test(":> is added to the usage and read back; again, itself and a cycle are refused", () => {
    const { ix, q, text } = setup();
    const r = apply(planSubset(ix, q("P::Hub::other"), q("P::Hub::base")), text);
    expect(r).toContain("part other :> base;");
    const two = reparse(r);
    expect(two.q("P::Hub::other").subsets).toEqual(["base"]);
    expect(planSubset(two.ix, two.q("P::Hub::other"), two.q("P::Hub::base"))).toMatchObject({ ok: false });
    expect(planSubset(ix, q("P::Hub::base"), q("P::Hub::kid"))).toMatchObject({ ok: false });
    expect(planSubset(ix, q("P::Hub::base"), q("P::Hub::base"))).toMatchObject({ ok: false });
    expect(planSubset(ix, q("P::Hub::other"), q("P::Hub::x"))).toMatchObject({ ok: false });
  });
  test("an existing subsetting keeps the old target and adds the new one", () => {
    const { ix, q, text } = setup();
    const r = apply(planSubset(ix, q("P::Hub::kid"), q("P::Hub::other")), text);
    expect(r).toContain("part kid :> base, other;");
  });
});

describe("direction", () => {
  test("set, change and remove the keyword of a port, item or attribute", () => {
    const { ix, q, text } = setup();
    const added = apply(planSetDirection(ix, q("P::Hub::a"), "out"), text);
    expect(added).toContain("out port a : Pw;");
    expect(reparse(added).q("P::Hub::a").direction).toBe("out");
    const changed = apply(planSetDirection(ix, q("P::Hub::feed"), "inout"), text);
    expect(changed).toContain("inout item feed;");
    const removed = apply(planSetDirection(ix, q("P::Hub::feed"), undefined), text);
    expect(removed).toContain("    item feed;");
    expect(reparse(removed).q("P::Hub::feed").direction).toBeUndefined();
  });
  test("a part or the same direction is refused", () => {
    const { ix, q } = setup();
    expect(planSetDirection(ix, q("P::Hub::base"), "in")).toMatchObject({ ok: false });
    expect(planSetDirection(ix, q("P::Hub::feed"), "in")).toMatchObject({ ok: false });
    expect(planSetDirection(ix, q("P::Hub::a"), undefined)).toMatchObject({ ok: false });
  });
  test("a visibility keyword stays in front", () => {
    const { ix, q, text } = setup("package P { part def H { private port a; } }");
    expect(apply(planSetDirection(ix, q("P::H::a"), "in"), text)).toContain("private in port a;");
  });
});

describe("relationship kinds for connectors", () => {
  test("interface needs two ports, binding two features, subsetting two usages of a kind; others are refused with the reason", () => {
    const { ix, q } = setup();
    const kinds = (a: string, b: string) => relationshipKinds(ix, q(a), q(b), { deep: true });
    const valid = (a: string, b: string) => kinds(a, b).filter((k) => k.valid).map((k) => k.kind);
    expect(valid("P::Hub::a", "P::Hub::b")).toEqual(expect.arrayContaining(["interface", "binding", "connection"]));
    expect(valid("P::Hub::x", "P::Hub::y")).toEqual(expect.arrayContaining(["binding", "subsetting"]));
    expect(valid("P::Hub::x", "P::Hub::y")).not.toContain("interface");
    const refused = kinds("P::Hub::act", "P::Hub::x").filter((k) => ["interface", "binding", "subsetting"].includes(k.kind));
    expect(refused.every((k) => !k.valid && typeof k.reason === "string")).toBe(true);
    expect(refused.find((k) => k.kind === "interface")!.reason).toMatch(/both ends must be port usages/);
  });
});

describe("subsetting details", () => {
  test("a feature the usage already sees is written by its name, without an import", () => {
    const { ix, q, text } = setup("package P { part a { part x; } part b :> a { part y; } }");
    const r = apply(planSubset(ix, q("P::b::y"), q("P::a::x")), text);
    expect(r).toContain("part y :> x;");
    expect(r).not.toContain("import");
    expect(reparse(r).q("P::b::y").subsets).toEqual(["x"]);
  });
  test("a usage can subset a usage of another kind when its type conforms to the other's", () => {
    const { ix, q, text } = setup("package P { occurrence def O; part def Pt :> O; occurrence o : O; part p : Pt; part untyped; }");
    expect(apply(planSubset(ix, q("P::p"), q("P::o")), text)).toContain("part p : Pt :> o;");
    expect(planSubset(ix, q("P::untyped"), q("P::o"))).toMatchObject({ ok: false });
  });
});

describe("end features", () => {
  test("take no direction", () => {
    const { ix, q } = setup("package P { port def Pw; part def A { end port e : Pw; port q; } }");
    expect(planSetDirection(ix, q("P::A::e"), "out")).toMatchObject({ ok: false });
    expect(planSetDirection(ix, q("P::A::q"), "out")).toMatchObject({ ok: true });
  });
});
