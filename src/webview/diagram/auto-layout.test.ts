import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { ViewModel } from "../../diagram/view-model.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { wholeLayout } from "./auto-layout.js";
import type { Box } from "./geometry.js";
import type { ElkLike } from "./layout.js";

const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: object = {}) => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (source: string, target: string) => ({ id: `${source}-${target}`, source, target, style: "association", resolved: true });
const vmOf = (nodes: object[], edges: object[]) => ({ kind: "general", root: "P", nodes, edges } as unknown as ViewModel);
const codes = (r: { bar: { problems: { code: string }[] } }) => r.bar.problems.map((p) => p.code);
const ids = Array.from({ length: 12 }, (_, i) => `n${i}`);
const star = vmOf(ids.map((id) => node(id)), ids.slice(1).map((id) => edge("n0", id)));
const at = (r: { boxes: (Box & { id: string })[] }, id: string) => { const { x, y, w, h } = r.boxes.find((b) => b.id === id)!; return { x, y, w, h }; };

describe("the layout around nodes that keep their place (D217)", () => {
  it("every line gets its drawn route, also one the layout engine did not route", async () => {
    const vm = vmOf([node("a"), node("b"), node("in", { parent: "a" }), node("in2", { parent: "b" })], [edge("in", "in2"), edge("a", "b")]);
    expect((await wholeLayout(vm, new Map(), new Set(), elk, measure)).edges.map((e) => e.id).sort()).toEqual(["a-b", "in-in2"]);
  });
  it("all nodes placed: nothing moves, and the lines are routed", async () => {
    const free = await wholeLayout(star, new Map(), new Set(), elk, measure);
    const rel = new Map(free.boxes.map((b, i) => [b.id, { x: (i % 4) * 300, y: Math.floor(i / 4) * 200, w: b.w, h: b.h }]));
    const r = await wholeLayout(star, rel, new Set(ids), elk, measure);
    for (const id of ids) expect(at(r, id), id).toEqual(rel.get(id));
    expect(r.edges).toHaveLength(11);
    expect(codes(r)).not.toContain("node-overlap");
  });
  it("one placed node in the middle: it stays, and the others are laid out without an overlap", async () => {
    const free = await wholeLayout(star, new Map(), new Set(), elk, measure);
    const rel = new Map(free.boxes.map((b) => [b.id, b as Box]));
    const mid = { ...at(free, "n6"), x: 400, y: 300 };
    const r = await wholeLayout(star, new Map([...rel, ["n6", mid]]), new Set(["n6"]), elk, measure);
    expect(at(r, "n6")).toEqual(mid);
    expect(codes(r)).not.toContain("node-overlap");
  });
  it("a placed node inside a container keeps its place in it, and the container holds it", async () => {
    const vm = vmOf([node("k"), node("a", { parent: "k" }), node("b", { parent: "k" }), node("c")], [edge("a", "b"), edge("b", "c")]);
    const free = await wholeLayout(vm, new Map(), new Set(), elk, measure);
    const own = { ...at(free, "a"), x: 350, y: 260 };
    const r = await wholeLayout(vm, new Map([...free.boxes.map((b) => [b.id, b as Box] as const), ["a", own]]), new Set(["a"]), elk, measure);
    expect(at(r, "a")).toEqual(own);
    expect(at(r, "k").w).toBeGreaterThanOrEqual(own.x + own.w);
    expect(at(r, "k").h).toBeGreaterThanOrEqual(own.y + own.h);
    expect(codes(r)).not.toContain("node-overlap");
  });
  it("two placed containers side by side: the first does not grow over the second when its contents would need more room", async () => {
    const kids = ["a", "b", "c", "d", "e"];
    const vm = vmOf([node("k"), ...kids.map((id) => node(id, { parent: "k" })), node("next")], kids.slice(1).map((id, i) => edge(kids[i]!, id)));
    const free = await wholeLayout(vm, new Map(), new Set(), elk, measure);
    const size = (id: string) => { const { w, h } = at(free, id); return { w, h }; };
    // Laid out by hand the other way round: a column where the layout makes a row, or a row where it makes a column.
    const row = at(free, "k").h >= at(free, "k").w;
    const step = Math.max(...kids.map((id) => (row ? size(id).w : size(id).h))) + 20;
    const rel = new Map<string, Box>(kids.map((id, i) => [id, { ...size(id), x: row ? 20 + i * step : 20, y: row ? 60 : 60 + i * step }]));
    const w = row ? 20 + 5 * step + 20 : size("a").w + 60, h = row ? 60 + size("a").h + 40 : 60 + 5 * step + 20;
    rel.set("k", { x: 0, y: 0, w, h });
    rel.set("next", { ...size("next"), x: row ? 0 : w + 20, y: row ? h + 20 : 0 });
    const r = await wholeLayout(vm, rel, new Set(["k", "next"]), elk, measure);
    expect(at(r, "k")).toEqual(rel.get("k"));
    expect(at(r, "next")).toEqual(rel.get("next"));
    expect(codes(r)).not.toContain("node-overlap");
  });
});
