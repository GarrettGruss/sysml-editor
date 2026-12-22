import { describe, expect, it } from "vitest";
import type { BuildPlan, BuildReport, DiagramBuildHost, DiagramService, DiagramWriteResult, LayoutOptions } from "../agent-tools/types.js";
import { buildDiagrams, buildLines, failedDiagrams } from "./build-diagrams.js";

const rep = (path: string, done: string, ok = true, problems: { code: string; message: string }[] = []): BuildReport => ({ ok, path, nodes: 4, crossings: 0, done, problems, warnings: [] });

interface Fake {
  svc: DiagramService;
  host: DiagramBuildHost;
  written: string[];
  saved: string[];
  laid: string[];
  /** Writes and layouts in the order they ran. */
  order: string[];
  limits: (number | undefined)[];
  asked: { unsaved: string[]; paths?: string[] }[];
}

/** `layouts` answers by path: a bar problem list, or "throw". */
function fake(plan: BuildPlan, layouts: Record<string, { problems: { code: string; count: number; items: string[]; message: string }[] } | "throw">, opts: { unsaved?: string[]; cancelAfter?: number; failWrite?: string; /** Changed by the user once its file was written. */ editedAfter?: string } = {}): Fake {
  const f: Fake = { written: [], saved: [], laid: [], order: [], limits: [], asked: [], svc: undefined as never, host: undefined as never };
  let started = 0;
  f.svc = {
    unsavedPaths: () => [...(opts.unsaved ?? []), ...(opts.editedAfter && f.written.includes(opts.editedAfter) ? [opts.editedAfter] : [])],
    writeText: async (path: string) => {
      if (path === opts.failWrite) throw new Error("disk full");
      f.written.push(path);
      f.order.push(`write ${path}`);
    },
    saveOpen: async (path: string) => void f.saved.push(path),
    layout: async (path: string, _d?: unknown, _f?: boolean, _r?: boolean, _m?: number, opts?: LayoutOptions): Promise<DiagramWriteResult> => {
      f.laid.push(path);
      f.order.push(`layout ${path}`);
      f.limits.push(opts?.maxCrossings);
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
    expect(a.lines).toEqual(["FAIL c.sysmld nodes=3 crossings=2 (drawn) created - crossings: 14 line crossings (x-y, and 13 more)", "4 diagrams: 3 ok (1 unchanged, 1 laid out, 1 unchanged), 1 FAIL".replace("1 unchanged, 1 laid out, 1 unchanged", "2 unchanged, 1 laid out")]);
    expect(a.summary).toBe(a.lines[1]);
  });

  it("is ok when every diagram is fine and answers in one line", async () => {
    const plan: BuildPlan = { reports: Array.from({ length: 30 }, (_, i) => rep(`d${i}.sysmld`, "unchanged")), needsLayout: [], files: [] };
    const f = fake(plan, {});
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(a).toEqual({ ok: true, summary: "30 diagrams: 30 ok (30 unchanged), 0 FAIL", lines: ["30 diagrams: 30 ok (30 unchanged), 0 FAIL", "No further check is needed."] });
    expect(f.laid).toEqual([]);
  });

  it("tells the routes a build renewed and ends a clean answer with the sentence", async () => {
    const r = rep("a.sysmld", "updated");
    r.warnings = [{ code: "removed-stale-route", message: "routes renewed (e12)" }];
    const f = fake({ reports: [r], needsLayout: [], files: [{ path: "a.sysmld", text: "a", created: false }] }, {});
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(a.lines).toEqual(["ok a.sysmld nodes=4 crossings=0 updated - removed-stale-route: routes renewed (e12)", "1 diagram: 1 ok (1 updated), 0 FAIL", "No further check is needed."]);
    expect(a.summary).toBe("1 diagram: 1 ok (1 updated), 0 FAIL");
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
    expect(a.lines[0]).toContain("skipped");
    expect(a.lines.at(-1)).toBe("3 diagrams: 1 ok (1 created), 2 FAIL");
  });
});

describe("buildDiagrams, safety", () => {
  const noLayout = [{ code: "no-layout", message: "x" }];
  const two = (): BuildPlan => ({ reports: ["a", "b"].map((n) => rep(`${n}.sysmld`, "created", false, [...noLayout])), needsLayout: ["a.sysmld", "b.sysmld"], files: ["a", "b"].map((n) => ({ path: `${n}.sysmld`, text: n, created: true })) });
  const fine = { "a.sysmld": { problems: [] }, "b.sysmld": { problems: [] } };

  it("finishes one diagram before it writes the next, so a cancelled build leaves the rest untouched", async () => {
    const f = fake(two(), fine, { cancelAfter: 1 });
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(f.order).toEqual(["write a.sysmld", "layout a.sysmld"]);
    expect(a.summary).toBe("2 diagrams: 1 ok (1 created), 1 FAIL");
  });

  it("runs two builds one after the other", async () => {
    const f = fake(two(), fine), g = fake(two(), fine);
    g.order = f.order;
    await Promise.all([buildDiagrams(f.host, f.svc, {}), buildDiagrams(g.host, g.svc, {})]);
    expect(f.order.slice(0, 4)).toEqual(["write a.sysmld", "layout a.sysmld", "write b.sysmld", "layout b.sysmld"]);
    expect(f.order).toHaveLength(8);
  });

  it("does not lay out or save a diagram that the user changed during the build", async () => {
    const f = fake(two(), fine, { editedAfter: "a.sysmld" });
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(f.laid).toEqual(["b.sysmld"]);
    expect(f.saved).toEqual(["b.sysmld"]);
    expect(a.lines[0]).toContain("FAIL a.sysmld nodes=4 crossings=0 skipped - skipped: changed in its editor");
  });

  it("keeps what the list asks for and the model lacks as a problem after a good layout, and passes the limit of the entry", async () => {
    const plan = two();
    plan.reports[0]!.problems.push({ code: "missing-line", message: "1 line of `lines` not drawn" });
    plan.reports[1]!.maxCrossings = 3;
    const f = fake(plan, fine);
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(a.lines).toEqual(["FAIL a.sysmld nodes=3 crossings=2 (drawn) created - missing-line: 1 line of `lines` not drawn", "2 diagrams: 1 ok (1 created), 1 FAIL"]);
    expect(f.limits).toEqual([undefined, 3]);
  });
});

describe("buildDiagrams, unmeasured", () => {
  it("measures a diagram with a line that has no saved route, and leaves a good one unchanged", async () => {
    const plan: BuildPlan = { reports: [{ ...rep("old.sysmld", "unchanged"), unmeasured: true }, rep("new.sysmld", "unchanged")], needsLayout: [], files: [] };
    const f = fake(plan, { "old.sysmld": { problems: [] } });
    const real = f.svc.layout.bind(f.svc);
    f.svc.layout = async (...a) => { const r = await real(...a); return { ...r, applied: "none", layout: { ...r.layout!, kept: true, crossingsBefore: 1 } }; };
    const a = await buildDiagrams(f.host, f.svc, { all: true });
    expect(f.laid).toEqual(["old.sysmld"]);
    expect(a.lines).toEqual(["ok old.sysmld nodes=3 crossings=1 (drawn) unchanged", "ok new.sysmld nodes=4 crossings=0 unchanged", "2 diagrams: 2 ok (2 unchanged), 0 FAIL", "No further check is needed."]);
  });
});

describe("buildDiagrams, the sentence that no check is needed", () => {
  it("is not there for a diagram with unsaved changes that was only to be measured", async () => {
    const plan: BuildPlan = { reports: [{ ...rep("a.sysmld", "unchanged"), unmeasured: true }], needsLayout: [], files: [] };
    const a = await buildDiagrams(fake(plan, {}, { unsaved: ["a.sysmld"] }).host, fake(plan, {}, { unsaved: ["a.sysmld"] }).svc, {});
    expect(a.lines).toEqual(["1 diagram: 1 ok (1 unchanged), 0 FAIL"]);
  });

  it("is not there for a diagram whose file is fine but that has unsaved changes, nor for one edited after its write", async () => {
    const f = fake({ reports: [rep("a.sysmld", "unchanged")], needsLayout: [], files: [] }, {}, { unsaved: ["a.sysmld"] });
    expect((await buildDiagrams(f.host, f.svc, {})).lines).toEqual(["1 diagram: 1 ok (1 unchanged), 0 FAIL"]);
    const g = fake({ reports: [{ ...rep("b.sysmld", "updated"), unmeasured: true }], needsLayout: [], files: [{ path: "b.sysmld", text: "b", created: false }] }, {}, { editedAfter: "b.sysmld" });
    expect((await buildDiagrams(g.host, g.svc, {})).lines).toEqual(["1 diagram: 1 ok (1 updated), 0 FAIL"]);
  });

  it("measures a diagram whose stale route was dropped, and says FAIL when the new drawing misses the bar", async () => {
    const plan: BuildPlan = { reports: [{ ...rep("a.sysmld", "updated"), unmeasured: true }], needsLayout: [], files: [{ path: "a.sysmld", text: "a", created: false }] };
    const f = fake(plan, { "a.sysmld": { problems: [{ code: "crossings", count: 14, items: [], message: "14 line crossings" }] } });
    const a = await buildDiagrams(f.host, f.svc, {});
    expect(f.order).toEqual(["write a.sysmld", "layout a.sysmld"]);
    expect(a.ok).toBe(false);
    expect(a.lines).not.toContain("No further check is needed.");
  });
});

describe("failedDiagrams", () => {
  it("reads the path and the problems of the lines that failed", () => {
    expect(failedDiagrams(["FAIL my dir/a.sysmld nodes=4 crossings=14 (drawn) laid out - crossings: 14 line crossings (a -> b x c - d)", "ok b.sysmld nodes=1 crossings=0 updated - kept-node: P::X", "2 diagrams: 1 ok (1 updated), 1 FAIL"])).toEqual([{ path: "my dir/a.sysmld", problem: "crossings: 14 line crossings (a -> b x c - d)" }]);
  });
});

describe("buildLines", () => {
  it("tells what was kept in a diagram that is ok, and each diagram when asked", () => {
    const kept = { ...rep("a", "updated"), warnings: [{ code: "kept-node", message: "1 node kept: P::X" }, { code: "too-many-elements", message: "for check" }] };
    expect(buildLines([kept])).toEqual(["ok a nodes=4 crossings=0 updated - kept-node: 1 node kept: P::X", "1 diagram: 1 ok (1 updated), 0 FAIL"]);
    expect(buildLines([rep("a", "unchanged"), rep("b", "unchanged")], true)).toHaveLength(3);
  });

  it("matches the lines of the Rust core", () => {
    expect(buildLines([rep("a", "created"), rep("b", "laid out", false, [{ code: "crossings", message: "14 crossings" }])])).toEqual(["FAIL b nodes=4 crossings=0 laid out - crossings: 14 crossings", "2 diagrams: 1 ok (1 created), 1 FAIL"]);
  });
});
