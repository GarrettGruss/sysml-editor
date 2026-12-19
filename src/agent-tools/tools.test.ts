import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { LIBRARY_URI_SCHEME } from "../shared/model/library-uri.js";
import { invokeTool, toolDefinitions, NODE_CAP, type ToolContext, type ToolResult } from "./index.js";

/** The existing tools are synchronous. */
const callTool = (name: string, input: unknown, ctx: ToolContext) => invokeTool(name, input, ctx) as ToolResult;

const ROOT = "file:///w/";
function setup(files: Record<string, string>): ToolContext {
  const index = new ModelIndex();
  for (const [p, t] of Object.entries(files)) index.setDocument(ROOT + p, t);
  index.setDocument(`${LIBRARY_URI_SCHEME}:///Lib.sysml`, "standard library package Lib { part def LibPart { part inner; } }");
  return {
    index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: (p) => (index.getDocument(ROOT + p) ? ROOT + p : undefined),
  };
}
const run = (ctx: ToolContext, name: string, input: unknown = {}) => callTool(name, input, ctx);
const ok = (r: ToolResult) => {
  expect(r.isError).toBeUndefined();
  return JSON.parse(r.text);
};

const VEHICLE = `package VehicleModel {
  private import Lib::*;
  doc /* A vehicle model */
  part def Engine;
  part def Vehicle {
    doc /* The vehicle */
    part engine : Engine [1];
    part wheels : Wheel [4];
    connect engine to wheels;
    part { part deep; }
  }
  part def Wheel;
}`;

describe("tool definitions", () => {
  it("are snake_case and described; the model tools are read-only", () => {
    expect(toolDefinitions.map((t) => t.name)).toEqual([
      "sysml_list_files", "sysml_get_element_tree", "sysml_get_element", "sysml_validate", "sysml_guide",
      "sysml_list_diagrams", "sysml_read_diagram", "sysml_diagram_check", "sysml_create_diagram", "sysml_add_to_diagram", "sysml_remove_from_diagram", "sysml_layout_diagram", "sysml_apply_diagram_aspect", "sysml_show_hide_diagram_members", "sysml_diagram_view", "sysml_get_editor_context",
      "sysml_create_element", "sysml_delete_element", "sysml_rename_element", "sysml_set_element_properties", "sysml_create_relationship", "sysml_set_transition", "sysml_repair_element", "sysml_redefine_feature", "sysml_find_replace", "sysml_duplicate_element", "sysml_export_package", "sysml_state_action", "sysml_add_case_member", "sysml_create_variation", "sysml_set_variant", "sysml_requirement_part", "sysml_delete_impact", "sysml_set_visibility", "sysml_related_elements", "sysml_shown_in", "sysml_set_expression",
      "sysml_read_requirements_document", "sysml_create_requirement", "sysml_read_verification_matrix", "sysml_dodaf_generate",
      "sysml_physical_extract", "sysml_physical_allocate", "sysml_physical_check",
      "sysml_relationship_kinds",
      "sysml_ui_command", "sysml_ui_answer", "sysml_ui_state", "sysml_ui_diagram", "sysml_ui_requirements", "sysml_ui_tree", "sysml_ui_screenshot", "sysml_ui_highlight", "sysml_ui_wait_for_user",
    ]);
    for (const t of toolDefinitions) {
      expect(t.name).toMatch(/^[a-z]+(_[a-z]+)*$/);
      if (!/diagram|dodaf|physical_extract|physical_allocate|requirements_document|verification_matrix|_create_|_delete_|_rename_|_set_|_repair_|_redefine_|_find_replace|_duplicate_|_export_|_state_action|_requirement_part|_add_|_ui_/.test(t.name)) expect(t.readOnly).toBe(true);
      if (/_create_element|_delete_element|_rename_element|_set_element|_repair_element|_redefine_feature|_create_relationship/.test(t.name)) expect(t.readOnly).toBe(false);
      expect(t.description.length).toBeGreaterThan(80);
      expect(t.inputSchema.type).toBe("object");
    }
  });
  it("reports unknown tools and bad input as errors", () => {
    const ctx = setup({});
    const u = run(ctx, "nope");
    expect(u.isError).toBe(true);
    expect(u.text).toContain("Unknown tool");
    expect(u.text).toContain("sysml_list_files");
    expect(run(ctx, "sysml_get_element", {}).text).toContain("qualifiedName is required");
    expect(run(ctx, "sysml_get_element_tree", { depth: 0 }).text).toContain(">= 1");
    expect(run(ctx, "sysml_get_element_tree", { depth: 11 }).text).toContain("<= 10");
    expect(run(ctx, "sysml_get_element_tree", { depth: "2" }).text).toContain("must be a number");
    expect(run(ctx, "sysml_validate", { bogus: 1 }).text).toContain("not a known property");
    expect(run(ctx, "sysml_list_files", "x").isError).toBe(true);
  });
});

describe("sysml_list_files", () => {
  it("lists workspace files with root packages and syntax-error flag, not library files", () => {
    const ctx = setup({ "b/v.sysml": VEHICLE, "a.sysml": "package A { part def X;", "c.sysml": "package C1 {} package C2 {}" });
    expect(ok(run(ctx, "sysml_list_files")).files).toEqual([
      { path: "a.sysml", rootPackages: [], hasSyntaxErrors: true },
      { path: "b/v.sysml", rootPackages: ["VehicleModel"], hasSyntaxErrors: false },
      { path: "c.sysml", rootPackages: ["C1", "C2"], hasSyntaxErrors: false },
    ]);
  });
});

describe("sysml_get_element_tree", () => {
  const ctx = () => setup({ "v.sysml": VEHICLE });
  it("defaults to workspace roots, depth 2, no imports/docs, no library", () => {
    const { nodes } = ok(run(ctx(), "sysml_get_element_tree"));
    expect(nodes).toHaveLength(1);
    const p = nodes[0];
    expect(p.qualifiedName).toBe("VehicleModel");
    expect(p.children.map((c: any) => c.name)).toEqual(["Engine", "Vehicle", "Wheel"]);
    expect(JSON.stringify(nodes)).not.toContain("LibPart");
    expect(JSON.stringify(nodes)).not.toContain("import");
  });
  it("Depth limit: truncated elements say how many members they have", () => {
    const { nodes } = ok(run(ctx(), "sysml_get_element_tree"));
    const vehicle = nodes[0].children.find((c: any) => c.name === "Vehicle");
    expect(vehicle.truncated).toBe(true);
    expect(vehicle.childCount).toBe(4);
    expect(vehicle.children).toBeUndefined();
    const engine = nodes[0].children.find((c: any) => c.name === "Engine");
    expect(engine.truncated).toBeUndefined();
  });
  it("honours depth and returns a subtree by qualified name", () => {
    expect(ok(run(ctx(), "sysml_get_element_tree", { depth: 1 })).nodes[0]).toMatchObject({ truncated: true, childCount: 3 });
    const { nodes } = ok(run(ctx(), "sysml_get_element_tree", { root: "VehicleModel::Vehicle", depth: 3 }));
    expect(nodes).toHaveLength(1);
    const kids = nodes[0].children;
    expect(kids.map((k: any) => k.kind)).toEqual(["part", "part", "connect", "part"]);
    expect(kids[0]).toMatchObject({ qualifiedName: "VehicleModel::Vehicle::engine", name: "engine", type: "Engine" });
    expect(nodes[0].truncated).toBeUndefined();
  });
  it("describes unnamed elements with a locator", () => {
    const { nodes } = ok(run(ctx(), "sysml_get_element_tree", { root: "VehicleModel::Vehicle" }));
    const unnamed = nodes[0].children.filter((c: any) => c.qualifiedName === undefined);
    expect(unnamed.map((c: any) => c.locator)).toEqual([
      { kind: "connect", ends: ["engine", "wheels"], owner: "VehicleModel::Vehicle" },
      { kind: "part", ends: [], owner: "VehicleModel::Vehicle" },
    ]);
    expect(unnamed[0].name).toBeUndefined();
  });
  it("summarizes unnamed statements and lists applied metadata", () => {
    const c = setup({
      "rich.sysml": `package R {
  metadata def Tag { attribute text : ScalarValues::String; }
  metadata def Cap;
  requirement def Req1;
  item def Fuel;
  part def A { port p1; port p2; }
  #Cap part a : A { @Tag { text = "x"; } }
  part sys {
    part x : A;
    part y : A;
    connect x.p1 to y.p2;
    flow of Fuel from x.p1 to y.p2;
    satisfy Req1 by sys;
    allocate x to y;
    bind x.p1 = y.p2;
  }
}`,
    });
    const { nodes } = ok(run(c, "sysml_get_element_tree", { root: "R", depth: 3 }));
    const byName = (n: string) => nodes[0].children.find((k: any) => k.name === n);
    expect(byName("a").metadata).toEqual(["Cap", "Tag"]);
    expect(byName("b")).toBeUndefined();
    const stmts = byName("sys").children.filter((k: any) => k.qualifiedName === undefined);
    expect(stmts.map((k: any) => k.summary)).toEqual([
      "connect x.p1 to y.p2",
      "flow of Fuel from x.p1 to y.p2",
      "satisfy Req1 by sys",
      "allocate x to y",
      "bind x.p1 = y.p2",
    ]);
    expect(stmts[1].items).toEqual(["Fuel"]);
  });
  it("returns library content only when root names it", () => {
    const { nodes } = ok(run(ctx(), "sysml_get_element_tree", { root: "Lib" }));
    expect(nodes[0].qualifiedName).toBe("Lib");
    expect(nodes[0].children[0].name).toBe("LibPart");
  });
  it("caps the number of nodes and says so", () => {
    const parts = Array.from({ length: NODE_CAP + 50 }, (_, i) => `part p${i};`).join("\n");
    const c = setup({ "big.sysml": `package Big { ${parts} }` });
    const r = ok(run(c, "sysml_get_element_tree"));
    expect(r.nodes[0].children).toHaveLength(NODE_CAP - 1);
    expect(r.nodes[0]).toMatchObject({ truncated: true, childCount: NODE_CAP + 50 });
    expect(r.note).toMatch(/cap of 500.*subtree/);
    expect(ok(run(ctx(), "sysml_get_element_tree")).note).toBeUndefined();
  });
  it("errors for a missing root with the closest existing prefix", () => {
    const r = run(ctx(), "sysml_get_element_tree", { root: "VehicleModel::Nope" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('Closest existing prefix: "VehicleModel"');
  });
});

describe("sysml_get_element", () => {
  it("Inspect element: kind, owned members, relationships, file and lines", () => {
    const c = setup({ "m/v.sysml": VEHICLE });
    const { elements } = ok(run(c, "sysml_get_element", { qualifiedName: "VehicleModel::Vehicle" }));
    expect(elements).toHaveLength(1);
    const e = elements[0];
    expect(e).toMatchObject({
      kind: "part def", name: "Vehicle", qualifiedName: "VehicleModel::Vehicle", owner: "VehicleModel",
      documentation: "The vehicle", file: "m/v.sysml", startLine: 5, endLine: 11, readOnly: false,
    });
    expect(e.ownedMembers.slice(0, 2)).toEqual([
      { name: "engine", kind: "part", type: "Engine" },
      { name: "wheels", kind: "part", type: "Wheel" },
    ]);
    expect(e.relationships).toMatchObject([{ kind: "connect", ends: ["engine", "wheels"], startLine: 9 }]);
    const eng = ok(run(c, "sysml_get_element", { qualifiedName: "VehicleModel::Vehicle::wheels" })).elements[0];
    expect(eng).toMatchObject({ types: ["Wheel"], multiplicity: "[4]" });
  });
  it("returns every declaration of a package declared in several files", () => {
    const c = setup({ "a.sysml": "package P { part def A; }", "b.sysml": "package P { part def B; }" });
    const { elements } = ok(run(c, "sysml_get_element", { qualifiedName: "P" }));
    expect(elements.map((e: any) => e.file).sort()).toEqual(["a.sysml", "b.sysml"]);
  });
  it("flags library content as read-only", () => {
    const c = setup({});
    const e = ok(run(c, "sysml_get_element", { qualifiedName: "Lib::LibPart" })).elements[0];
    expect(e.readOnly).toBe(true);
    expect(e.file).toContain("Lib.sysml");
  });
  it("names the closest existing prefix when nothing matches", () => {
    const c = setup({ "v.sysml": VEHICLE });
    const r = run(c, "sysml_get_element", { qualifiedName: "VehicleModel::Vehicle::nothing::deeper" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('Closest existing prefix: "VehicleModel::Vehicle"');
    expect(run(c, "sysml_get_element", { qualifiedName: "Zzz" }).text).toContain("No prefix");
  });
});

describe("sysml_validate", () => {
  it("reports a specification rule with its id and the element, and one incomplete redefinition error", () => {
    const c = setup({ "r.sysml": "package P {\n  part def A;\n  part a : A [3..1];\n  part def B { attribute y :>> nothere; }\n}\n" });
    const { problems } = ok(run(c, "sysml_validate", { file: "r.sysml" }));
    expect(problems.map((p: any) => [p.rule, p.element, p.line, p.severity])).toEqual([
      ["validateMultiplicityBounds", "P::a", 3, "error"],
      ["validateRedefinitionComplete", "P::B::y", 4, "error"],
    ]);
    expect(problems[1].message).toContain("[validateRedefinitionComplete]");
  });
  it("Agent checks its own edit: reports the syntax error with its line", () => {
    const c = setup({ "e.sysml": "package P {\n  part def A {\n    part x;\n}\n" });
    const { problems } = ok(run(c, "sysml_validate", { file: "e.sysml" }));
    expect(problems.length).toBeGreaterThan(0);
    expect(problems[0]).toMatchObject({ file: "e.sysml", severity: "error" });
    expect(problems[0].line).toBeGreaterThanOrEqual(4);
    expect(problems[0].column).toBeGreaterThanOrEqual(1);
  });
  it("Unresolved name: reports `part engine : Engin;` at its position", () => {
    const c = setup({ "u.sysml": "package P {\n  part def Engine;\n  part engine : Engin;\n}\n" });
    const { problems } = ok(run(c, "sysml_validate"));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ file: "u.sysml", line: 3, column: 17, severity: "warning" });
    expect(problems[0].message).toContain("'Engin'");
  });
  it("reports a misspelled import target and supertype", () => {
    const c = setup({ "i.sysml": "package P {\n  package Q;\n  private import Qq::*;\n  part def A :> Missing;\n}\n" });
    const { problems } = ok(run(c, "sysml_validate", { file: "i.sysml" }));
    expect(problems.map((p: any) => [p.line, p.column])).toEqual([[3, 18], [4, 17]]);
    expect(problems[0].message).toContain("import target");
  });
  it("Clean model: returns an empty list", () => {
    const c = setup({ "v.sysml": VEHICLE.replace("part wheels : Wheel [4];\n    connect engine to wheels;", "") });
    expect(ok(run(c, "sysml_validate"))).toEqual({ problems: [] });
  });
  it("does not flag names it cannot judge", () => {
    const c = setup({
      "x.sysml": `package P { part def Base { part inner; } part def D :> Base { part r :> inner; part s redefines inner; }
        part v : D { part w : D; part k = v.inner; } }`,
    });
    expect(ok(run(c, "sysml_validate")).problems).toEqual([]);
  });
  it("skips unresolved-name checks in a file with syntax errors but reports the syntax error", () => {
    const c = setup({ "s.sysml": "package P { part x : Nope; " });
    const { problems } = ok(run(c, "sysml_validate"));
    expect(problems.every((p: any) => p.severity === "error")).toBe(true);
  });
  it("errors for an unknown file", () => {
    const r = run(setup({}), "sysml_validate", { file: "zzz.sysml" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("sysml_list_files");
  });
  it("reflects the text the index currently holds", () => {
    const c = setup({ "u.sysml": "package P { part def E; part e : E; }" });
    expect(ok(run(c, "sysml_validate")).problems).toEqual([]);
    c.index.setDocument(ROOT + "u.sysml", "package P { part def E; part e : Ee; }");
    expect(ok(run(c, "sysml_validate")).problems).toHaveLength(1);
  });
});

describe("sysml_list_files while the index loads (#452)", () => {
  it("reports loading, not a syntax error, for a file whose full check is pending", () => {
    const ctx = setup({ "a.sysml": "package A { part def X;" });
    const uri = ctx.index.uris().find((u) => u.endsWith("a.sysml"))!;
    ctx.index.pendingDetails = () => [uri];
    const r = ok(run(ctx, "sysml_list_files"));
    expect(r.files[0]).toMatchObject({ path: "a.sysml", hasSyntaxErrors: false, loading: true });
    expect(r.note).toContain("indexed");
  });
});

describe("qualifiedName alias and tree detail", () => {
  it("accepts qualifiedName where the canonical parameter is root or element", () => {
    const ctx = setup({ "a.sysml": VEHICLE });
    const byRoot = ok(run(ctx, "sysml_get_element_tree", { root: "VehicleModel::Vehicle" }));
    expect(ok(run(ctx, "sysml_get_element_tree", { qualifiedName: "VehicleModel::Vehicle" }))).toEqual(byRoot);
  });
  it("shows supertypes in the tree", () => {
    const ctx = setup({ "a.sysml": "package P { part def A; part def B :> A; }" });
    const nodes = ok(run(ctx, "sysml_get_element_tree", { root: "P::B" })).nodes;
    expect(nodes[0].specializes).toEqual(["A"]);
  });
});
