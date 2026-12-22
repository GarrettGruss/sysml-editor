import { describe, expect, test } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { planTreeDrop } from "./drop.js";
import { nodeForElement } from "./tree-model.js";

const URI = "file:///w/m.sysml";
const index = await modelOf({ [URI]: "package P { part def A; part def B { part x : A; } package Q; }" });
const reqIndex = await modelOf({
  [URI]: "package P { part def Person; requirement def R { subject s : Person; } requirement r : R; requirement plain; requirement def Other { subject t : Person; } }",
});
function setup() {
  const node = (qn: string) => nodeForElement(index, index.findByQualifiedName(qn)[0]!)!;
  return { index, node };
}

describe("planTreeDrop", () => {
  test("moves a member into another owner", () => {
    const s = setup();
    const r = planTreeDrop(s.index, ["P::A"], s.node("P::Q"));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.moves[0]!.owner.qualifiedName).toBe("P::Q");
  });
  test("refuses into itself, into its own content and into the same owner", () => {
    const s = setup();
    expect(planTreeDrop(s.index, ["P::B"], s.node("P::B"))).toMatchObject({ ok: false });
    expect(planTreeDrop(s.index, ["P"], s.node("P::B"))).toMatchObject({ ok: false });
    expect(planTreeDrop(s.index, ["P::A"], s.node("P"))).toMatchObject({ ok: false, reason: expect.stringContaining("already") });
  });
  test("refuses a kind the target cannot own and a missing target", () => {
    const s = setup();
    expect(planTreeDrop(s.index, ["P::A"], s.node("P::B::x"))).toMatchObject({ ok: false });
    expect(planTreeDrop(s.index, ["P::A"], undefined)).toMatchObject({ ok: false });
  });
  test("refuses a move into or out of a library folder", () => {
    const s = setup();
    expect(planTreeDrop(s.index, ["P::A"], s.node("P::Q"), ["file:///w"])).toMatchObject({ ok: false, reason: expect.stringContaining("read-only") });
  });
  test("refuses a subject dropped into a requirement usage that inherits one", () => {
    const node = (qn: string) => nodeForElement(reqIndex, reqIndex.findByQualifiedName(qn)[0]!)!;
    expect(planTreeDrop(reqIndex, ["P::Other::t"], node("P::r"))).toMatchObject({ ok: false, reason: expect.stringContaining("inherits a subject") });
    expect(planTreeDrop(reqIndex, ["P::Other::t"], node("P::plain"))).toMatchObject({ ok: true });
  });
  test("looks the dragged names up in the project of the drop target", () => {
    const s = setup();
    // A reader of several projects: the whole-workspace view finds nothing, the target's project has the names.
    const several = Object.assign(Object.create(s.index), { findByQualifiedName: () => [], readerFor: () => s.index, projectOf: () => "/w" });
    expect(planTreeDrop(several, ["P::A"], s.node("P::Q"))).toMatchObject({ ok: true });
  });
});
