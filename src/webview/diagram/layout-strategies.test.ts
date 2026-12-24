import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import { wholeLayout, isBetter } from "./auto-layout.js";
import type { BarResult } from "./bar.js";
import type { Measure } from "./geometry.js";
import type { ElkLike } from "./layout.js";
import { namedCandidate, strategyCandidates } from "./layout-strategies.js";

const measure: Measure = (t, s) => t.length * (s === "small" ? 5.5 : 6.5);
const elk = new ELK() as unknown as ElkLike;
const node = (id: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", label: id, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, style: VmEdge["style"] = "connection"): VmEdge => ({ id, source, target, style, derived: false, resolved: true });
const ids = (n: number, p = "n") => Array.from({ length: n }, (_, i) => node(`${p}${i + 1}`));
const diagram = (nodes: VmNode[], edges: VmEdge[], extra: Partial<ViewModel> = {}): ViewModel => ({ kind: "general", root: "R", nodes, edges, ...extra });
const first = (vm: ViewModel) => strategyCandidates(vm)[0];
const members = (vm: ViewModel | undefined, id: string) => vm?.groups?.find((g) => g.id === id)?.members;

describe("rule tree", () => {
  it("matches specializations only, each node with one parent", () => {
    const vm = diagram(ids(6), [edge("e1", "n2", "n1", "specialization"), edge("e2", "n3", "n1", "specialization"), edge("e3", "n4", "n2", "specialization"), edge("e4", "n5", "n2", "specialization")]);
    const c = first(vm)!;
    expect(c.strategy).toBe("tree");
    expect(c.vm.groups).toEqual([{ id: "auto:tree:", members: ["n1", "n2", "n3", "n4", "n5", "n6"], layout: { algorithm: "tree", order: "given" } }]);
  });
  it("does not match when a node has two parents or another kind of line is there", () => {
    const two = diagram(ids(5), [edge("e1", "n3", "n1", "specialization"), edge("e2", "n3", "n2", "specialization"), edge("e3", "n4", "n1", "specialization")]);
    expect(first(two)?.strategy).not.toBe("tree");
    const mixed = diagram(ids(5), [edge("e1", "n2", "n1", "specialization"), edge("e2", "n3", "n1", "specialization"), edge("e3", "n4", "n3")]);
    expect(first(mixed)?.strategy).not.toBe("tree");
  });
});

describe("rule two-sided", () => {
  it("puts the sources of an allocation on one side and the targets on the other", () => {
    const vm = diagram(ids(8), [edge("e1", "n1", "n5", "allocation"), edge("e2", "n2", "n6", "allocation"), edge("e3", "n3", "n7", "allocation"), edge("e4", "n4", "n8", "allocation"), edge("e5", "n1", "n6", "allocation")]);
    const c = first(vm)!;
    expect(c.strategy).toBe("two-sided");
    expect(c.vm.groups).toEqual([{ id: "auto:two-sided:", members: vm.nodes.map((n) => n.id), layout: { algorithm: "columns", order: "auto" } }]);
  });
  it("splits a set of more than 12 nodes into two columns round the small set", () => {
    const vm = diagram([...ids(14, "a"), ...ids(3, "b")], [...ids(14, "a").map((n, i) => edge(`e${i}`, n.id, `b${(i % 3) + 1}`, "allocation"))]);
    const c = first(vm)!;
    expect(c.strategy).toBe("two-sided");
    const id = "auto:two-sided:";
    expect(members(c.vm, `${id}:b`)).toEqual(["b1", "b2", "b3"]);
    expect(members(c.vm, `${id}:a`)!.length + members(c.vm, `${id}:c`)!.length).toBe(14);
    expect(members(c.vm, id)).toEqual([`${id}:a`, `${id}:b`, `${id}:c`]);
  });
});

describe("rule hub", () => {
  const star = (n: number, extra: Partial<ViewModel> = {}) => diagram([node("hub"), ...ids(n, "p")], ids(n, "p").map((p, i) => (i % 3 === 0 ? edge(`e${i}`, p.id, "hub") : i % 3 === 1 ? edge(`e${i}`, "hub", p.id) : edge(`e${i}`, p.id, "hub"))), extra);
  it("puts the partners left and right of the hub, balanced", () => {
    const c = first(star(10))!;
    expect(c.strategy).toBe("hub");
    const l = members(c.vm, "auto:hub::l")!, r = members(c.vm, "auto:hub::r")!;
    expect(l.length + r.length).toBe(10);
    expect(Math.abs(l.length - r.length)).toBeLessThanOrEqual(1);
    // Partners with lines only into the hub (i % 3 is 0 or 2) stand left, only out of it right: 7 and 3, then moved from the end.
    expect(l).toContain("p1");
    expect(members(c.vm, "auto:hub::all")).toEqual(["auto:hub::l", "hub", "auto:hub::r"]);
  });
  it("also offers the partners on four sides from eight partners on", () => {
    const all = strategyCandidates(star(12));
    expect(all.map((c) => c.strategy)).toEqual(["hub", "hub"]);
    const four = all[1]!.vm;
    expect(members(four, "auto:hub::all")).toEqual(["auto:hub::t", "auto:hub::m", "auto:hub::b"]);
    expect(members(four, "auto:hub::m")).toEqual(["auto:hub::l", "hub", "auto:hub::r"]);
  });
  it("does not match fewer than five partners", () => {
    expect(first(diagram(ids(5), [edge("e1", "n1", "n2"), edge("e2", "n1", "n3"), edge("e3", "n1", "n4"), edge("e4", "n2", "n3"), edge("e5", "n3", "n4"), edge("e6", "n2", "n4"), edge("e7", "n4", "n1")]))).toBeUndefined();
  });
});

describe("no match", () => {
  it("is no hub when most lines run past it", () => {
    const past = [2, 3, 4, 5, 6, 7, 8].flatMap((i) => [2, 3].map((k) => edge(`x${i}-${k}`, `n${i}`, `n${((i - 2 + k) % 7) + 2}`)));
    const vm = diagram(ids(8), [...[2, 3, 4, 5, 6, 7].map((i) => edge(`h${i}`, "n1", `n${i}`)), ...past]);
    expect(strategyCandidates(vm).some((c) => c.strategy === "hub")).toBe(false);
  });
  it("gives no candidate for a chain, a state machine, an action flow, a sequence view and a diagram with groups of its own", () => {
    const chain = diagram(ids(6), [1, 2, 3, 4, 5].map((i) => edge(`e${i}`, `n${i}`, `n${i + 1}`)));
    expect(strategyCandidates(chain)).toEqual([]);
    const hub = diagram([node("hub"), ...ids(8, "p")], ids(8, "p").map((p, i) => edge(`e${i}`, p.id, "hub")));
    expect(strategyCandidates(hub).length).toBeGreaterThan(0);
    for (const kind of ["stateTransition", "actionFlow", "sequence"] as const) expect(strategyCandidates({ ...hub, kind })).toEqual([]);
    expect(strategyCandidates({ ...hub, groups: [{ id: "g", members: ["p1", "p2"] }] })).toEqual([]);
  });
});

describe("a strategy that is asked for", () => {
  const hub = diagram([node("hub"), ...ids(8, "p")], ids(8, "p").map((p, i) => edge(`e${i}`, p.id, "hub")));
  it("is the one candidate, even when its rule does not match", () => {
    expect(namedCandidate(hub, "hub")?.vm.groups?.some((g) => g.id === "auto:hub::l")).toBe(true);
    expect(namedCandidate(diagram(ids(5), []), "tree")?.vm.groups?.[0]?.layout?.algorithm).toBe("tree");
    expect(namedCandidate(hub, "stress")?.vm.groups?.[0]?.layout?.algorithm).toBe("stress");
  });
  it("is nothing for auto, layered, an unknown name, and a diagram with groups", () => {
    for (const s of [undefined, "auto", "layered", "nonsense"]) expect(namedCandidate(hub, s)).toBeUndefined();
    expect(namedCandidate({ ...hub, groups: [{ id: "g", members: ["p1"] }] }, "hub")).toBeUndefined();
  });
  it("is the only one that wholeLayout tries, and layered tries only today's layout", async () => {
    const asked = await wholeLayout({ ...hub, layoutStrategy: "hub" }, new Map(), new Set(), elk, measure);
    expect(asked.candidates.map((c) => c.strategy)).toEqual(["hub"]);
    const plain = await wholeLayout({ ...hub, layoutStrategy: "layered" }, new Map(), new Set(), elk, measure);
    expect(plain.candidates.map((c) => c.strategy)).toEqual(["layered"]);
  }, 30000);
});

describe("the candidates", () => {
  const star = (n: number) => diagram([node("hub"), ...ids(n, "p")], ids(n, "p").flatMap((p, i) => [edge(`e${i}`, p.id, "hub"), ...(i % 4 === 0 ? [edge(`x${i}`, "hub", p.id)] : [])]));
  it("keeps the best, tells which strategy it was and every candidate that was tried", async () => {
    const r = await wholeLayout(star(28), new Map(), new Set(), elk, measure);
    expect(r.candidates.length).toBeGreaterThan(1);
    expect(r.candidates.some((c) => c.strategy === r.strategy)).toBe(true);
    const kept = r.candidates.find((c) => c.strategy === r.strategy)!;
    expect(r.bar.crossings).toBeLessThanOrEqual(Math.min(...r.candidates.map((c) => c.crossings)) + 3);
    expect(kept.width).toBeGreaterThan(0);
  }, 60000);
  it("is the same on every run", async () => {
    const a = await wholeLayout(star(12), new Map(), new Set(), elk, measure), b = await wholeLayout(star(12), new Map(), new Set(), elk, measure);
    expect(b.strategy).toBe(a.strategy);
    expect(b.boxes).toEqual(a.boxes);
  }, 60000);
  it("lets pinned and hand-placed nodes stay: only today's layout runs", async () => {
    const vm = star(12);
    const rel = new Map([["p1", { x: 500, y: 500, w: 100, h: 40 }]]);
    const r = await wholeLayout({ ...vm, nodes: vm.nodes.map((n) => (n.id === "p1" ? { ...n, pinned: true } : n)) }, rel, new Set(["p1"]), elk, measure);
    expect(r.candidates.map((c) => c.strategy)).toEqual(["layered"]);
    expect(r.boxes.find((b) => b.id === "p1")).toMatchObject({ x: 500, y: 500 });
  }, 60000);
  it("stops at the number of candidates, whatever the time", async () => {
    const r = await wholeLayout(star(16), new Map(), new Set(), elk, measure, { max: 1 });
    expect(r.candidates.map((c) => c.strategy)).toEqual(["layered"]);
  }, 60000);
});

describe("the direction (D216)", () => {
  // Every other line of a complete bipartite graph crosses, whatever the arrangement: nothing meets the bar.
  const tangle = (kind: ViewModel["kind"], extra: Partial<ViewModel> = {}) => diagram(ids(8), ids(8).flatMap((a, i) => ids(8).slice(i + 1).map((b, j) => edge(`e${i}-${j}`, a.id, b.id))), { kind, ...extra });
  const tried = async (vm: ViewModel, turn?: boolean) => (await wholeLayout(vm, new Map(), new Set(), elk, measure, turn === undefined ? {} : { turn })).candidates.map((c) => c.strategy);
  it("a stored direction stays unless the caller lets it turn", async () => {
    expect((await tried(tangle("general", { layoutDirection: "down" }))).some((s) => s.includes(":"))).toBe(false);
    expect(await tried(tangle("general", { layoutDirection: "down" }), true)).toContain("layered:right");
    expect(await tried(tangle("general"))).toContain("layered:down");
  }, 120000);
  it("is never up or left, and is told when the kept layout runs another way", async () => {
    const r = await wholeLayout(tangle("stateTransition"), new Map(), new Set(), elk, measure, { turn: true });
    expect(r.candidates.map((c) => c.strategy)).toEqual(["layered", "layered", "layered:right"]);
    expect(r.direction === undefined || r.direction === "right").toBe(true);
  }, 120000);
});

describe("choosing between two layouts (D216)", () => {
  const bar = (over: Partial<BarResult>): BarResult => ({ meetsBar: true, problems: [], crossings: 0, turns: 0, crossingItems: [], width: 1000, height: 1000, ...over });
  const overlap = { code: "node-overlap" as const, count: 1, items: ["a / b"], message: "" };
  it("takes the one with fewer problems other than crossings, then fewer crossings, then the smaller area", () => {
    expect(isBetter(bar({}), bar({ meetsBar: false, problems: [overlap] }))).toBe(true);
    expect(isBetter(bar({ crossings: 2 }), bar({ crossings: 8 }))).toBe(true);
    expect(isBetter(bar({ crossings: 8 }), bar({ crossings: 2 }))).toBe(false);
    expect(isBetter(bar({ meetsBar: false, crossings: 14 }), bar({ meetsBar: false, crossings: 20 }))).toBe(true);
    expect(isBetter(bar({ width: 500 }), bar({}))).toBe(true);
  });
  it("changes a layout that meets the bar only for a clearly better one", () => {
    expect(isBetter(bar({ crossings: 1, width: 950 }), bar({ crossings: 2 }))).toBe(false);
    expect(isBetter(bar({ crossings: 1, width: 800 }), bar({ crossings: 2 }))).toBe(false);
    expect(isBetter(bar({ crossings: 3, width: 700 }), bar({ crossings: 6 }))).toBe(false);
    expect(isBetter(bar({ crossings: 1, width: 600 }), bar({ crossings: 2 }))).toBe(true);
  });
});
