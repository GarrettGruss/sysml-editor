import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { createDiagram } from "./create.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { DEFAULT_MAX_ELEMENTS, MAX_DIAGRAM_EXTENT, lintDiagram, nodesWithMessages } from "./lint.js";
import { makeSourceMapper } from "./resolve.js";

const sourceOf = makeSourceMapper("file:///w");
const SRC = "package P { part def S { part a; part b; part idle; message m from a to b; } }";
async function setup() {
  const index = await modelOf({ ["file:///w/m.sysml"]: SRC });
  return index;
}
const codes = (d: DiagramDocument, index: ServerIndex, maxElements?: number) => lintDiagram(d, index, sourceOf, maxElements === undefined ? {} : { maxElements }).map((w) => w.code);

describe("lintDiagram", () => {
  it("warns about a sequence lifeline without messages", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "sequence");
    const w = lintDiagram(doc, index, sourceOf);
    expect(w.map((x) => x.code)).toEqual(["lifeline-without-messages"]);
    expect(w[0]!.message).toContain("idle");
  });
  it("warns above the element threshold only", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "general");
    expect(codes(doc, index)).toEqual([]);
    expect(codes(doc, index, doc.nodes.length - 1)).toEqual(["too-many-elements"]);
    expect(codes(doc, index, doc.nodes.length)).toEqual([]);
    expect(DEFAULT_MAX_ELEMENTS).toBe(20);
  });
  it("warns about stored bounds above the extent, and skips unpositioned diagrams", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "general");
    expect(codes(doc, index)).toEqual([]);
    const wide = { ...doc, nodes: doc.nodes.map((n, i) => (i === 0 ? { ...n, x: 0, y: 0, w: 100, h: 50 } : i === 1 ? { ...n, x: MAX_DIAGRAM_EXTENT, y: 0, w: 100, h: 50 } : n)) };
    expect(codes(wide, index)).toEqual(["too-large"]);
    const ok = { ...wide, nodes: wide.nodes.map((n, i) => (i === 1 ? { ...n, x: 500 } : n)) };
    expect(codes(ok, index)).toEqual([]);
  });
});

describe("nested lifelines", () => {
  it("count a parent of a message end as used", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "sequence");
    const idle = doc.nodes.find((n) => n.ref?.endsWith("::idle"))!;
    const a = doc.nodes.find((n) => n.ref?.endsWith("::a"))!;
    expect(nodesWithMessages(doc).has(idle.id)).toBe(false);
    const nested = { ...doc, nodes: doc.nodes.map((n) => (n.id === a.id ? { ...n, parent: idle.id } : n)) };
    expect(nodesWithMessages(nested).has(idle.id)).toBe(true);
    expect(codes(nested, index)).toEqual([]);
  });
});

describe("edge-crossings (D148)", () => {
  const pair = (a: string, b: string) => ({ a, b, aId: a, bId: b, x: 0, y: 0 });
  const measured = { count: 2, pairs: [pair("callFlow", "incidentReportFlow"), pair("«subsets»", "incidentReportFlow")], open: true };
  it("warns, naming the crossing lines, when the webview measured crossings", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "general");
    const w = lintDiagram(doc, index, sourceOf, { crossings: measured });
    expect(w.map((x) => x.code)).toEqual(["edge-crossings"]);
    expect(w[0]!.message).toBe("2 line crossings: callFlow x incidentReportFlow, «subsets» x incidentReportFlow; rearrange nodes or run auto layout.");
  });
  it("says so when the diagram was measured while open earlier", async () => {
    const index = await setup();
    const w = lintDiagram(createDiagram(index, "P::S", "general"), index, sourceOf, { crossings: { ...measured, open: false } });
    expect(w[0]!.message).toContain("Measured when the diagram was last open.");
  });
  it("follows the severity and minimum settings, and stays quiet without crossings", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "general");
    expect(lintDiagram(doc, index, sourceOf, { crossings: measured, crossingsSeverity: "off" })).toEqual([]);
    expect(lintDiagram(doc, index, sourceOf, { crossings: measured, crossingsMin: 3 })).toEqual([]);
    expect(lintDiagram(doc, index, sourceOf, { crossings: measured, crossingsSeverity: "info" })[0]!.severity).toBe("info");
    expect(lintDiagram(doc, index, sourceOf, { crossings: { count: 0, pairs: [], open: true } })).toEqual([]);
    expect(lintDiagram(doc, index, sourceOf)).toEqual([]);
  });
});

describe("routing-intent (issue 682)", () => {
  it("gives one information warning per auto-routed line that misses an intent", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "general");
    const intents = [{ edge: "e1", name: "callFlow", failed: [{ intent: "end-setback", shortfall: 6 }] }];
    const w = lintDiagram(doc, index, sourceOf, { crossings: { count: 0, pairs: [], intents, open: true } });
    expect(w.map((x) => [x.code, x.severity])).toEqual([["routing-intent", "info"]]);
    expect(w[0]!.message).toContain("end-setback (6 px short)");
  });
});

describe("routing-intent noise (issue 682)", () => {
  it("merges lines with one message and caps the list", async () => {
    const index = await setup();
    const doc = createDiagram(index, "P::S", "general");
    const f = (edge: string, name: string) => ({ edge, name, failed: [{ intent: "end-setback", shortfall: 6 }] });
    const intents = [f("e1", "flow"), f("e2", "flow"), ...Array.from({ length: 30 }, (_, i) => f(`x${i}`, `n${i}`))];
    const w = lintDiagram(doc, index, sourceOf, { crossings: { count: 0, pairs: [], intents, open: true } }).filter((x) => x.code === "routing-intent");
    expect(w).toHaveLength(11);
    expect(w[0]!.message).toMatch(/^2 lines flow miss/);
    expect(w[10]!.message).toMatch(/^21 more lines/);
  });
});
