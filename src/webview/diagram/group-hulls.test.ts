import { describe, expect, it } from "vitest";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import type { Box } from "./geometry.js";
import { groupHulls } from "./group-hulls.js";
import { HULL_PAD } from "./layout-groups.js";
import { arialMeasure } from "./arial-measure.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const node = (id: string): VmNode => ({ id, shape: "usage", label: id, resolved: true });
const vm = (groups: DiagramGroup[]): ViewModel => ({ kind: "general", root: "R", nodes: ["a", "b", "c", "d"].map(node), edges: [], groups });
const abs = new Map<string, Box>([["a", { x: 0, y: 0, w: 50, h: 30 }], ["b", { x: 100, y: 0, w: 50, h: 30 }], ["c", { x: 0, y: 100, w: 50, h: 30 }], ["d", { x: 300, y: 300, w: 50, h: 30 }]]);
const none = new Set<string>();

describe("group outlines", () => {
  it("a group without a hull is drawn only while a member is selected", () => {
    const v = vm([{ id: "g", members: ["a", "b"] }]);
    expect(groupHulls(v, abs, none)).toEqual([]);
    expect(groupHulls(v, abs, new Set(["c"]))).toEqual([]);
    const [h] = groupHulls(v, abs, new Set(["b"]));
    expect(h).toMatchObject({ id: "g", always: false, title: "" });
    expect(h!.box).toEqual({ x: -HULL_PAD, y: -HULL_PAD, w: 150 + 2 * HULL_PAD, h: 30 + 2 * HULL_PAD });
  });
  it("a dashed hull is always drawn, with its title", () => {
    const [h] = groupHulls(vm([{ id: "g", title: "Core", members: ["a", "b"], hull: "dashed" }]), abs, none);
    expect(h).toMatchObject({ always: true, title: "Core", box: { x: -HULL_PAD, y: -HULL_PAD } });
  });
  it("an outer outline encloses the one it holds; a member of the inner group shows both", () => {
    const v = vm([{ id: "o", members: ["c", "i"], hull: "dashed" }, { id: "i", members: ["a", "b"], hull: "dashed" }]);
    const [outer, inner] = groupHulls(v, abs, none);
    expect(outer!.id).toBe("o");
    expect(inner!.id).toBe("i");
    expect(outer!.box.x).toBeLessThan(inner!.box.x);
    expect(outer!.box.y + outer!.box.h).toBeGreaterThan(inner!.box.y + inner!.box.h);
  });
  it("no outline in a sequence diagram or for an ignored group", () => {
    expect(groupHulls({ ...vm([{ id: "g", members: ["a", "b"], hull: "dashed" }]), kind: "sequence" }, abs, none)).toEqual([]);
    expect(groupHulls(vm([{ id: "g", members: ["a", "zz"], hull: "dashed" }, { id: "h", members: ["a", "b"], hull: "dashed" }]), abs, none).map((x) => x.id)).toEqual(["g"]);
  });
  it("the drawing shows a dashed hull in an export and a faint outline only with a selection", () => {
    const rel = new Map(abs);
    const v = vm([{ id: "g", title: "Core", members: ["a", "b"], hull: "dashed" }, { id: "f", members: ["c", "d"] }]);
    const exported = buildSvg(v, rel, arialMeasure, { palette: LIGHT_PALETTE }, { selected: none });
    expect(exported.content).toContain('data-group="g"');
    expect(exported.content).toContain(">Core<");
    expect(exported.content).not.toContain('data-group="f"');
    const live = buildSvg(v, rel, arialMeasure, {}, { selected: new Set(["c"]) });
    expect(live.content).toContain('data-group="f"');
    expect(live.content).toContain('data-faint="true"');
    expect(live.content).toContain('aria-label="group Core"');
  });
});
