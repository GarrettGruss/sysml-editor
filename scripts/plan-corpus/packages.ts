// Corpus cases of the package operations: exportPackage, importPackage, findReplace (the plan) and
// previewFindReplace (the list of items, stored as a result). All come from the hand-written workspace
// test/fixtures/plan-packages (two files, so references cross files).
import { planExportPackage, planImportPackage, planFindReplace, previewFindReplace, type FindReplaceOptions, type PlanResult } from "../../src/edit/index.js";
import type { Ctx, E } from "./ctx.js";

export function packageCases(c: Ctx): void {
  if (![...c.texts.keys()].some((u) => u.includes("test/fixtures/plan-packages"))) return;
  const q = (qn: string): E => c.all.find((x) => x.ref.qn === qn && x.ref.nth === 0)!;
  const safe = (run: () => PlanResult): (() => PlanResult) => () => {
    try {
      return run();
    } catch (e) {
      return { ok: false, reason: `threw ${String(e)}` };
    }
  };
  const target = (name: string) => `file:///ws/test/fixtures/plan-packages/exported/${name}.sysml`;

  // exportPackage: moves and copies, nested and top-level, and the refusals.
  const exp = (qn: string, uri: string, mode?: "move" | "copy") => {
    const t = q(qn);
    const args = { targetUri: uri, ...(mode ? { mode } : {}) };
    c.rec("exportPackage", t, args, safe(() => planExportPackage(c.ix, c.fresh(t), { targetUri: uri, ...(mode ? { mode } : {}) })));
    c.recD("exportPackage", t, args, safe(() => planExportPackage(c.ix, c.fresh(t), { targetUri: uri, ...(mode ? { mode } : {}), diagrams: c.diagrams })));
  };
  exp("Fleet::Assemblies", target("Assemblies"));
  exp("Fleet::Assemblies", target("AssembliesCopy"), "copy");
  exp("Fleet::Tools", target("Tools"));
  exp("Fleet::Tools", target("ToolsCopy"), "copy");
  exp("Fleet::Config", target("Config"), "move");
  exp("Fleet::Config::Deep", target("Deep"));
  exp("Plant", target("Plant"));
  exp("Plant::Annex", target("Annex"));
  exp("Fleet", target("FleetCopy"), "copy");
  exp("Fleet::Standalone", target("Standalone"));
  exp("Fleet::Vehicle", target("Vehicle"));
  exp("Fleet::Assemblies", "file:///ws/test/fixtures/plan-packages/plant.sysml");
  exp("Fleet::Assemblies", target("NotSysml").replace(".sysml", ".txt"));
  exp("Fleet", target("Fleet"));

  // importPackage
  const imp = (owner: string, tgt: string) => {
    const o = q(owner);
    const t = q(tgt);
    c.rec("importPackage", o, { targetRef: t.ref }, safe(() => planImportPackage(c.ix, c.fresh(o), c.freshRef(t.ref))));
  };
  imp("Plant", "Fleet::Assemblies");
  imp("Plant::Annex", "Fleet::Config");
  imp("Fleet::Standalone", "Fleet::Assemblies");
  imp("Plant", "Fleet");
  imp("Plant", "Plant");
  imp("Plant", "Fleet::Vehicle");
  imp("Fleet::Vehicle", "Fleet::Assemblies");

  // findReplace and its preview
  const fr = (o: FindReplaceOptions, withOnly = false) => {
    const t = q("Fleet");
    const only = withOnly ? (() => {
      const p = previewFindReplace(c.ix, o);
      return p.ok ? p.items.slice(1, 3).map((i) => i.id) : [];
    })() : undefined;
    const args = { ...o, ...(only ? { only } : {}) };
    c.rec("findReplace", t, args, safe(() => planFindReplace(c.ix, o, only ? { only: new Set(only) } : {})));
    c.recD("findReplace", t, args, safe(() => planFindReplace(c.ix, o, { ...(only ? { only: new Set(only) } : {}), diagrams: c.diagrams })));
  };
  const pv = (o: FindReplaceOptions) => c.recResult("previewFindReplace", q("Fleet"), o as unknown as Record<string, unknown>, previewFindReplace(c.ix, o));
  fr({ find: "Wheel", replace: "Tire" });
  fr({ find: "wheel", replace: "Tire", matchCase: true });
  fr({ find: "Engine", replace: "Motor", wholeWord: true });
  fr({ find: "Engine", replace: "Wheel" });
  fr({ find: "Vehicle", replace: "Craft", scope: "both" });
  fr({ find: "Wheel", replace: "Tyre", scope: "documentation" });
  fr({ find: "Engine", replace: "Motor", scope: "both" }, true);
  fr({ find: "Wheel", replace: "Tire" }, true);
  fr({ find: "Fleet", replace: "Cars" });
  fr({ find: "Hammer", replace: "Mallet" });
  fr({ find: "Assemblies", replace: "Pieces" });
  fr({ find: "zzNothing", replace: "x" });
  fr({ find: "", replace: "x" });
  fr({ find: "Wheel", replace: "a\nb" });
  fr({ find: "Standalone", replace: "Alone2" });
  fr({ find: "Real", replace: "Real2" });
  pv({ find: "Wheel", replace: "Tire" });
  pv({ find: "Hammer", replace: "Mallet", scope: "both" });
  pv({ find: "Vehicle", replace: "Craft", scope: "documentation" });
  pv({ find: "Engine", replace: "Wheel" });
  pv({ find: "wheel", replace: "Tire", matchCase: true });
  pv({ find: "Real", replace: "Real2" });
  pv({ find: "", replace: "x" });
}
