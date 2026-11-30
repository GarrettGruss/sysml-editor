import { describe, expect, test } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { planConvert, planReplaceReference, planReverse } from "./repair.js";
import { applyEdits, groupByUri } from "./text.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
function setup(text: string) {
  const ix = new ModelIndex();
  ix.setDocument(URI, text);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
}
function after(plan: PlanResult, text: string): string {
  expect(plan.ok, JSON.stringify(plan)).toBe(true);
  if (!plan.ok) return "";
  const out = applyEdits(text, groupByUri(plan.edits).get(URI) ?? []);
  expect(defaultDocumentParser(URI, out).errors).toEqual([]);
  return out;
}
const reason = (p: PlanResult) => (p.ok ? "" : p.reason);

const BASE = `package P {
    part def Ship;
    part def Frigate :> Ship;
    part def Boat;
    attribute def Mass;
    part engine : Boat;
    part def Rig {
        part a : Ship;
        part b : Ship;
        part c;
        connect a to b;
    }
    dependency from Ship to Boat;
}
`;
const dependency = (ix: ModelIndex) => ix.getDocument(URI)!.model.roots[0]!.members.find((m) => m.kind === "dependency")!;

describe("planConvert", () => {
  test("part to item", () => {
    const { ix, q } = setup(BASE);
    expect(after(planConvert(ix, q("P::Rig::c"), "item"), BASE)).toContain("item c;");
    expect(reason(planConvert(ix, q("P::Rig::a"), "item"))).toMatch(/typed by/);
  });
  test("refused outside the group, with a reason", () => {
    const { ix, q } = setup(BASE);
    expect(reason(planConvert(ix, q("P::Mass"), "part def"))).toMatch(/cannot be converted/);
    expect(reason(planConvert(ix, q("P::Boat"), "action def"))).toMatch(/cannot be converted/);
  });
  test("refused when a specializing definition would disagree", () => {
    const { ix, q } = setup(BASE);
    expect(reason(planConvert(ix, q("P::Ship"), "item def"))).toMatch(/Frigate|Rig/);
  });
  test("refused when a usage typed by the definition would disagree", () => {
    const { ix, q } = setup(BASE);
    expect(reason(planConvert(ix, q("P::Boat"), "item def"))).toMatch(/engine/);
  });
  test("definition without referrers converts", () => {
    const t = "package P { part def Lone; }\n";
    const { ix, q } = setup(t);
    expect(after(planConvert(ix, q("P::Lone"), "item def"), t)).toContain("item def Lone;");
  });
});

describe("planReplaceReference", () => {
  test("replaces a type", () => {
    const { ix, q } = setup(BASE);
    expect(after(planReplaceReference(ix, q("P::engine"), q("P::Boat"), q("P::Ship")), BASE)).toContain("part engine : Ship;");
  });
  test("replaces a dependency end", () => {
    const { ix, q } = setup(BASE);
    expect(after(planReplaceReference(ix, dependency(ix), q("P::Boat"), q("P::Frigate")), BASE)).toContain("dependency from Ship to Frigate;");
  });
  test("refused for another kind or an absent reference", () => {
    const { ix, q } = setup(BASE);
    expect(reason(planReplaceReference(ix, q("P::engine"), q("P::Boat"), q("P::Mass")))).toMatch(/cannot replace/);
    expect(reason(planReplaceReference(ix, q("P::engine"), q("P::Ship"), q("P::Frigate")))).toMatch(/does not refer/);
  });
});

describe("planReverse", () => {
  test("swaps the ends of a connection and a dependency", () => {
    const { ix, q } = setup(BASE);
    const conn = q("P::Rig").members.find((m) => m.kind === "connect")!;
    expect(after(planReverse(ix, conn), BASE)).toContain("connect b to a;");
    expect(after(planReverse(ix, dependency(ix)), BASE)).toContain("dependency from Boat to Ship;");
  });
  test("refused for a non-relationship element", () => {
    const { ix, q } = setup(BASE);
    expect(reason(planReverse(ix, q("P::Ship")))).toMatch(/only/);
  });
});
