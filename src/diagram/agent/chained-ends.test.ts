import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";

/** The same model and cases as crates/sysml-core/tests/chained_ends_975.rs (#975). */
const model = (host: string, then: string) => `package P {
    action def Receive; action def Assign; action def Drive;
    dependency dd from Receive to Assign;
    part def Host { perform action open : Receive; }
    part def Unit { perform action go : Drive; }
    part def System {
        ${host}
        part unit : Unit;
        action w {
            action a : Receive;
            action b : Assign;
            first a then b;
            first b then ${then};
            first ${then} then unit.go;
        }
    }
}
`;
const ONE = model("part host : Host;", "host.open");
const TWO = model("part host1 : Host; part host2 : Host;", "host1.open");
const LISTED = ["P::System::w::a", "P::System::w::b", "P::Host::open", "P::Unit::go"];

async function run(text: string, steps: [string, object][]) {
  const index = await modelOf({ "file:///w/m.sysml": text });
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
const create = (elements: string[]): [string, object] => ["sysml_create_diagram", { root: "P::System::w", kind: "actionFlow", path: "d.sysmld", elements }];
const add = (elements: string[]): [string, object] => ["sysml_add_to_diagram", { path: "d.sysmld", elements }];

describe("elements outside the root and lines to a feature chain (#975)", () => {
  it("create places every listed element outside the root", async () => {
    const [c] = await run(ONE, [create(LISTED)]);
    expect(c.diagram.nodeCount).toBe(5);
    expect(c.notPlaced).toBeUndefined();
    expect(c.diagram.edgeCount).toBe(3);
  });
  it("create names what it cannot place", async () => {
    const [c] = await run(ONE, [create([...LISTED, "P::dd"])]);
    expect(c.notPlaced).toEqual([{ element: "P::dd", reason: expect.stringContaining("ends are not both") }]);
  });
  it("add draws the successions to host.open and from it", async () => {
    const [, a] = await run(ONE, [create(["P::System::w::a", "P::System::w::b"]), add(["P::Host::open", "P::Unit::go"])]);
    expect([...a.linesDrawn].sort()).toEqual(["succession P::Host::open -> P::Unit::go", "succession P::System::w::b -> P::Host::open"]);
  });
  it("a definition shared by several parts gets no line, said once", async () => {
    const [c, a] = await run(TWO, [create(LISTED), add(["P::Host::open"])]);
    expect(c.diagram.edgeCount).toBe(1);
    expect(c.linesNotDrawn).toHaveLength(1);
    expect(c.linesNotDrawn[0].reason).toContain("Host");
    expect(c.linesNotDrawn[0].line).toContain("host1.open");
    expect(a.linesNotDrawn ?? c.linesNotDrawn).toHaveLength(1);
  });
});
