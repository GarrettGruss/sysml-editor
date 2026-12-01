/**
 * Deterministic layer of the agent acceptance grader (D91). Pure Node: no `vscode` import.
 * Checks a built workspace: files parse, no unresolved names, all 17 DoDAF views in the
 * generated document, every link and image resolves and is non-empty. Results are reported as
 * information; nothing here decides pass or fail for the case (D92).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ModelIndex, loadLibrary } from "../../src/model/index.js";
import { findUnresolvedNames } from "../../src/agent-tools/unresolved.js";
import { VIEW_IDS } from "../../src/dodaf/mapping.js";

export interface Check {
  id: string;
  ok: boolean;
  /** Count of problems for count-style checks. */
  count: number;
  details: string[];
}

export interface WorkspaceGrade {
  workspace: string;
  files: number;
  /** Standard library directory used to resolve names, or undefined when none was found. */
  library?: string;
  checks: Check[];
}

const SKIP_DIRS = new Set(["node_modules", ".git", ".vscode"]);

function walk(dir: string, out: string[]): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const check = (id: string, details: string[]): Check => ({ id, ok: details.length === 0, count: details.length, details });

/** Views found as `## <ID> ...` headings in a generated document. */
export function viewsInDocument(md: string): string[] {
  const found = new Set<string>();
  for (const m of md.matchAll(/^##\s+([A-Za-z]+-\d+[a-z]?)\b/gm)) found.add(m[1]!);
  return [...found];
}

/** Relative link targets of `[text](target)` and `![alt](target)`; skips URLs and anchors. */
export function localLinks(md: string): string[] {
  const out: string[] = [];
  for (const m of md.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const t = decodeURIComponent(m[1]!.split("#")[0]!);
    if (t && !/^[a-z][a-z0-9+.-]*:/i.test(t)) out.push(t);
  }
  return out;
}

export function checkDocument(docPath: string): Check[] {
  const md = readFileSync(docPath, "utf8");
  const have = new Set(viewsInDocument(md));
  const missing = VIEW_IDS.filter((v) => !have.has(v));
  const bad: string[] = [];
  for (const link of localLinks(md)) {
    const p = resolve(dirname(docPath), link);
    if (!existsSync(p)) bad.push(`${link}: missing`);
    else if (statSync(p).isFile() && statSync(p).size === 0) bad.push(`${link}: empty`);
  }
  return [
    check("views-17", missing.map((v) => `missing ${v}`)),
    check("links-resolve", bad),
  ];
}

/** Where the standard library lives: the argument, `$SYSML_LIBRARY`, the built `dist/` copy, or the release fixture. */
export function findLibrary(explicit?: string): string | undefined {
  const root = join(__dirname, "../..");
  return [explicit, process.env["SYSML_LIBRARY"], join(root, "dist/sysml.library"), join(root, "fixtures/sysml-v2-release/sysml.library")].find(
    (p): p is string => !!p && existsSync(p),
  );
}

/**
 * Grades one workspace. `docFolder` defaults to `docs/dodaf`. Without a standard library, names
 * from it (`ScalarValues`, `ISQ`) show up as unresolved; pass `libraryDir` or build once.
 */
export async function gradeWorkspace(workspace: string, docFolder = "docs/dodaf", libraryDir?: string): Promise<WorkspaceGrade> {
  const root = resolve(workspace);
  const sysml = walk(root, []).filter((f) => /\.(sysml|kerml)$/i.test(f));
  const index = new ModelIndex();
  const libFile = join(__dirname, "../../resources/dodaf/DoDAF.sysml");
  const hasLibrary = sysml.some((f) => /DoDAF\.sysml$/.test(f));
  if (!hasLibrary && existsSync(libFile)) index.setDocument(pathToFileURL(libFile).href, readFileSync(libFile, "utf8"));
  const library = findLibrary(libraryDir);
  if (library) loadLibrary(index, library);
  const uris = new Map<string, string>();
  for (const f of sysml) {
    const uri = pathToFileURL(f).href;
    uris.set(uri, f);
    index.setDocument(uri, readFileSync(f, "utf8"));
  }
  await index.settled();

  const parse: string[] = [];
  const unresolved: string[] = [];
  for (const [uri, f] of uris) {
    const rel = relative(root, f);
    for (const e of index.getDocument(uri)?.errors ?? []) parse.push(`${rel}:${e.line + 1}:${e.column + 1} ${e.message}`);
    for (const u of findUnresolvedNames(index, uri)) unresolved.push(`${rel}:${u.line + 1}:${u.column + 1} ${u.message}`);
  }

  const checks: Check[] = [check("parses", parse), check("unresolved-zero", unresolved)];
  const folder = join(root, docFolder);
  const docs = existsSync(folder) ? readdirSync(folder).filter((n) => n.endsWith(".md")) : [];
  if (docs.length === 0) {
    checks.push(check("views-17", [`no Markdown document in ${docFolder}`]), check("links-resolve", [`no Markdown document in ${docFolder}`]));
  } else {
    checks.push(...checkDocument(join(folder, docs[0]!)));
  }
  return { workspace: root, files: sysml.length, library, checks };
}

export interface Summary {
  n: number;
  median: number;
  min: number;
  max: number;
}

/** Median, minimum and maximum of run values (information only; D91). */
export function summarize(values: readonly number[]): Summary {
  if (values.length === 0) return { n: 0, median: 0, min: 0, max: 0 };
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  const median = s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
  return { n: s.length, median, min: s[0]!, max: s[s.length - 1]! };
}

/** Fraction of checks that passed. */
export const passFraction = (g: WorkspaceGrade): number => (g.checks.length ? g.checks.filter((c) => c.ok).length / g.checks.length : 0);

/** Markdown table row set for the issue comment. */
export function formatGrade(g: WorkspaceGrade): string {
  const rows = g.checks.map((c) => `| ${c.id} | ${c.ok ? "pass" : "fail"} | ${c.count} |`);
  return ["| Check | Result | Problems |", "|---|---|---|", ...rows].join("\n");
}
