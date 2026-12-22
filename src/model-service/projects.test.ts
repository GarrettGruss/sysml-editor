import { describe, expect, test } from "vitest";
import { sourceOf } from "../shared/edit/hash.js";
import type { PlanOk } from "../shared/edit/types.js";
import type { ModelReader, ProjectReaders } from "../shared/model/reader.js";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";

const LIB = "file:///w/lib/lib.sysml";
const APP = "file:///w/app/app.sysml";
const OTHER = "file:///w/app/other.sysml";
const LIB_TEXT = "package L {\n  part def Engine;\n}\n";
const APP_TEXT = "package A {\n  private import L::*;\n  part e : Engine;\n}\n";

/** A rename of `L::Engine` that the server followed into the project `app`: one plan, edits in both projects. */
function followedRename(): PlanOk {
  const at = LIB_TEXT.indexOf("Engine");
  const use = APP_TEXT.indexOf("Engine");
  return {
    ok: true,
    description: "Rename L::Engine to Motor; 1 reference in project app",
    edits: [
      { uri: LIB, range: { start: at, end: at + 6 }, newText: "Motor" },
      { uri: APP, range: { start: use, end: use + 6 }, newText: "Motor" },
    ],
    sources: [sourceOf(LIB, LIB_TEXT), sourceOf(APP, APP_TEXT)],
    followed: [{ name: "app", root: "/w/app", references: 1, uses: 0, imports: 0, unjudged: 0 }],
    notUpdated: ["old (/w/old)"],
  };
}

describe("an edit that follows into a dependent project", () => {
  test("is applied and saved in both projects, reports what it changed there, and one undo restores both", async () => {
    const host = new FakeHost();
    await host.addDocument(LIB, LIB_TEXT);
    await host.addDocument(APP, APP_TEXT);
    const svc = new ModelService(host);
    const r = await svc.applyExternalPlan(followedRename());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(host.disk.get(LIB)).toContain("part def Motor;");
    expect(host.disk.get(APP)).toContain("part e : Motor;");
    expect(r.followed?.map((f) => f.name)).toEqual(["app"]);
    expect(r.notUpdated).toEqual(["old (/w/old)"]);
    const undone = await svc.undo(r);
    expect(undone.textReverted).toBe(true);
    expect(host.disk.get(LIB)).toBe(LIB_TEXT);
    expect(host.disk.get(APP)).toBe(APP_TEXT);
    const redone = await svc.redo(r);
    expect(redone.textApplied).toBe(true);
    expect(host.disk.get(APP)).toContain("part e : Motor;");
  });

  test("undo works whatever was edited in the other project since", async () => {
    const host = new FakeHost();
    await host.addDocument(LIB, LIB_TEXT);
    await host.addDocument(APP, APP_TEXT);
    const svc = new ModelService(host);
    const r = await svc.applyExternalPlan(followedRename());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    // An edit of a file of the other project in between.
    await host.addDocument(OTHER, "package Z;\n");
    host.buffers.set(OTHER, "package Z;\n// note\n");
    host.disk.set(OTHER, "package Z;\n// note\n");
    await host.reload();
    const undone = await svc.undo(r);
    expect(undone.textReverted).toBe(true);
    expect(host.disk.get(LIB)).toBe(LIB_TEXT);
    expect(host.disk.get(APP)).toBe(APP_TEXT);
    expect(host.disk.get(OTHER)).toBe("package Z;\n// note\n");
  });
});

describe("planning names the project of the edited element", () => {
  /** A reader over the fake host's model that puts the two files in two projects, as `ModelReaders` does. */
  async function setup() {
    const host = new FakeHost();
    await host.addDocument(LIB, LIB_TEXT);
    await host.addDocument(APP, APP_TEXT);
    const inner = host.index;
    const readers = Object.assign(Object.create(inner) as ModelReader, {
      readerFor: () => inner,
      projectOf: (t: string | { uri: string }) => ((typeof t === "string" ? t : t.uri) === LIB ? "/w/lib" : "/w/app"),
    } satisfies ProjectReaders);
    (host as { index: unknown }).index = readers;
    const seen: (string | undefined)[] = [];
    host.serverPlan = async (_op, _d, project) => {
      seen.push(project);
      return { ok: false, reason: "stub" };
    };
    const el = (qn: string) => inner.findByQualifiedName(qn)[0]!;
    return { svc: new ModelService(host), seen, el };
  }

  test("an element of a dependency is planned in its own project, also when the edit starts in the dependent", async () => {
    const { svc, seen, el } = await setup();
    await svc.rename({ element: el("L::Engine") }, "Motor");
    await svc.rename({ element: el("A::e") }, "f");
    expect(seen).toEqual(["/w/lib", "/w/app"]);
  });

  test("a workspace with one project sends no project", async () => {
    const host = new FakeHost();
    await host.addDocument(LIB, LIB_TEXT);
    const seen: (string | undefined)[] = [];
    host.serverPlan = async (_op, _d, project) => (seen.push(project), { ok: false, reason: "stub" });
    await new ModelService(host).rename({ element: host.index.findByQualifiedName("L::Engine")[0]! }, "Motor");
    expect(seen).toEqual([undefined]);
  });
});

describe("delete confirmation with dependents", () => {
  test("a use in a dependent alone asks, names the project and the projects not checked", async () => {
    const { confirmationText, needsConfirmation } = await import("./support.js");
    const impact = { ownedMembers: 0, references: 0, unjudged: 0, locations: [], dependents: [{ name: "app", root: "/w/app", references: 0, uses: 2, imports: 1, unjudged: 0, diagrams: ["file:///w/app/d.sysmld"] }], notUpdated: ["old (/w/old)"] };
    expect(needsConfirmation(impact)).toBe(true);
    const el = { kind: "part def", name: "Engine" } as never;
    const t = confirmationText(el, impact);
    expect(t.detail).toContain("Project app uses it in 3 places and 1 diagram");
    expect(t.detail).toContain("old (/w/old)");
    expect(needsConfirmation({ ownedMembers: 0, references: 0, unjudged: 0, locations: [] })).toBe(false);
  });
});
