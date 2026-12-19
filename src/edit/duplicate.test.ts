import { describe, expect, test } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { LIBRARY_URI_SCHEME } from "../shared/model/library-uri.js";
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

  test("createdFor lines up with the elements asked for, whatever their owners", () => {
    const text = `package P {
    part def Pd;
    part car { part a; part b; }
    part x;
}
`;
    const { ix, q } = setup(text);
    const p = planDuplicate(ix, [q("P::car::a"), q("P::x"), q("P::car::b")]);
    expect(p.ok && p.createdFor).toEqual(["P::car::a_copy", "P::x_copy", "P::car::b_copy"]);
    const { ix: ix2, q: q2 } = setup();
    const p2 = planDuplicate(ix2, [q2("P::Car::engine"), q2("P::Car")]);
    expect(p2.ok && p2.createdFor).toEqual([null, "P::Car_copy"]);
    expect(p2.ok && p2.created).toEqual(["P::Car_copy"]);
  });

  test("a copy in another owner keeps internal references: connect a.p to b.q now reaches the copy's own parts", () => {
    const text = `package P {
    port def Pd;
    part car {
        part a { port p : Pd; }
        part b { port q : Pd; }
        connect a.p to b.q;
    }
    package Q { }
}
`;
    const { ix, q } = setup(text);
    const p = planDuplicate(ix, [q("P::car")], { owner: q("P::Q") });
    const out = run(p, text);
    expect(out).toMatch(/package Q \{\s+part car_copy \{/);
    expect(out.match(/connect a\.p to b\.q;/g)).toHaveLength(2);
    expect(p.ok && p.created).toEqual(["P::Q::car_copy"]);
  });

  test("a copy that would refer to a different element in the new owner is still refused", () => {
    const text = `package P {
    part def E;
    part x : E;
    package Q { part def E; }
}
`;
    const { ix, q } = setup(text);
    expect(reason(planDuplicate(ix, [q("P::x")], { owner: q("P::Q") }))).toMatch(/different elements/);
  });

  test("compact syntax without spaces is removed when references are off", () => {
    const text = `package P {
    part def E;
    part x:E;
    part y :> x;
    part z:>x;
    part w defined by E;
}
`;
    for (const [qn, want] of [["P::x", "part x_copy;"], ["P::y", "part y_copy;"], ["P::z", "part z_copy;"], ["P::w", "part w_copy;"]] as const) {
      const { ix, q } = setup(text);
      expect(run(planDuplicate(ix, [q(qn)], { withReferences: false }), text)).toContain(want);
    }
  });
});
