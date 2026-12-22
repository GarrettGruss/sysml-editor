import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { modelOf } from "../../test/support/model.js";
import { parseDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { buildOutline, outlineCounts, type OutlineItem } from "./outline.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";
import type { ViewModel, VmEdge, VmNode } from "./view-model.js";

const node = (id: string, label: string, extra: Partial<VmNode> = {}): VmNode => ({ id, shape: "usage", keyword: "«part»", label, resolved: true, ...extra });
const edge = (id: string, source: string, target: string, extra: Partial<VmEdge> = {}): VmEdge => ({ id, source, target, style: "connection", derived: false, resolved: true, ...extra });
const vm = (nodes: VmNode[], edges: VmEdge[] = []): ViewModel => ({ nodes, edges } as unknown as ViewModel);

describe("buildOutline", () => {
  it("is empty without a diagram or with an empty one", () => {
    expect(buildOutline(undefined)).toEqual([]);
    expect(buildOutline(vm([]))).toEqual([]);
  });

  it("nests nodes, lists lines under the node, and says the port", () => {
    const o = buildOutline(vm(
      [node("v", "vehicle"), node("e", "engine", { parent: "v" }), node("p1", "p1", { shape: "port", keyword: "«port»", attachedTo: "e" }), node("b", "brakes", { parent: "v" })],
      [edge("c", "p1", "b")],
    ));
    expect(o.map((i) => i.label)).toEqual(["part vehicle"]);
    const [engine, brakes] = o[0]!.children;
    expect(engine!.label).toBe("part engine");
    expect(engine!.children.map((c) => [c.kind, c.label])).toEqual([["line", "connection to brakes via port p1"], ["node", "port p1"]]);
    expect(brakes!.children.map((c) => c.label)).toEqual(["connection to port p1 of engine"]);
    expect(engine!.children[0]!.id).toBe("c");
  });

  it("gives each row a unique key and lists a line once per end", () => {
    const o = buildOutline(vm([node("a", "a"), node("b", "b")], [edge("f", "a", "b", { style: "flow", label: "callData" })]));
    expect(o[0]!.children[0]!.label).toBe("flow callData to b");
    const keys = o.flatMap((i) => [i.key, ...i.children.map((c) => c.key)]);
    expect(new Set(keys).size).toBe(keys.length);
    expect(outlineCounts(o)).toEqual({ nodes: 2, lines: 1 });
  });

  it("marks unresolved nodes and lines", () => {
    const o = buildOutline(vm([node("u", "gone", { shape: "unresolved", keyword: undefined, resolved: false })], [edge("x", "u", "missing", { resolved: false })]));
    expect(o[0]!.resolved).toBe(false);
    expect(o[0]!.label).toBe("missing element gone");
    expect(o[0]!.children[0]!.label).toContain("an element that is not shown");
    expect(o[0]!.children[0]!.resolved).toBe(false);
  });

  it("handles a self line and a node whose parent is missing", () => {
    const o = buildOutline(vm([node("a", "a", { parent: "zz" })], [edge("s", "a", "a")]));
    expect(o).toHaveLength(1);
    expect(o[0]!.children).toHaveLength(1);
  });

  /** The rows as indented text. */
  const text = (items: readonly OutlineItem[], depth = 0): string[] => items.flatMap((i) => ["  ".repeat(depth) + i.label, ...text(i.children, depth + 1)]);
  const basic = async (name: string): Promise<string[]> => {
    const dir = "test/fixtures/workspace-basic";
    const doc = (parseDiagram(readFileSync(`${dir}/${name}.sysmld`, "utf8")) as unknown as { doc: DiagramDocument }).doc;
    const index = await modelOf(Object.fromEntries(doc.sources.map((f) => [`file:///w/${f}`, readFileSync(`${dir}/${f}`, "utf8")])));
    const build = () => text(buildOutline(buildViewModel(doc, resolveDiagram(doc, index), index)));
    expect(build()).toEqual(build());
    return build();
  };

  it("reads a sequence: all messages in time order first, then each lifeline with its own", async () => {
    expect(await basic("ordering-sequence")).toEqual([
      "occurrence def OrderInteraction",
      "  1. message placeOrder : Order from customer to shop",
      "  2. message pickGoods : Shipment from shop to warehouse",
      "  3. reply sendReceipt : Receipt from shop to customer",
      "  lifeline customer : Customer",
      "    message placeOrder : Order to shop",
      "    reply sendReceipt : Receipt from shop",
      "  lifeline shop : Shop",
      "    message placeOrder : Order from customer",
      "    message pickGoods : Shipment to warehouse",
      "    reply sendReceipt : Receipt to customer",
      "  lifeline warehouse : Warehouse",
      "    message pickGoods : Shipment from shop",
    ]);
  });

  it("reads a state machine from its start, with trigger, guard and effect in words", async () => {
    expect(await basic("lamp-state-transition")).toEqual([
      "state lamp",
      "  start node",
      "    succession to off",
      "  state off",
      "    succession from start node",
      "    transition off_to_on to operating, on TurnOn, if powerAvailable, do action logEvent",
      "    transition on_to_off from operating, on TurnOff",
      "  state operating",
      "    transition off_to_on from off, on TurnOn, if powerAvailable, do action logEvent",
      "    transition on_to_off to off, on TurnOff",
      "    state low",
      "      transition low_to_high to high, on Overheat",
      "    state high",
      "      transition low_to_high from low, on Overheat",
    ]);
  });

  it("reads an action flow in flow order, guards after the target and pins by direction", async () => {
    const rows = await basic("delivery-action-flow");
    expect(rows.filter((r) => /^ {2}\S/.test(r)).map((r) => r.trim())).toEqual(["start node", "action pack : Pack", "decision node", "action retry", "action ship : Ship", "done node"]);
    expect(rows).toContain("    succession to retry, if pack.weight >= 100");
    expect(rows).toContain("    flow Parcel to input parcel of ship via output parcel");
  });

  it("says the lane of a step when swimlanes are on", () => {
    const act = (id: string, performer?: object) => node(id, id, { shape: "action", keyword: "«perform»", ...(performer ? { performer } : {}) } as Partial<VmNode>);
    const flow = { ...vm([act("a", { id: "P::Flow::host", path: "host", type: "Host" }), act("b")]), kind: "actionFlow", root: "P::Flow", swimlanes: true } as unknown as ViewModel;
    expect(buildOutline(flow).map((r) => r.label)).toEqual(["perform a in lane performer host : Host", expect.stringMatching(/^perform b in lane /)]);
    expect(buildOutline({ ...flow, swimlanes: undefined } as unknown as ViewModel).map((r) => r.label)).toEqual(["perform a", "perform b"]);
  });

  it("says a requirement relation from each end without repeating the keyword", async () => {
    const rows = (await basic("requirements")).map((r) => r.trim());
    expect(rows).toEqual(expect.arrayContaining(["satisfies VehicleMass", "satisfied by vehicle", "verified by MassTest", "derived from VehicleMass", "has derived requirement EngineMass"]));
    expect(rows.join("\n")).not.toContain("«");
  });

  it("says alternatives, an open order, a faded node and the container of a name used twice", () => {
    const o = buildOutline({
      ...vm(
        [node("a", "a"), node("b", "b", { faded: true }), node("x", "x", { parent: "a" }), node("y", "x", { parent: "b" })],
        [edge("m2", "b", "a", { style: "message", label: "no", order: 1, unordered: true }), edge("m1", "a", "b", { style: "message", label: "ask", order: 0 }), edge("c", "a", "y")],
      ), kind: "sequence", fragments: [{ kind: "alt", branches: [{ guard: "full", edges: ["m2"] }] }],
    });
    expect(o.map((i) => i.label)).toEqual(["1. message ask from a to b", "2. message no from b to a, if full, order not fixed", "part a", "part b, faded"]);
    expect(o[2]!.children.map((i) => i.label)).toEqual(["message ask to b", "message no from b, if full, order not fixed", "connection to x in b", "part x"]);
    expect(outlineCounts(o)).toEqual({ nodes: 4, lines: 3 });
  });

  it("keeps every node of a loop without a start", () => {
    const o = buildOutline({ ...vm([node("c", "c"), node("a", "a"), node("b", "b")], [edge("1", "a", "b", { style: "succession" }), edge("2", "b", "c", { style: "succession" }), edge("3", "c", "a", { style: "succession" })]), kind: "actionFlow" });
    expect(o.map((i) => i.label)).toEqual(["part c", "part a", "part b"]);
  });

  it("handles 180 nodes quickly", () => {
    const nodes = Array.from({ length: 180 }, (_, i) => node(`n${i}`, `n${i}`, i ? { parent: `n${Math.floor((i - 1) / 4)}` } : {}));
    const edges = Array.from({ length: 180 }, (_, i) => edge(`e${i}`, `n${i}`, `n${(i * 7) % 180}`));
    const t = Date.now();
    const o = buildOutline({ ...vm(nodes, edges.map((e) => ({ ...e, style: "succession" as const }))), kind: "actionFlow" });
    expect(Date.now() - t).toBeLessThan(500);
    expect(outlineCounts(o).nodes).toBe(180);
  });
});
