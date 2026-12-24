import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";
import type { ServerIndex } from "../../client/server-index.js";
import { analyze } from "../../shared/model/behavior.js";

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
  // The same table is in chained_ends_975.rs.
  it.each([
    ["Base", "part unused : Unit2;", "host.open", "host.open", ""],
    ["Base", "part other : Host;", "host.open", "host.open", "other.open"],
    ["Base", "part :>> host : Special;", "host.open", "host.open", ""],
    ["Base", "part :>> host;", "host.open", "host.open", ""],
    ["None", "part h1 : Host; part h2 : Special;", "h1.open", "h1.open", "h2.open"],
    ["None", "part sub : Sub;", "sub.host.open", "sub.host.open", ""],
    ["None", "part s1 : Sub; part s2 : Sub;", "s1.host.open", "s1.host.open", "s2.host.open"],
    ["None", "part sub : Sub; part host : Host;", "sub.host.open", "host.open", "host.open"],
    ["None", "part 'my host' : Host;", "'my host'.open", "'my host'.open", ""],
    ["None", "part 'my host' : Host; part 'h 2' : Host;", "'my host'.open", "'my host'.open", "'h 2'.open"],
  ])("a line is drawn only when one part can be meant: %s, %s", async (base, parts, to, from, other) => {
    const text = `package P {
    action def Receive; action def Drive;
    part def Host { perform action open : Receive; }
    part def Special :> Host;
    part def Sub { part host : Host; }
    part def Unit { perform action go : Drive; }
    part def Unit2;
    part def None;
    part def Base { part host : Host; }
    part def System :> ${base} {
        ${parts}
        part unit : Unit;
        action w {
            action a : Receive;
            first a then ${to};
            first ${from} then unit.go;
        }
    }
    part def Elsewhere { part host : Host; }
}
`;
    const [c] = await run(text, [create(["P::System::w::a", "P::Host::open", "P::Unit::go"])]);
    expect(c.diagram.edgeCount).toBe(other ? 0 : 2);
    expect(c.diagram.nodeCount).toBe(4);
    expect(c.linesNotDrawn?.[0].reason).toBe(other ? `${to} and ${other} are the same element Host::open, and its one node cannot say which part is meant` : undefined);
  });
  it("a listed line with a shared end says why it is not placed", async () => {
    const [c] = await run(TWO.replace("first b then", "succession s first b then"), [create([...LISTED, "P::System::w::s"])]);
    expect(c.notPlaced).toEqual([{ element: "P::System::w::s", reason: "host1.open and host2.open are the same element Host::open, and its one node cannot say which part is meant" }]);
    const [d, again] = await run(ONE.replace("first b then host.open", "succession s first b then nohost.open"), [create([...LISTED, "P::System::w::s"]), add(["P::System::w::s"])]);
    expect(again.added).toBe(0);
    expect(d.notPlaced).toEqual([{ element: "P::System::w::s", reason: "one of its ends names no element" }]);
    expect(d.diagram.nodeCount).toBe(5);
  });
  it("an analysis made before the part was known is not kept", async () => {
    const index = await modelOf({ "file:///w/m.sysml": ONE });
    const w = index.findByQualifiedName("P::System::w")[0]!;
    const at = (revision: number, extra: object = {}) => Object.create(index, { revision: { value: revision }, ...Object.fromEntries(Object.entries(extra).map(([k, value]) => [k, { value }])) }) as ServerIndex;
    expect(analyze(at(1001, { resolve: () => undefined }), w).successions).toHaveLength(1);
    expect(analyze(at(1002), w).successions).toHaveLength(3);
  });
});
