/** The swimlane setting and what the tools say about lanes (add-action-swimlanes D223, D226, #791). Same models as crates/sysml-core/tests/swimlane_tools.rs. */
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { addElements, createDiagram } from "./create.js";
import { describeDiagram } from "./describe.js";
import { applyDiagramStyle } from "./edits.js";
import { laneNameOf } from "./lane-plan.js";
import { swimlanesAnswer, withDefaultLanes } from "./lanes.js";
import { displayRelated } from "./related.js";
import { resolveDiagram } from "./resolve.js";
import { DiagramState } from "./session.js";
import { buildViewModel } from "./view-model.js";
import type { DiagramDocument } from "../shared/diagram-format.js";

const model = (n: number): string => `package P { action def Act; part def S { perform action own : Act; ${Array.from({ length: n }, (_, i) => `part p${i + 1} { perform action a${i + 1} : Act; }`).join(" ")} } }`;

async function make(n: number, swimlanes?: boolean) {
  const ix = await modelOf({ "file:///ws/m.sysml": model(n) });
  const nodes = [{ id: "n0", ref: "P::S::own" }, ...Array.from({ length: n }, (_, i) => ({ id: `n${i + 1}`, ref: `P::S::p${i + 1}::a${i + 1}` }))];
  const doc: DiagramDocument = { version: 1, kind: "actionFlow", root: "P::S::own", sources: ["m.sysml"], nodes, edges: [], ...(swimlanes !== undefined ? { style: { swimlanes } } : {}) };
  return { ix, doc };
}

describe("default of the setting (D226)", () => {
  for (const [n, on] of [[0, undefined], [1, false], [2, true], [6, true], [7, false]] as const) {
    it(`${n} performers: ${on}`, async () => {
      const { ix, doc } = await make(n);
      expect(withDefaultLanes(doc, ix).style?.swimlanes).toBe(on);
    });
  }

  const els = (ix: Awaited<ReturnType<typeof make>>["ix"], n: number) => Array.from({ length: n }, (_, i) => ix.findByQualifiedName(`P::S::p${i + 1}::a${i + 1}`)[0]!);

  for (const [n, on] of [[1, false], [3, true], [7, false]] as const) {
    it(`a new view of a root alone is decided by its first add: ${n} performers, ${on}`, async () => {
      const { ix } = await make(n);
      const made = createDiagram(ix, "P::S::own", "actionFlow");
      expect(made.style).toBeUndefined();
      const r = addElements(made, ix, els(ix, n));
      expect(r.doc.style).toEqual({ swimlanes: on });
      // Decided once: more performers later change nothing.
      expect(addElements(r.doc, ix, els(ix, n)).doc.style).toEqual({ swimlanes: on });
    });
  }

  it("never turns lanes on in a diagram that has actions, nor after somebody turned them off", async () => {
    const { ix, doc } = await make(3);
    const old = { ...doc, nodes: doc.nodes.slice(0, 2) };
    expect(addElements(old, ix, els(ix, 3)).doc.style).toBeUndefined();
    const flow = await modelOf({ "file:///ws/m.sysml": "package P { action def Act; part def S { perform action own : Act; perform action own2 : Act; part a { perform action a1 : Act; } part b { perform action b1 : Act; } } }" });
    const none: DiagramDocument = { ...doc, nodes: [{ id: "n0", ref: "P::S::own" }, { id: "n1", ref: "P::S::own2" }] };
    expect(addElements(none, flow, ["P::S::a::a1", "P::S::b::b1"].map((q) => flow.findByQualifiedName(q)[0]!)).doc.style).toBeUndefined();
    const off = applyDiagramStyle({ ...doc, nodes: doc.nodes.slice(0, 1) }, { swimlanes: false })!;
    expect(addElements(off, ix, els(ix, 3)).doc.style).toEqual({ swimlanes: false });
  });

  it("Show Related decides for a view that had only its root", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": "package P { action def Act; part def S { part a { perform action a1 : Act; } part b { perform action b1 : Act; } first a.a1 then b.b1; } }" });
    const r = displayRelated(createDiagram(ix, "P::S::a::a1", "actionFlow"), ix, "n1", new Set(["succession", "flow", "connection", "typing", "other"] as never[]));
    if (r.added > 0 && r.doc.nodes.length > 1) expect(r.doc.style?.swimlanes).toBeDefined();
  });
});

/** A loop that no node starts, lanes and actions listed in another order than the flow's, with a decision and an action nobody performs. */
const FLOW = `package F { action def Act; action def S {
  part a { perform action a1 : Act; perform action a2 : Act; }
  part b { perform action b1 : Act; part c { perform action c1 : Act; } }
  action own; decide d; first a.a1 then b.c.c1; first b.c.c1 then d; first d then b.b1; first b.b1 then own; first own then a.a2; first d then a.a1; } }`;
const FLOW_REFS = ["F::S::a::a2", "F::S::own", "F::S::b::b1", "F::S::d", "F::S::b::c::c1", "F::S::a::a1"];

describe("lanes in the tools' answers", () => {
  it("read says which lane each action is in", async () => {
    const { ix, doc } = await make(2, true);
    const d = describeDiagram(doc, ix);
    expect(d.nodes.map((n) => n.lane)).toEqual(["root", "P::S::p1", "P::S::p2"]);
    expect(d.lanes).toEqual([{ performer: "root", actions: ["n0"] }, { performer: "P::S::p1", actions: ["n1"] }, { performer: "P::S::p2", actions: ["n2"] }]);
  });
  it("lists the lanes as they are drawn: in flow order, with the control nodes in their lane", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": FLOW });
    let doc: DiagramDocument = { version: 1, kind: "actionFlow", root: "F::S::a::a1", sources: ["m.sysml"], nodes: FLOW_REFS.map((ref, i) => ({ id: `n${i}`, ref })), edges: [] };
    const w = ix.findByQualifiedName("F::S")[0]!;
    doc = { ...addElements(doc, ix, w.members.filter((m) => m.kind === "succession")).doc, style: { swimlanes: true } };
    expect(doc.edges).toHaveLength(6);
    const d = describeDiagram(doc, ix);
    expect(d.lanes).toEqual([{ performer: "root", actions: ["n1"] }, { performer: "F::S::b", actions: ["n2"] }, { performer: "F::S::a", actions: ["n0", "n5"] }, { performer: "F::S::b::c", actions: ["n4"] }]);
    expect(d.nodes.find((n) => n.id === "n3")!.lane).toBe("F::S::b");
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    expect(laneNameOf(vm, "n4")).toBe("lane performer b.c");
    expect(laneNameOf(vm, "n1")).toBe("lane a1");
  });
  it("without the loop the lanes follow the flow from its first action", async () => {
    const ix = await modelOf({ "file:///ws/m.sysml": FLOW.replace(" first d then a.a1;", "") });
    const doc: DiagramDocument = { version: 1, kind: "actionFlow", root: "F::S::a::a1", sources: ["m.sysml"], nodes: FLOW_REFS.map((ref, i) => ({ id: `n${i}`, ref })), edges: [] };
    const d = describeDiagram({ ...addElements(doc, ix, ix.findByQualifiedName("F::S")[0]!.members.filter((m) => m.kind === "succession")).doc, style: { swimlanes: true } }, ix);
    expect(d.lanes).toEqual([{ performer: "root", actions: ["n1"] }, { performer: "F::S::a", actions: ["n5", "n0"] }, { performer: "F::S::b::c", actions: ["n4"] }, { performer: "F::S::b", actions: ["n2"] }]);
    expect(d.nodes.find((n) => n.id === "n3")!.lane).toBe("F::S::b::c");
  });
  it("actions nested in actions: no lanes, and the answer says so", async () => {
    const { ix, doc } = await make(2, true);
    const nested = { ...doc, nodes: [doc.nodes[0]!, { ...doc.nodes[1]!, parent: "n0" }, doc.nodes[2]!] };
    expect(describeDiagram(nested, ix).lanes).toEqual([]);
    expect(swimlanesAnswer(nested, ix)).toMatchObject({ on: true, performers: 2, lanes: [], note: expect.stringContaining("nested") });
  });
  it("lanes off lists none", async () => {
    const { ix, doc } = await make(2);
    const d = describeDiagram(doc, ix);
    expect(d.lanes).toBeUndefined();
    expect(d.nodes[0]!.lane).toBeUndefined();
  });
  it("no performer: no lanes and a reason", async () => {
    const { ix, doc } = await make(0, true);
    expect(describeDiagram(doc, ix).lanes).toEqual([]);
    expect(swimlanesAnswer(doc, ix)!.note).toContain("no part performs");
  });
  it("above 6 performers the answer suggests a split", async () => {
    const { ix, doc } = await make(7);
    const a = swimlanesAnswer(doc, ix)!;
    expect(a).toMatchObject({ on: false, performers: 7 });
    expect(a.note).toContain("Split the flow");
  });
  it("three performers listed when on", async () => {
    const { ix, doc } = await make(3, true);
    const a = swimlanesAnswer(doc, ix)!;
    expect(a).toMatchObject({ on: true, performers: 3 });
    expect(a.lanes).toHaveLength(4);
  });
});

describe("lanes follow the model", () => {
  it("nine performers: off by default, nine lanes when turned on", async () => {
    const { ix, doc } = await make(9);
    const made = withDefaultLanes(doc, ix);
    expect(made.style).toEqual({ swimlanes: false });
    expect(swimlanesAnswer(made, ix)!.note).toContain("9 performers");
    const on = applyDiagramStyle(made, { swimlanes: true })!;
    expect(swimlanesAnswer(on, ix)!.lanes!.filter((l) => l.performer !== "root")).toHaveLength(9);
  });
  it("a performer with a new name heads its lane with it; the file holds the setting alone", async () => {
    const { doc } = await make(2, true);
    const ix = await modelOf({ "file:///ws/m.sysml": model(2).replace("part p1 ", "part pump ") });
    const renamed = { ...doc, nodes: doc.nodes.map((n) => (n.id === "n1" ? { ...n, ref: "P::S::pump::a1" } : n)) };
    expect(renamed.style).toEqual({ swimlanes: true });
    expect(laneNameOf(buildViewModel(renamed, resolveDiagram(renamed, ix), ix), "n1")).toBe("lane performer pump");
  });
});

describe("the style edit", () => {
  it("stores what was decided, on and off, and only for Action Flow views", async () => {
    const { doc } = await make(2);
    const on = applyDiagramStyle(doc, { swimlanes: true })!;
    expect(on.style).toEqual({ swimlanes: true });
    expect(applyDiagramStyle(on, { swimlanes: true })).toBeUndefined();
    expect(applyDiagramStyle(on, { swimlanes: false })!.style).toEqual({ swimlanes: false });
    expect(applyDiagramStyle({ ...doc, kind: "general" }, { swimlanes: true })).toBeUndefined();
  });
  it("one undo takes back the setting and the layout that came with it", async () => {
    const { doc } = await make(2);
    const st = new DiagramState(JSON.stringify(doc));
    const before = st.doc!;
    const e = st.apply(applyDiagramStyle(before, { swimlanes: true })!);
    const laid = { ...st.doc!, nodes: st.doc!.nodes.map((n, i) => ({ ...n, x: i * 100, y: 0 })) };
    expect(e.amend(laid)).toBe(true);
    e.undo();
    expect(st.doc).toEqual(before);
    e.redo();
    expect(st.doc).toEqual(laid);
    // Undone or followed by another edit: a late layout is its own edit.
    expect(e.amend(before)).toBe(false);
  });
});
