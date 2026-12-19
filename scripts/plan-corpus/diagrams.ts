// Corpus cases that keep diagram files (.sysmld version 1) in step with model edits: rename, nest (the
// diagram change the service applies after planNest, `nestChange`) and the delete impact with diagram
// node counts. Only workspaces that have diagram files loaded (run12, run13, plan-packages) take part;
// export and find-replace diagram cases live in packages.ts.
import { planNest, planRename, planDeleteImpact, nestProblem, type PlanOk, type PlanResult } from "../../src/edit/index.js";
import { nestChange } from "../../src/model-service/diagram-changes.js";
import { serializeDiagram } from "../../src/shared/diagram-format.js";
import { sourceOf } from "../../src/edit/hash.js";
import type { Element } from "../../src/shared/model/types.js";
import type { Ctx } from "./ctx.js";

export function diagramCases(c: Ctx): void {
  if (!c.diagrams.length) return;
  const el = (t: Ctx["named"][number]) => c.fresh(t);

  // rename with the diagrams loaded
  for (const t of c.choose(c.named, 16, c.wsi)) c.recD("rename", t, { newName: `${t.el.name}Renamed` }, () => planRename(c.ix, el(t), `${t.el.name}Renamed`, { diagrams: c.diagrams }), 16);
  for (const t of c.choose(c.named.filter((x) => /^[A-Z]/.test(x.el.name!)), 4, c.wsi + 1)) c.recD("rename", t, { newName: "New Name" }, () => planRename(c.ix, el(t), "New Name", { diagrams: c.diagrams }), 24);

  // nest with the diagrams loaded: the plan, plus what the diagram change makes of every diagram file
  const fam = (e: Element) => (e.kind === "part" || e.kind === "action" || e.kind === "state" ? e.kind : undefined);
  const fams = c.named.filter((x) => x.el.isUsage && fam(x.el) !== undefined && x.el.owner);
  const run = (t: Ctx["named"][number], target: Ctx["named"][number]): PlanResult => {
    const r = planNest(c.ix, el(t), c.freshRef(target.ref));
    if (!r.ok || !r.nest?.newQn) return r;
    const owner = c.freshRef(target.ref);
    const change = nestChange(r.nest.oldQn, r.nest.newQn, owner.qualifiedName ?? "", r.nest.endsChanges, "x");
    const updates: NonNullable<PlanOk["diagramUpdates"]> = [];
    const sources: NonNullable<PlanOk["sources"]> = [];
    const skipped: string[] = [];
    for (const d of c.diagrams) {
      if (!d.doc) {
        skipped.push(d.uri);
        continue;
      }
      const next = change.apply(d.doc, { uri: d.uri, sourceOf: () => undefined as never });
      if (next === d.doc) continue;
      updates.push({ uri: d.uri, text: serializeDiagram(next) });
      sources.push(sourceOf(d.uri, d.text!));
    }
    return { ...r, ...(updates.length ? { diagramUpdates: updates } : {}), ...(skipped.length ? { skippedDiagrams: skipped } : {}), sources: [...sources, ...(r.sources ?? [])] };
  };
  for (const t of fams) {
    const target = c.named.find((x) => x.el !== t.el && x.el !== t.el.owner && fam(x.el) === fam(t.el) && !nestProblem(t.el, x.el));
    if (target) c.recD("nest", t, { ownerRef: target.ref }, () => run(t, target), 14);
  }

  // delete impact with the diagram node counts
  for (const t of c.choose(c.named, 10, c.wsi)) c.recResultD("deleteImpact", t, {}, planDeleteImpact(c.ix, el(t), c.diagrams));
}
