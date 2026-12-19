import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { createDiagram } from "./create.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";

const src = `package P {
  item def Item;
  part def D { }
  part sys {
    part a : D; part b : D;
    flow named of Item from a to b;
    flow same of Item from a to b;
    flow of Item from a to b;
  }
  part sys2 { part a : D; part b : D; flow Item of Item from a to b; }
  part sys3 { part a : D; part b : D; flow of p : Item from a to b; }
}`;

async function labels(root: string): Promise<(string | undefined)[]> {
  const index = await modelOf({ ["file:///w/M.sysml"]: src });
  const doc = createDiagram(index, root, "interconnection", {});
  const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
  return vm.edges.filter((e) => e.style === "flow").map((e) => e.label);
}

describe("flow edge labels", () => {
  it("a flow whose name differs from its item reads 'name : Item'; an unnamed one reads 'Item'", async () => {
    const l = await labels("P::sys");
    expect(l).toContain("named : Item");
    expect(l).toContain("same : Item");
    expect(l).toContain("Item");
  });
  it("a flow named like its item reads 'Item'", async () => {
    expect(await labels("P::sys2")).toEqual(["Item"]);
    expect(await labels("P::sys3")).toEqual(["Item"]);
  });
});
