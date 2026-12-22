import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";

/** The table of cases of crates/sysml-core/tests/lanes_inside_root_1009.rs (#1009). */
interface Case { name: string; model: string; root: string; elements?: string[]; expect: { nodes: string[]; edges: string[]; lanes: { performer: string; actions: string[] }[]; linesNotDrawn: number; notPlaced: number } }
const cases: Case[] = JSON.parse(readFileSync(new URL("../../../test/fixtures/lanes-inside-root-1009.json", import.meta.url), "utf8"));

const key = (n: any): string => n.element.qualifiedName ?? n.element.kind;

describe("steps performed by parts inside the root action (#1009)", () => {
  it.each(cases.map((c) => [c.name, c] as const))("%s", async (_name, c) => {
    const index = await modelOf({ "file:///w/m.sysml": c.model });
    const diagrams = new FakeDiagrams();
    const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
    const run = async (name: string, input: object) => {
      const r = await callTool(name, input, ctx);
      if (r.isError) throw new Error(r.text);
      return JSON.parse(r.text);
    };
    const made = await run("sysml_create_diagram", { root: c.root, kind: "actionFlow", path: "d.sysmld", ...(c.elements ? { elements: c.elements } : {}) });
    const read = await run("sysml_read_diagram", { path: "d.sysmld" });
    const byId = new Map<string, any>(read.nodes.map((n: any) => [n.id, n]));
    const nodes = read.nodes.map((n: any) => `${key(n)} < ${n.parent ? key(byId.get(n.parent)) : "-"}`).sort();
    const edges = read.edges.map((e: any) => `${key(byId.get(e.source))} > ${key(byId.get(e.target))} ${e.behavior?.type ?? "?"}`).sort();
    const lanes = (read.lanes ?? []).map((l: any) => ({ performer: l.performer, actions: l.actions.map((a: string) => key(byId.get(a))).sort() }));
    expect(nodes).toEqual(c.expect.nodes);
    expect(edges).toEqual(c.expect.edges);
    expect(lanes).toEqual(c.expect.lanes);
    expect(made.linesNotDrawn?.length ?? 0).toBe(c.expect.linesNotDrawn);
    expect(made.notPlaced?.length ?? 0).toBe(c.expect.notPlaced);
  });
});

describe("succession flow lines (#1009)", () => {
  it("are told apart from flows, carry their item, and order the lanes", async () => {
    const c = cases[0]!;
    const index = await modelOf({ "file:///w/m.sysml": c.model });
    const { createDiagram } = await import("../create.js");
    const { resolveDiagram } = await import("../resolve.js");
    const { buildViewModel } = await import("../view-model.js");
    const { planLanes } = await import("../lane-plan.js");
    const doc = createDiagram(index as never, c.root, "actionFlow", {});
    const vm = buildViewModel(doc, resolveDiagram(doc, index as never), index as never);
    const sf = vm.edges.filter((e) => e.style === "succession-flow");
    expect(sf.map((e) => e.label)).toEqual(["done1 : Answer"]);
    expect(vm.edges.filter((e) => e.style === "flow").map((e) => e.label)).toContain("click : Click");
    expect(planLanes(vm)?.lanes.map((l) => l.id)).toEqual(["P::SaveFlow::user", "P::SaveFlow::host"]);
  });
});
