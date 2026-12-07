import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { relatedElements } from "./related.js";

describe("relatedElements (#451)", () => {
  test("flows and messages typed by an item refer to it", () => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/m.sysml", "package P { item def IR; action def B { action s; action t; flow f of IR from s to t; message m of IR from s to t; } flow top of IR from P::B::s to P::B::t; }");
    const r = relatedElements(ix, ix.findByQualifiedName("P::IR")[0]!);
    expect(r.referencedBy.map((x) => x.qualifiedName).sort()).toEqual(["P::B::f", "P::B::m", "P::top"]);
    expect(r.referencedBy.every((x) => x.via === "type")).toBe(true);
  });
});
