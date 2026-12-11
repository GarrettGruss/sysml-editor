// Compare the diagnostics of the Rust core (crates/sysml-core, example `diagnostics`) with the
// TypeScript validator over the fixture corpus (task 1.5, #494).
// Usage: tsx scripts/compare-diagnostics.ts [--examples N] [--list] [files...]
// Every file is validated alone on top of the standard library. Syntax-error messages differ by
// design (ANTLR vs the hand-written parser), so only files that both parsers accept are compared
// by diagnostic; files where one parser accepts and the other does not are counted separately.
// Exit code 0 always: this reports, the cargo test gates.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { computeFileProblems } from "../src/diagnostics/problems.js";
import { ModelIndex, loadLibrary } from "../src/model/index.js";

const root = resolve(__dirname, "..");
const libDir = join(root, "fixtures/sysml-v2-release/sysml.library");

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir).sort()) {
    const p = join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (extname(p) === ".sysml" || extname(p) === ".kerml") out.push(p);
  }
  return out;
}

interface Diag {
  code: string;
  severity: string;
  message: string;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
}

const args = process.argv.slice(2);
const exIdx = args.indexOf("--examples");
const maxExamples = exIdx >= 0 ? Number(args[exIdx + 1]) : 3;
const list = args.includes("--list");
const given = args.filter((a, i) => !a.startsWith("--") && (exIdx < 0 || i !== exIdx + 1));

let files = given.map((f) => resolve(f));
if (files.length === 0) {
  for (const sub of ["fixtures/sysml-v2-release", "fixtures/sysml-v2-models"]) {
    const dir = join(root, sub);
    if (existsSync(dir)) walk(dir, files);
  }
  files = files.filter((f) => !f.startsWith(libDir + "/"));
}
if (files.length === 0 || !existsSync(libDir)) {
  console.error("fixtures are missing (git submodules not initialised)");
  process.exit(1);
}

// ---- TypeScript side
const index = new ModelIndex();
loadLibrary(index, libDir);
index.setDocument("sysml-library:///DocumentAnnotations.sysml", readFileSync(join(root, "src/requirements/DocumentAnnotations.sysml"), "utf8"));

const code = (rule?: string, severity?: string, message?: string) =>
  rule ?? (severity === "error" && !message?.includes("[validate") ? "syntax-error" : "unresolved-name");

const ts = new Map<string, { clean: boolean; diags: Diag[] }>();
for (const f of files) {
  const uri = "file://" + f;
  index.setDocument(uri, readFileSync(f, "utf8"));
  const doc = index.getDocument(uri);
  const clean = !doc || doc.errors.length === 0;
  const diags: Diag[] = clean
    ? computeFileProblems(index, uri).problems.map((p) => ({
        code: code(p.rule, p.severity, p.message),
        severity: p.severity,
        message: p.message,
        line: p.line,
        column: p.column,
        endLine: p.endLine,
        endColumn: p.endColumn,
      }))
    : [];
  ts.set(f, { clean, diags });
  index.removeDocument(uri);
}

// ---- Rust side
const run = spawnSync("cargo", ["run", "--release", "-q", "-p", "sysml-core", "--example", "diagnostics"], {
  cwd: root,
  input: files.join("\n") + "\n",
  encoding: "utf8",
  maxBuffer: 1 << 30,
});
if (run.status !== 0) {
  console.error(run.stderr);
  process.exit(1);
}
const rs = new Map<string, { clean: boolean; diags: Diag[] }>();
for (const line of run.stdout.split("\n")) {
  if (!line) continue;
  const o = JSON.parse(line) as { file: string; clean: boolean; diagnostics: Diag[] };
  rs.set(o.file, { clean: o.clean, diags: o.diagnostics });
}

// ---- compare
const key = (d: Diag) => `${d.line}:${d.column}-${d.endLine}:${d.endColumn} ${d.severity} ${d.message}`;
let both = 0;
let identical = 0;
let bothSysml = 0;
let identicalSysml = 0;
let tsOnlyClean = 0;
let rsOnlyClean = 0;
let bothSyntax = 0;
const tsOnly = new Map<string, string[]>();
const rsOnly = new Map<string, string[]>();
const diffFiles: string[] = [];
const cleanMismatch: string[] = [];
let tsTotal = 0;
let matchedTotal = 0;
for (const f of files) {
  const t = ts.get(f)!;
  const r = rs.get(f);
  if (!r) continue;
  if (t.clean && !r.clean) {
    tsOnlyClean++;
    cleanMismatch.push(`${f}: TypeScript parses, Rust reports syntax errors`);
    continue;
  }
  if (!t.clean && r.clean) {
    rsOnlyClean++;
    cleanMismatch.push(`${f}: Rust parses, TypeScript reports syntax errors`);
    continue;
  }
  if (!t.clean) {
    bothSyntax++;
    continue;
  }
  both++;
  tsTotal += t.diags.length;
  const rk = new Map<string, Diag[]>();
  for (const d of r.diags) rk.set(key(d), [...(rk.get(key(d)) ?? []), d]);
  let same = true;
  for (const d of t.diags) {
    const hit = rk.get(key(d));
    if (hit && hit.length) {
      hit.pop();
      matchedTotal++;
    } else {
      same = false;
      tsOnly.set(d.code, [...(tsOnly.get(d.code) ?? []), `${f}:${d.line + 1}:${d.column + 1} ${d.message}`]);
    }
  }
  for (const hits of rk.values())
    for (const d of hits) {
      same = false;
      rsOnly.set(d.code, [...(rsOnly.get(d.code) ?? []), `${f}:${d.line + 1}:${d.column + 1} ${d.message}`]);
    }
  if (f.endsWith(".sysml")) {
    bothSysml++;
    if (same) identicalSysml++;
  }
  if (same) identical++;
  else diffFiles.push(f);
}

const pct = (a: number, b: number) => (b === 0 ? "n/a" : ((100 * a) / b).toFixed(2) + "%");
console.log(`files: ${files.length}`);
console.log(`both parse cleanly: ${both}; both report syntax errors: ${bothSyntax}`);
console.log(`parse mismatches: TS-only clean ${tsOnlyClean}, Rust-only clean ${rsOnlyClean}`);
console.log(`identical diagnostics: ${identical}/${both} files (${pct(identical, both)})`);
console.log(`identical diagnostics, .sysml only: ${identicalSysml}/${bothSysml} files (${pct(identicalSysml, bothSysml)}); .kerml differences come from the TypeScript KerML outline indexer`);
console.log(`TS diagnostics matched by Rust: ${matchedTotal}/${tsTotal} (${pct(matchedTotal, tsTotal)})`);
const codes = new Set([...tsOnly.keys(), ...rsOnly.keys()]);
if (codes.size) console.log("divergences by code (TS only / Rust only):");
for (const c of [...codes].sort()) {
  console.log(`  ${c}: ${tsOnly.get(c)?.length ?? 0} / ${rsOnly.get(c)?.length ?? 0}`);
  for (const x of (tsOnly.get(c) ?? []).slice(0, maxExamples)) console.log(`      TS   ${x.replace(root + "/", "")}`);
  for (const x of (rsOnly.get(c) ?? []).slice(0, maxExamples)) console.log(`      Rust ${x.replace(root + "/", "")}`);
}
if (list) {
  for (const f of cleanMismatch) console.log("  " + f.replace(root + "/", ""));
  for (const f of diffFiles) console.log("  differs: " + f.replace(root + "/", ""));
}
