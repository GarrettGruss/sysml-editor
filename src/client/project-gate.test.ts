import { describe, expect, it, vi } from "vitest";
import { gateProject, projectNamed, tagResult } from "./project-gate.js";
import { routeTool, type ToolRouter } from "./tool-routing.js";

const A = { name: "a", root: "/w/a" };
const B = { name: "b", root: "/w/b" };
const env = (extra: Record<string, string> = {}) => ({
  projects: [A, B],
  projectOfPath: (p: string) => extra[p],
});

describe("which project a local tool acts on (D244)", () => {
  it("lets one project pass untouched", () => {
    const input = { path: "d.sysmld" };
    expect(gateProject(input, { projects: [A], projectOfPath: () => undefined })).toEqual({ ok: true, input });
  });
  it("takes the project of the file a call names, and passes its root on", () => {
    const g = gateProject({ path: "x/d.sysmld" }, env({ "x/d.sysmld": "/w/b" }));
    expect(g).toMatchObject({ ok: true, project: B, input: { path: "x/d.sysmld", project: "/w/b" } });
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
    expect(gateProject({ paths: ["p", "q"] }, env({ p: "/w/a", q: "/w/b" })).ok).toBe(false);
    expect(gateProject({ path: "p", project: "b" }, env({ p: "/w/a" })).ok).toBe(false);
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
    const router: ToolRouter = { request: vi.fn(), applyPlan: vi.fn(), local, trusted: () => true, projects: () => env({ "d.sysmld": "/w/a" }), ...over } as ToolRouter;
    return { router, local };
  };
  it("refuses a diagram write that names nothing, and runs one that names a file", async () => {
    const f = make();
    const refused = await routeTool("sysml_build_diagrams", {}, f.router);
    expect(refused).toMatchObject({ isError: true });
    expect(refused.text).toContain("project-ambiguous");
    expect(f.local).not.toHaveBeenCalled();
    const ok = await routeTool("sysml_layout_diagram", { path: "d.sysmld" }, f.router);
    expect(f.local).toHaveBeenCalledWith("sysml_layout_diagram", { path: "d.sysmld", project: "/w/a" });
    expect(ok.text).toContain("Project: a (/w/a)");
  });
  it("names the active project in the editor context and the UI state", async () => {
    const f = make({ activeProject: () => B });
    expect((await routeTool("sysml_get_editor_context", {}, f.router)).text).toContain("Project: b (/w/b)");
    expect((await routeTool("sysml_ui_state", {}, f.router)).text).toContain("Project: b");
  });
  it("changes nothing with one project", async () => {
    const f = make({ projects: () => ({ projects: [], projectOfPath: () => undefined }), activeProject: () => B });
    expect((await routeTool("sysml_ui_state", {}, f.router)).text).toBe("local sysml_ui_state");
    expect((await routeTool("sysml_build_diagrams", {}, f.router)).text).toBe("local sysml_build_diagrams");
  });
});
