/**
 * `sysml_build_diagrams` and "SysML: Build Diagrams" (add-layout-groups D218), steps 3 and 4 of the build and the answer. The file steps
 * (create, add and remove nodes and lines) are the Rust core's: `host.plan` returns the files to write and the diagrams that need a layout.
 * Here each file is written (a diagram open with unsaved changes is skipped and named), each diagram that needs it is laid out and saved,
 * and the answer is one line per diagram that is not ok (or that has a note) and one line for the sum of the others. A failure in one diagram does not stop
 * the others. Free of `vscode`.
 */
import type { BuildPlan, BuildReport, DiagramBuildHost, DiagramService, DiagramWriteResult } from "../agent-tools/types.js";

export interface BuildInput {
  paths?: string[];
  force?: boolean;
  replacePlaced?: boolean;
  removeSurplus?: boolean;
  /** A line for each diagram, not only for those that need attention. */
  all?: boolean;
  /** Set by a caller that holds diagrams with unsaved changes the service cannot see. */
  unsaved?: string[];
  /** The root of the project whose list is built, when several are open. */
  project?: string;
}

export interface BuildAnswer {
  ok: boolean;
  summary: string;
  lines: string[];
}

/** The last line of a build without `FAIL` that measured or knew every diagram, as `NO_FURTHER_CHECK` in `sysml-core`. */
export const NO_FURTHER_CHECK = "No further check is needed.";

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** The warnings a build tells also for a diagram that is ok, as `DiagramReport::notes` in `sysml-core`. */
const isNote = (code: string): boolean => code.startsWith("kept-") || code.startsWith("removed-") || code === "derived-line" || code === "line-not-drawn";

/** The one line of a diagram, as `DiagramReport::short` in `sysml-core`. A count of the lines as drawn says so: `sysml_diagram_check` counts the saved routes. */
export function shortLine(r: BuildReport): string {
  const what = [...r.problems, ...r.warnings.filter((w) => isNote(w.code))].map((p) => `${p.code}: ${p.message}`);
  return `${r.ok ? "ok" : "FAIL"} ${r.path} nodes=${r.nodes} crossings=${r.crossings}${r.drawn ? " (drawn)" : ""} ${r.done}${what.length ? ` - ${what.join("; ")}` : ""}`;
}

/** The answer's lines as `build_lines` in `sysml-core`: each diagram that is not ok or has a note (`all`: each diagram), then the sum of all. */
export function buildLines(reports: BuildReport[], all = false): string[] {
  const fine = reports.filter((r) => r.ok);
  const counts = new Map<string, number>();
  for (const r of fine) counts.set(r.done, (counts.get(r.done) ?? 0) + 1);
  const by = [...counts].map(([k, n]) => `${n} ${k}`).join(", ");
  const told = reports.filter((r) => all || !r.ok || r.warnings.some((w) => isNote(w.code)));
  return [...told.map(shortLine), `${reports.length} diagram${reports.length === 1 ? "" : "s"}: ${fine.length} ok${by ? ` (${by})` : ""}, ${reports.length - fine.length} FAIL`];
}

/** The path and problems of each diagram that failed, from the lines of an answer. */
export function failedDiagrams(lines: readonly string[]): { path: string; problem: string }[] {
  return lines.flatMap((l) => {
    const m = /^FAIL (.+?) nodes=\d+ crossings=\d+ (?:.*? - )?(.*)$/.exec(l);
    return m ? [{ path: m[1]!, problem: m[2]! }] : [];
  });
}

function fail(r: BuildReport, code: string, text: string, done = "failed"): void {
  r.ok = false;
  r.done = done;
  r.problems = [{ code, message: text }];
}

/** Builds run one after the other: a second one plans on what the first one saved. */
let last: Promise<unknown> = Promise.resolve();

export function buildDiagrams(host: DiagramBuildHost, svc: DiagramService, input: BuildInput, maxElements = 20): Promise<BuildAnswer> {
  const run = last.then(() => build(host, svc, input, maxElements));
  last = run.catch(() => undefined);
  return run;
}

async function build(host: DiagramBuildHost, svc: DiagramService, input: BuildInput, maxElements: number): Promise<BuildAnswer> {
  if (!svc.writeText || !svc.saveOpen || !svc.unsavedPaths) throw new Error("The diagram service cannot build diagrams.");
  const unsaved = [...new Set([...svc.unsavedPaths(), ...(input.unsaved ?? [])])];
  const { reports, files, needsLayout }: BuildPlan = await host.plan({
    ...(input.paths?.length ? { paths: input.paths } : {}),
    ...(input.force ? { force: true } : {}),
    ...(input.removeSurplus ? { removeSurplus: true } : {}),
    unsaved,
    ...(input.project !== undefined ? { project: input.project } : {}),
  });
  const fileOf = new Map(files.map((f) => [f.path, f] as const));
  const layouts = new Set(needsLayout);
  for (const r of reports) if (r.unmeasured) layouts.add(r.path);
  /** A diagram the user is at work on: what is said about its file may not hold for the diagram. */
  let unsure = reports.some((r) => unsaved.includes(r.path));
  const work = reports.filter((r) => fileOf.has(r.path) || layouts.has(r.path));
  await host.withProgress(async (report, cancelled) => {
    // One diagram after the other, its file and then its layout: a build that is cancelled or cut off leaves the rest as it was,
    // so the next build finds what is still to do.
    for (const [i, r] of work.entries()) {
      if (cancelled()) {
        fail(r, "cancelled", "the build was cancelled before this diagram was done; it was not changed", "skipped");
        continue;
      }
      report(i, work.length, r.path);
      const f = fileOf.get(r.path);
      if (f) {
        try {
          await svc.writeText!(f.path, f.text, f.created, f.source);
        } catch (e) {
          fail(r, "write-failed", message(e));
          continue;
        }
      }
      if (!layouts.has(r.path)) continue;
      if (svc.unsavedPaths!().includes(r.path)) {
        unsure = true;
        if (r.unmeasured) continue; // only measured: nothing would be written, and the user is at work on it
        fail(r, "skipped", "changed in its editor during the build and not saved; save or close it and build again", "skipped");
        continue;
      }
      try {
        const out = await svc.layout(r.path, undefined, input.force === true || r.turned === true, input.replacePlaced === true, r.maxElements ?? maxElements, { keepGood: true, ...(r.directed ? { keepDirection: true } : {}), ...(r.maxCrossings !== undefined ? { maxCrossings: r.maxCrossings } : {}) });
        await svc.saveOpen!(r.path);
        layoutDone(r, out);
      } catch (e) {
        fail(r, "layout-failed", message(e));
      }
    }
  });
  const lines = buildLines(reports, input.all === true);
  const ok = reports.every((r) => r.ok);
  const summary = lines[lines.length - 1]!;
  return { ok, summary, lines: ok && !unsure ? [...lines, NO_FURTHER_CHECK] : lines };
}

/** A problem with the items concerned; of crossings the first three are enough to see where they are. */
function withItems(p: { code: string; count: number; items: string[]; message: string }): string {
  const shown = p.items.slice(0, p.code === "crossings" ? 3 : 10);
  if (!shown.length) return p.message;
  return `${p.message} (${shown.join(", ")}${p.count > shown.length ? `, and ${p.count - shown.length} more` : ""})`;
}

/** The report of a diagram after its layout: the bar as drawn takes the place of what the core could see in the file. */
function layoutDone(r: BuildReport, out: DiagramWriteResult): void {
  const l = out.layout;
  const crossings = l?.kept ? l.crossingsBefore : l?.crossingsAfter;
  r.nodes = out.doc.nodes.filter((n) => !(out.doc.kind === "sequence" && n.ref === out.doc.root)).length;
  r.drawn = crossings !== undefined || l?.problems !== undefined;
  if (crossings !== undefined) r.crossings = crossings;
  else if (l?.problems) r.crossings = l.problems.find((p) => p.code === "crossings")?.count ?? 0;
  if (r.done !== "created" && !l?.kept && out.applied !== "none") r.done = "laid out";
  // Lines the user routed by hand that the layout kept (#1073): told as a note, with those it drew again.
  if (l?.keptRoutes || l?.redrawnRoutes) r.warnings = [...r.warnings.filter((w) => w.code !== "kept-routes"), { code: "kept-routes", message: `${l.keptRoutes ?? 0} line${l.keptRoutes === 1 ? "" : "s"} routed by hand kept, ${l.redrawnRoutes ?? 0} drawn again${l.routesCrossings || l.routesProblems ? `; the kept ones bring ${l.routesCrossings ?? 0} more crossings and ${l.routesProblems ?? 0} other problems` : ""}` }];
  // What the list asks for and the model does not have is still missing.
  const missing = r.problems.filter((p) => p.code.startsWith("missing-"));
  if (!l || l.meetsBar === undefined) r.problems = [...missing, { code: "unmeasured", message: "the layout was not measured, so the bar is not known; read the diagram with sysml_diagram_check" }];
  else {
    r.problems = [...missing, ...(l.problems ?? []).map((p) => ({ code: p.code, message: withItems(p) }))];
    if (l.problems?.length && l.placedKept) r.problems.push({ code: "placed-kept", message: `${l.placedKept} nodes the user placed by hand were left in place; replacePlaced (--replace-placed) lays them out too` });
  }
  r.ok = r.problems.length === 0;
}
