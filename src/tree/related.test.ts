import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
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
const opts = { ...DEFAULT_TREE_OPTIONS, structure: true };

function nodeAt(ix: ModelIndex, ...path: string[]): ModelNode {
  let n = rootNodes(ix, opts)[0]!;
  for (const name of path) {
    const next = childNodes(ix, n, opts).find((k) => nodeInfo(ix, k, opts)?.label === name);
    if (!next) throw new Error(`no ${name} below ${n.id}`);
    n = next;
  }
  return n;
}
const labels = (ix: ModelIndex, n: ModelNode) => childNodes(ix, n, opts).map((k) => nodeInfo(ix, k, opts)!.label);

describe("structure branches", () => {
  const ix = new ModelIndex();
  ix.setDocument(A, SRC);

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
    const ix2 = new ModelIndex();
    ix2.setDocument(A, SRC);
    const v = nodeAt(ix2, "Vehicle");
    const specs = () => childNodes(ix2, v, opts).find((k) => nodeInfo(ix2, k, opts)!.label === "Specializations")!;
    expect(labels(ix2, specs()).length).toBe(2);
    ix2.setDocument(A, SRC.replace("part def Truck :> Vehicle;", ""));
    expect(labels(ix2, specs())).toEqual(["Car"]);
  });

  it("a link node finds its target by name, not by list position", () => {
    const ix3 = new ModelIndex();
    ix3.setDocument(A, SRC);
    const v = nodeAt(ix3, "Vehicle");
    const specs = childNodes(ix3, v, opts).find((k) => nodeInfo(ix3, k, opts)!.label === "Specializations")!;
    const truck = childNodes(ix3, specs, opts).find((k) => nodeInfo(ix3, k, opts)!.label === "Truck")!;
    ix3.setDocument(A, SRC.replace("  part def Car :> Vehicle;\n", ""));
    expect(linkTarget(ix3, truck)!.element.name).toBe("Truck");
    ix3.setDocument(A, SRC.replace("  part def Truck :> Vehicle;\n", ""));
    expect(linkTarget(ix3, truck)).toBeUndefined();
  });
});
