import { describe, expect, it, vi } from "vitest";
import type { ProjectModelInfo } from "./model-readers.js";
import { gateProject, projectNamed, tagResult, type GateEnv } from "./project-gate.js";
import { validateSchema } from "../agent-tools/schema.js";
import { contractTools } from "../mcp/tool-contract.js";
import { routeTool, runHere, type ToolRouter } from "./tool-routing.js";

const A = { name: "a", root: "/w/a" };
const B = { name: "b", root: "/w/b" };
/** One workspace folder `/w` with both projects, or each project as a folder of its own; `files` exist. */
const env = (files: string[] = [], o: { roots?: boolean; elements?: Record<string, string[]>; projects?: ProjectModelInfo[] } = {}): GateEnv => ({
  projects: o.projects ?? [A, B],
  folders: o.roots ? [{ name: "a", fsPath: "/w/a" }, { name: "b", fsPath: "/w/b" }] : [{ name: "w", fsPath: "/w" }],
  exists: (f) => files.includes(f),
  projectOfFile: (f) => [A, B].find((p) => f.startsWith(`${p.root}/`))?.root,
  projectsOfElement: (q) => o.elements?.[q] ?? [],
});

describe("which project a local tool acts on (D244)", () => {
  it("lets one project pass untouched", () => {
    const input = { path: "d.sysmld" };
    expect(gateProject(input, env([], { projects: [A] }))).toEqual({ ok: true, input });
  });
  it("takes the project of the file a call names, and passes its root on", () => {
    expect(gateProject({ path: "b/d.sysmld" }, env())).toMatchObject({ ok: true, project: B, input: { path: "b/d.sysmld", project: "/w/b" }, forServer: { path: "d.sysmld", project: "/w/b" } });
  });
  it("understands a path as the server's lists show it, below the project's root", () => {
    for (const roots of [false, true]) {
      const e = env(["/w/b/x/d.sysmld", "/w/a/both.sysmld", "/w/b/both.sysmld"], { roots });
      expect(gateProject({ path: "x/d.sysmld" }, e)).toMatchObject({ project: B, input: { path: "b/x/d.sysmld" }, forServer: { path: "x/d.sysmld" } });
      // With the first folder a project of its own, `both.sysmld` is also its workspace path: it must not decide.
      expect(gateProject({ path: "both.sysmld" }, e)).toMatchObject({ ok: false, text: expect.stringContaining("Several projects have a file both.sysmld.") });
      expect(gateProject({ path: "both.sysmld", project: "b" }, e)).toMatchObject({ project: B, input: { path: "b/both.sysmld" }, forServer: { path: "both.sysmld" } });
    }
  });
  it("puts a new file into the project given or the one that has the elements", () => {
    const e = env([], { roots: true, elements: { "P::X": ["/w/b"], "P::Twin": ["/w/a", "/w/b"] } });
    expect(gateProject({ path: "new.sysmld", project: "b" }, e)).toMatchObject({ input: { path: "b/new.sysmld" } });
    expect(gateProject({ path: "new.sysmld", root: "P::X" }, e)).toMatchObject({ input: { path: "b/new.sysmld", project: "/w/b" } });
    expect(gateProject({ path: "new.sysmld", root: "P::Twin" }, e).ok).toBe(false);
    expect(gateProject({ path: "new.sysmld", root: "P::Twin", elements: ["P::X"] }, e)).toMatchObject({ project: B });
    expect(gateProject({ root: "P::X" }, e)).toMatchObject({ project: B });
    expect(gateProject({ path: "b/new.sysmld", project: "a" }, e).ok).toBe(false);
  });
  it("takes the paths of a build for patterns of the project's list", () => {
    expect(gateProject({ paths: ["d*.sysmld"], project: "b" }, env(), "sysml_build_diagrams")).toMatchObject({ project: B, input: { paths: ["d*.sysmld"], project: "/w/b" } });
  });
  it("accepts a root, a folder inside it, or a name only one project has", () => {
    expect(projectNamed("/w/a", [A, B])).toBe(A);
    expect(projectNamed("/w/b/sub", [A, B])).toBe(B);
    expect(projectNamed("b", [A, B])).toBe(B);
    expect(projectNamed("b", [B, { name: "b", root: "/w/c" }])).toBeUndefined();
  });
  it("refuses a call that names no project, with the projects", () => {
    const g = gateProject({}, env());
    expect(g).toMatchObject({ ok: false, structured: { code: "project-ambiguous", projects: [A, B] } });
    expect((g as { text: string }).text).toBe("project-ambiguous: The call does not say which project it is about. Pass `project`: the root, or the name when only one has it. Open: a (/w/a), b (/w/b).");
  });
  it("refuses files of two projects, a project that disagrees with the file, and an unknown project", () => {
    expect(gateProject({ paths: ["a/p", "b/q"] }, env()).ok).toBe(false);
    expect(gateProject({ path: "a/p", project: "b" }, env()).ok).toBe(false);
    expect(gateProject({ project: "nope" }, env()).ok).toBe(false);
    expect(gateProject({ project: "a" }, env())).toMatchObject({ ok: true, project: A });
  });
  it("names the project in a result", () => {
    expect(tagResult({ text: '{"x":1}' }, A).text).toContain('"project"');
    expect(tagResult({ text: "done" }, A).text).toBe("done\nProject: a (/w/a)");
    expect(tagResult({ text: "done" }, undefined)).toEqual({ text: "done" });
  });
});

describe("routing with several projects", () => {
  const make = (over: Partial<ToolRouter> = {}) => {
    const local = vi.fn(async (n: string) => ({ text: `local ${n}` }));
    const router: ToolRouter = { request: vi.fn(), applyPlan: vi.fn(), local, trusted: () => true, projects: () => env(["/w/a/d.sysmld"]), ...over } as ToolRouter;
    return { router, local };
  };
  it("refuses a diagram write that names nothing, whatever editor is active, and runs one that names a file", async () => {
    const f = make({ activeProject: () => B });
    const refused = await routeTool("sysml_build_diagrams", {}, f.router);
    expect(refused).toMatchObject({ isError: true });
    expect(refused.text).toContain("project-ambiguous");
    expect(f.local).not.toHaveBeenCalled();
    const ok = await routeTool("sysml_layout_diagram", { path: "d.sysmld" }, f.router);
    expect(f.local).toHaveBeenCalledWith("sysml_layout_diagram", { path: "a/d.sysmld", project: "/w/a" });
    expect(ok.text).toContain("Project: a (/w/a)");
  });
  it("names the active project in the editor context and the UI state", async () => {
    const f = make({ activeProject: () => B });
    expect((await routeTool("sysml_get_editor_context", {}, f.router)).text).toContain("Project: b (/w/b)");
    expect((await routeTool("sysml_ui_state", {}, f.router)).text).toContain("Project: b");
  });
  it("changes nothing with one project", async () => {
    const f = make({ projects: () => env([], { projects: [] }), activeProject: () => B });
    expect((await routeTool("sysml_ui_state", {}, f.router)).text).toBe("local sysml_ui_state");
    expect((await routeTool("sysml_build_diagrams", {}, f.router)).text).toBe("local sysml_build_diagrams");
  });
  it("sends a server tool the path below the project, and finds the open diagram by its workspace path", async () => {
    const request = vi.fn(async () => ({ text: "{}", isError: false, structured: { created: { qualifiedName: "P::New" } }, tsPlan: { edits: [] } }));
    const applyPlan = vi.fn(async () => ({ ok: true, placed: true }));
    const f = make({ request, applyPlan, openDiagrams: () => ["a/d.sysmld"] } as unknown as Partial<ToolRouter>);
    await routeTool("sysml_create_element", { owner: "P", kind: "part def", name: "New", diagram: "d.sysmld" }, f.router);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ arguments: expect.objectContaining({ diagram: "d.sysmld", project: "/w/a" }) }));
    expect(applyPlan).toHaveBeenCalledWith(expect.anything(), { place: "a/d.sysmld", created: "P::New" });
  });
  it("gates a tool the server hands over, too", async () => {
    const f = make();
    expect((await runHere("sysml_build_diagrams", {}, f.router)).text).toContain("project-ambiguous");
    await runHere("sysml_build_diagrams", { project: "b" }, f.router);
    expect(f.local).toHaveBeenCalledWith("sysml_build_diagrams", { project: "/w/b" });
  });
  it("marks open diagrams in the list of each project; the lists match their published schema", async () => {
    const lists: Record<string, object> = { sysml_list_files: { files: [] }, sysml_get_element_tree: { nodes: [] }, sysml_validate: { problems: [] }, sysml_diagram_check: { files: [], summary: {}, ok: true, diagnostics: [] }, sysml_list_diagrams: { diagrams: [{ path: "d.sysmld" }] } };
    for (const [name, result] of Object.entries(lists)) {
      const structured = { projects: [{ project: A, result }, { project: B, result }] };
      const f = make({ request: vi.fn(async () => ({ text: JSON.stringify(structured), isError: false, structured })), openDiagrams: () => ["a/d.sysmld"] } as unknown as Partial<ToolRouter>);
      const r = await routeTool(name, {}, f.router);
      const schema = contractTools().find((t) => t.name === name)!.outputSchema;
      expect(validateSchema(r.structured, schema, name)).toEqual([]);
      if (name === "sysml_list_diagrams") expect((r.structured as { projects: { result: { diagrams: { open?: boolean }[] } }[] }).projects.map((p) => p.result.diagrams[0]!.open)).toEqual([true, undefined]);
    }
  });
  it("every tool that needs a project can be given one", () => {
    const free = (n: string) => n.startsWith("sysml_ui_") || n === "sysml_get_editor_context" || n === "sysml_guide";
    expect(contractTools().filter((t) => !free(t.name) && !("project" in ((t.inputSchema.properties ?? {}) as object))).map((t) => t.name)).toEqual([]);
  });
});
