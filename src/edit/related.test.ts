import { describe, expect, test } from "vitest";
import { inheritedMembers } from "../shared/model/inherited.js";
import { applyEdits, planSetType } from "./index.js";
import { ModelIndex } from "../model/index.js";
import { relatedElements } from "./related.js";

describe("relatedElements (#451)", () => {
  test("flows and messages typed by an item refer to it", () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/m.sysml", "package P { item def IR; action def B { action s; action t; flow f of IR from s to t; message m of IR from s to t; } flow top of IR from P::B::s to P::B::t; }");
    const r = relatedElements(ix, ix.findByQualifiedName("P::IR")[0]!);
    expect(r.referencedBy.map((x) => x.qualifiedName).sort()).toEqual(["P::B::f", "P::B::m", "P::top"]);
    expect(r.referencedBy.every((x) => x.via === "payload")).toBe(true);
  });
});

describe("payload types are not typings of a flow (#451)", () => {
  const SRC = "package P { item def IR; item def Other; flow def FD; action def B { action s; action t; flow f1 of IR from s to t; flow f2 : FD of IR from s to t; } }";
  const mk = () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/m.sysml", SRC);
    return ix;
  };
  test("types and typeNames stay as written; the payload is kept apart", () => {
    const ix = mk();
    const f1 = ix.findByQualifiedName("P::B::f1")[0]!;
    const f2 = ix.findByQualifiedName("P::B::f2")[0]!;
    expect(f1.typeNames).toEqual([]);
    expect(f2.typeNames).toEqual(["FD"]);
    expect(f1.payloadTypes).toEqual(["IR"]);
    expect(inheritedMembers(ix, f1)).toEqual([]);
  });
  test("planSetType works on both flow shapes and clears the type", () => {
    const ix = mk();
    const f1 = ix.findByQualifiedName("P::B::f1")[0]!;
    const f2 = ix.findByQualifiedName("P::B::f2")[0]!;
    const other = ix.findByQualifiedName("P::Other")[0]!;
    const set1 = planSetType(ix, f1, other);
    expect(set1.ok ? "" : set1.reason).toBe("");
    if (set1.ok) {
      const t = applyEdits(SRC, set1.edits.filter((e) => e.uri === "file:///w/m.sysml"));
      expect(t).toContain("of IR");
    }
    const set2 = planSetType(ix, f2, other);
    expect(set2.ok ? "" : set2.reason).toBe("");
    if (set2.ok) expect(applyEdits(SRC, set2.edits)).toContain("of IR");
    const clr = planSetType(ix, f2, undefined);
    expect(clr.ok ? "" : clr.reason).toBe("");
    if (clr.ok) expect(applyEdits(SRC, clr.edits)).toContain("of IR");
  });
});
