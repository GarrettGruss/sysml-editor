import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { connectionsOf, insideLine, openInsideAnswer, relationshipGroups } from "./connections.js";

const ix = await modelOf({
  "file:///ws/net.sysml": `package Net {
  port def Link;
  item def Msg;
  part def Dispatch {
    part calls;
    part units;
    part centre;
    connection radioLink connect centre to units;
    connection reportLink connect centre to calls;
    flow of Msg from centre to calls;
  }
}`,
});
const el = (qn: string) => ix.findByQualifiedName(qn)[0]!;
const none = () => undefined;

describe("connectionsOf", () => {
  it("lists the connections and flows of an element with the other end and the connector", () => {
    const g = connectionsOf(ix, el("Net::Dispatch::centre"), none);
    const conn = g.find((x) => x.kind === "connection")!;
    expect(conn.title).toBe("Connected to");
    expect(conn.rows.map((r) => [r.name, r.via, r.outside])).toEqual(expect.arrayContaining([["units", "radioLink", true], ["calls", "reportLink", true]]));
    expect(g.find((x) => x.kind === "flow")?.title).toBe("Flows");
    expect(g.find((x) => x.kind === "flow")!.rows.map((r) => r.name)).toEqual(["calls"]);
  });

  it("says which ends are on the diagram, with their node", () => {
    const shown = (e: { qualifiedName?: string }) => (e.qualifiedName === "Net::Dispatch::units" ? "n7" : undefined);
    const rows = connectionsOf(ix, el("Net::Dispatch::centre"), shown).find((x) => x.kind === "connection")!.rows;
    expect(rows.find((r) => r.name === "units")).toMatchObject({ outside: false, id: "n7" });
    expect(rows.find((r) => r.name === "calls")).toMatchObject({ outside: true });
    expect(rows.find((r) => r.name === "calls")!.id).toBeUndefined();
  });

  it("lists only what is outside, under titles that say so, when nothing is selected", () => {
    const shown = (e: { qualifiedName?: string }) => (e.qualifiedName === "Net::Dispatch::units" ? "n7" : undefined);
    const g = connectionsOf(ix, el("Net::Dispatch::centre"), shown, true);
    expect(g.map((x) => x.title)).toEqual(["Connected to, outside this diagram", "Flows, outside this diagram"]);
    expect(g[0]!.rows.map((r) => r.name)).toEqual(["calls"]);
  });

  it("leaves out a group without rows", () => {
    expect(connectionsOf(ix, el("Net::Dispatch::units"), none).some((g) => g.kind === "flow")).toBe(false);
    expect(connectionsOf(ix, el("Net::Link"), none)).toEqual([]);
  });
});

const links = await modelOf({
  "file:///ws/links.sysml": `package Links {
  port def Plug { out item msg; }
  part def Station { port plug : Plug; part desk { port jack : Plug; } }
  part def Net {
    part a : Station;
    part b : Station;
    part c;
    part f;
    connection one connect a.plug to b.plug;
    connection two connect a to b;
    interface link connect a.plug to b.desk.jack;
    bind a.plug = c;
    connection hub connect (a, c, f);
    connect a to f;
    connect a to f;
    allocate a to c;
    dependency from a to c;
    flow from a.plug.msg to b.plug.msg;
  }
  part def Net2 :> Net { part :>> a; part :>> b; }
  part sub : Net2;
}`,
});
const at = (qn: string) => links.findByQualifiedName(`Links::${qn}`)[0]!;
const texts = (qn: string, kind = "connection", shown: Record<string, string> = {}, outsideOnly = false) =>
  (connectionsOf(links, at(qn), (e) => shown[e.qualifiedName ?? ""], outsideOnly).find((g) => g.kind === kind)?.rows ?? []).map((r) => `${r.name} via ${r.via}`);

describe("connectionsOf through ports, bindings, interfaces and inherited connections", () => {
  it("names the part at the other end, not the definition that declares its port, and lists every connection", () => {
    expect(texts("Net::a").sort()).toEqual(["b via one", "b via two", "b.desk via link", "c via bind", "c via hub", "f via connect", "f via hub"]);
  });

  it("leaves out allocations and dependencies, and joins rows that would read the same", () => {
    expect(texts("Net::c").sort()).toEqual(["a via bind", "a via hub", "f via hub"]);
    expect(texts("Net::f").sort()).toEqual(["a via connect", "a via hub", "c via hub"]);
  });

  it("lists a flow between ports by its parts", () => {
    expect(texts("Net::a", "flow")).toEqual(["b via flow"]);
  });

  it("selects the deepest part that is drawn, and says where an undrawn nested one lies", () => {
    const row = (shown: Record<string, string>) => connectionsOf(links, at("Net::a"), (e) => shown[e.qualifiedName ?? ""])[0]!.rows.find((r) => r.via === "link")!;
    expect(row({ "Links::Net::b": "n2" })).toMatchObject({ id: "n2", outside: false, qualifiedName: "Links::Net::b" });
    expect(row({})).toMatchObject({ outside: true, qualifiedName: "Links::Station::desk", within: "Links::Net::b" });
  });

  it("gives a redefinition the connections it inherits, to the ends as they are redefined beside it", () => {
    const rows = connectionsOf(links, at("Net2::a"), () => undefined)[0]!.rows;
    expect(rows.find((r) => r.via === "one")!.qualifiedName).toBe("Links::Net2::b");
    expect(rows.find((r) => r.via === "bind")!.qualifiedName).toBe("Links::Net::c");
  });
});

describe("insideLine", () => {
  const file = (u: string) => u.split("/").pop()!;
  it("names the diagram, the definition's diagram, a new one, or nothing", () => {
    expect(insideLine({ candidates: [{ uri: "a/x.sysmld", kind: "general", viaDefinition: false }], nothing: false }, file)).toBe("x.sysmld");
    expect(insideLine({ candidates: [{ uri: "a/x.sysmld", kind: "general", viaDefinition: true }], nothing: false }, file)).toBe("x.sysmld, the diagram of its definition");
    expect(insideLine({ candidates: [], newKind: "general", nothing: false }, file)).toBe("Open Inside opens a new unsaved diagram");
    expect(insideLine({ candidates: [], nothing: true }, file)).toBe("Nothing is inside");
  });

  it("does not offer the open diagram as its own inside", () => {
    const own = { uri: "a/x.sysmld", kind: "general" as const, viaDefinition: false };
    expect(insideLine({ candidates: [own], nothing: false }, file, "a/x.sysmld")).toBe("This diagram shows the inside");
    expect(insideLine({ candidates: [own, { ...own, uri: "a/y.sysmld" }], nothing: false }, file, "a/x.sysmld")).toBe("y.sysmld");
  });
});

const sys = await modelOf({
  "file:///ws/sat.sysml": `package Sat {
  requirement def Range;
  part def Engine;
  part engine : Engine;
  satisfy Range by engine;
}`,
});

describe("relationshipGroups (D198)", () => {
  const e = (qn: string) => sys.findByQualifiedName(qn)[0]!;
  const file = (u: string) => u.replace("file:///ws/", "");
  const shown = [{ kind: "diagram", key: "file:///ws/a.sysmld", itemId: "n3" }, { kind: "table", scope: "Sat" }] as const;

  it("lists Typed by, Satisfies and Shown in in this order, and no empty group", () => {
    const g = relationshipGroups(sys, e("Sat::engine"), none, shown, file);
    expect(g.map((x) => x.title)).toEqual(["Typed by", "Satisfies", "Shown in"]);
    expect(g[0]!.rows.map((r) => r.qualifiedName)).toEqual(["Sat::Engine"]);
    expect(g[1]!.rows.map((r) => r.qualifiedName)).toEqual(["Sat::Range"]);
    expect(g[2]!.rows[0]).toMatchObject({ name: "a.sysmld", diagram: "file:///ws/a.sysmld", itemId: "n3" });
    expect(g[2]!.rows[1]).toMatchObject({ table: "Sat" });
    expect(relationshipGroups(sys, e("Sat::Range"), none, [], file)).toEqual([]);
  });

  it("marks an end that is on the diagram with its node", () => {
    const g = relationshipGroups(sys, e("Sat::engine"), (x) => (x.qualifiedName === "Sat::Range" ? "n9" : undefined), [], file);
    expect(g.find((x) => x.kind === "satisfy")!.rows[0]).toMatchObject({ outside: false, id: "n9" });
  });
});

describe("openInsideAnswer (#1033)", () => {
  const own = { uri: "a/x.sysmld", kind: "general" as const, viaDefinition: false };
  it("says whether Open Inside has something to open, and why not", () => {
    expect(openInsideAnswer({ candidates: [], nothing: true }, "typeText", "a/x.sysmld")).toEqual({ canOpenInside: false, openInsideWhy: "Nothing is inside typeText" });
    expect(openInsideAnswer({ candidates: [own], nothing: false }, "centre", "a/x.sysmld")).toEqual({ canOpenInside: false, openInsideWhy: "This diagram already shows the inside of centre" });
    expect(openInsideAnswer({ candidates: [own], nothing: false }, "centre", "a/y.sysmld")).toEqual({ canOpenInside: true });
    expect(openInsideAnswer({ candidates: [], newKind: "general", nothing: false }, "centre")).toEqual({ canOpenInside: true });
  });
});
