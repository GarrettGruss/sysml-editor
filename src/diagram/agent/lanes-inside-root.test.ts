import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";
import ELK from "elkjs/lib/elk.bundled.js";
import type { ModelReader } from "../../shared/model/reader.js";
import { serializeDiagram, type DiagramDocument } from "../../shared/diagram-format.js";
import { arialMeasure } from "../../webview/diagram/arial-measure.js";
import { layoutDiagram, type ElkLike } from "../../webview/diagram/layout.js";
import { rectsOverlap } from "../../webview/diagram/routing.js";
import { mergeCandidates } from "../../webview/diagram/svg.js";
import { addElements, createDiagram } from "../create.js";
import { removeItems } from "../edits.js";
import { applyLayout, DiagramState } from "../session.js";
import { exposePackage } from "../visibility.js";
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

describe("steps added later by the routes of the editor (#1009)", () => {
  const elk = new ELK() as unknown as ElkLike;
  const layout = (doc: DiagramDocument, index: ModelReader) => layoutDiagram(buildViewModel(doc, resolveDiagram(doc, index), index), elk, arialMeasure);
  /** The document with every place stored, as after a save. */
  const stored = async (doc: DiagramDocument, index: ModelReader) => applyLayout(doc, [...(await layout(doc, index)).boxes].map(([id, b]) => ({ id, ...b })))!;
  const model = `package P { action other; action def Base { part user { perform action press; perform action see; } part host { perform action save; } action plain;
    first start then user.press; first user.press then host.save; first host.save then plain; first plain then user.see; first user.see then done; } action def Sub :> Base; }`;
  const open = async (root: string, swimlanes: boolean) => {
    const index = (await modelOf({ "file:///w/m.sysml": model })) as unknown as ModelReader;
    const doc = createDiagram(index, root, "actionFlow", { inherited: true });
    return { index, full: await stored({ ...doc, style: { ...doc.style, swimlanes } }, index) };
  };

  it.each([["P::Base", true], ["P::Base", false], ["P::Sub", true], ["P::Sub", false]] as const)("a drop on %s (lanes: %s) goes in the frame, clear of the other steps, and is one undo step", async (root, lanes) => {
    const { index, full } = await open(root, lanes);
    const frame = full.nodes[0]!.id;
    for (const name of ["P::Base::host::save", "P::Base::plain"]) {
      const id = full.nodes.find((n) => n.ref === name)!.id;
      const state = new DiagramState(serializeDiagram(removeItems(full, [id])));
      const before = state.text();
      const r = addElements(state.doc!, index, index.findByQualifiedName(name), { at: { x: 900, y: 900 } });
      const edit = state.apply(r.doc);
      const added = state.doc!.nodes.find((n) => n.id === r.ids[0])!;
      expect(added.parent).toBe(frame);
      expect(r.doc.edges.length).toBe(full.edges.length);
      const { boxes } = await layout(state.doc!, index);
      const box = boxes.get(added.id)!, f = boxes.get(frame)!;
      expect(box.x >= 0 && box.y >= 0 && box.x + box.w <= f.w && box.y + box.h <= f.h).toBe(true);
      for (const n of state.doc!.nodes) {
        if (n.id === added.id || n.parent !== frame) continue;
        expect(rectsOverlap(box, boxes.get(n.id)!)).toBe(false);
        expect(boxes.get(n.id)).toMatchObject({ x: n.x, y: n.y });
      }
      if (lanes) expect(planLanes(buildViewModel(state.doc!, resolveDiagram(state.doc!, index), index))?.lanes.flatMap((l) => l.nodes)).toContain(added.id);
      expect(edit.undo()).toBe(true);
      expect(state.text()).toBe(before);
    }
  });

  it("Expose of the package leaves the steps in the frame and puts other actions outside; undo takes them back", async () => {
    const { index, full } = await open("P::Base", true);
    const state = new DiagramState(serializeDiagram(full)), before = state.text();
    const edit = state.apply(exposePackage(state.doc!, index, "P", true).doc);
    expect(state.doc!.nodes.find((n) => n.ref === "P::other")).toMatchObject({ ref: "P::other" });
    expect(state.doc!.nodes.find((n) => n.ref === "P::other")!.parent).toBeUndefined();
    expect(state.doc!.nodes.filter((n) => n.parent !== undefined).length).toBe(full.nodes.filter((n) => n.parent !== undefined).length);
    edit.undo();
    expect(state.text()).toBe(before);
  });

  it("the members tool is refused on an Action Flow view, which it does not change", async () => {
    const { index, full } = await open("P::Base", true);
    const diagrams = new FakeDiagrams();
    const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
    await callTool("sysml_create_diagram", { root: "P::Base", kind: "actionFlow", path: "d.sysmld" }, ctx);
    const r = await callTool("sysml_show_hide_diagram_members", { path: "d.sysmld", node: full.nodes[0]!.id, show: ["user"] }, ctx);
    expect(r.isError && r.text).toMatch(/draws what its root owns/);
  });
});
