import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";
import type { DiagramDocument } from "../../shared/diagram-format.js";

/** The same model and cases as crates/sysml-core/tests/layout_strategies.rs. */
const MODEL = `package P {
  part def A; part def B; part def C; part def D;
  allocate A to B;
  allocate C to D;
}
`;

const diagram = (): DiagramDocument => ({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::C" }], edges: [], groups: [{ id: "g1", members: ["n1"] }, { id: "g2", members: ["n2"] }] } as DiagramDocument);

async function setup() {
  const index = await modelOf({ "file:///w/m.sysml": MODEL });
  const diagrams = new FakeDiagrams();
  diagrams.files.set("d.sysmld", diagram());
  const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  return { diagrams, call: (name: string, input: object) => callTool(name, input, ctx) };
}
const groupsOf = (d: FakeDiagrams) => (d.files.get("d.sysmld") as DiagramDocument).groups!;

describe("the group argument of sysml_add_to_diagram (D211)", () => {
  it("a new node joins the group of its line partner", async () => {
    const { diagrams, call } = await setup();
    const r = await call("sysml_add_to_diagram", { path: "d.sysmld", elements: ["P::B"] });
    expect(r.isError).toBeFalsy();
    const g = groupsOf(diagrams);
    expect(g[0]!.members).toHaveLength(2);
    expect(g[1]!.members).toEqual(["n2"]);
  });
  it("a new node joins the group that is named", async () => {
    const { diagrams, call } = await setup();
    await call("sysml_add_to_diagram", { path: "d.sysmld", elements: ["P::D"], group: "g1" });
    const g = groupsOf(diagrams);
    expect(g[0]!.members).toHaveLength(2);
    expect(g[1]!.members).toEqual(["n2"]);
  });
  it("a group that does not exist is refused", async () => {
    const { call } = await setup();
    const r = await call("sysml_add_to_diagram", { path: "d.sysmld", elements: ["P::B"], group: "zz" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('There is no group "zz" on this diagram');
  });
});

describe("the strategy and groups arguments of sysml_layout_diagram (D216, D217)", () => {
  it("are checked with the words of the Rust core", async () => {
    const { call } = await setup();
    let r = await call("sysml_layout_diagram", { path: "d.sysmld", strategy: "spiral" });
    expect(r.text).toContain('Unknown strategy "spiral": use auto, tree, two-sided, hub, layered');
    r = await call("sysml_layout_diagram", { path: "d.sysmld", groups: [{ id: "g" }] });
    expect(r.text).toContain("Invalid input for sysml_layout_diagram: input.groups[0].members is required.");
    r = await call("sysml_layout_diagram", { path: "d.sysmld", groups: [{ id: "g", members: [] }, { id: "g", members: [] }] });
    expect(r.text).toContain('Group id "g" is used twice.');
  });
  it("refuse a strategy that the groups of the diagram or of the call would win over", async () => {
    const { diagrams, call } = await setup();
    const before = JSON.stringify(diagrams.files.get("d.sysmld"));
    for (const a of [{ strategy: "hub" }, { strategy: "hub", groups: [{ id: "g", members: ["n1"] }] }]) {
      const r = await call("sysml_layout_diagram", { path: "d.sysmld", ...a });
      expect(r.isError).toBe(true);
      expect(r.text).toContain("they win over a strategy: pass `groups: []`");
    }
    expect(JSON.stringify(diagrams.files.get("d.sysmld"))).toBe(before);
  });
  it("store the strategy or the groups and take the new layout; groups replace a stored strategy, auto clears it", async () => {
    const { diagrams, call } = await setup();
    const doc = () => diagrams.files.get("d.sysmld") as DiagramDocument;
    expect((await call("sysml_layout_diagram", { path: "d.sysmld", strategy: "hub", groups: [] })).isError).toBeFalsy();
    expect([doc().style, doc().groups]).toEqual([{ layoutStrategy: "hub" }, undefined]);
    expect(diagrams.layoutForce.at(-1)).toBe(true);
    const all = [{ id: "all", members: ["n1", "n2"], layout: { algorithm: "row" } }];
    await call("sysml_layout_diagram", { path: "d.sysmld", groups: all });
    expect([doc().style, doc().groups]).toEqual([undefined, all]);
    await call("sysml_layout_diagram", { path: "d.sysmld", strategy: "tree", groups: [] });
    await call("sysml_layout_diagram", { path: "d.sysmld", strategy: "auto" });
    expect(doc().style).toBeUndefined();
    // `auto` is the default: a worse layout does not replace the current one.
    expect(diagrams.layoutForce.at(-1)).toBe(false);
  });
  it("leave the file alone and do not force when neither is given", async () => {
    const { diagrams, call } = await setup();
    const before = JSON.stringify(diagrams.files.get("d.sysmld"));
    await call("sysml_layout_diagram", { path: "d.sysmld" });
    expect(JSON.stringify(diagrams.files.get("d.sysmld"))).toBe(before);
    expect(diagrams.layoutForce.at(-1)).toBe(false);
  });
});
