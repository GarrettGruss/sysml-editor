import { describe, expect, it } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { type Element } from "../shared/model/types.js";
import { applyEdits, groupByUri, planAddMetadata, planAllocate, planFlow, planRemoveMetadata, type PlanResult } from "./index.js";

const A = "file:///ws/a.sysml";
const SRC = `package P {
    metadata def Vision { attribute text : ScalarValues::String; attribute level : ScalarValues::Integer; }
    metadata def Cap;
    item def D;
    part def Q;
    part def Plain;
    part def Tagged { doc /* x */ }
    part w { part p1 : Q; part p2 : Q; }
}
`;
const ix = () => {
  const i = new ModelIndex();
  i.setDocument(A, SRC);
  return i;
};
const el = (i: ModelIndex, qn: string): Element => i.findByQualifiedName(qn)[0]!;
function out(i: ModelIndex, p: PlanResult): string {
  if (!p.ok) throw new Error(p.reason);
  let text = i.getDocument(A)!.text;
  for (const [, es] of groupByUri(p.edits)) text = applyEdits(text, es);
  expect(defaultDocumentParser(A, text).errors).toEqual([]);
  return text;
}

describe("metadata", () => {
  it("adds an annotation with values and a hash tag", () => {
    const i = ix();
    const t = out(i, planAddMetadata(i, el(i, "P::Tagged"), [{ name: "Vision", values: { text: 'say "hi"', level: 2 } }, { name: "Cap", hash: true }]));
    expect(t).toContain('@Vision { text = "say \\"hi\\""; level = 2; }');
    expect(t).toContain("#Cap part def Tagged");
  });
  it("adds to a declaration without a body", () => {
    const i = ix();
    expect(out(i, planAddMetadata(i, el(i, "P::Plain"), [{ name: "Cap" }]))).toMatch(/part def Plain \{\s*@Cap;/);
  });
  it("refuses duplicates, unknown definitions and values on a hash tag", () => {
    const i = ix();
    const t = out(i, planAddMetadata(i, el(i, "P::Plain"), [{ name: "Cap", hash: true }]));
    const j = new ModelIndex();
    j.setDocument(A, t);
    expect(planAddMetadata(j, el(j, "P::Plain"), [{ name: "Cap" }]).ok).toBe(false);
    expect(planAddMetadata(i, el(i, "P::Plain"), [{ name: "Nope" }]).ok).toBe(false);
    expect(planAddMetadata(i, el(i, "P::Plain"), [{ name: "Vision", hash: true, values: { text: "x" } }]).ok).toBe(false);
    expect(planAddMetadata(i, el(i, "P::Plain"), [{ name: "D" }]).ok).toBe(false);
  });
  it("removes annotations and hash tags", () => {
    const i = ix();
    const t = out(i, planAddMetadata(i, el(i, "P::Tagged"), [{ name: "Vision", values: { text: "a" } }, { name: "Cap", hash: true }]));
    const j = new ModelIndex();
    j.setDocument(A, t);
    const r = out(j, planRemoveMetadata(j, el(j, "P::Tagged"), ["@Vision", "#Cap"]));
    expect(r).not.toContain("@Vision");
    expect(r).not.toContain("#Cap");
    expect(r).toContain("part def Tagged");
    expect(planRemoveMetadata(j, el(j, "P::Plain"), ["Cap"]).ok).toBe(false);
  });
});

describe("allocate and flow", () => {
  it("allocates", () => {
    const i = ix();
    expect(out(i, planAllocate(i, el(i, "P::Plain"), el(i, "P::Q")))).toContain("allocate Plain to Q;");
  });
  it("writes a flow with name, item type and doc", () => {
    const i = ix();
    const t = out(i, planFlow(i, el(i, "P::w"), "p1", "p2", { name: "f", itemType: el(i, "P::D"), documentation: "Carries data." }));
    expect(t).toMatch(/flow f of D from p1 to p2 \{\s*doc \/\* Carries data\. \*\/\s*\}/);
    expect(out(i, planFlow(i, el(i, "P::w"), "p1", "p2"))).toContain("flow from p1 to p2;");
  });
});
