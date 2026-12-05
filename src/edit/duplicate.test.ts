import { describe, expect, test } from "vitest";
import { ModelIndex, LIBRARY_URI_SCHEME, defaultDocumentParser } from "../model/index.js";
import { applyEdits, groupByUri } from "./text.js";
import { planDuplicate, type DuplicateOptions } from "./duplicate.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
const DOC = `package P {
    part def Engine;
    part def Car {
        part engine : Engine;
        attribute mass;
    }
    part car : Car {
        part e2 : Engine;
    }
    package Other {
        part def Holder;
    }
    port def Pd;
    part def Plain;
}
`;

function setup(text = DOC) {
  const ix = new ModelIndex();
  ix.setDocument(URI, text);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
}
function run(plan: PlanResult, text: string): string {
  expect(plan.ok, JSON.stringify(plan)).toBe(true);
  if (!plan.ok) return "";
  const out = applyEdits(text, groupByUri(plan.edits).get(URI) ?? []);
  expect(defaultDocumentParser(URI, out).errors).toEqual([]);
  return out;
}
const dup = (qns: string[], opts: DuplicateOptions = {}, text = DOC) => {
  const { ix, q } = setup(text);
  return planDuplicate(ix, qns.map(q), opts);
};
const reason = (p: PlanResult) => {
  expect(p.ok).toBe(false);
  return p.ok ? "" : p.reason;
};

describe("planDuplicate", () => {
  test("copies a definition with its contents under a unique name", () => {
    const out = run(dup(["P::Car"]), DOC);
    expect(out).toContain("part def Car_copy {");
    expect(out.match(/part engine : Engine;/g)).toHaveLength(2);
    expect(out.match(/attribute mass;/g)).toHaveLength(2);
  });

  test("the second copy is Car_copy2 and reports the new names", () => {
    const first = dup(["P::Car"]);
    const text = run(first, DOC);
    const { ix, q } = setup(text);
    const p = planDuplicate(ix, [q("P::Car")]);
    expect(p.ok && p.created).toEqual(["P::Car_copy2"]);
    expect(first.ok && first.created).toEqual(["P::Car_copy"]);
  });

  test("without contents the copy is the declaration alone", () => {
    const out = run(dup(["P::Car"], { withContents: false }), DOC);
    expect(out).toContain("part def Car_copy;");
    expect(out.match(/attribute mass;/g)).toHaveLength(1);
  });

  test("without references the copy drops its type", () => {
    const out = run(dup(["P::car"], { withReferences: false }), DOC);
    expect(out).toContain("part car_copy {");
    expect(out).not.toContain("car_copy : Car");
    const kept = run(dup(["P::car"]), DOC);
    expect(kept).toContain("part car_copy : Car {");
  });

  test("copies into a chosen owner, keeping the name when it is free", () => {
    const { ix, q } = setup();
    const p = planDuplicate(ix, [q("P::Plain")], { owner: q("P::Other") });
    const out = run(p, DOC);
    expect(out).toMatch(/package Other \{\s+part def Holder;\s+part def Plain_copy;/);
    expect(p.ok && p.created).toEqual(["P::Other::Plain_copy"]);
  });

  test("an explicit name that clashes refuses the plan", () => {
    expect(reason(dup(["P::Plain"], { name: "Engine" }))).toMatch(/already has a member named 'Engine'/);
    expect(run(dup(["P::Plain"], { name: "Fresh" }), DOC)).toContain("part def Fresh;");
  });

  test("refuses a forbidden owner, a copy into itself, and top-level elements", () => {
    const { ix, q } = setup();
    expect(reason(planDuplicate(ix, [q("P::Plain")], { owner: q("P::Pd") }))).toMatch(/cannot own/);
    expect(reason(planDuplicate(ix, [q("P::Car")], { owner: q("P::Car") }))).toMatch(/into itself/);
    expect(reason(planDuplicate(ix, [q("P")]))).toMatch(/top-level/);
    expect(reason(planDuplicate(ix, []))).toMatch(/at least one/);
  });

  test("refuses library content and leaves nothing changed", () => {
    const ix = new ModelIndex();
    ix.setDocument(`${LIBRARY_URI_SCHEME}:///Lib.sysml`, "package Lib { part def X; }");
    const x = ix.findByQualifiedName("Lib::X")[0]!;
    expect(planDuplicate(ix, [x]).ok).toBe(false);
  });

  test("a multi-selection is one plan with distinct names", () => {
    const { ix, q } = setup();
    const p = planDuplicate(ix, [q("P::Plain"), q("P::Engine"), q("P::Plain")]);
    const out = run(p, DOC);
    expect(out).toContain("part def Plain_copy;");
    expect(out).toContain("part def Engine_copy;");
    expect(p.ok && p.created).toEqual(["P::Plain_copy", "P::Engine_copy"]);
  });

  test("an element selected together with its owner is copied once, with the owner", () => {
    const { ix, q } = setup();
    const p = planDuplicate(ix, [q("P::Car"), q("P::Car::engine")]);
    expect(p.ok && p.created).toEqual(["P::Car_copy"]);
  });

  test("the plan only adds text, so undo (the inverse edits) restores the file", () => {
    const { ix, q } = setup();
    const p = planDuplicate(ix, [q("P::Plain")]);
    expect(p.ok).toBe(true);
    if (p.ok) expect(p.edits.every((e) => e.range.start === e.range.end)).toBe(true);
  });
});
