// Run the TypeScript edit planner over a corpus of operations and dump the plans as the golden
// file the Rust edit planner is compared with (crates/sysml-core/tests/golden/plan/corpus.json).
// Sources are only read (the planner never writes); offsets are converted to UTF-8 byte offsets.
// Usage: npx tsx scripts/dump-plan-edits.ts [out.json]
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ModelIndex, type Element } from "../src/model/index.js";
import { loadLibrary } from "../src/model/library.js";
import {
  planDeleteElement, planInsertMember, planRename, planSetMultiplicity, planSetShortName, planSetVisibility, type PlanResult,
} from "../src/edit/index.js";

const root = join(import.meta.dirname, "..");
const out = process.argv[2] ?? join(root, "crates/sysml-core/tests/golden/plan/corpus.json");

function sysmlFiles(dir: string): string[] {
  const r: string[] = [];
  for (const e of readdirSync(dir).sort()) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) r.push(...sysmlFiles(p));
    else if (e.endsWith(".sysml")) r.push(p);
  }
  return r;
}

interface Workspace {
  name: string;
  files: string[];
}

const workspaces: Workspace[] = [];
const examples = sysmlFiles(join(root, "fixtures/sysml-v2-release/sysml/src/examples")).filter((f) => {
  const lines = readFileSync(f, "utf8").split("\n").length;
  return lines >= 30 && lines <= 400;
});
const stride = Math.max(1, Math.floor(examples.length / 28));
for (let i = 0; i < examples.length && workspaces.length < 28; i += stride) workspaces.push({ name: relative(root, examples[i]!), files: [examples[i]!] });
for (const d of ["requirements", "dodaf-example", "run12", "run13", "dodaf-run6"]) {
  const files = sysmlFiles(join(root, "test/fixtures", d)).slice(0, 6);
  if (files.length) workspaces.push({ name: `test/fixtures/${d}`, files });
}

const bytes = (text: string, off: number) => (/^[\x00-\x7f]*$/.test(text) ? off : Buffer.byteLength(text.slice(0, off)));

function walk(e: Element, f: (e: Element) => void) {
  f(e);
  e.members.forEach((m) => walk(m, f));
}

/** Evenly spaced pick of at most n items. */
function pick<T>(xs: T[], n: number): T[] {
  if (xs.length <= n) return xs;
  return Array.from({ length: n }, (_, i) => xs[Math.floor((i * xs.length) / n)]!);
}

const corpus: unknown[] = [];
for (const ws of workspaces) {
  const ix = new ModelIndex();
  loadLibrary(ix, join(root, "fixtures/sysml-v2-release/sysml.library")); // as the extension does
  const texts = new Map<string, string>();
  const uriOf = (f: string) => "file:///ws/" + relative(root, f);
  for (const f of ws.files) {
    const t = readFileSync(f, "utf8");
    texts.set(uriOf(f), t);
    ix.setDocument(uriOf(f), t);
  }
  if ([...texts.keys()].some((u) => ix.getDocument(u)!.errors.length > 0)) continue;
  // Elements in document order with their qualified-name occurrence index.
  const all: { el: Element; ref: { uri: string; qn: string; nth: number } }[] = [];
  for (const [uri] of texts) {
    const seen = new Map<string, number>();
    for (const r of ix.getDocument(uri)!.model.roots)
      walk(r, (el) => {
        if (el.qualifiedName === undefined) return;
        const nth = seen.get(el.qualifiedName) ?? 0;
        seen.set(el.qualifiedName, nth + 1);
        all.push({ el, ref: { uri, qn: el.qualifiedName, nth } });
      });
  }
  const named = all.filter((x) => x.el.name !== undefined && x.el.kind !== "import");
  const record = (op: string, target: (typeof all)[number], args: Record<string, unknown>, run: () => PlanResult) => {
    const r = run();
    const entry: Record<string, unknown> = { workspace: ws.name, op, target: target.ref, args };
    if (r.ok) {
      entry.ok = true;
      entry.edits = r.edits
        .map((e) => ({ uri: e.uri, start: bytes(texts.get(e.uri)!, e.range.start), end: bytes(texts.get(e.uri)!, e.range.end), newText: e.newText }))
        .sort((a, b) => (a.uri < b.uri ? -1 : a.uri > b.uri ? 1 : a.start - b.start || a.end - b.end));
      entry.unjudged = r.unjudged?.count ?? 0;
      entry.remaining = r.remainingReferences ? { count: r.remainingReferences.count, unjudged: r.remainingReferences.unjudged ?? 0 } : null;
    } else {
      entry.ok = false;
      entry.reason = r.reason;
    }
    corpus.push(entry);
  };
  const fresh = (t: (typeof all)[number]) => ix.findByQualifiedName(t.ref.qn).filter((e) => e.uri === t.ref.uri)[t.ref.nth]!;
  for (const t of pick(named, 8)) record("rename", t, { newName: `${t.el.name}Renamed` }, () => planRename(ix, fresh(t), `${t.el.name}Renamed`));
  for (const t of pick(named.filter((x) => x.el.name!.includes(" ") || /^[A-Z]/.test(x.el.name!)), 3)) record("rename", t, { newName: "New Name" }, () => planRename(ix, fresh(t), "New Name"));
  for (const t of pick(named, 8)) record("delete", t, {}, () => planDeleteElement(ix, fresh(t)));
  const owners = all.filter((x) => ["package", "part def", "part", "item def", "port def", "action def", "requirement def", "attribute def"].includes(x.el.kind));
  pick(owners, 8).forEach((t, i) => {
    const position = i % 2 === 0 ? "end" : "start";
    record("create", t, { kind: "part", name: `zzNew${i}`, position }, () => planInsertMember(ix, fresh(t), { kind: "part", name: `zzNew${i}` }, position));
    if (i % 3 === 0) record("create", t, { kind: "attribute", name: `zzAttr${i}`, type: "Real", multiplicity: "0..1", position }, () => planInsertMember(ix, fresh(t), { kind: "attribute", name: `zzAttr${i}`, type: "Real", multiplicity: "0..1" }, position));
    if (i % 3 === 1) record("create", t, { decl: `part zzDecl${i};`, position }, () => planInsertMember(ix, fresh(t), `part zzDecl${i};`, position));
  });
  const usages = named.filter((x) => x.el.isUsage);
  for (const t of pick(usages, 6)) {
    record("setShortName", t, { shortName: "zz1" }, () => planSetShortName(ix, fresh(t), "zz1"));
    record("setMultiplicity", t, { multiplicity: "0..1" }, () => planSetMultiplicity(ix, fresh(t), "0..1"));
  }
  for (const t of pick(named.filter((x) => x.el.shortName !== undefined), 4)) record("setShortName", t, { shortName: null }, () => planSetShortName(ix, fresh(t), undefined));
  for (const t of pick(usages.filter((x) => x.el.multiplicity !== undefined), 4)) record("setMultiplicity", t, { multiplicity: null }, () => planSetMultiplicity(ix, fresh(t), undefined));
  for (const t of pick(named.filter((x) => x.el.owner), 6)) record("setVisibility", t, { visibility: "private" }, () => planSetVisibility(ix, fresh(t), "private"));
  for (const t of pick(named.filter((x) => x.el.visibility), 3)) record("setVisibility", t, { visibility: null }, () => planSetVisibility(ix, fresh(t), undefined));
}

const workspaceFiles: Record<string, string[]> = {};
for (const w of workspaces) workspaceFiles[w.name] = w.files.map((f) => relative(root, f));
writeFileSync(out, JSON.stringify({ workspaces: workspaceFiles, cases: corpus }) + "\n");
console.log(`wrote ${corpus.length} cases to ${out}`);
