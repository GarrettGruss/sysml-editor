import { beforeAll, describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ModelReader } from "../shared/model/reader.js";
import { SurfaceTracker, textSelectionOf } from "./editor-surfaces.js";
import { callTool, type ToolContext } from "./index.js";
import { FakeDiagrams } from "./test-support.js";

const URI = "file:///w/m.sysml";
const SRC = "package P {\n  part def Engine;\n  part def Car { part engine : Engine; part wheel; }\n  requirement R;\n}\n";

async function setup() {
  const index = await modelOf({ [URI]: SRC });
  const diagrams = new FakeDiagrams();
  const ctx: ToolContext = { index, uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  return { index, diagrams, ctx };
}
const read = async (ctx: ToolContext) => {
  const r = await callTool("sysml_get_editor_context", {}, ctx);
  expect(r.isError, r.text).toBeUndefined();
  return JSON.parse(r.text);
};

describe("SurfaceTracker", () => {
  it("the most recent user selection decides lastSurface; programmatic tree selections do not", () => {
    const t = new SurfaceTracker();
    expect(t.snapshot().lastSurface).toBeUndefined();
    t.setTree(["P::Car"]);
    expect(t.snapshot().lastSurface).toBe("tree");
    t.setRequirements("P::R");
    expect(t.snapshot()).toMatchObject({ lastSurface: "requirements", tree: ["P::Car"], requirements: ["P::R"] });
    t.setTree(["P::Engine"], false);
    expect(t.snapshot()).toMatchObject({ lastSurface: "requirements", tree: ["P::Engine"] });
    t.setText({ uri: URI, cursor: "P::Car", selection: [] });
    expect(t.snapshot().lastSurface).toBe("text");
    t.noteDiagram();
    expect(t.snapshot().lastSurface).toBe("diagram");
    t.setRequirements(undefined);
    expect(t.snapshot().requirements).toEqual([]);
  });
});

describe("the context box of a Sequence View (#833)", () => {
  it("is reported as the selected element, the root", async () => {
    const index = await modelOf({ [URI]: "package P { part def Flow { part a; part b; message m from a to b; } }" });
    const { ctx, diagrams } = await setup();
    diagrams.files.set("s.sysmld", { version: 1, kind: "sequence", root: "P::Flow", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::Flow" }, { id: "n2", ref: "P::Flow::a", parent: "n1" }, { id: "n3", ref: "P::Flow::b", parent: "n1" }], edges: [] });
    diagrams.open.add("s.sysmld");
    diagrams.editor = { active: { path: "s.sysmld", focused: true, selection: ["n1"] }, open: [] } as never;
    const r = await read({ ...ctx, index });
    expect(r.selected).toMatchObject([{ id: "n1", type: "node", resolved: true, element: { qualifiedName: "P::Flow" } }]);
  });
});

describe("SurfaceTracker, stale state", () => {
  it("leaves out names that no longer resolve and forgets a closed text editor", () => {
    const live = new Set(["P::Car", "P::R", "P::Car::wheel"]);
    const t = new SurfaceTracker((q) => live.has(q));
    t.setTree(["P::Car", "P::Gone"]);
    t.setRequirements("P::R");
    t.setText({ uri: URI, cursor: "P::Car::wheel", selection: ["P::Car", "P::Gone"] });
    expect(t.snapshot()).toMatchObject({ tree: ["P::Car"], requirements: ["P::R"], text: { cursor: "P::Car::wheel", selection: ["P::Car"] } });
    live.delete("P::R");
    live.delete("P::Car::wheel");
    const s = t.snapshot();
    expect(s.requirements).toEqual([]);
    expect(s.text?.cursor).toBeUndefined();
    t.clearText("file:///w/other.sysml");
    expect(t.snapshot().text).toBeDefined();
    t.clearText(URI);
    expect(t.snapshot().text).toBeUndefined();
  });
});

describe("textSelectionOf", () => {
  let index: ModelReader;
  beforeAll(async () => { index = (await setup()).index; });
  it("names the element at the cursor and the elements of a selected range", () => {
    const at = (s: string) => SRC.indexOf(s);
    expect(textSelectionOf(index, URI, at("engine : Engine") + 2, at("engine : Engine") + 2, at("engine : Engine") + 2)).toEqual({ uri: URI, cursor: "P::Car::engine", selection: [] });
    const range = textSelectionOf(index, URI, at("part def Engine"), at("part def Engine"), at("part def Car") - 1);
    expect(range!.selection).toEqual(["P::Engine"]);
    const several = textSelectionOf(index, URI, at("part engine"), at("part engine"), at("}") )!;
    expect(several.selection).toEqual(["P::Car::engine", "P::Car::wheel"]);
    const inside = textSelectionOf(index, URI, at("Engine;") , at("Engine;"), at("Engine;") + 3)!;
    expect(inside.selection).toEqual(["P::Engine"]);
  });
  it("is undefined for an unknown document", () => {
    expect(textSelectionOf(index, "file:///w/none.sysml", 0, 0, 0)).toBeUndefined();
  });
});

describe("sysml_get_editor_context, other surfaces (D122)", () => {
  it("reports tree, requirements and text selections and the last surface without a diagram editor", async () => {
    const { ctx, diagrams, index } = await setup();
    diagrams.surface = { tree: ["P::Car"], requirements: ["P::R"], text: textSelectionOf(index, URI, SRC.indexOf("wheel"), SRC.indexOf("wheel"), SRC.indexOf("wheel")), lastSurface: "text" };
    const r = await read(ctx);
    expect(r.activeDiagram).toBeNull();
    expect(r.selected).toEqual([]);
    expect(r.tree).toEqual([{ qualifiedName: "P::Car", kind: "part def" }]);
    expect(r.requirements).toEqual([{ qualifiedName: "P::R", kind: "requirement" }]);
    expect(r.text).toEqual({ file: "m.sysml", cursor: { qualifiedName: "P::Car::wheel", kind: "part" }, selection: [] });
    expect(r.lastSurface).toBe("text");
  });
  it("keeps the existing fields and defaults the new ones", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.editor = { open: ["a.sysmld"] };
    expect(await read(ctx)).toEqual({ activeDiagram: null, hovered: null, selected: [], openDiagrams: ["a.sysmld"], tree: [], requirements: [], text: null, lastSurface: null });
  });
});
