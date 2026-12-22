/**
 * `sysml_build_diagrams` and "SysML: Build Diagrams" (add-layout-groups D218), steps 3 and 4 of the build and the answer. The file steps
 * (create, add and remove nodes and lines) are the Rust core's: `host.plan` returns the files to write and the diagrams that need a layout.
 * Here each file is written (a diagram open with unsaved changes is skipped and named), each diagram that needs it is laid out and saved,
 * and the answer is one line per diagram that is not ok and one line for the sum of the others. A failure in one diagram does not stop
 * the others. Free of `vscode`.
 */
import type { BuildPlan, BuildReport, DiagramBuildHost, DiagramService } from "../agent-tools/types.js";

export interface BuildInput {
  paths?: string[];
  force?: boolean;
  replacePlaced?: boolean;
  removeSurplus?: boolean;
  /** Set by a caller that holds diagrams with unsaved changes the service cannot see. */
  unsaved?: string[];
}

export interface BuildAnswer {
  ok: boolean;
  summary: string;
  lines: string[];
  needsLayout?: string[];
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** The one line of a diagram, as `DiagramReport::short` in `sysml-core`. */
export function shortLine(r: BuildReport): string {
  const head = `${r.ok ? "ok" : "FAIL"} ${r.path} nodes=${r.nodes} crossings=${r.crossings} ${r.done}`;
  return r.ok ? head : `${head} - ${r.problems.map((p) => `${p.code}: ${p.message}`).join("; ")}`;
}

/** The answer's lines as `build_lines` in `sysml-core`: each diagram that is not ok, then the sum of all. */
export function buildLines(reports: BuildReport[]): string[] {
  const fine = reports.filter((r) => r.ok);
  const counts = new Map<string, number>();
  for (const r of fine) counts.set(r.done, (counts.get(r.done) ?? 0) + 1);
  const by = [...counts].map(([k, n]) => `${n} ${k}`).join(", ");
  return [...reports.filter((r) => !r.ok).map(shortLine), `${reports.length} diagrams: ${fine.length} ok${by ? ` (${by})` : ""}, ${reports.length - fine.length} FAIL`];
}

function fail(r: BuildReport, code: string, text: string): void {
  r.ok = false;
  r.done = "failed";
  r.problems = [{ code, message: text }];
}

export async function buildDiagrams(host: DiagramBuildHost, svc: DiagramService, input: BuildInput, maxElements = 20): Promise<BuildAnswer> {
  if (!svc.writeText || !svc.saveOpen || !svc.unsavedPaths) throw new Error("The diagram service cannot build diagrams.");
  const unsaved = [...new Set([...svc.unsavedPaths(), ...(input.unsaved ?? [])])];
  const plan: BuildPlan = await host.plan({
    ...(input.paths ? { paths: input.paths } : {}),
    ...(input.force ? { force: true } : {}),
    ...(input.removeSurplus ? { removeSurplus: true } : {}),
    unsaved,
  });
  const reports = plan.reports;
  const of = (path: string): BuildReport | undefined => reports.find((r) => r.path === path);
  const lines = await host.withProgress(async (report, cancelled) => {
    const total = plan.files.length + plan.needsLayout.length;
    let done = 0;
    const step = (path: string): void => report(done++, total, path);
    const skip = (r: BuildReport | undefined): void => {
      if (!r) return;
      r.ok = false;
      r.done = "skipped";
      r.problems = [{ code: "cancelled", message: "the build was cancelled before this diagram was done" }];
    };
    // The files first, so each layout reads what the file steps wrote.
    const written = new Set<string>();
    for (const f of plan.files) {
      const r = of(f.path);
      if (cancelled()) {
        skip(r);
        continue;
      }
      step(f.path);
      try {
        await svc.writeText!(f.path, f.text, f.created);
        written.add(f.path);
      } catch (e) {
        if (r) fail(r, "write-failed", message(e));
      }
    }
    for (const path of plan.needsLayout) {
      const r = of(path);
      if (!r || r.done === "failed") continue;
      if (cancelled()) {
        skip(r);
        continue;
      }
      step(path);
      try {
        const out = await svc.layout(path, undefined, input.force === true, input.replacePlaced === true, maxElements);
        await svc.saveOpen!(path);
        const l = out.layout;
        r.nodes = out.doc.nodes.length;
        if (l?.crossingsAfter !== undefined) r.crossings = l.crossingsAfter;
        else if (l?.problems) r.crossings = l.problems.find((p) => p.code === "crossings")?.count ?? 0;
        if (r.done !== "created") r.done = "laid out";
        if (!l || l.meetsBar === undefined) r.problems = [{ code: "unmeasured", message: "the layout was not measured, so the bar is not known; read the diagram with sysml_diagram_check" }];
        else r.problems = (l.problems ?? []).map((p) => ({ code: p.code, message: `${p.message}${p.items.length ? ` (${p.items.join(", ")})` : ""}` }));
        r.ok = r.problems.length === 0;
      } catch (e) {
        fail(r, "layout-failed", message(e));
      }
    }
    return buildLines(reports);
  });
  return { ok: reports.every((r) => r.ok), summary: lines[lines.length - 1]!, lines };
}
