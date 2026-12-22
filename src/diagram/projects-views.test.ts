import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { ProjectsHost } from "../../test/support/projects-host.js";
import { createRelationshipFromTree, serverKinds } from "../tree/create-relationship.js";
import { planTreeDrop } from "../tree/drop.js";
import { relatedGroups } from "../tree/related.js";
import { draggedElements, nodeForElement, resolveNode } from "../tree/tree-model.js";
import { elementFor, homeElement, missingFrom } from "../shared/model/reader.js";
import type { Element } from "../shared/model/types.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { rootCandidates, runGenerateCommand, type RootChoice } from "../dodaf/command-flow.js";
import type { ModelService } from "../model-service/service.js";
import { DiagramFileIndex } from "./diagram-index.js";
import { drillContext, insideOf, originOf, parentOf, pathOf } from "./inside.js";
import { lintDiagram } from "./lint.js";
import { makeSourceMapper, resolveDiagram } from "./resolve.js";
import { buildOutline } from "./outline.js";
import { shownIn } from "./shown-in.js";
import { buildViewModel } from "./view-model.js";

/** The Model view and the diagrams over the real server with several projects: `app` depends on `lib`; `other` is a copy of `lib`; `solo` stands alone. */
const LIB = "package Vehicle {\n  part def Engine {\n    part piston;\n  }\n  part def Wheel;\n}\n";
const manifest = (name: string, deps = "") => `[project]\nname = "${name}"\nversion = "0.1.0"\n${deps}`;
const FILES = {
  "lib/sysml.toml": manifest("lib"),
  "lib/lib.sysml": LIB,
  "app/sysml.toml": manifest("app", '[dependencies]\nlib = { path = "../lib" }\n'),
  "app/app.sysml": "package App {\n  private import Vehicle::*;\n  part def Car {\n    part engine : Engine;\n  }\n}\n",
  "other/sysml.toml": manifest("other"),
  "other/lib.sysml": LIB,
  "solo/sysml.toml": manifest("solo"),
  "solo/solo.sysml": "package Solo {\n  part def Sail;\n}\n",
};
const diagram = (root: string, source: string, refs: string[]): DiagramDocument =>
  ({ version: 1, kind: "general", root, sources: [source], nodes: refs.map((ref, i) => ({ id: `n${i}`, ref })), edges: [] }) as DiagramDocument;

let host: ProjectsHost;
const files = new DiagramFileIndex();
const sourceOf = () => makeSourceMapper();
const own = (project: string, qn: string): Element => host.readers.readerFor(host.uri(`${project}/x.sysml`)).findByQualifiedName(qn)[0]!;

beforeAll(async () => {
  host = new ProjectsHost(FILES);
  await host.readers.ready;
  await host.reload();
  const add = (f: string, d: DiagramDocument) => files.set(host.uri(f), JSON.stringify(d));
  add("lib/engine.sysmld", diagram("Vehicle::Engine", "lib.sysml", ["Vehicle::Engine", "Vehicle::Engine::piston"]));
  add("other/engine.sysmld", diagram("Vehicle::Engine", "lib.sysml", ["Vehicle::Engine", "Vehicle::Engine::piston"]));
  add("app/car.sysmld", diagram("App::Car", "app.sysml", ["App::Car", "App::Car::engine", "Vehicle::Engine", "Solo::Sail"]));
}, 60000);
afterAll(() => host.dispose());

describe("what an agent and a screen reader are told", () => {
  test("the outline says why a node of an unrelated project does not resolve", () => {
    const uri = host.uri("app/car.sysmld"), doc = files.get(uri)!;
    const index = host.readers.readerFor(uri);
    const vm = buildViewModel(doc, resolveDiagram(doc, index), index);
    const all = (items: ReturnType<typeof buildOutline>): ReturnType<typeof buildOutline> => items.flatMap((i) => [i, ...all(i.children)]);
    expect(all(buildOutline(vm)).filter((i) => !i.resolved).map((i) => i.reason)).toEqual([expect.stringContaining("belongs to project solo")]);
  });
});

describe("the Model view with several projects", () => {
  test("an element of a dependency has the tree node of its own file, from whichever model it comes", () => {
    const fromApp = own("app", "Vehicle::Engine");
    expect(fromApp).not.toBe(own("lib", "Vehicle::Engine"));
    expect(homeElement(host.readers, fromApp)).toBe(own("lib", "Vehicle::Engine"));
    expect(nodeForElement(host.readers, fromApp)).toEqual(nodeForElement(host.readers, own("lib", "Vehicle::Engine")));
    expect(elementFor(host.readers, host.uri("solo/x.sysml"), fromApp)).toBeUndefined();
  });

  test("a drop says which of two equal names was dragged; a move into another project is refused with both names", () => {
    const node = (p: string, qn: string) => nodeForElement(host.readers, own(p, qn))!;
    const dragged = draggedElements(host.readers, [node("other", "Vehicle::Wheel"), node("lib", "Vehicle::Wheel")]);
    expect(dragged).toEqual([{ name: "Vehicle::Wheel", uri: host.uri("other/lib.sysml") }, { name: "Vehicle::Wheel", uri: host.uri("lib/lib.sysml") }]);
    expect(planTreeDrop(host.readers, dragged.slice(0, 1), node("lib", "Vehicle::Engine"))).toEqual({
      ok: false,
      reason: "'Wheel' is in project other and 'Engine' in project lib. Elements are not moved or copied between projects. Nothing was changed.",
    });
    const piston = draggedElements(host.readers, [node("other", "Vehicle::Engine::piston")]);
    const same = planTreeDrop(host.readers, piston, node("other", "Vehicle::Wheel"));
    expect(same).toMatchObject({ ok: true });
    if (same.ok) expect(same.moves[0]!.element).toBe(resolveNode(host.readers, node("other", "Vehicle::Engine::piston")));
  });

  test("the structure branches of a definition list its uses in the dependents, not those of the copy", () => {
    const groups = (p: string) => relatedGroups(host.readers, own(p, "Vehicle::Engine")).find((g) => g.key === "usages")?.items.map((i) => i.element.qualifiedName);
    expect(groups("lib")).toEqual(["App::Car::engine"]);
    expect(groups("other")).toBeUndefined();
    const engine = relatedGroups(host.readers, own("app", "App::Car::engine"));
    expect(engine.find((g) => g.key === "inherited")?.items.map((i) => i.element.name)).toEqual(["piston"]);
  });

  test("Create Relationship offers the elements the project can name, never the copy", async () => {
    let offered: string[] = [];
    await createRelationshipFromTree({ service: {} as ModelService, kinds: serverKinds(host.readers, host.serverPreview), pick: (async (items: { element: Element }[]) => { offered = items.map((i) => i.element.uri); return undefined; }) as never }, own("other", "Vehicle::Wheel"));
    expect(offered.length).toBeGreaterThan(0);
    expect(new Set(offered)).toEqual(new Set([host.uri("other/lib.sysml")]));
  });
});

describe("diagrams with several projects", () => {
  test("the diagrams that show an element are those of its project and its dependents", () => {
    const at = (el: Element) => files.showing(el, host.readers, sourceOf).map((h) => h.uri);
    expect(at(own("lib", "Vehicle::Engine"))).toEqual([host.uri("app/car.sysmld"), host.uri("lib/engine.sysmld")]);
    expect(at(own("other", "Vehicle::Engine"))).toEqual([host.uri("other/engine.sysmld")]);
    const shown = shownIn(host.readers, own("other", "Vehicle::Engine"), files.entries(sourceOf));
    expect(shown).toEqual([{ kind: "diagram", key: host.uri("other/engine.sysmld"), itemId: "n0" }]);
  });

  test("Open Inside goes from a dependent into the dependency's diagram, and the path and Go Up lead back", () => {
    const ctx = drillContext(files, host.readers, sourceOf);
    const car = host.uri("app/car.sysmld");
    const engine = ctx.diagram(car)!.elementOf("n1")!;
    const inside = insideOf(host.readers, engine, ctx.rootedAt);
    expect(inside.candidates.map((c) => c.uri)).toEqual([host.uri("lib/engine.sysmld")]);
    const origin = originOf(ctx, car, "n1");
    const root = ctx.diagram(host.uri("lib/engine.sysmld"))!.root;
    expect(pathOf(ctx, root, origin).map((l) => l.label)).toEqual(["App", "Car", "engine : Engine"]);
    expect(parentOf(ctx, root, origin)).toEqual({ uri: car, nodeId: "n1" });
  });

  test("an element of an unrelated project is unresolved, with the reason and what to do in the view and in Problems", () => {
    const uri = host.uri("app/car.sysmld"), reader = host.readers.readerFor(uri), doc = files.get(uri)!;
    const why = "Solo::Sail belongs to project solo, which is not a dependency of app. To use it, run `sysml add solo --path ../solo` in the folder of app.";
    const vm = buildViewModel(doc, resolveDiagram(doc, reader), reader);
    expect(vm.nodes.find((n) => n.id === "n3")).toMatchObject({ shape: "unresolved", tooltip: why });
    expect(lintDiagram(doc, reader, makeSourceMapper()).filter((w) => w.code === "other-project").map((w) => w.message)).toEqual([why]);
    expect(missingFrom(host.readers, uri, own("solo", "Solo::Sail"))).toBe(why);
    expect(missingFrom(host.readers, uri, own("lib", "Vehicle::Wheel"))).toBeUndefined();
    expect(missingFrom(host.readers, host.uri("lib/x.sysmld"), own("app", "App::Car"))).toBe("App::Car belongs to project app, which is not a dependency of lib. It cannot be one, because app depends on lib.");
  });
});

describe("the DoDAF command with several projects", () => {
  test("offers each root with its project and generates into that project's folder", async () => {
    expect(rootCandidates(host.readers)).toEqual(["App", "Solo", "Vehicle", "Vehicle"]);
    let input: Record<string, unknown> = {};
    await runGenerateCommand(host.readers, {
      pickRoot: async (items: RootChoice[]) => items.find((i) => i.label === "Vehicle" && i.description === "other"),
      folderIn: () => "other/docs/dodaf",
      inputFolder: async (f) => f,
      run: async (i) => ((input = i), { text: '{"document":"x","gaps":[],"views":[]}' }),
      info: () => undefined, warn: () => undefined, offerAddLibrary: async () => false,
    });
    expect(input).toEqual({ root: "Vehicle", folder: "other/docs/dodaf", project: host.readers.projectOf(host.uri("other/lib.sysml")) });
  });
});
