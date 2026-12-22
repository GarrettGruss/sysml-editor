import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { connectionsOf, insideLine } from "./connections.js";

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

describe("insideLine", () => {
  const file = (u: string) => u.split("/").pop()!;
  it("names the diagram, the definition's diagram, a new one, or nothing", () => {
    expect(insideLine({ candidates: [{ uri: "a/x.sysmld", kind: "general", viaDefinition: false }], nothing: false }, file)).toBe("x.sysmld");
    expect(insideLine({ candidates: [{ uri: "a/x.sysmld", kind: "general", viaDefinition: true }], nothing: false }, file)).toBe("x.sysmld, the diagram of its definition");
    expect(insideLine({ candidates: [], newKind: "general", nothing: false }, file)).toBe("Open Inside opens a new unsaved diagram");
    expect(insideLine({ candidates: [], nothing: true }, file)).toBe("Nothing is inside");
  });
});
