/** The swimlane setting and what the tools say about lanes (add-action-swimlanes D223, D226, #791). Same models as crates/sysml-core/tests/swimlane_tools.rs. */
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { describeDiagram } from "./describe.js";
import { applyDiagramStyle } from "./edits.js";
import { swimlanesAnswer, withDefaultLanes } from "./lanes.js";
import type { DiagramDocument } from "../shared/diagram-format.js";

const model = (n: number): string => `package P { action def Act; part def S { perform action own : Act; ${Array.from({ length: n }, (_, i) => `part p${i + 1} { perform action a${i + 1} : Act; }`).join(" ")} } }`;

async function make(n: number, swimlanes?: boolean) {
  const ix = await modelOf({ "file:///ws/m.sysml": model(n) });
  const nodes = [{ id: "n0", ref: "P::S::own" }, ...Array.from({ length: n }, (_, i) => ({ id: `n${i + 1}`, ref: `P::S::p${i + 1}::a${i + 1}` }))];
  const doc: DiagramDocument = { version: 1, kind: "actionFlow", root: "P::S::own", sources: ["m.sysml"], nodes, edges: [], ...(swimlanes !== undefined ? { style: { swimlanes } } : {}) };
  return { ix, doc };
}

describe("default of the setting (D226)", () => {
  for (const [n, on] of [[0, false], [1, false], [2, true], [6, true], [7, false]] as const) {
    it(`${n} performers: lanes ${on ? "on" : "off"}`, async () => {
      const { ix, doc } = await make(n);
      expect(withDefaultLanes(doc, ix).style?.swimlanes === true).toBe(on);
    });
  }
});

describe("lanes in the tools' answers", () => {
  it("read says which lane each action is in", async () => {
    const { ix, doc } = await make(2, true);
    const d = describeDiagram(doc, ix);
    expect(d.nodes.map((n) => n.lane)).toEqual(["root", "P::S::p1", "P::S::p2"]);
    expect(d.lanes).toEqual([{ performer: "root", actions: ["n0"] }, { performer: "P::S::p1", actions: ["n1"] }, { performer: "P::S::p2", actions: ["n2"] }]);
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

describe("the style edit", () => {
  it("stores true, removes the key when off, and only for Action Flow views", async () => {
    const { doc } = await make(2);
    const on = applyDiagramStyle(doc, { swimlanes: true })!;
    expect(on.style).toEqual({ swimlanes: true });
    expect(applyDiagramStyle(on, { swimlanes: true })).toBeUndefined();
    expect(applyDiagramStyle(on, { swimlanes: false })!.style).toBeUndefined();
    expect(applyDiagramStyle({ ...doc, kind: "general" }, { swimlanes: true })).toBeUndefined();
  });
});

