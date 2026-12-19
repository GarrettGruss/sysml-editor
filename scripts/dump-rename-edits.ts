// Dump the TypeScript planner's rename edits for every named element of a file, as JSON:
// {"<qualified name>": ["start-end", ...] | null}. null means the planner refused. The Rust core
// compares against these (crates/sysml-core/tests/golden/rename). Usage:
// npx tsx scripts/dump-rename-edits.ts <file>
import { readFileSync } from "node:fs";
import { ModelIndex } from "../src/model/index.js";
import { planRename } from "../src/edit/rename.js";

const file = process.argv[2]!;
const uri = "file:///" + file;
const ix = new ModelIndex();
ix.setDocument(uri, readFileSync(file, "utf8"));
const out: Record<string, string[] | null> = {};
const walk = (e: import("../src/shared/model/types.js").Element) => {
  if (e.qualifiedName !== undefined && e.name !== undefined && !e.nameImplicit && e.kind !== "import" && !(e.qualifiedName in out)) {
    const p = planRename(ix, e, "Zed Name");
    out[e.qualifiedName] = p.ok ? p.edits.map((x) => `${x.range.start}-${x.range.end}`).sort() : null;
  }
  for (const m of e.members) walk(m);
};
for (const r of ix.getDocument(uri)!.model.roots) walk(r);
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
