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
  action def Top {
    action b : B { in item own : D; }
  }
}`;

describe("derived pins have props (#793)", () => {
  const index = new ModelIndex();
  index.setDocument("file:///w/m.sysml", SRC);
  const doc = createDiagram(index, "P::Top", "actionFlow");
  const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
  const pin = (name: string) => vm.nodes.find((n) => n.id.startsWith("pin:") && n.label === name);
  it("an inherited pin is locked with the parameter's name and type", () => {
    const x = pin("x");
    expect(x?.props?.locked).toBe("inherited");
    expect(x?.props?.name).toBe("x");
    expect(x?.props?.type).toBe("D");
    expect(x?.inherited?.from).toBe("P::A");
  });
  it("an own derived pin is editable and names its parameter", () => {
    const p = pin("own");
    expect(p, JSON.stringify(vm.nodes.map((n) => n.id))).toBeDefined();
    expect(p?.props?.name).toBe("own");
    expect(p?.props?.qualifiedName).toBe("P::Top::b::own");
    expect(p?.props?.locked).toBeUndefined();
  });
});
