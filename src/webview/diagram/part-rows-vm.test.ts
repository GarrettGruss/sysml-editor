import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { elementOfRowAddress, rowAddress } from "../../diagram/row-address.js";
import { buildViewModel } from "../../diagram/view-model.js";

const MODEL = `package P {
  part def Dispatcher;
  part def Ambulance;
  part def Arch { part dispatcher : Dispatcher; part ambulance : Ambulance; }
}`;

describe("part rows in the view model (issue 681)", () => {
  it("each part row names its part usage, and its composition line names the row", async () => {
    const ix = await modelOf({ ["file:///ws/m.sysml"]: MODEL });
    const doc = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Arch" }, { id: "n2", ref: "P::Dispatcher" }, { id: "n3", ref: "P::Ambulance" }], edges: [] }));
    if (!doc.ok) throw new Error(JSON.stringify(doc.problems));
    const vm = buildViewModel(doc.doc, resolveDiagram(doc.doc, ix), ix);
    const arch = vm.nodes.find((n) => n.id === "n1")!;
    const rows = Object.values(arch.compartments?.find((c) => c.title === "parts")?.rows ?? {});
    expect(rows.map((r) => r.qualifiedName)).toEqual(["P::Arch::dispatcher", "P::Arch::ambulance"]);
    expect(rows[0]!.props.type).toBe("Dispatcher");
    const comps = vm.edges.filter((e) => e.style === "composition");
    expect(comps.map((e) => e.ownerRow).sort()).toEqual(["P::Arch::ambulance", "P::Arch::dispatcher"]);
  });
});

const KINDS = `package Q {
  part def Dispatcher;
  item def Cargo;
  port def Radio;
  action def Step;
  part def Arch {
    doc /* what it is */
    part dispatcher : Dispatcher;
    attribute speed : Real;
    item cargo : Cargo;
    port radio : Radio;
    action go : Step;
    in attribute demand : Real;
  }
  part def Sub :> Arch;
  action def Flow { action first1; decide choose; }
}`;

describe("every compartment row that stands for a named element is an object of its own (#1034)", () => {
  const build = async (nodes: string[]) => {
    const ix = await modelOf({ ["file:///ws/q.sysml"]: KINDS });
    const doc = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "Q", sources: ["q.sysml"], nodes: nodes.map((r, i) => ({ id: `n${i + 1}`, ref: r })), edges: [] }));
    if (!doc.ok) throw new Error(JSON.stringify(doc.problems));
    return buildViewModel(doc.doc, resolveDiagram(doc.doc, ix), ix);
  };
  const rowsOf = (vm: Awaited<ReturnType<typeof build>>, id: string) => Object.fromEntries((vm.nodes.find((n) => n.id === id)!.compartments ?? []).map((c) => [c.title, Object.values(c.rows ?? {})]));
  it("gives a row to parts, attributes, items, ports, actions and parameters, with the element's own props", async () => {
    const rows = rowsOf(await build(["Q::Arch"]), "n1");
    expect(Object.keys(rows).sort()).toEqual(["actions", "attributes", "items", "parameters", "parts", "ports"]);
    expect(rows["attributes"]!.map((r) => [r.qualifiedName, r.props.kind, r.props.type])).toEqual([["Q::Arch::speed", "attribute", "Real"]]);
    expect(rows["items"]![0]!.qualifiedName).toBe("Q::Arch::cargo");
    expect(rows["ports"]![0]!.props.kind).toBe("port");
    expect(rows["actions"]![0]!.qualifiedName).toBe("Q::Arch::go");
    expect(rows["parameters"]![0]!.qualifiedName).toBe("Q::Arch::demand");
    expect(rows["parts"]![0]!.props.locked).toBeUndefined();
  });
  it("a row of a feature the node inherits is locked as inherited, for every kind", async () => {
    const rows = rowsOf(await build(["Q::Sub"]), "n1");
    for (const title of ["parts", "attributes", "items", "ports", "actions", "parameters"]) {
      expect(rows[title]!.length, title).toBeGreaterThan(0);
      for (const r of rows[title]!) expect(r.props.locked, `${title} ${r.qualifiedName}`).toBe("inherited");
    }
  });
  it("lists the own members of an action's `decides` too", async () => {
    const rows = rowsOf(await build(["Q::Flow"]), "n1");
    expect(rows["decides"]?.map((r) => r.qualifiedName)).toEqual(["Q::Flow::choose"]);
  });
  it("composition lines still start at part rows only", async () => {
    const vm = await build(["Q::Arch", "Q::Dispatcher", "Q::Cargo"]);
    for (const e of vm.edges.filter((x) => x.style === "composition" || x.style === "association")) {
      const owner = vm.nodes.find((n) => n.id === e.source)!;
      const row = e.ownerRow === undefined ? undefined : owner.compartments?.flatMap((c) => Object.values(c.rows ?? {})).find((r) => r.qualifiedName === e.ownerRow);
      if (e.ownerRow !== undefined) expect(row?.props.kind).toBe("part");
    }
  });
});

describe("rows that could show or change another element (#1034)", () => {
  const vmOf = async (text: string, kind: string, root: string, refs: string[], style?: object, readOnly?: (uri: string) => string | undefined) => {
    const ix = await modelOf({ ["file:///ws/r.sysml"]: text });
    const doc = parseDiagram(JSON.stringify({ version: 1, kind, root, sources: ["r.sysml"], nodes: refs.map((ref, i) => ({ id: `n${i + 1}`, ref })), edges: [], ...(style ? { style } : {}) }));
    if (!doc.ok) throw new Error(JSON.stringify(doc.problems));
    return buildViewModel(doc.doc, resolveDiagram(doc.doc, ix), ix, readOnly);
  };
  const comp = (vm: Awaited<ReturnType<typeof vmOf>>, title: string) => vm.nodes[0]!.compartments!.find((c) => c.title === title)!;
  it("two features with one name: only the one the name leads to has a row", async () => {
    const c = comp(await vmOf("package R { part def A { attribute m : Real; attribute m : Integer; } }", "general", "R", ["R::A"]), "attributes");
    expect(c.lines).toHaveLength(2);
    expect(Object.keys(c.rows ?? {})).toHaveLength(1);
  });
  it("with inherited members hidden the own rows stay selectable, each on its line", async () => {
    const c = comp(await vmOf("package R { part def B { attribute a : Real; } part def A :> B { attribute x : Real; attribute y : Real; } }", "general", "R", ["R::A"], { hideInherited: true }), "attributes");
    expect(c.lines.map((l) => l.split(" ")[0])).toEqual(["x", "y"]);
    expect(Object.values(c.rows ?? {}).map((r) => r.props.name)).toEqual(["x", "y"]);
  });
  it("a row of a file that cannot be edited is locked, as its node is", async () => {
    const c = comp(await vmOf("package R { part def A { attribute x : Real; } }", "general", "R", ["R::A"], undefined, () => "The file has syntax errors."), "attributes");
    expect(c.rows![0]!.props).toMatchObject({ locked: "readonly", lockedReason: "The file has syntax errors." });
  });
  it("the named parts of a requirement and the items of an action in an Action Flow view have rows", async () => {
    const q = await vmOf("package R { part def P; requirement def Q { stakeholder user : P; require constraint limit; } }", "requirements", "R", ["R::Q"]);
    expect(comp(q, "stakeholders").rows![0]!.qualifiedName).toBe("R::Q::user");
    expect(comp(q, "require").rows![0]!.qualifiedName).toBe("R::Q::limit");
    const f = await vmOf("package R { item def I; action def F { action pack { item crate : I; } } }", "actionFlow", "R::F", ["R::F::pack"]);
    expect(comp(f, "items").rows![0]!.qualifiedName).toBe("R::F::pack::crate");
  });
  it("the entry, do and exit rows and the transitions rows of a state select their element (#1041)", async () => {
    const v = await vmOf("package R { action def A1; state def S { entry action boot; do action run; exit action stop; state a; state b; transition go first a then b; } }", "stateTransition", "R", ["R::S"]);
    const n = v.nodes.find((x) => x.shape === "state")!;
    const acts = n.compartments!.find((c) => c.title === "")!;
    expect(Object.values(acts.rows ?? {}).map((r) => r.qualifiedName)).toEqual([expect.stringMatching(/^R::S::«entry0\.\w+»$/), expect.stringMatching(/^R::S::«do0\.\w+»$/), expect.stringMatching(/^R::S::«exit0\.\w+»$/)]);
    const tr = n.compartments!.find((c) => c.title === "transitions");
    expect(Object.values(tr!.rows ?? {}).map((r) => r.qualifiedName)).toEqual(["R::S::go"]);
  });

  const S = (body: string) => modelOf({ "file:///ws/q.sysml": `package R { state def S { state a; state b; ${body} } state def T { state a; state b; ${body} } }` });
  const rowsOf = (ix: Awaited<ReturnType<typeof S>>, owner = "R::S") => ix.findByQualifiedName(owner)[0]!.members.filter((m) => m.kind === "transition").map((m) => rowAddress(ix, m)!);
  it("the address of an unnamed transition never leads to another one after the model changed (#1041)", async () => {
    const A = "transition first a then b;", B = "transition first b then a;", C = "transition first a accept go then b;";
    const [a, b, c] = rowsOf(await S(A + B + C));
    const kept = await S(A + B + C);
    expect([a, b, c].map((x) => elementOfRowAddress(kept, x!)!.ends.join())).toEqual(rowsOf(kept).map((x) => elementOfRowAddress(kept, x)!.ends.join()));
    for (const [text, gone] of [[B + C, [a, b, c]], [A + C, [b, c]], [C + A + B, [a, b, c]], [A.replace("then b", "then a") + B + C, [a]]] as const) {
      const ix = await S(text);
      for (const x of gone) expect(elementOfRowAddress(ix, x!), `${x} in ${text}`).toBeUndefined();
    }
    // A layout change of the text is no change of the statement; a renamed owner is another address.
    expect(elementOfRowAddress(await S(A + B.replace("then", "\n  then") + C), b!)?.kind).toBe("transition");
    expect(elementOfRowAddress(await modelOf({ "file:///ws/q.sysml": `package R { state def S2 { state a; state b; ${A} } }` }), a!)).toBeUndefined();
  });
  it("two states with the same rows have their own addresses, and a quoted name may hold `::`", async () => {
    const ix = await S("transition first a then b;");
    const s = rowsOf(ix)[0]!, t = rowsOf(ix, "R::T")[0]!;
    expect(s).not.toBe(t);
    expect(elementOfRowAddress(ix, t)!.owner!.name).toBe("T");
    const q = await modelOf({ "file:///ws/q.sysml": "package R { state def 'a::«do0.1»' { do action x; part '«do0.1»'; } }" });
    const o = q.findByQualifiedName("R::'a::«do0.1»'")[0]!;
    expect(o.members.map((m) => elementOfRowAddress(q, rowAddress(q, m)!) === m)).toEqual([true, true]);
  });
});
