import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { formatDeleteImpact, planDeleteImpact } from "./delete-impact.js";
import type { LoadedDiagram } from "./rename.js";

const URI = "file:///w/m.sysml";
const TEXT = `package P {
    requirement def R;
    part def Engine { attribute power; part cyl; }
    part def Car { part engine : Engine; }
    part car : Car;
    requirement r : R;
    satisfy r by car;
    part other : Engine;
    connection link connect car.engine to other;
    part def Alone;
}
`;
function setup() {
  const ix = new ModelIndex();
  ix.setDocument(URI, TEXT);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
}
const diagram = (refs: string[]): LoadedDiagram => ({ uri: "file:///w/d.sysmld", doc: { nodes: refs.map((ref, i) => ({ id: `n${i}`, ref })), edges: [], root: "P" } as never });

describe("planDeleteImpact", () => {
  test("lists owned members and dangling references as the direct effects", () => {
    const { ix, q } = setup();
    const r = planDeleteImpact(ix, q("P::Engine"));
    expect(r.direct.ownedMembers).toEqual(["P::Engine::power", "P::Engine::cyl"]);
    expect(r.direct.danglingReferences).toBeGreaterThanOrEqual(2); // Car::engine : Engine and other : Engine
    expect(r.direct.locations.length).toBeGreaterThan(0);
  });

  test("a requirement satisfied by the element and the relationships that lose an end are indirect", () => {
    const { ix, q } = setup();
    const r = planDeleteImpact(ix, q("P::car"));
    expect(r.indirect.satisfied).toEqual(["r by car"]);
    expect(r.indirect.relationships.some((s) => s.startsWith("satisfy"))).toBe(true);
    expect(r.indirect.relationships.some((s) => s.includes("connect"))).toBe(true);
  });

  test("counts diagram nodes of the element and of what it owns, per file", () => {
    const { ix, q } = setup();
    const r = planDeleteImpact(ix, q("P::Engine"), [diagram(["P::Engine", "P::Engine::power", "P::Car", "P::EngineX"])]);
    expect(r.indirect.diagramNodes).toEqual([{ uri: "file:///w/d.sysmld", count: 2 }]);
  });

  test("an unused element has no effects", () => {
    const { ix, q } = setup();
    const r = planDeleteImpact(ix, q("P::Alone"));
    expect(r.direct).toMatchObject({ ownedMembers: [], danglingReferences: 0 });
    expect(r.indirect).toEqual({ diagramNodes: [], relationships: [], satisfied: [] });
    expect(formatDeleteImpact(r)).toContain("Indirect: none.");
  });

  test("formats direct and indirect lines", () => {
    const { ix, q } = setup();
    const text = formatDeleteImpact(planDeleteImpact(ix, q("P::car"), [diagram(["P::car"])]));
    expect(text).toContain("Direct:");
    expect(text).toContain("1 diagram node");
    expect(text).toContain("no longer satisfied");
  });

  test("a connector end through a feature path resolves to the feature it names", () => {
    const ix = new ModelIndex();
    ix.setDocument(URI, "part def E { port p; } part def V { part e:E; part f:E; connect e.p to f.p; }");
    const r = planDeleteImpact(ix, ix.findByQualifiedName("E::p")[0]!);
    expect(r.indirect.relationships.length).toBe(1);
    expect(r.indirect.relationships[0]).toContain("connect");
  });

  test("doc and comment members are not owned elements", () => {
    const ix = new ModelIndex();
    ix.setDocument(URI, "part def E { doc /* d */ comment /* c */ part x; }");
    expect(planDeleteImpact(ix, ix.findByQualifiedName("E")[0]!).direct.ownedMembers).toEqual(["E::x"]);
  });
});

describe("references typed through flows and many locations (#451)", () => {
  test("flows and messages typed by an item are references, and every dangling location is listed", () => {
    const ix = new ModelIndex();
    ix.setDocument(URI, `package P {
  item def IR;
  part def U;
  action def B { action s; action t; flow f of IR from s to t; message m of IR from s to t; }
  part a : U; part b : U; part c : U; part d : U; part e : U; part g : U; part h : U;
}
`);
    const q = (qn: string) => ix.findByQualifiedName(qn)[0]!;
    const r = planDeleteImpact(ix, q("P::IR"));
    expect(r.direct.danglingReferences).toBe(2);
    expect(r.direct.locations).toHaveLength(2);
    const u = planDeleteImpact(ix, q("P::U"));
    expect(u.direct.danglingReferences).toBe(7);
    expect(u.direct.locations).toHaveLength(7);
  });
});
