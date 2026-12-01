import { describe, expect, it } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { applyEdits, groupByUri, planAddMetadata, planRemoveMetadata, type PlanResult } from "./index.js";

const A = "file:///ws/a.sysml";
const SRC = `package P {
    package X { metadata def Tag; }
    package Y { metadata def Tag; }
    part def T;
}
`;
const mk = (src: string) => {
  const i = new ModelIndex();
  i.setDocument(A, src);
  return i;
};
function out(i: ModelIndex, p: PlanResult): string {
  if (!p.ok) throw new Error(p.reason);
  let text = i.getDocument(A)!.text;
  for (const [, es] of groupByUri(p.edits)) text = applyEdits(text, es);
  expect(defaultDocumentParser(A, text).errors).toEqual([]);
  return text;
}

describe("metadata with the same simple name", () => {
  it("adds and removes by resolved definition", () => {
    let i = mk(SRC);
    i = mk(out(i, planAddMetadata(i, i.findByQualifiedName("P::T")[0]!, [{ name: "P::X::Tag", hash: true }])));
    i = mk(out(i, planAddMetadata(i, i.findByQualifiedName("P::T")[0]!, [{ name: "P::Y::Tag", hash: true }])));
    const t = i.getDocument(A)!.text;
    expect(t).toContain("import P::X::*;");
    expect(t).toContain("P::Y::Tag");
    const r = out(i, planRemoveMetadata(i, i.findByQualifiedName("P::T")[0]!, ["P::X::Tag", "#P::X::Tag"]));
    expect(r).not.toContain("#Tag part def T");
    expect(r).toContain("#P::Y::Tag");
  });
});
