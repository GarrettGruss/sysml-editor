// Rust parity gate (design D125, criteria 1 to 4): the Rust parser behind `target/release/sysml` against the
// vendored ANTLR grammar (reference) over the same corpus groups and expected-invalid excusals as `gate:parser`.
//   npm run gate:parser:rust           run the gate (build the CLI first: cargo build --release -p sysml-cli)
//   npm run gate:parser:rust:record    also write scripts/parser-gate-rust-result.json
// (1) acceptance per group >= the recorded TypeScript baseline (scripts/parser-gate-result.json)
// (2) every file the reference rejects is rejected: expected-invalid files, test/parser-negative/, seeded mutants
// (3) accepted files: element tree (kind, name, qualified name, span) equals the reference's, except the entries of
//     scripts/parser-gate-rust-allow.json (each with a reason, matched by exact count so stale entries fail)
// (4) full .sysml corpus in < 1.5x the TypeScript fast-path time on one core, and a generated 10 MB file in < 1 s
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tryFastParse } from "../src/parser/parse.js";
import { assertShortcutsAvailable } from "../src/parser/parse-core.js";
import { mutants } from "../src/parser/exact-reference.js";
import { referenceOf, type RefNode } from "./reference-dump.js";

assertShortcutsAvailable();
const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const cli = join(root, "target/release/sysml" + (process.platform === "win32" ? ".exe" : ""));
if (!existsSync(cli)) {
  console.error(`missing ${cli}: run cargo build --release -p sysml-cli`);
  process.exit(2);
}
const write = process.argv.includes("--write");
const problems: string[] = [];
const groups: Record<string, string> = {
  "release examples": "fixtures/sysml-v2-release/sysml",
  "kerml examples": "fixtures/sysml-v2-release/kerml",
  "standard library": "fixtures/sysml-v2-release/sysml.library",
  "community models": "fixtures/sysml-v2-models",
};
const excusedList: { file: string; reason: string }[] = JSON.parse(readFileSync(join(root, "scripts/expected-invalid.json"), "utf8"));
const excused = new Set(excusedList.map((e) => e.file));
const baseline = JSON.parse(readFileSync(join(root, "scripts/parser-gate-result.json"), "utf8")) as {
  groups: Record<string, Record<string, { percentClean: number }>>;
};
interface Allow { file: string; side: "reference-only" | "rust-only"; kind: string; count: number; reason: string }
const allowPath = join(root, "scripts/parser-gate-rust-allow.json");
const allow: Allow[] = existsSync(allowPath) ? JSON.parse(readFileSync(allowPath, "utf8")) : [];
for (const a of allow) if (!a.reason?.trim()) problems.push(`allowlist entry without a reason: ${a.file} ${a.kind}`);
// Known divergences on seeded mutants (names depend on the corpus and `mutants` seeds; a stale entry fails the gate).
interface Gap { name: string; kind: "missed" | "false-reject"; reason: string }
const gapPath = join(root, "scripts/parser-gate-rust-gaps.json");
const gaps: Gap[] = existsSync(gapPath) ? JSON.parse(readFileSync(gapPath, "utf8")) : [];
for (const g of gaps) if (!g.reason?.trim()) problems.push(`gap entry without a reason: ${g.name}`);
const seenGaps = new Set<string>();
const pct = (num: number, den: number): number => (den === 0 ? 100 : +(100 * (num / den)).toFixed(2));

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir).sort()) {
    const p = join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (st.isFile() && [".sysml", ".kerml"].includes(extname(p))) out.push(p);
  }
  return out;
}

interface RustOut {
  diagnostics: { file: string; severity: string }[];
  data: { elapsedMs: number; tree?: RustNode[] };
}
interface RustNode { kind: string; name: string | null; qualifiedName?: string; shortName?: string; range: { start: { line: number; character: number }; end: { line: number; character: number } }; file?: string; children: RustNode[] }

/** One `sysml parse --format json` call over `files` (paths relative to the workspace `dir`). */
function runRust(dir: string, files: string[], tree: boolean): { out: RustOut; wallMs: number } {
  const args = ["parse", "--format", "json", "--workspace", dir, ...(tree ? ["--tree"] : []), ...files];
  const t0 = performance.now();
  const r = spawnSync(cli, args, { maxBuffer: 2 ** 31 - 1, encoding: "utf8" });
  const wallMs = performance.now() - t0;
  if (r.error || !r.stdout) throw new Error(`sysml parse failed: ${r.error?.message ?? r.stderr}`);
  const env = JSON.parse(r.stdout) as { data: RustOut["data"]; diagnostics: RustOut["diagnostics"]; error?: { message: string } };
  if (env.error) throw new Error(`sysml parse: ${JSON.stringify(env.error)}`);
  return { out: { diagnostics: env.diagnostics, data: env.data }, wallMs };
}
const rejectedFiles = (o: RustOut): Set<string> => new Set(o.diagnostics.filter((d) => d.severity === "error").map((d) => d.file));

// ---- element tree comparison ---------------------------------------------------------------------------------------
const rustKey = (n: RustNode): string => `${n.kind}|${n.name ?? ""}|${n.qualifiedName ?? ""}|${n.range.start.line}:${n.range.start.character}-${n.range.end.line}:${n.range.end.character}`;
const refKey = (n: RefNode): string => `${n.kind}|${n.name ?? ""}|${n.qualifiedName ?? ""}|${n.range}`;
function flatten<T extends { children: T[] }>(roots: T[], key: (n: T) => string, out: string[] = []): string[] {
  for (const r of roots) {
    out.push(key(r));
    flatten(r.children, key, out);
  }
  return out;
}
/** Elements only in `a` and only in `b` (multiset difference of their keys). */
function diffKeys(a: string[], b: string[]): { onlyA: string[]; onlyB: string[] } {
  const count = new Map<string, number>();
  for (const k of a) count.set(k, (count.get(k) ?? 0) + 1);
  const onlyB: string[] = [];
  for (const k of b) {
    const c = count.get(k) ?? 0;
    if (c > 0) count.set(k, c - 1);
    else onlyB.push(k);
  }
  const onlyA: string[] = [];
  for (const [k, c] of count) for (let i = 0; i < c; i++) onlyA.push(k);
  return { onlyA, onlyB };
}
const kindOf = (key: string): string => key.slice(0, key.indexOf("|"));

// ---- corpus ---------------------------------------------------------------------------------------------------------
const files = new Map<string, string[]>(); // group -> root-relative paths
for (const [g, rel] of Object.entries(groups)) files.set(g, walk(join(root, rel)).map((f) => relative(root, f)));
const sysmlAll = [...files.values()].flat().filter((f) => f.endsWith(".sysml"));

// (4) timing first, before the reference parse warms anything: the TypeScript fast path over the corpus, cold, then warm.
const texts = new Map(sysmlAll.map((f) => [f, readFileSync(join(root, f), "utf8")]));
function tsFastMs(): number {
  const t0 = performance.now();
  for (const t of texts.values()) tryFastParse(t, { ll: true });
  return performance.now() - t0;
}
const tsCold = tsFastMs();
const tsWarm = tsFastMs();
const tsMs = Math.min(tsCold, tsWarm);
const rustRuns = [0, 1, 2].map(() => runRust(root, sysmlAll, false));
const rustMs = Math.min(...rustRuns.map((r) => r.wallMs));
const rustParseMs = Math.min(...rustRuns.map((r) => r.out.data.elapsedMs));
const tmp = mkdtempSync(join(tmpdir(), "sysml-gate-"));
function bigFile(bytes: number): string {
  // One unit is about 1.2 KB of ordinary SysML: longer names, documentation text, comments, expressions.
  const unit = (i: number) =>
    `// Generated unit ${i}: the vehicle subsystem and its requirements.\npackage VehicleSubsystem${i} {\n  private import ScalarValues::*;\n  private import ISQ::*;\n  part def EngineControllerDefinition${i} :> BaseControllerDefinition {\n    doc /* The controller regulates the engine speed and reports its state to the vehicle bus.\n           It is generated for the parser timing check and carries no meaning. */\n    attribute massLimitInKilograms : MassValue = 10 [kg];\n    port diagnosticPort : DiagnosticInterface${i};\n    part cylinderBank[2] : CylinderBankDefinition${i} { attribute boreDiameter = (1 + 2) * 3; }\n    action regulateSpeed { first start; then done; }\n  }\n  requirement def MassRequirement${i} {\n    doc /* The total mass of the subsystem shall stay below the limit. */\n    subject controller : EngineControllerDefinition${i};\n    require constraint { controller.massLimitInKilograms < 100 }\n  }\n}\n`;
  const parts: string[] = [];
  let n = 0, i = 0;
  while (n < bytes) {
    const u = unit(i++);
    parts.push(u);
    n += u.length;
  }
  return parts.join("");
}
const big = join(tmp, "big.sysml");
writeFileSync(big, bigFile(10 * 1024 * 1024));
const bigRuns = [0, 1, 2].map(() => runRust(tmp, ["big.sysml"], false));
const bigMs = Math.min(...bigRuns.map((r) => r.wallMs));
const bigClean = bigRuns[0]!.out.diagnostics.length === 0;
const bigBytes = statSync(big).size;

// ---- (1), (2), (3) per group ---------------------------------------------------------------------------------------
interface GroupStat { files: number; expectedInvalid: number; rustRejected: number; percentClean: number; baseline: number | null; kermlFiles?: number; kermlRejected?: number }
const summary: Record<string, GroupStat> = {};
const kindDiff: Record<string, { referenceOnly: number; rustOnly: number }> = {};
const unallowed: string[] = [];
const seenAllow = new Map<string, number>();
const refRejectedAccepted: string[] = [];
let treeFiles = 0, treeEqual = 0, allowedDiffs = 0;
const reasonRejected: string[] = [];
const rustRejectedClean: string[] = [];
const template: Allow[] = []; // `--template <file>` writes every tree difference found, to build the allowlist from

for (const [g, list] of files) {
  const sysml = list.filter((f) => f.endsWith(".sysml"));
  const kerml = list.filter((f) => f.endsWith(".kerml"));
  const { out } = runRust(root, sysml, true);
  const rejected = rejectedFiles(out);
  const rustTrees = new Map<string, RustNode[]>();
  for (const n of out.data.tree ?? []) {
    const f = n.file!;
    (rustTrees.get(f) ?? rustTrees.set(f, []).get(f)!).push(n);
  }
  let gated = 0, bad = 0, exp = 0;
  for (const f of sysml) {
    const ref = referenceOf(texts.get(f)!);
    const rustRejects = rejected.has(f);
    if (excused.has(f)) {
      exp++;
      if (ref.accepted) problems.push(`stale expected-invalid entry (reference accepts it): ${f}`);
      if (!rustRejects) refRejectedAccepted.push(f);
      continue;
    }
    gated++;
    if (!ref.accepted) {
      reasonRejected.push(f);
      if (!rustRejects) refRejectedAccepted.push(f);
      continue;
    }
    if (rustRejects) {
      bad++;
      rustRejectedClean.push(f);
      continue;
    }
    treeFiles++;
    const d = diffKeys(flatten(ref.tree, refKey), flatten(rustTrees.get(f) ?? [], rustKey));
    if (!d.onlyA.length && !d.onlyB.length) {
      treeEqual++;
      continue;
    }
    const tally = new Map<string, number>();
    for (const k of d.onlyA) {
      (kindDiff[kindOf(k)] ??= { referenceOnly: 0, rustOnly: 0 }).referenceOnly++;
      tally.set(`reference-only|${kindOf(k)}`, (tally.get(`reference-only|${kindOf(k)}`) ?? 0) + 1);
    }
    for (const k of d.onlyB) {
      (kindDiff[kindOf(k)] ??= { referenceOnly: 0, rustOnly: 0 }).rustOnly++;
      tally.set(`rust-only|${kindOf(k)}`, (tally.get(`rust-only|${kindOf(k)}`) ?? 0) + 1);
    }
    let ok = true;
    for (const [tk, c] of tally) {
      const [s0, k0] = tk.split("|");
      template.push({ file: f, side: s0 as Allow["side"], kind: k0!, count: c, reason: "" });
      const [side, kind] = tk.split("|") as [Allow["side"], string];
      const a = allow.find((x) => x.file === f && x.side === side && x.kind === kind);
      if (a && a.count === c) seenAllow.set(`${f}|${tk}`, c);
      else ok = false;
    }
    if (ok) {
      treeEqual++;
      allowedDiffs++;
    } else {
      unallowed.push(`${f}: only in reference ${JSON.stringify(d.onlyA.slice(0, 8))}; only in Rust ${JSON.stringify(d.onlyB.slice(0, 8))} (${d.onlyA.length} / ${d.onlyB.length} in all)`);
    }
  }
  const stat: GroupStat = {
    files: sysml.length,
    expectedInvalid: exp,
    rustRejected: bad,
    percentClean: pct(gated - bad, gated),
    baseline: baseline.groups[g]?.[".sysml"]?.percentClean ?? null,
  };
  if (kerml.length) {
    // The reference does not parse KerML (the TypeScript parser skips .kerml); report the Rust result only.
    const k = runRust(root, kerml, false);
    stat.kermlFiles = kerml.length;
    stat.kermlRejected = rejectedFiles(k.out).size;
  }
  summary[g] = stat;
  if (stat.baseline !== null && stat.files > 0 && stat.percentClean < stat.baseline) {
    problems.push(`(1) ${g}: ${stat.percentClean}% < baseline ${stat.baseline}%`);
  }
}
for (const a of allow) {
  const k = `${a.file}|${a.side}|${a.kind}`;
  if (seenAllow.get(k) !== a.count) problems.push(`stale allowlist entry (count differs or no longer needed): ${a.file} ${a.side} ${a.kind} x${a.count}`);
}
for (const f of rustRejectedClean) problems.push(`(1) reference accepts, Rust rejects: ${f}`);
for (const f of refRejectedAccepted) problems.push(`(2) reference rejects, Rust accepts: ${f}`);
for (const u of unallowed) problems.push(`(3) tree differs: ${u}`);

// (2) hand-written negative corpus and seeded mutants
const negDir = join(root, "test/parser-negative");
const negFiles = existsSync(negDir) ? readdirSync(negDir).filter((f) => f.endsWith(".sysml")).sort() : [];
const negRes = runRust(negDir, negFiles, false).out;
const negRej = rejectedFiles(negRes);
let negHand = 0;
for (const f of negFiles) {
  const ref = referenceOf(readFileSync(join(negDir, f), "utf8"));
  if (ref.accepted) problems.push(`test/parser-negative/${f}: the reference accepts it (not a negative file)`);
  negHand++;
  if (!negRej.has(f)) problems.push(`(2) test/parser-negative/${f}: reference rejects, Rust accepts`);
}
const heldOut: string[] = JSON.parse(readFileSync(join(root, "scripts/dfa-training/heldout-snippets.json"), "utf8"));
const sample = [...[...texts.entries()].filter(([f, t]) => !excused.has(f) && t.length <= 8000).map(([, t]) => t).filter((_, i) => i % 3 === 0).slice(0, 300), ...heldOut.slice(0, 300)];
const mdir = join(tmp, "mutants");
mkdirSync(mdir);
const variants: { name: string; text: string }[] = [];
sample.forEach((t, i) => mutants(t, 1_000_003 + i).forEach((m, j) => variants.push({ name: `m${i}-${j}-${m.kind}.sysml`, text: m.text })));
for (const v of variants) writeFileSync(join(mdir, v.name), v.text);
const mutRej = rejectedFiles(runRust(mdir, variants.map((v) => v.name), false).out);
let mutInvalid = 0, mutValid = 0, mutMissed = 0, mutFalse = 0;
const mutProblems: string[] = [];
// `--keep <dir>` saves the mutants the Rust parser gets wrong, for debugging.
const keepDir = process.argv.includes("--keep") ? process.argv[process.argv.indexOf("--keep") + 1] : undefined;
if (keepDir) mkdirSync(keepDir, { recursive: true });
const keep = (name: string, why: string, text: string): void => {
  if (keepDir) writeFileSync(join(keepDir, `${why}-${name}`), text);
};
for (const v of variants) {
  const ref = referenceOf(v.text);
  const rustRejects = mutRej.has(v.name);
  if (ref.accepted) {
    mutValid++;
    if (rustRejects) {
      mutFalse++;
      keep(v.name, "false-reject", v.text);
      if (gaps.some((g) => g.name === v.name && g.kind === "false-reject")) seenGaps.add(`${v.name}|false-reject`);
      else mutProblems.push(`(1) mutant ${v.name}: reference accepts, Rust rejects`);
    }
  } else {
    mutInvalid++;
    if (!rustRejects) {
      mutMissed++;
      keep(v.name, "missed", v.text);
      if (gaps.some((g) => g.name === v.name && g.kind === "missed")) seenGaps.add(`${v.name}|missed`);
      else mutProblems.push(`(2) mutant ${v.name}: reference rejects, Rust accepts`);
    }
  }
}
for (const p of mutProblems) problems.push(p);
for (const g of gaps) if (!seenGaps.has(`${g.name}|${g.kind}`)) problems.push(`(2) stale mutant gap entry: ${g.name} ${g.kind}`);
rmSync(tmp, { recursive: true, force: true });

// (4) verdicts
const timingRatio = +(rustMs / tsMs).toFixed(3);
if (rustMs >= 1.5 * tsMs) problems.push(`(4) corpus time ${Math.round(rustMs)} ms >= 1.5 x TypeScript fast path ${Math.round(tsMs)} ms`);
if (bigMs >= 1000) problems.push(`(4) ${Math.round(bigBytes / 1e6)} MB file took ${Math.round(bigMs)} ms (limit 1000)`);
if (!bigClean) problems.push("(4) the generated 10 MB file has syntax errors");

const crit = {
  "1 acceptance >= baseline": !problems.some((p) => p.startsWith("(1)") || p.includes("stale expected")),
  "2 reference rejections rejected": !problems.some((p) => p.startsWith("(2)") || p.includes("negative file")),
  "3 element trees equal": !problems.some((p) => p.startsWith("(3)") || p.includes("allowlist")),
  "4 timing": !problems.some((p) => p.startsWith("(4)")),
};
const pass = problems.length === 0;
const result = {
  date: new Date().toISOString(),
  groups: summary,
  criteria: crit,
  tree: { filesCompared: treeFiles, equal: treeEqual, equalOnlyThroughAllowlist: allowedDiffs, kindDiff },
  negative: { handWritten: negHand, mutants: variants.length, mutantsReferenceRejects: mutInvalid, mutantsRustMissed: mutMissed, mutantGapsKnown: gaps.length, mutantsReferenceAccepts: mutValid, mutantsRustFalseReject: mutFalse, expectedInvalidFiles: excusedList.length, referenceRejectedCorpusFiles: reasonRejected.length },
  timing: { sysmlFiles: sysmlAll.length, tsFastPathColdMs: Math.round(tsCold), tsFastPathWarmMs: Math.round(tsWarm), rustWallMs: Math.round(rustMs), rustParseMs: Math.round(rustParseMs), ratioRustToTs: timingRatio, bigFileBytes: bigBytes, bigFileMs: Math.round(bigMs) },
  problems: problems.length,
  pass,
};
const tplIdx = process.argv.indexOf("--template");
if (tplIdx > 0) writeFileSync(process.argv[tplIdx + 1]!, JSON.stringify(template, null, 2) + "\n");
if (write) writeFileSync(join(root, "scripts/parser-gate-rust-result.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
const shown = process.argv.includes("--all") ? Infinity : 40;
const order = (p: string) => (p.startsWith("(3)") ? 1 : 0);
const sorted = [...problems].sort((a, b) => order(a) - order(b));
for (const p of sorted.slice(0, shown)) console.log(`  PROBLEM ${p.slice(0, 1500)}`);
if (sorted.length > shown) console.log(`  ... ${sorted.length - shown} more (--all lists them)`);
console.log(pass ? "GATE: PASS" : "GATE: FAIL");
process.exitCode = pass ? 0 : 1;
