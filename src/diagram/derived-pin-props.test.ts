/** Issue 793: derived parameter pins carry properties (locked when inherited). */
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { createDiagram } from "./create.js";
import { materializePins } from "./edits.js";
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

const index = await modelOf({ "file:///w/m.sysml": SRC });
const doc = createDiagram(index, "P::Top", "actionFlow");
const vm = buildViewModel(doc, resolveDiagram(doc, index), index);

describe("derived pins have props (#793)", () => {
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

describe("an in and an out of one name (#956)", () => {
  it("moving the first stores it; moving the other stores nothing and leaves the first alone", async () => {
    const ix = await modelOf({ "file:///w/m.sysml": "package P { action def H { in item md; out item md; } }" });
    const d = createDiagram(ix, "P::H", "actionFlow");
    const v = buildViewModel(d, resolveDiagram(d, ix), ix);
    const move = (dir: string) => materializePins(d, [{ id: v.nodes.find((n) => n.pin?.direction === dir)!.id, x: 5, y: 6 }], v, ix);
    expect(move("out")).toEqual({ doc: d, boxes: [] });
    const r = move("in");
    expect(r.boxes).toHaveLength(1);
    const after = buildViewModel(r.doc, resolveDiagram(r.doc, ix), ix);
    expect(after.nodes.filter((n) => n.pin).map((n) => [n.id.startsWith("pin:"), n.pin!.direction])).toEqual(expect.arrayContaining([[false, "in"], [true, "out"]]));
  });

  it("a saved flow keeps its route when a second parameter doubles the name of its pin", async () => {
    const points = [{ x: 0, y: 0 }, { x: 50, y: 0 }];
    const view = async (extra: string) => {
      const ix = await modelOf({ "file:///w/m.sysml": `package P { action def T { action a { out item md; ${extra} } action b { in item md; } flow from a.md to b.md; } }` });
      const base = createDiagram(ix, "P::T", "actionFlow");
      const e = base.edges.find((x) => x.locator?.kind === "flow")!;
      const d = { ...base, edges: base.edges.map((x) => (x === e ? { ...x, points } : x)) };
      return buildViewModel(d, resolveDiagram(d, ix), ix).edges.find((x) => x.id === e.id)!;
    };
    const one = await view(""), two = await view("in item md;");
    expect(one.source).toMatch(/^pin:[^:]+:md$/);
    expect(two.source).toMatch(/^pin:[^:]+:out:md$/);
    expect([one.points, two.points, two.target]).toEqual([points, points, one.target]);
  });
});
