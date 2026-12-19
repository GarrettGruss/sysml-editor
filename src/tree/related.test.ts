import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { type ModelReader } from "../shared/model/reader.js";
import { DEFAULT_TREE_OPTIONS } from "./options.js";
import { childNodes, linkTarget, nodeInfo, resolveNode, rootNodes, type ModelNode } from "./tree-model.js";

const A = "file:///w/a.sysml";
const SRC = `package P {
  part def Vehicle { attribute mass; part wheel; }
  part def Car :> Vehicle;
  part def Truck :> Vehicle;
  part car : Car;
  part fleet { part v : Vehicle; }
  satisfy R by car;
  requirement R;
}
`;
const ix = await modelOf({ [A]: SRC });
const noTruck = await modelOf({ [A]: SRC.replace("part def Truck :> Vehicle;", "") });
const noCar = await modelOf({ [A]: SRC.replace("  part def Car :> Vehicle;\n", "") });
const opts = { ...DEFAULT_TREE_OPTIONS, structure: true };

function nodeAt(ix: ModelReader, ...path: string[]): ModelNode {
  let n = rootNodes(ix, opts)[0]!;
  for (const name of path) {
    const next = childNodes(ix, n, opts).find((k) => nodeInfo(ix, k, opts)?.label === name);
    if (!next) throw new Error(`no ${name} below ${n.id}`);
    n = next;
  }
  return n;
}
const labels = (ix: ModelReader, n: ModelNode) => childNodes(ix, n, opts).map((k) => nodeInfo(ix, k, opts)!.label);

describe("structure branches", () => {
  it("lists the specializations and usages of a definition", () => {
    const vehicle = nodeAt(ix, "Vehicle");
    expect(labels(ix, vehicle)).toEqual(expect.arrayContaining(["Specializations", "Usages", "Related elements"]));
    const specs = childNodes(ix, vehicle, opts).find((k) => nodeInfo(ix, k, opts)!.label === "Specializations")!;
    expect(labels(ix, specs).sort()).toEqual(["Car", "Truck"]);
    const usages = childNodes(ix, vehicle, opts).find((k) => nodeInfo(ix, k, opts)!.label === "Usages")!;
    expect(labels(ix, usages)).toEqual(["v"]);
  });

  it("lists the type chain and inherited features of a usage", () => {
    const car = nodeAt(ix, "car");
    expect(labels(ix, car)).toEqual(expect.arrayContaining(["Type chain", "Inherited features"]));
    const chain = childNodes(ix, car, opts).find((k) => nodeInfo(ix, k, opts)!.label === "Type chain")!;
    expect(labels(ix, chain)).toEqual(["Car", "Vehicle"]);
    const inherited = childNodes(ix, car, opts).find((k) => nodeInfo(ix, k, opts)!.label === "Inherited features")!;
    expect(labels(ix, inherited).sort()).toEqual(["mass", "wheel"]);
  });

  it("lists referencing and referenced elements and resolves links to elements", () => {
    const car = nodeAt(ix, "car");
    const related = childNodes(ix, car, opts).find((k) => nodeInfo(ix, k, opts)!.label === "Related elements")!;
    const targets = childNodes(ix, related, opts).map((k) => linkTarget(ix, k)!);
    expect(targets.map((t) => `${t.note}:${t.element.name ?? t.element.kind}`)).toContain("references:Car");
    expect(targets.some((t) => t.note === "referenced by" && t.element.kind.includes("satisfy"))).toBe(true);
    const link = childNodes(ix, related, opts)[0]!;
    expect(resolveNode(ix, link)).toBeUndefined();
    expect(childNodes(ix, link, opts)).toEqual([]);
  });

  it("adds nothing unless the option is on, and refreshes when the model changes", () => {
    const vehicle = nodeAt(ix, "Vehicle");
    expect(childNodes(ix, vehicle).map((k) => k.kind)).not.toContain("group");
    const specsIn = (m: ModelReader) => childNodes(m, nodeAt(m, "Vehicle"), opts).find((k) => nodeInfo(m, k, opts)!.label === "Specializations")!;
    expect(labels(ix, specsIn(ix)).length).toBe(2);
    expect(labels(noTruck, specsIn(noTruck))).toEqual(["Car"]);
  });

  it("a link node finds its target by name, not by list position", () => {
    const v = nodeAt(ix, "Vehicle");
    const specs = childNodes(ix, v, opts).find((k) => nodeInfo(ix, k, opts)!.label === "Specializations")!;
    const truck = childNodes(ix, specs, opts).find((k) => nodeInfo(ix, k, opts)!.label === "Truck")!;
    expect(linkTarget(noCar, truck)!.element.name).toBe("Truck");
    expect(linkTarget(noTruck, truck)).toBeUndefined();
  });
});
