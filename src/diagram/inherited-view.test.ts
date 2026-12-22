import { describe, expect, it } from "vitest";
import { createDiagram } from "./create.js";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";

const MODEL = `package M {
  port def Pw;
  part def Vehicle {
    part engine;
    port drive : Pw;
  }
  part vehicle1 : Vehicle {
    part battery;
  }
}`;

async function vm(doc: DiagramDocument) {
  const ix = await modelOf({ ["file:///w/m.sysml"]: MODEL });
  return buildViewModel(doc, resolveDiagram(doc, ix), ix);
}

describe("inherited features in the view model", () => {
  it("an Interconnection View of a usage marks the inherited parts and ports on the diagram, not its own parts", async () => {
    const doc: DiagramDocument = {
      version: 1, kind: "interconnection", root: "M::vehicle1", sources: ["m.sysml"],
      nodes: [
        { id: "n1", ref: "M::vehicle1" },
        { id: "n2", ref: "M::Vehicle::engine", parent: "n1" },
        { id: "n3", ref: "M::vehicle1::battery", parent: "n1" },
        { id: "n4", ref: "M::Vehicle::drive", parent: "n1" },
      ],
      edges: [],
    };
    const nodes = (await vm(doc)).nodes;
    expect(nodes.find((n) => n.id === "n2")!.inherited).toEqual({ from: "M::Vehicle" });
    expect(nodes.find((n) => n.id === "n4")!.inherited).toEqual({ from: "M::Vehicle" });
    expect(nodes.find((n) => n.id === "n3")!.inherited).toBeUndefined();
    expect(nodes.find((n) => n.id === "n1")!.inherited).toBeUndefined();
  });

  it("the definition's own view marks nothing as inherited and does not auto-add inherited nodes", async () => {
    const doc: DiagramDocument = { version: 1, kind: "interconnection", root: "M::Vehicle", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "M::Vehicle" }, { id: "n2", ref: "M::Vehicle::engine", parent: "n1" }], edges: [] };
    const nodes = (await vm(doc)).nodes;
    expect(nodes.every((n) => n.inherited === undefined)).toBe(true);
    expect(nodes).toHaveLength(2);
  });

  it("a usage node in a General View lists its inherited features in compartments, flagged", async () => {
    const doc: DiagramDocument = { version: 1, kind: "general", root: "M", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "M::vehicle1" }], edges: [] };
    const c = (await vm(doc)).nodes[0]!.compartments!;
    const parts = c.find((x) => x.title === "parts")!;
    expect(parts.lines).toEqual(["engine"]);
    expect(parts.inherited).toEqual({ 0: "M::Vehicle" });
    expect(c.find((x) => x.title === "ports")!.lines).toEqual(["drive : Pw"]);
  });
});

describe("nodes nested under an inherited node", () => {
  const NESTED = `package M {
  part def Vehicle {
    part engine {
      part cylinder { part bolt; }
    }
  }
  part vehicle1 : Vehicle;
}`;
  it("an own member of an inherited feature, and its members, are marked inherited too", async () => {
    const doc: DiagramDocument = {
      version: 1, kind: "interconnection", root: "M::vehicle1", sources: ["m.sysml"],
      nodes: [
        { id: "n1", ref: "M::vehicle1" },
        { id: "n2", ref: "M::Vehicle::engine", parent: "n1" },
        { id: "n3", ref: "M::Vehicle::engine::cylinder", parent: "n2" },
        { id: "n4", ref: "M::Vehicle::engine::cylinder::bolt", parent: "n3" },
      ],
      edges: [],
    };
    const ix = await modelOf({ ["file:///w/m.sysml"]: NESTED });
    const nodes = buildViewModel(doc, resolveDiagram(doc, ix), ix).nodes;
    for (const id of ["n2", "n3", "n4"]) expect(nodes.find((n) => n.id === id)!.inherited, id).toEqual({ from: "M::Vehicle" });
    expect(nodes.find((n) => n.id === "n3")!.props?.locked).toBe("inherited");
    expect(nodes.find((n) => n.id === "n1")!.inherited).toBeUndefined();
  });
});

describe("elements in documents that cannot be edited", () => {
  it("are locked with the reason the host gives, so the properties panel and menus disable up front", async () => {
    const doc: DiagramDocument = { version: 1, kind: "general", root: "M", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "M::Vehicle" }], edges: [] };
    const ix = await modelOf({ ["file:///w/m.sysml"]: MODEL });
    const n = buildViewModel(doc, resolveDiagram(doc, ix), ix, (u) => (u.endsWith("m.sysml") ? "m.sysml is excluded by sysml.exclude, so it is not edited." : undefined)).nodes[0]!;
    expect(n.props?.locked).toBe("readonly");
    expect(n.props?.lockedReason).toMatch(/excluded/);
    expect(buildViewModel(doc, resolveDiagram(doc, ix), ix).nodes[0]!.props?.locked).toBeUndefined();
  });
});

describe("createDiagram with the inherited option (D183)", () => {
  const SRC = `package M {
  part def CallHandling {
    part queue;
    part recorder;
    connection audio connect queue to recorder;
    action def Flow;
  }
  part calls : CallHandling;
  part own : CallHandling { part extra; }
  part redef : CallHandling { part queue; }
  action def Chain { action a; action b; first a then b; }
  action doIt : Chain;
  state def S { state idle; state busy; transition t first idle then busy; }
  state st : S;
  part lib : ScalarValues::Real;
}`;
  const make = async (root: string, kind: Parameters<typeof createDiagram>[2], inherited?: boolean) => {
    const ix = await modelOf({ ["file:///w/m.sysml"]: SRC });
    const doc = createDiagram(ix, root, kind, inherited ? { inherited } : {});
    const vmodel = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    return { doc, vmodel };
  };
  const refs = (d: DiagramDocument) => d.nodes.map((n) => n.ref);

  it("a usage with nothing of its own shows the inherited parts as inherited nodes and the line between them", async () => {
    const { doc, vmodel } = await make("M::calls", "interconnection", true);
    expect(refs(doc)).toEqual(expect.arrayContaining(["M::calls", "M::CallHandling::queue", "M::CallHandling::recorder"]));
    expect(doc.edges).toHaveLength(1);
    expect(vmodel.nodes.filter((n) => n.inherited).map((n) => n.id).length).toBe(2);
  });
  it("own members stand beside the inherited ones", async () => {
    const { doc } = await make("M::own", "interconnection", true);
    expect(refs(doc)).toEqual(expect.arrayContaining(["M::own::extra", "M::CallHandling::queue"]));
  });
  it("a redefinition hides the inherited member of that name", async () => {
    const { doc } = await make("M::redef", "general", true);
    expect(refs(doc)).toContain("M::redef::queue");
    expect(refs(doc)).not.toContain("M::CallHandling::queue");
    expect(refs(doc)).toContain("M::CallHandling::recorder");
  });
  it("members inherited from a library definition are left out", async () => {
    const { doc } = await make("M::lib", "general", true);
    expect(refs(doc)).toEqual(["M::lib"]);
  });
  it("an Action Flow View of a usage shows the inherited steps and the succession", async () => {
    const { doc } = await make("M::doIt", "actionFlow", true);
    expect(refs(doc)).toEqual(expect.arrayContaining(["M::Chain::a", "M::Chain::b"]));
    expect(doc.edges.length).toBeGreaterThanOrEqual(1);
  });
  it("a State Transition View of a usage shows the inherited states and the transition", async () => {
    const { doc } = await make("M::st", "stateTransition", true);
    expect(refs(doc)).toEqual(expect.arrayContaining(["M::S::idle", "M::S::busy"]));
    expect(doc.edges.length).toBeGreaterThanOrEqual(1);
  });
  it("without the option the result is unchanged", async () => {
    const plain = await make("M::calls", "interconnection");
    expect(refs(plain.doc)).toEqual(["M::calls"]);
    const off = await make("M::doIt", "actionFlow");
    expect(refs(off.doc).some((r) => r!.startsWith("M::Chain"))).toBe(false);
  });
});
