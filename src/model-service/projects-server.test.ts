import { existsSync, readFileSync } from "node:fs";
import * as path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { ProjectsHost } from "../../test/support/projects-host.js";
import type { Element } from "../shared/model/types.js";
import { ModelService } from "./service.js";

/** The edit service over the real server with several projects: an edit reaches its own project and the open dependents, never another. */
const LIB = "package Vehicle {\n  part def Engine {\n    part piston;\n  }\n  part def Wheel;\n}\n";
const APP = "package App {\n  private import Vehicle::*;\n  part def Car {\n    part engine : Engine;\n  }\n  part spare : Engine;\n}\n";
const manifest = (name: string, deps = "") => `[project]\nname = "${name}"\nversion = "0.1.0"\n${deps}`;
const diagram = (root: string, source: string, refs: string[]) =>
  JSON.stringify({ version: 1, kind: "general", root, sources: [source], nodes: refs.map((ref, i) => ({ id: `n${i}`, ref, x: 40 + 200 * i, y: 40 })), edges: [] }, null, 2) + "\n";

let host: ProjectsHost;
afterEach(() => host.dispose());

/** `lib`, `app` that depends on it, and `other`, a copy of `lib` (the same names and, when given, the same IDs). */
async function open(over: Record<string, string> = {}, closed: string[] = []) {
  host = new ProjectsHost(
    {
      "lib/sysml.toml": manifest("lib"),
      "lib/lib.sysml": LIB,
      "app/sysml.toml": manifest("app", '[dependencies]\nlib = { path = "../lib" }\n'),
      "app/app.sysml": APP,
      "other/sysml.toml": manifest("other"),
      "other/lib.sysml": LIB,
      ...over,
    },
    closed,
  );
  host.addDiagram(host.uri("lib/d.sysmld"), diagram("Vehicle", "lib.sysml", ["Vehicle::Engine", "Vehicle::Wheel"]));
  host.addDiagram(host.uri("app/d.sysmld"), diagram("App", "app.sysml", ["App::Car", "Vehicle::Engine"]));
  host.addDiagram(host.uri("other/d.sysmld"), diagram("Vehicle", "lib.sysml", ["Vehicle::Engine", "Vehicle::Wheel"]));
  await host.readers.ready;
  await host.reload();
  const svc = new ModelService(host);
  const el = (project: string, qn: string): Element => {
    const e = host.readers.readerFor(host.uri(`${project}/x.sysml`)).findByQualifiedName(qn)[0];
    if (!e) throw new Error(`${qn} is not in ${project}`);
    return e;
  };
  const refs = (d: string) => host.diagramOnDisk(host.uri(d)).nodes.map((n) => n.ref);
  const otherIsUntouched = () => {
    expect(host.text("other/lib.sysml")).toBe(LIB);
    expect(refs("other/d.sysmld")).toEqual(["Vehicle::Engine", "Vehicle::Wheel"]);
  };
  return { svc, el, refs, otherIsUntouched };
}

describe("edits with several projects", () => {
  test.each([["open files", []], ["closed files", ["lib/lib.sysml", "app/app.sysml", "other/lib.sysml"]]])("a rename follows into the dependent, with one undo and redo (%s)", async (_n, closed) => {
    const { svc, el, refs, otherIsUntouched } = await open({}, closed as string[]);
    const r = await svc.rename({ element: el("lib", "Vehicle::Engine") }, "Motor");
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    expect(r.element?.uri).toBe(host.uri("lib/lib.sysml"));
    expect(host.text("lib/lib.sysml")).toContain("part def Motor");
    expect(host.text("app/app.sysml")).toBe(APP.replaceAll(": Engine", ": Motor"));
    expect(refs("lib/d.sysmld")).toContain("Vehicle::Motor");
    expect(refs("app/d.sysmld")).toEqual(["App::Car", "Vehicle::Motor"]);
    otherIsUntouched();
    expect((await svc.undo(r)).textReverted).toBe(true);
    expect([host.text("lib/lib.sysml"), host.text("app/app.sysml")]).toEqual([LIB, APP]);
    expect(refs("app/d.sysmld")).toEqual(["App::Car", "Vehicle::Engine"]);
    expect((await svc.redo(r)).textApplied).toBe(true);
    expect(host.text("app/app.sysml")).toContain("spare : Motor");
    expect(refs("app/d.sysmld")).toEqual(["App::Car", "Vehicle::Motor"]);
    otherIsUntouched();
  });

  test("open diagrams follow a rename and its undo; that of a copy does not", async () => {
    const { svc, el, otherIsUntouched } = await open();
    for (const p of ["lib", "app", "other"]) host.addDiagram(host.uri(`${p}/d.sysmld`), host.diagramDisk.get(host.uri(`${p}/d.sysmld`))!, true);
    const shows = (p: string, qn: string) => host.diagramMemory.get(host.uri(`${p}/d.sysmld`))!.nodes.some((n) => n.ref === qn);
    const r = await svc.rename({ element: el("lib", "Vehicle::Engine") }, "Motor");
    if (!r.ok) throw new Error(r.reason);
    expect([shows("lib", "Vehicle::Motor"), shows("app", "Vehicle::Motor"), shows("other", "Vehicle::Motor")]).toEqual([true, true, false]);
    await svc.undo(r);
    expect([shows("lib", "Vehicle::Engine"), shows("app", "Vehicle::Engine"), shows("other", "Vehicle::Engine")]).toEqual([true, true, true]);
    // No dependent: the diagram of the copy follows an edit of the copy all the same.
    const r2 = await svc.rename({ element: el("other", "Vehicle::Engine") }, "Motor");
    if (!r2.ok) throw new Error(r2.reason);
    expect([shows("lib", "Vehicle::Motor"), shows("other", "Vehicle::Motor")]).toEqual([false, true]);
    await svc.undo(r2);
    expect(shows("other", "Vehicle::Engine")).toBe(true);
    otherIsUntouched();
  });

  test("a rename from the dependent, of its copy of the element, is made in the element's own project", async () => {
    const { svc, el, otherIsUntouched } = await open();
    const r = await svc.rename({ element: el("app", "Vehicle::Engine") }, "Motor");
    expect(r).toMatchObject({ ok: true });
    expect(host.text("lib/lib.sysml")).toContain("part def Motor");
    expect(host.text("app/app.sysml")).toContain("spare : Motor");
    otherIsUntouched();
  });

  test("a rename keeps the unsaved text of a dependent", async () => {
    const { svc, el } = await open();
    const unsaved = "// not saved yet\n" + APP;
    host.buffers.set(host.uri("app/app.sysml"), unsaved);
    expect(await svc.rename({ element: el("lib", "Vehicle::Engine") }, "Motor")).toMatchObject({ ok: true });
    expect(host.text("app/app.sysml")).toBe(unsaved.replaceAll(": Engine", ": Motor"));
  });

  test("a dependent that changes between the plan and the edit is planned again", async () => {
    const { svc, el } = await open();
    const typed = APP.replace("part spare", "// typed meanwhile\n  part spare");
    host.beforeApply = () => host.buffers.set(host.uri("app/app.sysml"), typed);
    expect(await svc.rename({ element: el("lib", "Vehicle::Engine") }, "Motor")).toMatchObject({ ok: true });
    expect(host.text("app/app.sysml")).toBe(typed.replaceAll(": Engine", ": Motor"));
  });

  test.each([[false], [true]])("a delete drops the element from the diagrams of its own project only (diagrams open: %s)", async (isOpen) => {
    const { svc, el, refs, otherIsUntouched } = await open();
    if (isOpen) for (const p of ["lib", "app", "other"]) host.addDiagram(host.uri(`${p}/d.sysmld`), host.diagramDisk.get(host.uri(`${p}/d.sysmld`))!, true);
    const impact = await svc.deleteImpact(el("lib", "Vehicle::Engine"));
    expect(impact.dependents).toMatchObject([{ name: "app", uses: 2 }]);
    expect(JSON.stringify(impact.indirect)).not.toContain("/other/");
    const r = await svc.deleteElement({ element: el("lib", "Vehicle::Engine") });
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    expect(refs("lib/d.sysmld")).toEqual(["Vehicle::Wheel"]);
    expect(refs("app/d.sysmld")).toEqual(["App::Car", "Vehicle::Engine"]);
    if (isOpen) expect(host.diagramMemory.get(host.uri("other/d.sysmld"))!.nodes).toHaveLength(2);
    otherIsUntouched();
    await svc.undo(r);
    expect(refs("lib/d.sysmld")).toHaveLength(2);
    otherIsUntouched();
  });

  test("a delete made on a dependent's diagram also takes the node off that diagram", async () => {
    const { svc, el, refs, otherIsUntouched } = await open();
    expect(await svc.deleteElement({ element: el("app", "Vehicle::Engine") }, { diagram: host.uri("app/d.sysmld") })).toMatchObject({ ok: true });
    expect(refs("app/d.sysmld")).toEqual(["App::Car"]);
    otherIsUntouched();
  });

  test("an edit in a copy of a project with the same names and IDs stays in that copy, in either direction", async () => {
    // The ID file the server writes for `lib`, given to `lib` and to its copy.
    const first = await open();
    const file = path.join(host.dir, "lib/.sysml/ids.json");
    for (let i = 0; i < 200 && !existsSync(file); i++) await new Promise((r) => setTimeout(r, 50));
    const ids = readFileSync(file, "utf8");
    first.otherIsUntouched();
    host.dispose();
    for (const [mine, theirs] of [["other", "lib"], ["lib", "other"]] as const) {
      const { svc, el } = await open({ "lib/.sysml/ids.json": ids, "other/.sysml/ids.json": ids });
      expect(await svc.setProperties({ element: el(mine, "Vehicle::Wheel") }, { shortName: "w" })).toEqual(expect.objectContaining({ ok: true }));
      expect(host.text(`${mine}/lib.sysml`)).toContain("<w> Wheel");
      expect(host.text(`${theirs}/lib.sysml`)).toBe(LIB);
      if (mine === "lib") break;
      host.dispose();
    }
  });

  test("a type can be an element of the dependency", async () => {
    const { svc, el } = await open();
    expect(await svc.setProperties({ element: el("app", "App::spare") }, { type: "Vehicle::Wheel" })).toEqual(expect.objectContaining({ ok: true }));
    expect(host.text("app/app.sysml")).toMatch(/spare : (Vehicle::)?Wheel;/);
  });

  test("a relationship to an element of the dependency is written in the dependent", async () => {
    const { svc, el } = await open();
    expect(await svc.relate(el("app", "App::Car"), el("app", "Vehicle::Wheel"), "specialization")).toMatchObject({ ok: true });
    expect(host.text("app/app.sysml")).toContain("part def Car :> ");
    expect(host.text("lib/lib.sysml")).toBe(LIB);
  });

  test("a statement between the two projects is written in the dependent, whichever end is named first", async () => {
    const { svc, el } = await open({
      "lib/req.sysml": "package Needs {\n  requirement def Fast;\n  requirement fast : Fast;\n}\n",
      "app/case.sysml": "package Checks {\n  verification def Race {\n    objective;\n  }\n}\n",
    });
    const r = await svc.verify(el("app", "Needs::fast"), el("app", "Checks::Race"));
    expect(r).toEqual(expect.objectContaining({ ok: true, files: [host.uri("app/case.sysml")] }));
  });

  test("a move onto an element that a copy has too stays in its project", async () => {
    const more = LIB.replace(/\}\s*$/, "  part def Rim;\n  dependency from Wheel to Rim;\n  part Hub;\n}\n");
    const { svc, el } = await open({ "other/lib.sysml": more });
    expect(await svc.moveMember(el("other", "Vehicle::Hub"), { owner: el("other", "Vehicle::Wheel") })).toMatchObject({ ok: true });
    expect(host.text("other/lib.sysml")).toMatch(/part def Wheel \{[^}]*part Hub/);
    expect(host.text("lib/lib.sysml")).toBe(LIB);
  });

  test("a move or copy between projects is refused with both names", async () => {
    const { svc, el } = await open();
    for (const r of [await svc.moveMember(el("app", "App::Car"), { owner: el("app", "Vehicle") }), await svc.duplicate([el("app", "Vehicle::Wheel")], { owner: el("app", "App") }), await svc.nest({ element: el("app", "App::spare") }, el("app", "Vehicle::Engine"))]) {
      expect(r).toMatchObject({ ok: false });
      if (!r.ok) expect(r.reason).toMatch(/project (lib|app)\b.*project (lib|app)\b.*not moved or copied/);
    }
    expect([host.text("lib/lib.sysml"), host.text("app/app.sysml")]).toEqual([LIB, APP]);
  });

  test("a file made in one project is not waited for in the others", async () => {
    await open();
    const uri = host.uri("lib/new.sysml");
    host.readers.expectFiles([uri], []);
    host.buffers.set(uri, "package New;\n");
    const t = performance.now();
    await host.reload();
    expect(performance.now() - t).toBeLessThan(3000);
    expect(host.readers.getDocument(uri)).toBeDefined();
  });

  test("an element of a project that is no dependency is refused, not taken for one of the same name", async () => {
    const { svc, el } = await open();
    const r = await svc.specialize(el("lib", "Vehicle::Wheel"), el("other", "Vehicle::Engine"));
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.reason).toContain("other");
    expect(await svc.moveMember(el("lib", "Vehicle::Wheel"), { owner: el("other", "Vehicle::Engine") })).toMatchObject({ ok: false });
    expect(await svc.duplicate([el("lib", "Vehicle::Wheel")], { owner: el("other", "Vehicle::Engine") })).toMatchObject({ ok: false });
    expect(host.text("lib/lib.sysml")).toBe(LIB);
    expect(host.text("other/lib.sysml")).toBe(LIB);
  });

  test("a feature inherited from a definition of the dependency is not changed from the usage", async () => {
    const { svc, el } = await open();
    const usage = el("app", "App::Car::engine");
    const piston = el("app", "Vehicle::Engine::piston");
    const r = await svc.rename({ element: piston, context: usage }, "valve");
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.reason).toContain("inherited");
    expect(host.text("lib/lib.sysml")).toBe(LIB);
  });
});
