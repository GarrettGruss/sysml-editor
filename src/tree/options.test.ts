import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { type ModelReader } from "../shared/model/reader.js";
import { childNodes, messageText, nodeInfo, resolveNode, rootNodes, isRelationsNode } from "./tree-model.js";
import { DEFAULT_TREE_OPTIONS, readTreeOptions, type TreeOptions } from "./options.js";

const URI = "file:///w/o.sysml";
const SRC = `package P {
  part def Zed;
  part def Alpha;
  part b : Alpha;
  part a : Zed;
  package Inner { part def Deep; }
}`;

const model = await modelOf({ [URI]: SRC });
function setup() {
  return model;
}
const opts = (o: Partial<TreeOptions>): TreeOptions => ({ ...DEFAULT_TREE_OPTIONS, ...o });
const labels = (ix: ModelReader, kids: ReturnType<typeof childNodes>, o: TreeOptions) => kids.map((k) => nodeInfo(ix, k, o)!.label);

describe("tree options", () => {
  it("keeps source order by default", () => {
    const ix = setup();
    const p = rootNodes(ix)[0]!;
    expect(labels(ix, childNodes(ix, p), DEFAULT_TREE_OPTIONS)).toEqual(["Zed", "Alpha", "b", "a", "Inner"]);
  });

  it("sorts alphabetically and node ids still resolve", () => {
    const ix = setup();
    const o = opts({ sort: "alphabetical" });
    const p = rootNodes(ix, o)[0]!;
    const kids = childNodes(ix, p, o);
    expect(labels(ix, kids, o)).toEqual(["a", "Alpha", "b", "Inner", "Zed"]);
    expect(kids.every((k) => resolveNode(ix, k))).toBe(true);
    // ids are the same as in source order
    expect(new Set(kids.map((k) => k.id))).toEqual(new Set(childNodes(ix, p).map((k) => k.id)));
  });

  it("shows qualified names", () => {
    const ix = setup();
    const o = opts({ qualifiedNames: true });
    const p = rootNodes(ix, o)[0]!;
    expect(labels(ix, childNodes(ix, p, o), o)).toContain("P::Inner");
    expect(nodeInfo(ix, p, DEFAULT_TREE_OPTIONS)!.label).toBe("P");
  });

  it("adds a Relations branch listing declared relationships", () => {
    const ix = setup();
    const o = opts({ relations: true });
    const p = rootNodes(ix, o)[0]!;
    const b = childNodes(ix, p, o).find((k) => nodeInfo(ix, k, o)!.label === "b")!;
    expect(nodeInfo(ix, b, o)!.hasChildren).toBe(true);
    const [rel] = childNodes(ix, b, o);
    expect(isRelationsNode(rel!)).toBe(true);
    expect(nodeInfo(ix, rel!, o)!.label).toBe("Relations");
    expect(childNodes(ix, rel!, o).map(messageText)).toEqual(["type: Alpha"]);
    // no branch when off, or when the element has no relationships
    expect(childNodes(ix, p).some(isRelationsNode)).toBe(false);
    const alpha = childNodes(ix, p, o).find((k) => nodeInfo(ix, k, o)!.label === "Alpha")!;
    expect(nodeInfo(ix, alpha, o)!.hasChildren).toBe(false);
  });

  it("reads settings and ignores unknown values", () => {
    const get = (m: Record<string, unknown>) => <T>(k: string, d: T) => (k in m ? (m[k] as T) : d);
    expect(readTreeOptions(get({ "tree.sort": "alphabetical", "tree.qualifiedNames": true, "tree.relations": true }))).toEqual({ sort: "alphabetical", qualifiedNames: true, relations: true, expressionInternals: false });
    expect(readTreeOptions(get({ "tree.sort": "weird" }))).toEqual(DEFAULT_TREE_OPTIONS);
  });
});
