import { describe, expect, it } from "vitest";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import type { Box } from "./geometry.js";
import { groupHulls, outlineAt } from "./group-hulls.js";
import ELK from "elkjs/lib/elk.bundled.js";
import { absoluteBoxes } from "./geometry.js";
import { HULL_PAD, HULL_TITLE } from "./layout-groups.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { labelOnRoute, rectsOverlap } from "./routing.js";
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
    expect(h).toMatchObject({ id: "g", always: false, title: "g" });
    expect(h!.box).toEqual({ x: -HULL_PAD, y: -HULL_PAD - HULL_TITLE, w: 150 + 2 * HULL_PAD, h: 30 + 2 * HULL_PAD + HULL_TITLE });
  });
  it("a dashed hull is always drawn, with its title", () => {
    const [h] = groupHulls(vm([{ id: "g", title: "Core", members: ["a", "b"], hull: "dashed" }]), abs, none);
    expect(h).toMatchObject({ always: true, title: "Core", box: { x: -HULL_PAD, y: -HULL_PAD - HULL_TITLE } });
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
  it("the outline of a group inside a box stands above the fill of that box and under its members", () => {
    const frame = { ...node("p"), shape: "usage" as const };
    const inside = ["a", "b"].map((id) => ({ ...node(id), parent: "p" }));
    const v: ViewModel = { kind: "interconnection", root: "R", nodes: [frame, ...inside], edges: [], groups: [{ id: "g", title: "Core", members: ["a", "b"], hull: "dashed" }] };
    const rel = new Map<string, Box>([["p", { x: 0, y: 0, w: 400, h: 200 }], ["a", { x: 40, y: 60, w: 50, h: 30 }], ["b", { x: 140, y: 60, w: 50, h: 30 }]]);
    const c = buildSvg(v, rel, arialMeasure, { palette: LIGHT_PALETTE }, { selected: none }).content;
    const at = (re: RegExp) => c.search(re);
    expect(at(/data-group="g"/)).toBeGreaterThan(at(/data-node="p"/));
    expect(at(/data-group="g"/)).toBeLessThan(at(/data-node="a"/));
  });
  it("groups in groups, and a group with members in two boxes, stand above every box round the members and under the members", () => {
    const v: ViewModel = { kind: "interconnection", root: "R", edges: [], nodes: [node("p"), { ...node("q"), parent: "p" }, { ...node("r"), parent: "p" }, { ...node("a"), parent: "q" }, { ...node("b"), parent: "q" }, { ...node("c"), parent: "r" }],
      groups: [{ id: "i", members: ["a", "b"], hull: "dashed" }, { id: "o", members: ["i", "c"], hull: "dashed" }] };
    const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
    const rel = new Map<string, Box>([["p", box(0, 0, 700, 300)], ["q", box(20, 60, 300, 200)], ["r", box(360, 60, 300, 200)], ["a", box(40, 80, 50, 30)], ["b", box(140, 80, 50, 30)], ["c", box(40, 80, 50, 30)]]);
    const c = buildSvg(v, rel, arialMeasure, { palette: LIGHT_PALETTE }, { selected: none }).content;
    const seen = [...c.matchAll(/data-(?:node|group)="(\w+)"/g)].map((m) => m[1]);
    expect(seen).toEqual(["p", "q", "r", "o", "i", "a", "b", "c"]);
  });
  const titles = (svg: string) => [...svg.matchAll(/<g data-group="([^"]*)".*?<\/g>/g)].map((m) => ({ id: m[1]!, text: />([^<>]+)<\/text>/.exec(m[0])?.[1], x: Number(/<text[^>]* x="([-\d.]+)"/.exec(m[0])?.[1]), y: Number(/<text[^>]* y="([-\d.]+)"/.exec(m[0])?.[1]) }));
  // Three levels, the innermost pair in each place of a 2 x 2 grid: every corner of the outer outlines.
  it.each([0, 1, 2, 3])("three levels, inner group at place %i of the grid: no title on a title, a node or a line", async (place) => {
    const elk = new ELK() as unknown as ElkLike;
    const at = (id: string, others: string[]) => { const m = [...others]; m.splice(place, 0, id); return m; };
    const names = ["a", "b", "c", "d", "e", "f", "g", "h", "z"].map(node);
    const v: ViewModel = { kind: "general", root: "R", nodes: names, edges: [["a", "c"], ["b", "f"], ["d", "z"], ["h", "a"]].map(([s, t]) => ({ id: `${s}-${t}`, source: s!, target: t!, style: "association", derived: false, resolved: true })) as ViewModel["edges"], groups: [
      { id: "in", title: "Intake", members: ["a", "b"], layout: { algorithm: "row" }, hull: "dashed" },
      { id: "mid", title: "Handling", members: at("in", ["c", "d", "e"]), layout: { algorithm: "grid" }, hull: "dashed" },
      { id: "out", title: "System", members: at("mid", ["f", "g", "h"]), layout: { algorithm: "grid" }, hull: "dashed" },
    ] };
    const lay = await layoutDiagram(v, elk, arialMeasure), svg = buildSvg(v, lay.boxes, arialMeasure, {}, { routes: lay.routes });
    const nodes = absoluteBoxes(v, lay.boxes), hulls = new Map(groupHulls(v, nodes, none).map((h) => [h.id, h.box]));
    const ts = titles(svg.content).map((t) => ({ ...t, box: { x: t.x, y: t.y - 9, w: arialMeasure(t.text!, "small"), h: 11 } }));
    expect(ts.map((t) => t.text).sort()).toEqual(["Handling", "Intake", "System"]);
    for (const t of ts) {
      for (const u of ts) if (u !== t) expect(rectsOverlap(t.box, u.box), `${t.id} on ${u.id}`).toBe(false);
      for (const [id, b] of nodes) expect(rectsOverlap(t.box, b), `${t.id} on ${id}`).toBe(false);
      for (const [id, r] of svg.routes) expect(labelOnRoute(t.box, r), `${t.id} on line ${id}`).toBe(false);
    }
    // Each outline encloses the next, and nothing outside a group stands in its outline.
    expect(rectsOverlap(hulls.get("in")!, nodes.get("c")!) || rectsOverlap(hulls.get("mid")!, nodes.get("f")!) || rectsOverlap(hulls.get("out")!, nodes.get("z")!)).toBe(false);
  });
  it("a drawn outline round everything in a container stays below its header and inside its border", async () => {
    const v: ViewModel = { kind: "general", root: "R", nodes: [{ ...node("c"), shape: "definition" }, { ...node("a"), parent: "c" }, { ...node("b"), parent: "c" }], edges: [], groups: [{ id: "g", title: "All", members: ["a", "b"], layout: { algorithm: "row" }, hull: "dashed" }] };
    const lay = await layoutDiagram(v, new ELK() as unknown as ElkLike, arialMeasure), nodes = absoluteBoxes(v, lay.boxes), c = nodes.get("c")!;
    const [h] = groupHulls(v, nodes, none);
    expect(h!.box.y).toBeGreaterThan(c.y + 15);
    expect(h!.box.y + h!.box.h).toBeLessThan(c.y + c.h);
    expect(h!.box.x + h!.box.w).toBeLessThan(c.x + c.w);
  });
});

describe("outlineAt (#1029)", () => {
  const outer = { id: "o", box: { x: 0, y: 0, w: 200, h: 100 }, title: { x: 8, y: 5, w: 40, h: 12 } }, inner = { id: "i", box: { x: 20, y: 20, w: 100, h: 60 } };
  const frame = { x: -6, y: -6, w: 212, h: 112 };
  it("takes the nearest outline within reach, the inner one on a tie, and its title", () => {
    expect(outlineAt({ x: 3, y: 50 }, [outer, inner], frame, 5)).toEqual({ group: "o", title: false });
    expect(outlineAt({ x: 21, y: 50 }, [outer, inner], frame, 5)).toEqual({ group: "i", title: false });
    expect(outlineAt({ x: 100, y: 3 }, [outer, inner], frame, 5)).toEqual({ group: "o", title: false });
    expect(outlineAt({ x: 30, y: 10 }, [outer, inner], frame, 1)).toEqual({ group: "o", title: true });
  });
  it("an outline wins over the frame border, the frame border is taken alone, the inside is not taken", () => {
    expect(outlineAt({ x: -1, y: 50 }, [outer], frame, 5)).toEqual({ group: "o", title: false });
    expect(outlineAt({ x: -5, y: 50 }, [outer], frame, 3)).toEqual({ frame: true });
    expect(outlineAt({ x: 60, y: 50 }, [outer], frame, 5)).toBeUndefined();
    expect(outlineAt({ x: 100, y: 50 }, [], undefined, 5)).toBeUndefined();
  });
});
