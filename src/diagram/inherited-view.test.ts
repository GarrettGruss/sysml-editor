import { describe, expect, it } from "vitest";
import { createDiagram } from "./create.js";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { isInheritedIn } from "../shared/model/inherited.js";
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

describe("lines and levels of what a usage inherits (D183)", () => {
  const SRC = `package M {
  part def A { part q; part r; connection audio connect q to r; }
  part def B :> A { connect q to r; }
  part def C { part z; }
  part multi : B, C;
  part red : A { part :>> q; }
  part redline : A { connection :>> audio connect q to r; }
  action def Chain { action a; action b; first start; then a; first a then b; }
  action own : Chain { action c; first b then c; first start then c; }
  action redact : Chain { action :>> a; }
  use case def U { actor who; }
  use case u : U;
}`;
  const make = async (root: string, kind: Parameters<typeof createDiagram>[2]) => {
    const ix = await modelOf({ ["file:///w/m.sysml"]: SRC });
    const doc = createDiagram(ix, root, kind, { inherited: true });
    const name = (id: string) => { const n = doc.nodes.find((x) => x.id === id)!; return n.ref ?? n.locator!.kind; };
    return { ix, doc, vmodel: buildViewModel(doc, resolveDiagram(doc, ix), ix), lines: doc.edges.map((e) => `${e.ref ?? e.locator!.owner} ${name(e.source)} ${name(e.target)}`) };
  };

  it("members and lines come from every level and every definition, also from one that declares only a line", async () => {
    const { doc, lines } = await make("M::multi", "interconnection");
    expect(doc.nodes.map((n) => n.ref).sort()).toEqual(["M::A::q", "M::A::r", "M::C::z", "M::multi"]);
    expect(lines).toEqual(["M::B M::A::q M::A::r", "M::A::audio M::A::q M::A::r"]);
  });
  it("a line to a redefined member joins the redefining one, and a redefined line is drawn once", async () => {
    expect((await make("M::red", "interconnection")).lines).toEqual(["M::A::audio M::red::q M::A::r"]);
    expect((await make("M::redact", "actionFlow")).lines).toEqual(["M::Chain start M::redact::a", "M::Chain M::redact::a M::Chain::b"]);
    expect((await make("M::redline", "interconnection")).lines).toEqual(["M::redline::audio M::A::q M::A::r"]);
  });
  it("the usage's own succession may start at an inherited step, and there is one start", async () => {
    const { doc, lines } = await make("M::own", "actionFlow");
    expect(doc.nodes.filter((n) => n.locator?.kind === "start")).toHaveLength(1);
    expect(lines).toEqual(["M::own M::Chain::b M::own::c", "M::own start M::own::c", "M::Chain start M::Chain::a", "M::Chain M::Chain::a M::Chain::b"]);
  });
  it("an inherited line is locked and is refused as inherited; an own line is not", async () => {
    const { ix, doc, vmodel } = await make("M::own", "actionFlow");
    expect(vmodel.edges.map((e) => e.locked !== undefined)).toEqual([false, false, true, true]);
    const root = ix.findByQualifiedName("M::own")[0]!;
    const res = resolveDiagram(doc, ix);
    expect(doc.edges.map((e) => isInheritedIn(ix, res.get(e.id)!, root))).toEqual([false, false, true, true]);
  });
  it("what a use case inherits is marked although it stands beside the oval, and keeps its line", async () => {
    const { vmodel } = await make("M::u", "general");
    expect(vmodel.nodes[1]).toMatchObject({ inherited: { from: "M::U" }, props: { locked: "inherited" } });
    expect(vmodel.edges).toMatchObject([{ style: "association", source: "n1", target: "n2" }]);
  });
});
