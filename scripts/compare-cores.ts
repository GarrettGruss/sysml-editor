// Nightly difference report (task 3.4, D131): the Rust core against the TypeScript core over the fixture corpus.
// Compares, per file, the diagnostics (`sysml validate --format json`, the same checks `sysml server` publishes) and the
// tree (`sysml parse --tree --format json`: top-level elements and their direct members), using the same diff code as the
// extension's compare mode (src/client/compare.ts). Everything runs locally; nothing is sent anywhere.
//
// Usage: tsx scripts/compare-cores.ts [--report DIR] [--accepted FILE] [--sysml PATH] [files...]
//   --report DIR     write DIR/compare-report.json and DIR/compare-report.md
//   --accepted FILE  accepted differences (default scripts/compare-accepted.json): {"files": {"<repo-relative path>": "reason"}}
// Exit code: 1 when a file differs that is not accepted, or when an accepted file no longer differs (the list must stay
// exact); 0 otherwise. Files where only one parser reports syntax errors count as differences too.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { computeFileProblems } from "../src/diagnostics/problems.js";
import { diffDiagnostics, diffTree, type CompareDiag, type Difference } from "../src/client/compare.js";
import { ModelIndex, loadLibrary } from "../src/model/index.js";

const root = resolve(__dirname, "..");
const libDir = join(root, "fixtures/sysml-v2-release/sysml.library");
const args = process.argv.slice(2);
const opt = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const reportDir = opt("--report");
const acceptedFile = resolve(opt("--accepted") ?? join(root, "scripts/compare-accepted.json"));
const sysml = resolve(opt("--sysml") ?? join(root, "target/release/sysml"));
const valued = new Set(["--report", "--accepted", "--sysml"]);
const given = args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1] ?? ""));

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir).sort()) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (extname(p) === ".sysml" || extname(p) === ".kerml") out.push(p);
  }
  return out;
}

let files = given.map((f) => resolve(f));
if (files.length === 0) {
  for (const sub of ["fixtures/sysml-v2-release", "fixtures/sysml-v2-models"]) if (existsSync(join(root, sub))) walk(join(root, sub), files);
  files = files.filter((f) => !f.startsWith(libDir + "/"));
}
if (files.length === 0 || !existsSync(libDir)) {
  console.error("fixtures are missing (git submodules not initialised)");
  process.exit(2);
}
if (!existsSync(sysml)) {
  console.error(`${sysml} not found: run cargo build --release -p sysml-cli`);
  process.exit(2);
}

// ---- TypeScript side
const index = new ModelIndex();
loadLibrary(index, libDir);
index.setDocument("sysml-library:///DocumentAnnotations.sysml", readFileSync(join(root, "src/requirements/DocumentAnnotations.sysml"), "utf8"));
interface Side {
  syntaxErrors: boolean;
  diags: CompareDiag[];
  names: string[];
}
const ts = new Map<string, Side>();
for (const f of files) {
  const uri = "file://" + f;
  index.setDocument(uri, readFileSync(f, "utf8"));
  const doc = index.getDocument(uri);
  const syntaxErrors = !!doc && doc.errors.length > 0;
  const diags: CompareDiag[] = syntaxErrors || !doc ? [] : computeFileProblems(index, uri).problems.map((p) => ({ line: p.line, column: p.column, endLine: p.endLine, endColumn: p.endColumn, severity: p.severity, message: p.message }));
  const names: string[] = [];
  for (const r of doc?.model.roots ?? []) {
    if (r.qualifiedName) names.push(r.qualifiedName);
    for (const m of r.members) if (m.qualifiedName) names.push(m.qualifiedName);
  }
  ts.set(f, { syntaxErrors, diags, names });
  index.removeDocument(uri);
}

// ---- Rust side
// `sysml validate` (the same checks `sysml server` publishes); --fail-on never so the exit status does not matter, no truncation.
const rustDiags = new Map<string, CompareDiag[]>();
interface RustDiag {
  code: string;
  file: string;
  severity: "error" | "warning";
  message: string;
  range: { start: { line: number; character: number }; end: { line: number; character: number } };
}
// One file per run: each file is validated alone on top of the standard library, like the TypeScript side (a joint run
// would let files resolve each other's names).
for (const f of files) {
  const r = spawnSync(sysml, ["validate", "--format", "json", "--fail-on", "never", "--workspace", root, f], { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 });
  if (r.status !== 0) {
    console.error(r.stderr);
    process.exit(2);
  }
  const diags = (JSON.parse(r.stdout) as { diagnostics: RustDiag[] }).diagnostics;
  rustDiags.set(f, diags.map((d) => ({ line: d.range.start.line, column: d.range.start.character, endLine: d.range.end.line, endColumn: d.range.end.character, severity: d.severity, message: d.message, code: d.code })));
}
interface TreeNode {
  qualifiedName?: string;
  file?: string;
  children?: TreeNode[];
}
const rustNames = new Map<string, string[]>();
for (let i = 0; i < files.length; i += 100) {
  const chunk = files.slice(i, i + 100);
  const r = spawnSync(sysml, ["--format", "json", "parse", "--tree", ...chunk], { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 });
  const out = JSON.parse(r.stdout) as { data: { tree?: TreeNode[] } };
  for (const t of out.data.tree ?? []) {
    if (!t.file) continue;
    const list = rustNames.get(t.file) ?? [];
    if (t.qualifiedName) list.push(t.qualifiedName);
    for (const c of t.children ?? []) if (c.qualifiedName) list.push(c.qualifiedName);
    rustNames.set(t.file, list);
  }
}

// ---- compare
const rel = (f: string): string => relative(root, f);
const perFile = new Map<string, Difference[]>();
for (const f of files) {
  const t = ts.get(f)!;
  const d = [...diffDiagnostics(rel(f), t.diags, rustDiags.get(f) ?? [], t.syntaxErrors)];
  if (!t.syntaxErrors) d.push(...diffTree(rel(f), t.names, rustNames.get(f) ?? []));
  if (d.length) perFile.set(rel(f), d);
}
const accepted: Record<string, string> = existsSync(acceptedFile) ? (JSON.parse(readFileSync(acceptedFile, "utf8")) as { files: Record<string, string> }).files : {};
const unaccepted = [...perFile.keys()].filter((f) => !(f in accepted));
const stale = Object.keys(accepted).filter((f) => !perFile.has(f) && files.some((x) => rel(x) === f));
const all = [...perFile.values()].flat();
const count = (area: Difference["area"]): number => all.filter((d) => d.area === area).length;

const lines = [
  "# Rust against TypeScript core: difference report",
  "",
  `- files compared: ${files.length}`,
  `- files with differences: ${perFile.size} (accepted ${perFile.size - unaccepted.length}, new ${unaccepted.length})`,
  `- differences: ${all.length} (diagnostics ${count("diagnostics")}, tree ${count("tree")})`,
  `- accepted entries that no longer differ: ${stale.length}`,
  "",
];
const section = (title: string, names: string[]): void => {
  if (!names.length) return;
  lines.push(`## ${title}`, "");
  for (const f of names) {
    lines.push(`### ${f}`, "");
    for (const d of perFile.get(f)!.slice(0, 5)) lines.push(`- [${d.area}] ${d.detail}`);
    if (perFile.get(f)!.length > 5) lines.push(`- ... and ${perFile.get(f)!.length - 5} more`);
    lines.push("");
  }
};
section("New differences", unaccepted);
if (stale.length) lines.push("## Accepted but no longer different (remove from scripts/compare-accepted.json)", "", ...stale.map((f) => `- ${f}`), "");
const acc = [...perFile.keys()].filter((f) => f in accepted);
if (acc.length) lines.push("## Accepted differences", "", ...acc.map((f) => `- ${f}: ${accepted[f]} (${perFile.get(f)!.length})`), "");
const text = lines.join("\n");
console.log(text);
if (reportDir) {
  mkdirSync(reportDir, { recursive: true });
  writeFileSync(join(reportDir, "compare-report.md"), text);
  writeFileSync(join(reportDir, "compare-report.json"), JSON.stringify({ files: files.length, filesWithDifferences: perFile.size, newFiles: unaccepted, staleAccepted: stale, differences: Object.fromEntries(perFile) }, null, 2));
}
process.exit(unaccepted.length || stale.length ? 1 : 0);
