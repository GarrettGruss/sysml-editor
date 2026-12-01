import { describe, expect, it } from "vitest";
import { ModelIndex, defaultDocumentParser, type Element } from "../model/index.js";
import { applyEdits, groupByUri, planAddMetadata, planAllocate, planFlow, planSetValue, planWithMetadata, newCommentDecl, type PlanResult } from "./index.js";

const A = "file:///ws/a.sysml";
const SRC = `package P {
    metadata def Cap;
    metadata def Vision { attribute text : ScalarValues::String; }
    item def D;
    part def Q;
    part w { part p1 : Q; part p2 : Q; }
    attribute id;
    attribute ver = 1;
    part def R { attribute n = 2 { doc /* d */ } }
}
package Model;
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

describe("metadata on new statements", () => {
  it("flow with a hash tag and an annotation", () => {
    const i = ix();
    const t = out(i, planWithMetadata(i, el(i, "P::w"), planFlow(i, el(i, "P::w"), "p1", "p2"), "flow", [{ name: "Cap", hash: true }, { name: "Vision", values: { text: "x" } }]));
    expect(t).toMatch(/#Cap flow from p1 to p2 \{\s*@Vision \{ text = "x"; \}\s*\}/);
  });
  it("flow with documentation keeps its body", () => {
    const i = ix();
    const t = out(i, planWithMetadata(i, el(i, "P::w"), planFlow(i, el(i, "P::w"), "p1", "p2", { documentation: "d" }), "flow", [{ name: "Vision" }]));
    expect(t).toMatch(/flow from p1 to p2 \{\s*@Vision;\s*doc/);
  });
  it("allocate", () => {
    const i = ix();
    const t = out(i, planWithMetadata(i, el(i, "P"), planAllocate(i, el(i, "P::w::p1"), el(i, "P::w::p2")), "allocate", [{ name: "Cap", hash: true }]));
    expect(t).toMatch(/#Cap allocate /);
  });
});

describe("attribute values", () => {
  it("sets, replaces and removes", () => {
    const i = ix();
    expect(out(i, planSetValue(i, el(i, "P::id"), "NENA-i3"))).toContain('attribute id = "NENA-i3";');
    expect(out(i, planSetValue(i, el(i, "P::ver"), { raw: "2 + 3" }))).toContain("attribute ver = 2 + 3;");
    expect(out(i, planSetValue(i, el(i, "P::ver"), undefined))).toContain("attribute ver;");
    expect(out(i, planSetValue(i, el(i, "P::R::n"), 7))).toContain("attribute n = 7 {");
  });
});

describe("documentation and metadata together", () => {
  it("one body on a semicolon package", () => {
    const i = ix();
    const doc = newCommentDecl("doc", "hello", "\n", "");
    const t = out(i, planAddMetadata(i, el(i, "Model"), [{ name: "P::Cap" }], [doc]));
    expect(t).toMatch(/package Model \{[\s\S]*doc \/\* hello \*\/\s*@[\w:]*Cap;/);
  });
});
