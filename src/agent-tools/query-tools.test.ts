import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { callTool, type ToolContext } from "./index.js";
import { FakeDiagrams, fixtureDiagram, fixtureText } from "./test-support.js";

function setup() {
  const index = new ModelIndex();
  index.setDocument("file:///w/ports.sysml", fixtureText("ports.sysml"));
  index.setDocument("file:///w/req.sysml", "package Spec { requirement r1; part def Q { part p : Spec::Q; } }");
  const diagrams = new FakeDiagrams();
  diagrams.files.set("ports-general.sysmld", fixtureDiagram("ports-general.sysmld"));
  const ctx: ToolContext = { index, uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  return ctx;
}
const run = async (ctx: ToolContext, name: string, input: unknown) => {
  const r = await callTool(name, input, ctx);
  return { r, json: r.isError ? undefined : JSON.parse(r.text) };
};

describe("sysml_shown_in", () => {
  it("lists the diagram and node that show an element, and the table of a requirement", async () => {
    const ctx = setup();
    const { json } = await run(ctx, "sysml_shown_in", { element: "Ports::Power" });
    expect(json.diagrams).toEqual([{ path: "ports-general.sysmld", itemId: "n1" }]);
    expect(json.tables).toEqual([]);
    expect((await run(ctx, "sysml_shown_in", { element: "Spec::r1" })).json).toMatchObject({ diagrams: [], tables: [{ kind: "requirements", scope: "Spec" }] });
  });
  it("lists the other diagrams when one cannot be read", async () => {
    const ctx = setup();
    const d = ctx.diagrams as FakeDiagrams;
    const read = d.read.bind(d);
    d.read = async (p: string) => { if (p === "ports-general.sysmld") throw new Error("gone"); return read(p); };
    d.files.set("other.sysmld", fixtureDiagram("ports-general.sysmld"));
    const { json } = await run(ctx, "sysml_shown_in", { element: "Ports::Power" });
    expect(json.diagrams.map((x: { path: string }) => x.path).sort()).toEqual(["other.sysmld", "ports-general.sysmld"]);
  });
  it("refuses an unknown element", async () => {
    expect((await run(setup(), "sysml_shown_in", { element: "No::Such" })).r.isError).toBe(true);
  });
});

describe("sysml_related_elements", () => {
  it("lists what an element refers to and what refers to it", async () => {
    const ctx = setup();
    const { json } = await run(ctx, "sysml_related_elements", { element: "Spec::Q" });
    expect(json.referencedBy).toEqual([{ qualifiedName: "Spec::Q::p", kind: "part", via: "type" }]);
    const p = (await run(ctx, "sysml_related_elements", { element: "Spec::Q::p" })).json;
    expect(p.references).toEqual([{ qualifiedName: "Spec::Q", kind: "part def", via: "type" }]);
  });
});
