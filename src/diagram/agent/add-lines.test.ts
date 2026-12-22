import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";

/** The same model and cases as crates/sysml-core/tests/add_lines_918.rs (#918). */
const MODEL = `package P {
  action def Flow { action a; action b; action c; first a then c; first a then b; first b then c; }
  part def A; part def B; part def C; part def D;
  dependency d1 from A to B;
  dependency d2 from B to C;
  dependency d3 from A to C;
  dependency d4 from D to A;
  allocate A to B;
  allocate C to D;
}
`;

async function run(steps: [string, object][]) {
  const index = await modelOf({ "file:///w/m.sysml": MODEL });
  const diagrams = new FakeDiagrams();
  const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  const out: any[] = [];
  for (const [name, input] of steps) {
    const r = await callTool(name, input, ctx);
    if (r.isError) throw new Error(r.text);
    out.push(JSON.parse(r.text));
  }
  return out;
}
const create = (root: string, kind: string, elements: string[]): [string, object] => ["sysml_create_diagram", { root, kind, path: "d.sysmld", elements }];
const add = (elements: string[], lines?: string[]): [string, object] => ["sysml_add_to_diagram", { path: "d.sysmld", elements, ...(lines ? { lines } : {}) }];
const leftOut = (v: any): [number, unknown] => [v.linesLeftOut?.count ?? 0, v.linesLeftOut?.byKind ?? null];

const remove = (ids: string[]): [string, object] => ["sysml_remove_from_diagram", { path: "d.sysmld", ids }];

describe("the lines sysml_add_to_diagram draws (#918)", () => {
  it("a step draws the successions that run through it", async () => {
    const r = await run([create("P::Flow", "actionFlow", []), remove(["P::Flow::b"]), add(["P::Flow::b"])]);
    expect([...r[2].linesDrawn].sort()).toEqual(["succession P::Flow::a -> P::Flow::b", "succession P::Flow::b -> P::Flow::c"]);
    expect(leftOut(r[2])[0]).toBe(0);
  });
  it("draws no dependency a diagram does not show, and says how many", async () => {
    const r = await run([create("P", "general", ["P::A"]), add(["P::B"]), add(["P::C"])]);
    expect(r[1].linesDrawn).toHaveLength(1);
    expect(r[1].linesDrawn[0]).toMatch(/^allocation /);
    expect(leftOut(r[1])).toEqual([1, { dependency: 1 }]);
    expect(r[2].linesDrawn ?? []).toEqual([]);
    expect(leftOut(r[2])).toEqual([3, { dependency: 3 }]);
  });
  it("`lines` names the kinds to draw among all shown nodes", async () => {
    const r = await run([create("P", "general", ["P::A"]), add(["P::B"]), add(["P::C"], ["dependency"])]);
    expect(r[2].linesDrawn).toEqual(expect.arrayContaining(["dependency P::A -> P::B", "dependency P::B -> P::C", "dependency P::A -> P::C"]));
  });
  it("a kind already shown is drawn around a new node only", async () => {
    const r = await run([create("P", "general", ["P::A"]), add(["P::B", "P::d1"]), add(["P::C"])]);
    expect([...r[2].linesDrawn].sort()).toEqual(["dependency P::A -> P::C", "dependency P::B -> P::C"]);
  });
});
