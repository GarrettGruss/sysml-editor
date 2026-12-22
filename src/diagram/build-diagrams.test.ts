import { describe, expect, it } from "vitest";
import type { BuildPlan, BuildReport, DiagramBuildHost, DiagramService, DiagramWriteResult } from "../agent-tools/types.js";
import { buildDiagrams, buildLines } from "./build-diagrams.js";

const rep = (path: string, done: string, ok = true, problems: { code: string; message: string }[] = []): BuildReport => ({ ok, path, nodes: 4, crossings: 0, done, problems, warnings: [] });

interface Fake {
  svc: DiagramService;
  host: DiagramBuildHost;
  written: string[];
  saved: string[];
  laid: string[];
  asked: { unsaved: string[]; paths?: string[] }[];
}

/** `layouts` answers by path: a bar problem list, or "throw". */
function fake(plan: BuildPlan, layouts: Record<string, { problems: { code: string; count: number; items: string[]; message: string }[] } | "throw">, opts: { unsaved?: string[]; cancelAfter?: number; failWrite?: string } = {}): Fake {
  const f: Fake = { written: [], saved: [], laid: [], asked: [], svc: undefined as never, host: undefined as never };
  let started = 0;
  f.svc = {
    unsavedPaths: () => opts.unsaved ?? [],
    writeText: async (path: string) => {
      if (path === opts.failWrite) throw new Error("disk full");
      f.written.push(path);
    },
    saveOpen: async (path: string) => void f.saved.push(path),
    layout: async (path: string): Promise<DiagramWriteResult> => {
      f.laid.push(path);
      const l = layouts[path];
      if (l === "throw" || !l) throw new Error("the panel did not answer");
      return { applied: "file", doc: { nodes: [1, 2, 3], edges: [] } as never, sourceOf: (() => undefined) as never, path, layout: { kept: false, note: "", meetsBar: l.problems.length === 0, problems: l.problems, crossingsAfter: 2 } };
    },
  } as unknown as DiagramService;
  f.host = {
    plan: async (input) => {
      f.asked.push(input);
      return plan;
    },
    withProgress: async (run) => run(() => void started++, () => opts.cancelAfter !== undefined && started >= opts.cancelAfter),
  };
  return f;
}

describe("buildDiagrams", () => {
  it("sums the diagrams that are fine in one line and names each that is not", async () => {
    const plan: BuildPlan = {
      reports: [rep("a.sysmld", "unchanged"), rep("b.sysmld", "updated", false, [{ code: "no-layout", message: "2 nodes have no saved position." }]), rep("c.sysmld", "created", false, [{ code: "no-layout", message: "6 nodes have no saved position." }]), rep("d.sysmld", "unchanged")],
      needsLayout: ["b.sysmld", "c.sysmld"],
      files: [{ path: "b.sysmld", text: "b", created: false }, { path: "c.sysmld", text: "c", created: true }],
    };
    const f = fake(plan, { "b.sysmld": { problems: [] }, "c.sysmld": { problems: [{ code: "crossings", count: 14, items: ["x-y"], message: "14 line crossings" }] } });
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(f.written).toEqual(["b.sysmld", "c.sysmld"]);
    expect(f.laid).toEqual(["b.sysmld", "c.sysmld"]);
    expect(f.saved).toEqual(["b.sysmld", "c.sysmld"]);
    expect(a.ok).toBe(false);
    expect(a.lines).toEqual(["FAIL c.sysmld nodes=3 crossings=2 created - crossings: 14 line crossings (x-y)", "4 diagrams: 3 ok (1 unchanged, 1 laid out, 1 unchanged), 1 FAIL".replace("1 unchanged, 1 laid out, 1 unchanged", "2 unchanged, 1 laid out")]);
    expect(a.summary).toBe(a.lines[1]);
  });

  it("is ok when every diagram is fine and answers in one line", async () => {
    const plan: BuildPlan = { reports: Array.from({ length: 30 }, (_, i) => rep(`d${i}.sysmld`, "unchanged")), needsLayout: [], files: [] };
    const f = fake(plan, {});
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(a).toEqual({ ok: true, summary: "30 diagrams: 30 ok (30 unchanged), 0 FAIL", lines: ["30 diagrams: 30 ok (30 unchanged), 0 FAIL"] });
    expect(f.laid).toEqual([]);
  });

  it("goes on after a failed write or layout and reports each", async () => {
    const plan: BuildPlan = {
      reports: [rep("a.sysmld", "updated", false, [{ code: "no-layout", message: "x" }]), rep("b.sysmld", "updated", false, [{ code: "no-layout", message: "x" }]), rep("c.sysmld", "updated", false, [{ code: "no-layout", message: "x" }])],
      needsLayout: ["a.sysmld", "b.sysmld", "c.sysmld"],
      files: [{ path: "a.sysmld", text: "a", created: false }, { path: "b.sysmld", text: "b", created: false }, { path: "c.sysmld", text: "c", created: false }],
    };
    const f = fake(plan, { "b.sysmld": "throw", "c.sysmld": { problems: [] } }, { failWrite: "a.sysmld" });
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(f.laid).toEqual(["b.sysmld", "c.sysmld"]);
    expect(a.lines[0]).toBe("FAIL a.sysmld nodes=4 crossings=0 failed - write-failed: disk full");
    expect(a.lines[1]).toBe("FAIL b.sysmld nodes=4 crossings=0 failed - layout-failed: the panel did not answer");
    expect(a.lines[2]).toBe("3 diagrams: 1 ok (1 laid out), 2 FAIL");
  });

  it("passes the diagrams with unsaved changes to the plan and reports a skipped one", async () => {
    const plan: BuildPlan = { reports: [rep("u.sysmld", "skipped", false, [{ code: "skipped", message: "left alone: unsaved" }])], needsLayout: [], files: [] };
    const f = fake(plan, {}, { unsaved: ["u.sysmld"] });
    const a = await buildDiagrams(f.host, f.svc, { paths: ["u.*"], force: true }, 20);
    expect(f.asked).toEqual([{ paths: ["u.*"], force: true, unsaved: ["u.sysmld"] }]);
    expect(a.lines[0]).toBe("FAIL u.sysmld nodes=4 crossings=0 skipped - skipped: left alone: unsaved");
  });

  it("stops at a cancel and names what was not done", async () => {
    const plan: BuildPlan = {
      reports: ["a", "b", "c"].map((n) => rep(`${n}.sysmld`, "created", false, [{ code: "no-layout", message: "x" }])),
      needsLayout: ["a.sysmld", "b.sysmld", "c.sysmld"],
      files: [],
    };
    const f = fake(plan, { "a.sysmld": { problems: [] }, "b.sysmld": { problems: [] }, "c.sysmld": { problems: [] } }, { cancelAfter: 1 });
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(f.laid).toEqual(["a.sysmld"]);
    expect(a.lines[0]).toContain("FAIL b.sysmld");
    expect(a.lines[0]).toContain("cancelled");
    expect(a.lines.at(-1)).toBe("3 diagrams: 1 ok (1 created), 2 FAIL");
  });
});

describe("buildLines", () => {
  it("matches the lines of the Rust core", () => {
    expect(buildLines([rep("a", "created"), rep("b", "laid out", false, [{ code: "crossings", message: "14 crossings" }])])).toEqual(["FAIL b nodes=4 crossings=0 laid out - crossings: 14 crossings", "2 diagrams: 1 ok (1 created), 1 FAIL"]);
  });
});
