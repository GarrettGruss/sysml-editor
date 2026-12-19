/** Issue 793: derived parameter pins carry properties (locked when inherited). */
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { createDiagram } from "./create.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";

const SRC = `package P {
  part def D;
  action def A { in item x : D; }
  action def B :> A { out item y : D; }
  action b : B { in item own : D; }
}`;

describe("derived pins have props (#793)", () => {
  const index = new ModelIndex();
  index.setDocument("file:///w/m.sysml", SRC);
  const doc = createDiagram(index, "P::b", "actionFlow");
  const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
  const pin = (name: string) => vm.nodes.find((n) => n.id.startsWith("pin:") && n.label === name);
  it("an inherited pin is locked with the parameter's name and type", () => {
    const x = pin("x");
    expect(x?.props?.locked).toBe("inherited");
    expect(x?.props?.name).toBe("x");
    expect(x?.props?.type).toBe("D");
  });
  it("an own derived pin is editable", () => {
    const p = pin("own") ?? vm.nodes.find((n) => n.label === "own");
    expect(p?.props?.name).toBe("own");
    expect(p?.props?.locked).toBeUndefined();
  });
});
