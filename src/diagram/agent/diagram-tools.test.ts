import { rowAddress } from "../row-address.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import type { ServerIndex } from "../../../src/client/server-index.js";
import { serializeDiagram, type DiagramDocument } from "../../shared/diagram-format.js";
import { callTool, DIAGRAM_ELEMENT_CAP, DIAGRAM_FILE_CAP, toolDefinitions, validateDiagramPath, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams, fixtureDiagram, fixtureText } from "../../agent-tools/test-support.js";
import { compareBars, judgeBar, layoutSize, layoutVerdict } from "./diagram-tools.js";
import type { BarSummary } from "../protocol.js";

const text = fixtureText;
const diagram = fixtureDiagram;

async function setup() {
  const index = await modelOf({ "file:///w/ports.sysml": text("ports.sysml"), "file:///w/vehicle.sysml": text("vehicle.sysml") });
  const diagrams = new FakeDiagrams();
  diagrams.files.set("ports-general.sysmld", diagram("ports-general.sysmld"));
  const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
  return { ctx, diagrams };
}
const WRITE = ["sysml_create_diagram", "sysml_add_to_diagram", "sysml_remove_from_diagram", "sysml_layout_diagram", "sysml_apply_diagram_aspect", "sysml_show_hide_diagram_members", "sysml_diagram_view"];
const ok = async (ctx: ToolContext, name: string, input: unknown = {}) => {
  const r = await callTool(name, WRITE.includes(name) ? { full: true, ...(input as object) } : input, ctx);
  expect(r.isError, r.text).toBeUndefined();
  return JSON.parse(r.text);
};
const fails = async (ctx: ToolContext, name: string, input: unknown = {}) => {
  const r = await callTool(name, input, ctx);
  expect(r.isError).toBe(true);
  return r.text;
};

describe("diagram write tool replies", () => {
  it("summarise by default and return every node and edge with full: true", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    const r = await callTool("sysml_layout_diagram", { path: "ports-general.sysmld" }, ctx);
    const d = JSON.parse(r.text).diagram;
    expect(d.nodes).toBeUndefined();
    expect(typeof d.nodeCount).toBe("number");
    expect(JSON.parse((await callTool("sysml_layout_diagram", { path: "ports-general.sysmld", full: true }, ctx)).text).diagram.nodes).toBeDefined();
  });
});

describe("diagram tool definitions", () => {
  it("the write tools are marked not read-only, the others read-only", () => {
    const writes = toolDefinitions.filter((t) => !t.readOnly).map((t) => t.name).sort();
    expect(writes).toEqual(["sysml_add_case_member", "sysml_add_to_diagram", "sysml_apply_diagram_aspect", "sysml_build_diagrams", "sysml_create_diagram", "sysml_create_element", "sysml_create_relationship", "sysml_create_requirement", "sysml_create_variation", "sysml_delete_element", "sysml_diagram_view", "sysml_dodaf_generate", "sysml_duplicate_element", "sysml_export_package", "sysml_find_replace", "sysml_layout_diagram", "sysml_physical_allocate", "sysml_physical_extract", "sysml_redefine_feature", "sysml_remove_from_diagram", "sysml_rename_element", "sysml_repair_element", "sysml_requirement_part", "sysml_set_element_properties", "sysml_set_expression", "sysml_set_transition", "sysml_set_variant", "sysml_set_visibility", "sysml_show_hide_diagram_members", "sysml_state_action", "sysml_ui_answer", "sysml_ui_command", "sysml_ui_diagram", "sysml_ui_requirements", "sysml_ui_tree"]);
    expect(toolDefinitions.filter((t) => t.readOnly).map((t) => t.name)).toEqual(["sysml_list_files", "sysml_get_element_tree", "sysml_get_element", "sysml_validate", "sysml_guide", "sysml_list_diagrams", "sysml_read_diagram", "sysml_diagram_check", "sysml_get_editor_context", "sysml_delete_impact", "sysml_related_elements", "sysml_shown_in", "sysml_read_requirements_document", "sysml_read_verification_matrix", "sysml_physical_check", "sysml_relationship_kinds", "sysml_ui_state", "sysml_ui_screenshot", "sysml_ui_highlight", "sysml_ui_wait_for_user"]);
    for (const t of toolDefinitions) expect(t.description.length).toBeGreaterThan(80);
  });
  it("validates paths", () => {
    expect(validateDiagramPath("a/b.sysmld")).toBeUndefined();
    for (const bad of ["", "a.sysml", ".sysmld", "../a.sysmld", "a/../../b.sysmld", "/etc/x.sysmld", "C:/x.sysmld", "a\\b.sysmld", "a//b.sysmld", "./a.sysmld"]) expect(validateDiagramPath(bad), bad).toBeDefined();
  });
  it("reports a missing service", async () => {
    const { ctx } = await setup();
    expect(await fails({ ...ctx, diagrams: undefined }, "sysml_list_diagrams")).toContain("not available");
  });
});

describe("sysml_list_diagrams", () => {
  it("lists kind, root, node count, whether it parses and whether it is open", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.files.set("broken.sysmld", "invalid");
    diagrams.open.add("ports-general.sysmld");
    const r = await ok(ctx, "sysml_list_diagrams");
    expect(r.diagrams).toEqual([
      { path: "broken.sysmld", parses: false, open: false, problems: ["not valid"] },
      { path: "ports-general.sysmld", kind: "general", root: "Ports", nodeCount: 5, parses: true, open: true },
    ]);
  });
  it("caps the list with a note", async () => {
    const { ctx, diagrams } = await setup();
    for (let i = 0; i < DIAGRAM_FILE_CAP + 3; i++) diagrams.files.set(`d${String(i).padStart(4, "0")}.sysmld`, diagram("ports-general.sysmld"));
    const r = await ok(ctx, "sysml_list_diagrams");
    expect(r.diagrams).toHaveLength(DIAGRAM_FILE_CAP);
    expect(r.note).toContain(`${DIAGRAM_FILE_CAP + 4}`);
  });
});

describe("sysml_read_diagram", () => {
  it("says crossings are not measured for a closed diagram that stores no routes (#896)", async () => {
    const { ctx } = await setup();
    const r = await ok(ctx, "sysml_read_diagram", { path: "ports-general.sysmld" });
    expect(r.crossings.count).toBeNull();
    expect(r.crossings.measured).toBe(false);
    expect(r.crossings.measuredWhileOpen).toBe(false);
  });
  it("describes nodes with resolved names, types, containment and positions", async () => {
    const { ctx } = await setup();
    const r = await ok(ctx, "sysml_read_diagram", { path: "ports-general.sysmld" });
    expect(r).toMatchObject({ path: "ports-general.sysmld", open: false, unsaved: false, kind: "general", root: "Ports" });
    const n5 = r.nodes.find((n: { id: string }) => n.id === "n5");
    expect(n5).toMatchObject({ resolved: true, x: 380, y: 60, element: { name: "battery", qualifiedName: "Ports::Drivetrain::battery", kind: "part", types: ["Battery"] } });
    expect(r.edges.every((e: { derived?: boolean }) => e.derived === true)).toBe(true);
    expect(r.unresolved).toEqual([]);
  });
  it("resolves duplicate qualified names to the copy in the diagram's folder (#349)", async () => {
    const index = await modelOf({ "file:///w/a/m.sysml": "package Model { part def Engine; }", "file:///w/b/m.sysml": "package Model { item def Engine; }" });
    const diagrams = new FakeDiagrams();
    const d = { version: 1, kind: "general", root: "Model", sources: [], nodes: [{ id: "n1", ref: "Model::Engine", x: 0, y: 0 }], edges: [] } as unknown as DiagramDocument;
    diagrams.files.set("a/d.sysmld", d);
    diagrams.files.set("b/d.sysmld", d);
    const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams };
    for (const dir of ["a", "b"]) {
      const r = await ok(ctx, "sysml_read_diagram", { path: `${dir}/d.sysmld` });
      expect(JSON.stringify(r.nodes.find((n: { id: string }) => n.id === "n1"))).toContain(dir === "a" ? "part def" : "item def");
    }
  });
  it("lists an unresolved reference", async () => {
    const { ctx, diagrams } = await setup();
    const d = diagram("ports-general.sysmld");
    diagrams.files.set("gone.sysmld", { ...d, nodes: d.nodes.map((n) => (n.id === "n2" ? { ...n, ref: "Ports::Gone" } : n)) });
    const r = await ok(ctx, "sysml_read_diagram", { path: "gone.sysmld" });
    expect(r.unresolved).toEqual([{ id: "n2", ref: "Ports::Gone" }]);
    expect(r.nodes.find((n: { id: string }) => n.id === "n2")).toMatchObject({ resolved: false });
  });
  it("reports the in-memory state of an open diagram", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    diagrams.unsaved.add("ports-general.sysmld");
    expect(await ok(ctx, "sysml_read_diagram", { path: "ports-general.sysmld" })).toMatchObject({ open: true, unsaved: true });
  });
  it("returns an image only when asked, and a note instead of an error when it cannot be rendered", async () => {
    const { ctx, diagrams } = await setup();
    const plain = await callTool("sysml_read_diagram", { path: "ports-general.sysmld" }, ctx);
    expect(plain.image).toBeUndefined();
    expect(JSON.parse(plain.text).image).toBeUndefined();
    const withImage = await callTool("sysml_read_diagram", { path: "ports-general.sysmld", includeImage: true }, ctx);
    expect(withImage.image?.mimeType).toBe("image/png");
    expect([...withImage.image!.data]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(withImage.text).toBe(plain.text);
    diagrams.image = { ok: false, reason: "timed out" };
    const failed = await callTool("sysml_read_diagram", { path: "ports-general.sysmld", includeImage: true }, ctx);
    expect(failed.isError).toBeUndefined();
    expect(failed.image).toBeUndefined();
    expect(JSON.parse(failed.text).image).toEqual({ available: false, reason: "timed out" });
  });
  it("returns SVG text with format svg", async () => {
    const { ctx, diagrams } = await setup();
    const r = await callTool("sysml_read_diagram", { path: "ports-general.sysmld", includeImage: true, format: "svg" }, ctx);
    expect(r.image).toBeUndefined();
    const image = JSON.parse(r.text).image;
    expect(image).toMatchObject({ format: "svg", mimeType: "image/svg+xml" });
    expect(image.svg).toContain("<svg");
    // The default and an unknown format keep the PNG; svg without includeImage adds nothing.
    expect((await callTool("sysml_read_diagram", { path: "ports-general.sysmld", includeImage: true }, ctx)).image?.mimeType).toBe("image/png");
    expect(JSON.parse((await callTool("sysml_read_diagram", { path: "ports-general.sysmld", format: "svg" }, ctx)).text).image).toBeUndefined();
    expect(await fails(ctx, "sysml_read_diagram", { path: "ports-general.sysmld", includeImage: true, format: "gif" })).toBeTruthy();
    diagrams.image = { ok: false, reason: "no" };
    expect(JSON.parse((await callTool("sysml_read_diagram", { path: "ports-general.sysmld", includeImage: true, format: "svg" }, ctx)).text).image).toEqual({ available: false, reason: "no" });
  });
  it("rejects a bad path, a missing file and an invalid file", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.files.set("bad.sysmld", "invalid");
    expect(await fails(ctx, "sysml_read_diagram", { path: "../x.sysmld" })).toContain("Invalid diagram path");
    expect(await fails(ctx, "sysml_read_diagram", { path: "x.sysml" })).toContain(".sysmld");
    expect(await fails(ctx, "sysml_read_diagram", { path: "nope.sysmld" })).toContain("No diagram file");
    expect(await fails(ctx, "sysml_read_diagram", { path: "bad.sysmld" })).toContain("not a valid");
  });
});

describe("sysml_create_diagram", () => {
  it("creates a general view of the root's direct members and returns path and description", async () => {
    const { ctx, diagrams } = await setup();
    const r = await ok(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "general" });
    expect(r).toMatchObject({ path: "Vehicle.sysmld", applied: "file", created: true });
    expect(r.diagram.kind).toBe("general");
    expect(r.diagram.root).toBe("Vehicle");
    const names = r.diagram.nodes.map((n: { element: { name: string } }) => n.element.name);
    expect(names).toEqual(expect.arrayContaining(["Vehicle", "Engine", "Car", "Wheel"]));
    expect(r.diagram.nodes.every((n: { x?: number }) => n.x === undefined)).toBe(true);
    expect(diagrams.files.has("Vehicle.sysmld")).toBe(true);
  });
  it("restricts members, reports unknown ones, and never overwrites", async () => {
    const { ctx } = await setup();
    const r = await ok(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "general", elements: ["Vehicle::Car", "Vehicle::Nope"], path: "views/car.sysmld" });
    expect(r.path).toBe("views/car.sysmld");
    expect(r.diagram.nodes.map((n: { element: { name: string } }) => n.element.name).sort()).toEqual(["Car", "Vehicle"]);
    expect(r.notFound).toEqual(["Vehicle::Nope"]);
    expect(await fails(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "general", path: "views/car.sysmld" })).toContain("already exists");
  });
  it("rejects paths outside the workspace, other extensions, unknown roots and library roots", async () => {
    const { ctx } = await setup();
    // A workspace file that imports the standard library pulls its documents into the model.
    const withLib = await modelOf({ "file:///w/lib-user.sysml": "package U { import ScalarValues::*; }" });
    const libCtx = { ...ctx, index: withLib as unknown as ToolContext["index"] };
    expect(await fails(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "general", path: "../out.sysmld" })).toContain("Invalid diagram path");
    expect(await fails(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "general", path: "/tmp/out.sysmld" })).toContain("Invalid diagram path");
    expect(await fails(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "general", path: "out.json" })).toContain(".sysmld");
    expect(await fails(ctx, "sysml_create_diagram", { root: "Zzz", kind: "general" })).toContain("No element");
    expect(await fails(libCtx, "sysml_create_diagram", { root: "ScalarValues", kind: "general" })).toContain("standard library");
    expect(await fails(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "bogus" })).toContain("one of");
  });
  it("caps the number of elements", async () => {
    const { ctx } = await setup();
    const many = Array.from({ length: DIAGRAM_ELEMENT_CAP + 1 }, (_, i) => `Vehicle::E${i}`);
    expect(await fails(ctx, "sysml_create_diagram", { root: "Vehicle", kind: "general", elements: many })).toContain("At most");
  });
});

describe("sysml_add_to_diagram, sysml_remove_from_diagram and sysml_layout_diagram", () => {
  it("add changes only the diagram, as an editor edit when open and a file write when not", async () => {
    const { ctx, diagrams } = await setup();
    let r = await ok(ctx, "sysml_add_to_diagram", { path: "ports-general.sysmld", elements: ["Ports::Drivetrain::motor", "Ports::Nope"] });
    expect(r).toMatchObject({ applied: "file" });
    expect(r.notFound).toEqual(["Ports::Nope"]);
    const names = (d: DiagramDocument) => d.nodes.length;
    expect(names(diagrams.files.get("ports-general.sysmld") as DiagramDocument)).toBeGreaterThanOrEqual(5);
    diagrams.open.add("ports-general.sysmld");
    r = await ok(ctx, "sysml_add_to_diagram", { path: "ports-general.sysmld", elements: ["Ports::Power"] });
    expect(r.applied).toBe("none"); // already shown
    expect(String(r.note)).toContain("already matched");
    expect(r.added).toBe(0);
    await fails(ctx, "sysml_add_to_diagram", { path: "ports-general.sysmld", elements: ["Nothing::Here"] });
  });
  it("remove takes node ids, removes attached edges, reports unknown ids and fails when none is known", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    const r = await ok(ctx, "sysml_remove_from_diagram", { path: "ports-general.sysmld", ids: ["n3", "zz"] });
    expect(r).toMatchObject({ applied: "editor", removed: 1, unknownIds: ["zz"] });
    expect(r.diagram.nodes.map((n: { id: string }) => n.id)).not.toContain("n3");
    expect(diagrams.unsaved.has("ports-general.sysmld")).toBe(true);
    expect(await fails(ctx, "sysml_remove_from_diagram", { path: "ports-general.sysmld", ids: ["qq"] })).toContain("No node or edge");
  });
  it("remove also accepts qualified names of shown elements", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    const r = await ok(ctx, "sysml_remove_from_diagram", { path: "ports-general.sysmld", ids: ["Ports::Power", "Nothing::Here"] });
    expect(r.removed).toBeGreaterThanOrEqual(1);
    expect(r.unknownIds).toEqual(["Nothing::Here"]);
  });
  it("layout goes to the service for an open diagram and passes force on", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    expect(await ok(ctx, "sysml_layout_diagram", { path: "ports-general.sysmld", force: true })).toMatchObject({ applied: "editor" });
    expect(diagrams.laidOut).toEqual(["ports-general.sysmld"]);
    expect(diagrams.layoutForce).toEqual([true]);
  });
  it("layout of a diagram that is not open goes to the service, which writes the file without opening an editor (#741 applies only to the Rust core alone)", async () => {
    const { ctx, diagrams } = await setup();
    expect(await ok(ctx, "sysml_layout_diagram", { path: "ports-general.sysmld" })).toMatchObject({ applied: "file" });
    expect(diagrams.laidOut).toEqual(["ports-general.sysmld"]);
  });
  it("a layout with more crossings keeps the previous one unless forced (#769)", () => {
    const line = (id: string, x1: number, y1: number, x2: number, y2: number) => ({ id, source: "a", target: "b", points: [{ x: x1, y: y1 }, { x: x2, y: y2 }] });
    const base = { version: 1, kind: "general", root: "P", sources: [], nodes: [{ id: "a", x: 0, y: 0 }, { id: "b", x: 50, y: 0 }] } as unknown as DiagramDocument;
    const before = { ...base, edges: [line("e1", 0, 5, 10, 5), line("e2", 0, 50, 10, 50)] } as DiagramDocument;
    const worse = { ...base, edges: [line("e1", 0, 5, 10, 5), line("e2", 5, 0, 5, 10)] } as DiagramDocument;
    expect(layoutVerdict(before, worse, false)).toEqual({ crossingsBefore: 0, crossingsAfter: 1, kept: true });
    expect(layoutVerdict(before, worse, true)).toEqual({ crossingsBefore: 0, crossingsAfter: 1, kept: false });
    expect(layoutVerdict(worse, before, false).kept).toBe(false);
    // Nothing placed yet: there is no previous layout to keep.
    expect(layoutVerdict({ ...worse, nodes: [{ id: "a" }, { id: "b" }] } as DiagramDocument, worse, false).kept).toBe(false);
  });
  it("layout passes a direction on and rejects an invalid one", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    await ok(ctx, "sysml_layout_diagram", { path: "ports-general.sysmld", direction: "down" });
    await ok(ctx, "sysml_layout_diagram", { path: "ports-general.sysmld", direction: "up" });
    await ok(ctx, "sysml_layout_diagram", { path: "ports-general.sysmld", direction: "left" });
    expect(diagrams.layoutDirections).toEqual(["down", "up", "left"]);
    await fails(ctx, "sysml_layout_diagram", { path: "ports-general.sysmld", direction: "sideways" });
  });
  it("all four write tools refuse in an untrusted workspace, and the read tools still work", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.trusted = false;
    const calls: [string, object][] = [
      ["sysml_create_diagram", { root: "Vehicle", kind: "general" }],
      ["sysml_add_to_diagram", { path: "ports-general.sysmld", elements: ["Ports::Power"] }],
      ["sysml_remove_from_diagram", { path: "ports-general.sysmld", ids: ["n1"] }],
      ["sysml_layout_diagram", { path: "ports-general.sysmld" }],
    ];
    for (const [name, input] of calls) expect(await fails(ctx, name, input), name).toContain("not trusted");
    expect(diagrams.files.size).toBe(1);
    expect(diagrams.laidOut).toEqual([]);
    await ok(ctx, "sysml_list_diagrams");
    await ok(ctx, "sysml_read_diagram", { path: "ports-general.sysmld" });
    expect(serializeDiagram(diagrams.files.get("ports-general.sysmld") as DiagramDocument)).toBe(serializeDiagram(diagram("ports-general.sysmld")));
  });
});

describe("sysml_get_editor_context", () => {
  it("is none when no diagram editor is active, and still lists open diagrams", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.editor = { open: ["b.sysmld"] };
    expect(await ok(ctx, "sysml_get_editor_context")).toEqual({ activeDiagram: null, hovered: null, selected: [], openDiagrams: ["b.sysmld"], tree: [], requirements: [], text: null, lastSurface: null });
  });
  it("identifies the hovered and selected items of the active diagram", async () => {
    const { ctx, diagrams } = await setup();
    const d = diagram("ports-general.sysmld");
    const [a, b] = d.nodes;
    diagrams.open.add("ports-general.sysmld");
    diagrams.editor = { active: { path: "ports-general.sysmld", focused: true, hover: a!.id, selection: [b!.id, "gone"] }, open: ["z.sysmld", "y.sysmld"] };
    const r = await ok(ctx, "sysml_get_editor_context");
    expect(r.activeDiagram).toEqual({ path: "ports-general.sysmld", kind: d.kind, root: d.root, focused: true });
    expect(r.hovered).toMatchObject({ id: a!.id, type: "node", resolved: true });
    expect(r.hovered.element.qualifiedName).toBeTruthy();
    expect(r.selected.map((x: any) => x.id)).toEqual([b!.id, "gone"]);
    expect(r.selected[1]).toEqual({ id: "gone", resolved: false });
    expect(r.openDiagrams).toEqual(["y.sysmld", "z.sysmld"]);
  });
  it("reports a hovered line as an edge", async () => {
    const { ctx, diagrams } = await setup();
    const e = diagram("ports-general.sysmld").edges[0];
    if (!e) return;
    diagrams.editor = { active: { path: "ports-general.sysmld", focused: true, hover: e.id, selection: [] }, open: [] };
    expect((await ok(ctx, "sysml_get_editor_context")).hovered).toMatchObject({ id: e.id, type: "edge" });
  });
});

describe("sysml_get_editor_context, a selected row", () => {
  it("names the element, or gives the locator of a state action or transition without a name, never the row address (#1041)", async () => {
    const { ctx, diagrams } = await setup();
    const index = await modelOf({ "file:///w/s.sysml": "package R { state def S { do action run; state a; state b; transition first a then b; } }" });
    const rowed = { ...ctx, index: index as unknown as ToolContext["index"] };
    const part = async (row: string) => {
      diagrams.editor = { active: { path: "ports-general.sysmld", focused: true, selection: ["n1"], row: { row } }, open: [] };
      return (await ok(rowed, "sysml_get_editor_context")).selectedPart;
    };
    expect(await part("R::S::a")).toEqual({ node: "n1", element: { qualifiedName: "R::S::a" } });
    const members = index.findByQualifiedName("R::S")[0]!.members;
    const at = (kind: string) => rowAddress(index, members.find((m) => m.kind === kind)!)!;
    expect(await part(at("transition"))).toMatchObject({ node: "n1", element: { kind: "transition", locator: { owner: "R::S", kind: "transition" }, fingerprint: expect.any(String) } });
    expect(await part(at("do"))).toMatchObject({ node: "n1", element: { kind: "do", locator: { owner: "R::S", kind: "do" } } });
    expect(await part("R::S::«do0.0»")).toEqual({ node: "n1", resolved: false });
  });
});

describe("sysml_get_editor_context, derived lines", () => {
  it("describes a derived line by its relationship and ends", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.editor = { active: { path: "ports-general.sysmld", focused: true, hover: "d:composition:n4:n5", selection: [] }, open: [] };
    expect((await ok(ctx, "sysml_get_editor_context")).hovered).toEqual({ id: "d:composition:n4:n5", type: "edge", derived: true, relationship: "composition", source: "n4", target: "n5", resolved: true });
  });
});

describe("sysml_get_editor_context, focus and unknown ids", () => {
  it("reports focused false for a visible diagram that is not in the active tab", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.editor = { active: { path: "ports-general.sysmld", focused: false, selection: [] }, open: [] };
    expect((await ok(ctx, "sysml_get_editor_context")).activeDiagram).toMatchObject({ path: "ports-general.sysmld", focused: false });
  });
  it("answers resolved false for ids that are not in the view", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.editor = { active: { path: "ports-general.sysmld", focused: true, hover: "d:composition:n9:n8", selection: ["nope"] }, open: [] };
    const r = await ok(ctx, "sysml_get_editor_context");
    expect(r.hovered).toEqual({ id: "d:composition:n9:n8", resolved: false });
    expect(r.selected).toEqual([{ id: "nope", resolved: false }]);
  });
});

describe("sysml_apply_diagram_aspect and sysml_show_hide_diagram_members", () => {
  const withAspect = async () => {
    const s = await setup();
    const d = s.diagrams.files.get("ports-general.sysmld") as DiagramDocument;
    s.diagrams.files.set("ports-general.sysmld", { ...d, style: { aspects: { Power: ["n1", "n2"] } } });
    return s;
  };
  it("applies and clears an aspect as a layout edit", async () => {
    const { ctx, diagrams } = await withAspect();
    diagrams.open.add("ports-general.sysmld");
    let r = await ok(ctx, "sysml_apply_diagram_aspect", { path: "ports-general.sysmld", action: "apply", name: "Power" });
    expect(r).toMatchObject({ applied: "editor", edit: "layout", activeAspect: "Power", aspects: ["Power"] });
    expect(r.layoutNote).toContain("layout edit");
    r = await ok(ctx, "sysml_apply_diagram_aspect", { path: "ports-general.sysmld", action: "clear" });
    expect(r).toMatchObject({ edit: "layout", activeAspect: null });
  });
  it("refuses an unknown aspect and a missing name", async () => {
    const { ctx } = await withAspect();
    expect(await fails(ctx, "sysml_apply_diagram_aspect", { path: "ports-general.sysmld", action: "apply", name: "Nope" })).toContain("No aspect named");
    expect(await fails(ctx, "sysml_apply_diagram_aspect", { path: "ports-general.sysmld", action: "apply" })).toContain("name");
    expect(await fails(ctx, "sysml_apply_diagram_aspect", { path: "ports-general.sysmld", action: "drop" })).toBeTruthy();
  });
  it("refuses both write tools in an untrusted workspace", async () => {
    const { ctx, diagrams } = await withAspect();
    diagrams.trusted = false;
    const before = serializeDiagram(diagrams.files.get("ports-general.sysmld") as DiagramDocument);
    expect(await fails(ctx, "sysml_apply_diagram_aspect", { path: "ports-general.sysmld", action: "apply", name: "Power" })).toContain("not trusted");
    expect(await fails(ctx, "sysml_show_hide_diagram_members", { path: "ports-general.sysmld", node: "n4", show: ["motor"] })).toContain("not trusted");
    expect(serializeDiagram(diagrams.files.get("ports-general.sysmld") as DiagramDocument)).toBe(before);
  });
  it("shows and hides parts and ports of a node, and refuses what is not one", async () => {
    const { ctx, diagrams } = await setup();
    let r = await ok(ctx, "sysml_show_hide_diagram_members", { path: "ports-general.sysmld", node: "n4", show: ["motor", "supply"], hide: ["battery"] });
    expect(r).toMatchObject({ edit: "layout", added: 2, removed: 1 });
    const refs = (r.diagram.nodes as { element: { qualifiedName: string } }[]).map((n) => n.element.qualifiedName);
    expect(refs).toContain("Ports::Drivetrain::motor");
    expect(refs).toContain("Ports::Drivetrain::supply");
    expect(refs).not.toContain("Ports::Drivetrain::battery");
    expect(r.members.find((m: { name: string }) => m.name === "motor")).toMatchObject({ drawn: true });
    expect(await fails(ctx, "sysml_show_hide_diagram_members", { path: "ports-general.sysmld", node: "n4", show: ["nothing"] })).toContain("not a part or port");
    expect(await fails(ctx, "sysml_show_hide_diagram_members", { path: "ports-general.sysmld", node: "zz", show: ["motor"] })).toContain("No node");
    expect(await fails(ctx, "sysml_show_hide_diagram_members", { path: "ports-general.sysmld", node: "n4" })).toContain("at least one");
    expect(diagrams.files.get("ports-general.sysmld")).toBeDefined();
  });
});

describe("sysml_read_diagram derived edges (#216)", () => {
  it("lists specialization lines the view derives, flagged derived", async () => {
    const index = await modelOf({ ["file:///w/m.sysml"]: "package P { part def Ship; part def Frigate :> Ship; }" });
    const diagrams = new FakeDiagrams();
    diagrams.files.set("d.sysmld", { ...diagram("ports-general.sysmld"), root: "P", nodes: [{ id: "n1", ref: "P::Ship" }, { id: "n2", ref: "P::Frigate" }], edges: [] } as DiagramDocument);
    const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: () => undefined, pathToUri: () => undefined, diagrams };
    const r = await ok(ctx, "sysml_read_diagram", { path: "d.sysmld" });
    expect(r.edges.some((e: { derived?: boolean; relationship?: string }) => e.derived === true && e.relationship === "specialization")).toBe(true);
  });
});

describe("sysml_diagram_view", () => {
  it("hides, fades and pins nodes and turns the options on as a layout edit", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    const r = await ok(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", hide: ["n1"], fade: ["n2"], pin: ["n2"], icons: true, inheritedMembers: false });
    expect(r).toMatchObject({ applied: "editor", edit: "layout" });
    const d = diagrams.files.get("ports-general.sysmld") as DiagramDocument;
    expect(d.nodes.find((n) => n.id === "n1")!.style).toMatchObject({ hidden: true });
    expect(d.nodes.find((n) => n.id === "n2")!.style).toMatchObject({ faded: true, pinned: true });
    expect(d.style).toMatchObject({ icons: true, hideInherited: true });
  });
  it("refuses an unknown node, an empty request and an unknown package", async () => {
    const { ctx } = await setup();
    expect(await fails(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", hide: ["nope"] })).toContain("No node with id");
    expect(await fails(ctx, "sysml_diagram_view", { path: "ports-general.sysmld" })).toContain("at least one change");
    expect(await fails(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", expose: "No::Such" })).toContain("No package");
  });
});

describe("sysml_diagram_view frame, banner and style", () => {
  it("sets and clears a frame, a banner and node style as a layout edit", async () => {
    const { ctx, diagrams } = await setup();
    diagrams.open.add("ports-general.sysmld");
    const d = () => diagrams.files.get("ports-general.sysmld") as DiagramDocument;
    const r = await ok(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", frame: { title: "Power", kind: "ibd" }, banner: "UNCLASSIFIED", style: { nodes: ["n1"], fill: "#aabbcc", fontColor: "red", bold: true } });
    expect(r).toMatchObject({ applied: "editor", edit: "layout" });
    expect(d().frame).toEqual({ title: "Power", kind: "ibd" });
    expect(d().banner).toBe("UNCLASSIFIED");
    expect(d().nodes.find((n) => n.id === "n1")!.style).toMatchObject({ fill: "#aabbcc", font: { color: "red", bold: true } });
    await ok(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", frame: { title: "" }, banner: "", style: { nodes: ["n1"], reset: true } });
    expect(d().frame).toBeUndefined();
    expect(d().banner).toBeUndefined();
    expect(d().nodes.find((n) => n.id === "n1")!.style).toBeUndefined();
  });
  it("refuses a bad colour, an unknown node and a malformed frame", async () => {
    const { ctx } = await setup();
    expect(await fails(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", style: { nodes: ["n1"], fill: "red;x" } })).toContain("colour");
    expect(await fails(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", style: { nodes: ["nope"], fill: "red" } })).toContain("No node with id");
    expect(await fails(ctx, "sysml_diagram_view", { path: "ports-general.sysmld", frame: { title: 3 } })).toBeTruthy();
  });
});

describe("sysml_list_diagrams stale references (#450)", () => {
  it("counts items whose element no longer exists", async () => {
    const { ctx, diagrams } = await setup();
    const d = structuredClone(diagram("ports-general.sysmld"));
    d.nodes = [...d.nodes, { id: "zz", ref: "Gone::Away" } as never];
    diagrams.files.set("ports-general.sysmld", d);
    const r = await ok(ctx, "sysml_list_diagrams");
    expect(r.diagrams[0].unresolved).toBeGreaterThanOrEqual(1);
  });
});

describe("the bar decides which layout is kept (D216, D217)", () => {
  const bar = (o: Partial<BarSummary>): BarSummary => ({ meetsBar: true, crossings: 0, problems: [], width: 500, height: 400, ...o });
  const placedDoc = { version: 1, kind: "general", root: "P", sources: [], nodes: [{ id: "a", x: 0, y: 0 }], edges: [] } as unknown as DiagramDocument;
  it("fewest other problems first, then crossings, then area; two crossings or fewer go by area when both meet the bar", () => {
    const overlap = bar({ meetsBar: false, problems: [{ code: "node-overlap", count: 1, items: ["a / b"], message: "1 nodes overlap" }] });
    expect(compareBars(bar({ crossings: 9 }), overlap)).toBeLessThan(0);
    expect(compareBars(bar({ crossings: 3 }), bar({ crossings: 6 }))).toBeLessThan(0);
    expect(compareBars(bar({ crossings: 4, width: 300 }), bar({ crossings: 2 }))).toBeLessThan(0);
    expect(compareBars(bar({ crossings: 6, width: 300 }), bar({ crossings: 2 }))).toBeGreaterThan(0);
  });
  it("counts every problem, not only the ten that are named", () => {
    const items = Array.from({ length: 10 }, (_, i) => `x${i}`), many = (count: number) => bar({ meetsBar: false, problems: [{ code: "node-overlap", count, items, message: "" }] });
    expect(compareBars(many(12), many(30))).toBeLessThan(0);
  });
  it("keeps the previous layout when the new one is worse by that order, unless forced", () => {
    const worse = bar({ meetsBar: false, problems: [{ code: "line-through-node", count: 1, items: ["x"], message: "1 lines run through a node" }] });
    expect(layoutVerdict(placedDoc, placedDoc, false, { before: bar({}), after: worse })).toMatchObject({ kept: true });
    expect(layoutVerdict(placedDoc, placedDoc, true, { before: bar({}), after: worse }).kept).toBe(false);
    expect(layoutVerdict(placedDoc, placedDoc, false, { before: worse, after: bar({}) }).kept).toBe(false);
  });
  it("judges the crossings by the limit of the diagram list, and leaves the other problems", () => {
    const drawn = bar({ crossings: 4, crossingItems: ["a -> b x c -> d"] });
    expect(judgeBar(drawn).meetsBar).toBe(true);
    const strict = judgeBar(drawn, 3);
    expect(strict).toMatchObject({ meetsBar: false, problems: [{ code: "crossings", count: 4, items: ["a -> b x c -> d"], message: "4 line crossings, at most 3 allowed" }] });
    expect(judgeBar(strict, 4)).toMatchObject({ meetsBar: true, problems: [] });
    const overlap = { code: "node-overlap", count: 1, items: ["a / b"], message: "m" };
    expect(judgeBar(bar({ meetsBar: false, crossings: 12, problems: [overlap] }), 20)).toMatchObject({ meetsBar: false, problems: [overlap] });
  });
  it("size counts the elements against the limit and names containers with 5 or more", () => {
    const nodes = [{ id: "k", ref: "P::K" }, ...[1, 2, 3, 4, 5].map((i) => ({ id: `c${i}`, ref: `P::K::c${i}`, parent: "k" }))];
    expect(layoutSize({ ...placedDoc, nodes } as unknown as DiagramDocument, 20)).toEqual({ elements: 6, max: 20, over: false, split: ["P::K"] });
    expect(layoutSize({ ...placedDoc, nodes } as unknown as DiagramDocument, 5)).toMatchObject({ over: true });
  });
});
