import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { callTool, type ToolContext } from "./index.js";
import { FakeDiagrams } from "./test-support.js";

const SRC = "package P { action def Handle { in item report : Text; out item answer : Text; } action run : Handle; }";

async function setup(nodes: object[]) {
  const index = await modelOf({ "file:///w/m.sysml": SRC });
  const diagrams = new FakeDiagrams();
  diagrams.files.set("a.sysmld", { version: 1, kind: "actionFlow", root: "P::Handle", sources: [], nodes, edges: [] } as unknown as DiagramDocument);
  diagrams.open.add("a.sysmld");
  const ctx: ToolContext = { index, uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  return { ctx, diagrams };
}
const json = async (ctx: ToolContext, name: string, input: object) => {
  const r = await callTool(name, input, ctx);
  expect(r.isError, r.text).toBeUndefined();
  return JSON.parse(r.text);
};

describe("parameter pins in the tools (#676)", () => {
  it("sysml_read_diagram lists a pin drawn from the model and flags a stored one", async () => {
    const { ctx } = await setup([{ id: "n1", ref: "P::Handle" }, { id: "n2", ref: "P::Handle::answer", parent: "n1" }]);
    const d = await json(ctx, "sysml_read_diagram", { path: "a.sysmld" });
    const drawn = d.nodes.find((n: { id: string }) => n.id === "pin:n1:report");
    expect(drawn).toMatchObject({ pin: true, derived: true, attachedTo: "n1", resolved: true, element: { qualifiedName: "P::Handle::report", direction: "in", type: "Text" } });
    expect(drawn.element.kind).toBeTruthy();
    const stored = d.nodes.find((n: { id: string }) => n.id === "n2");
    expect(stored).toMatchObject({ pin: true, attachedTo: "n1" });
    expect(stored.derived).toBeUndefined();
    expect(d.nodes.some((n: { id: string }) => n.id === "pin:n1:answer")).toBe(false);
  });
  it("sysml_get_editor_context resolves a selected or hovered pin", async () => {
    const { ctx, diagrams } = await setup([{ id: "n1", ref: "P::Handle" }, { id: "n2", ref: "P::Handle::answer", parent: "n1" }]);
    diagrams.editor = { open: ["a.sysmld"], active: { path: "a.sysmld", focused: true, selection: ["pin:n1:report", "n2"], hover: "pin:n1:report" } };
    const c = await json(ctx, "sysml_get_editor_context", {});
    expect(c.hovered).toMatchObject({ id: "pin:n1:report", resolved: true, pin: true, element: { qualifiedName: "P::Handle::report" } });
    expect(c.selected[0]).toMatchObject({ resolved: true, derived: true, attachedTo: "n1" });
    expect(c.selected[1]).toMatchObject({ id: "n2", resolved: true });
  });
  it("an in and an out of one name get an id each; a unique name keeps its id (#956)", async () => {
    const index = await modelOf({ "file:///w/m.sysml": "package P { action def Handle { in item md : Text; out item md : Text; in item other : Text; } }" });
    const diagrams = new FakeDiagrams();
    diagrams.files.set("a.sysmld", { version: 1, kind: "actionFlow", root: "P::Handle", sources: [], nodes: [{ id: "n1", ref: "P::Handle" }], edges: [] } as unknown as DiagramDocument);
    diagrams.open.add("a.sysmld");
    const ctx: ToolContext = { index, uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
    const d = await json(ctx, "sysml_read_diagram", { path: "a.sysmld" });
    expect(d.nodes.map((n: { id: string }) => n.id).filter((i: string) => i.startsWith("pin:"))).toEqual(["pin:n1:in:md", "pin:n1:out:md", "pin:n1:other"]);
  });
  it("two supertypes with the same parameter give one pin with the plain id (#956)", async () => {
    const index = await modelOf({ "file:///w/m.sysml": "package P { action def A { in item md; } action def B { in item md; } action def C :> A, B; }" });
    const diagrams = new FakeDiagrams();
    diagrams.files.set("a.sysmld", { version: 1, kind: "actionFlow", root: "P::C", sources: [], nodes: [{ id: "n1", ref: "P::C" }], edges: [] } as unknown as DiagramDocument);
    diagrams.open.add("a.sysmld");
    const ctx: ToolContext = { index, uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
    const d = await json(ctx, "sysml_read_diagram", { path: "a.sysmld" });
    expect(d.nodes.map((n: { id: string }) => n.id).filter((i: string) => i.startsWith("pin:"))).toEqual(["pin:n1:md"]);
  });
});
