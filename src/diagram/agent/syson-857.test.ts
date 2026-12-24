import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";

const f = (n: string) => readFileSync(new URL(`../../../test/support/syson857/${n}`, import.meta.url), "utf8");
async function setup(model = "model.sysml", extra: Record<string, string> = {}) {
  const index = await modelOf({ [`file:///w/${model}`]: f(model), ...extra });
  const diagrams = new FakeDiagrams();
  const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  return { ctx, diagrams };
}
const load = (d: FakeDiagrams, n: string) => {
  const r = parseDiagram(f(n));
  if (!r.ok) throw new Error(n);
  d.files.set(n, r.doc);
  d.open.add(n);
};
const read = async (ctx: ToolContext, p: string) => JSON.parse((await callTool("sysml_read_diagram", { path: p }, ctx)).text);

describe("#857 item 2: derived edges of an open use-case diagram", () => {
  it("reads the include, actor and typing edges", async () => {
    const { ctx, diagrams } = await setup("model.sysml", { "file:///w/usecases.sysml": f("usecases.sysml") });
    load(diagrams, "UseCases.sysmld");
    const d = await read(ctx, "UseCases.sysmld");
    expect(d.edges.map((e: { relationship: string }) => e.relationship).sort()).toEqual(["association", "association", "include", "typing"]);
  });
  it("reads the variant and time-slice edges", async () => {
    const { ctx, diagrams } = await setup();
    load(diagrams, "ResponderKinds.sysmld");
    const d = await read(ctx, "ResponderKinds.sysmld");
    // The TS and Rust paths agree: a variant line to each drawn variation, a portion line to each drawn occurrence (#865).
    expect(d.edges.map((e: { relationship: string }) => e.relationship).sort()).toEqual(["portion", "portion", "typing", "variant", "variant", "variant"]);
  });
});

describe("#857 item 1: sources after a move", () => {
  it("lists the file the shown elements are in now", async () => {
    const { ctx, diagrams } = await setup("model.sysml", { "file:///w/usecases.sysml": f("usecases.sysml") });
    load(diagrams, "UseCases.sysmld");
    (diagrams.files.get("UseCases.sysmld") as { sources: string[] }).sources = ["model.sysml"];
    expect((await read(ctx, "UseCases.sysmld")).sources).toEqual(["usecases.sysml"]);
  });
});

const IC = "package P { port def RadioPort; part def Console { port radio : RadioPort; } part def Centre { part console : Console; } part def Unit { port radio : RadioPort; } part def Sys { part centre : Centre; part responder : Unit; interface centre.console.radio to responder.radio; } }\n";
async function icSetup() {
  const index = await modelOf({ "file:///w/m.sysml": IC });
  const diagrams = new FakeDiagrams();
  const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  return { ctx, diagrams };
}
const call = async (ctx: ToolContext, name: string, input: object) => {
  const r = await callTool(name, { full: true, ...input }, ctx);
  expect(r.isError, r.text).toBeUndefined();
  return JSON.parse(r.text);
};

describe("#857 item 3: create_diagram with elements", () => {
  it("places elements deeper than the root's direct members", async () => {
    const { ctx } = await icSetup();
    const r = await call(ctx, "sysml_create_diagram", { root: "P::Sys", kind: "interconnection", path: "d.sysmld", elements: ["P::Sys::centre", "P::Sys::responder", "P::Centre::console"] });
    expect(r.diagram.nodes).toHaveLength(4);
  });
});

describe("#857 item 4: interface ends and container", () => {
  it("joins the ports and puts the console in the centre", async () => {
    const { ctx } = await icSetup();
    await call(ctx, "sysml_create_diagram", { root: "P::Sys", kind: "interconnection", path: "d.sysmld" });
    await call(ctx, "sysml_add_to_diagram", { path: "d.sysmld", elements: ["P::Centre::console"] });
    await call(ctx, "sysml_add_to_diagram", { path: "d.sysmld", elements: ["P::Console::radio", "P::Unit::radio"] });
    const d = await read(ctx, "d.sysmld");
    const id = (q: string) => d.nodes.find((n: { element?: { qualifiedName?: string } }) => n.element?.qualifiedName === q);
    expect(id("P::Centre::console").parent).toBe(id("P::Sys::centre").id);
    const e = d.edges.find((x: { element?: { kind: string } }) => x.element?.kind === "interface");
    expect([e.source, e.target]).toEqual([id("P::Console::radio").id, id("P::Unit::radio").id]);
  });
});

describe("#857 item 4: several usages typed by the definition", () => {
  it("does not guess which one the part goes in", async () => {
    const index = await modelOf({ "file:///w/m.sysml": "package P { part def Console; part def Centre { part console : Console; } part def Sys { part a : Centre; part b : Centre; } }\n" });
    const diagrams = new FakeDiagrams();
    const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
    await call(ctx, "sysml_create_diagram", { root: "P::Sys", kind: "interconnection", path: "d.sysmld" });
    await call(ctx, "sysml_add_to_diagram", { path: "d.sysmld", elements: ["P::Centre::console"] });
    const d = await read(ctx, "d.sysmld");
    expect(d.nodes.find((n: { element?: { qualifiedName?: string } }) => n.element?.qualifiedName === "P::Centre::console").parent).toBeUndefined();
  });
});
