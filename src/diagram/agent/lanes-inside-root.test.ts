import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";
import { mergeCandidates } from "../../webview/diagram/svg.js";
import { createDiagram } from "../create.js";
import { planLanes } from "../lane-plan.js";
import { resolveDiagram } from "../resolve.js";
import { buildViewModel, type ViewModel } from "../view-model.js";

/** The table of cases of crates/sysml-core/tests/lanes_inside_root_1009.rs (#1009). */
interface Case { name: string; model: string; root: string; elements?: string[]; then?: [string, object][]; expect: { nodes: string[]; edges: string[]; lanes: { performer: string; actions: string[] }[]; linesNotDrawn: number; notPlaced: number } }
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
    for (const [tool, args] of c.then ?? []) await run(tool, args);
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

const viewOf = async (model: string, root: string, options: Parameters<typeof createDiagram>[3] = {}): Promise<ViewModel> => {
  const index = (await modelOf({ "file:///w/m.sysml": model })) as never;
  const doc = createDiagram(index, root, "actionFlow", options);
  return buildViewModel(doc, resolveDiagram(doc, index), index);
};

describe("succession flow lines (#1009)", () => {
  it("are told apart from flows, carry their item, and order the lanes", async () => {
    const c = cases[0]!;
    const vm = await viewOf(c.model, c.root);
    const sf = vm.edges.filter((e) => e.style === "succession-flow");
    expect(sf.map((e) => e.label)).toEqual(["done1 : Answer"]);
    expect(vm.edges.filter((e) => e.style === "flow").map((e) => e.label)).toContain("click : Click");
    expect(planLanes(vm)?.lanes.map((l) => l.id)).toEqual(["P::SaveFlow::user", "P::SaveFlow::host"]);
  });

  it("is drawn on the line of a succession between the same steps", async () => {
    const vm = await viewOf("package P { item def I; action def A { action a; action b; action c; first a then b; succession flow s of I from a to b; succession flow t of I from b to c; } }", "P::A");
    const id = (style: string, label?: string) => vm.edges.find((e) => e.style === style && (label === undefined || e.label === label))!.id;
    expect([...mergeCandidates(vm)]).toEqual([[id("succession-flow", "s : I"), id("succession")]]);
  });
});

describe("a new diagram with what the root inherits (#1009)", () => {
  it("holds the steps of the part usages the root inherits, not of those it redefines", async () => {
    const base = "action def Base { part user { perform action press; } part host { perform action save; } first user.press then host.save; }";
    const steps = async (sub: string) => {
      const vm = await viewOf(`package P { ${base} ${sub} }`, "P::Sub", { inherited: true });
      return { steps: vm.nodes.filter((n) => n.shape === "action" && n.parent !== undefined).map((n) => n.label).sort(), lines: vm.edges.length, lanes: planLanes(vm)?.lanes.length ?? 0 };
    };
    expect(await steps("action def Sub :> Base;")).toEqual({ steps: ["press", "save"], lines: 1, lanes: 2 });
    expect((await steps("action def Sub :> Base { part :>> user { perform action look; } }")).steps).toEqual(["look", "save"]);
  });
});
