import { describe, expect, test } from "vitest";
import type { PropertiesState } from "../../model-service/properties.js";
import { renderProperties } from "./render.js";

const ref = { id: "i", uri: "u" };
const base = (over: Partial<Extract<PropertiesState, { kind: "element" }>> = {}): Extract<PropertiesState, { kind: "element" }> => ({
  kind: "element", ref, elementKind: "part", qualifiedName: "P::v",
  fields: { name: { value: "v" }, shortName: { value: "" }, type: { value: "Vehicle" }, multiplicity: { value: "[1]" }, direction: { value: "in" }, visibility: { value: "private" }, documentation: { value: "a <b> & \"c\"" } },
  relationships: [], inherited: [], ...over,
});

describe("renderProperties", () => {
  test("renders empty and removed states", () => {
    expect(renderProperties({ kind: "none" })).toContain("props-empty");
    expect(renderProperties({ kind: "removed" })).toContain("removed");
  });

  test("renders every field with escaped values", () => {
    const h = renderProperties(base());
    for (const f of ["name", "shortName", "type", "multiplicity", "direction", "visibility", "documentation"]) expect(h).toContain(`data-field="${f}"`);
    expect(h).toContain('value="Vehicle"');
    expect(h).toContain("a &lt;b&gt; &amp; &quot;c&quot;");
    expect(h).not.toContain("<b>");
  });

  test("visibility is a choice of public, private and protected", () => {
    const h = renderProperties(base());
    expect(h).toContain('<option value="private" selected>private</option>');
    expect(h).toContain('<option value="protected">protected</option>');
  });

  test("disabled inputs show their reason", () => {
    const s = base();
    s.fields.type = { value: "", disabled: "Only a usage has a type." };
    const h = renderProperties(s);
    expect(h).toMatch(/id="f-type"[^>]* disabled title="Only a usage has a type\."/);
    expect(h).toContain('<div class="why">Only a usage has a type.</div>');
  });

  test("relationships are links only when they have a target", () => {
    const h = renderProperties(base({ relationships: [{ kind: "specializes", label: "A", target: ref }, { kind: "subsets", label: "B" }] }));
    expect(h).toContain('data-nav="0"');
    expect(h).not.toContain('data-nav="1"');
  });

  test("the inherited section is read-only: no inputs, Redefine enabled or disabled with a reason", () => {
    const h = renderProperties(base({ inherited: [
      { name: "mass", kind: "attribute", declaredIn: "P::Vehicle", member: ref, canRedefine: true },
      { name: "x", kind: "part", declaredIn: "P::V2", canRedefine: false, redefineReason: "Already redefined." },
    ] }));
    const section = h.slice(h.indexOf("Inherited"));
    expect(section).not.toContain("<input");
    expect(section).toContain("from P::Vehicle");
    expect(section).toContain('<button type="button" data-redefine="0">Redefine</button>');
    expect(section).toContain('data-redefine="1" disabled title="Already redefined."');
  });

  test("an expression gets a textarea and an Update button; none, none", () => {
    expect(renderProperties(base())).not.toContain("data-expression");
    const h = renderProperties(base({ expression: { label: "Guard", value: "a < b & c", exists: true } }));
    expect(h).toContain('data-expression="1"');
    expect(h).toContain("a &lt; b &amp; c");
    expect(h).toContain("data-update-expression");
    expect(h).toContain("Ctrl+Enter");
  });
});
